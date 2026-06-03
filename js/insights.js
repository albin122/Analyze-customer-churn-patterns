// Automated insights and retention recommendation engine
// Scans customer datasets for systemic risk patterns and estimates financial recovery values

// Runs statistical heuristics on the active dataset to find risk hotspots
export function generateRetentionInsights(data, sector) {
  const activeCustomers = data.filter(d => d.churn === "No");
  const insights = [];
  
  // 1. Month-to-Month Contract Vulnerability
  const m2mRiskCustomers = activeCustomers.filter(c => 
    c.contract === "Month-to-month" && c.riskScore >= 50
  );
  if (m2mRiskCustomers.length > 0) {
    const atRiskMRR = Math.round(m2mRiskCustomers.reduce((sum, c) => sum + c.monthlyCharges, 0));
    insights.push({
      id: "contract-vulnerability",
      title: "Contract Vulnerability: Month-to-Month Risks",
      badge: "High Volatility",
      impactText: `$${atRiskMRR.toLocaleString()}/mo MRR at Risk`,
      impactVal: atRiskMRR,
      count: m2mRiskCustomers.length,
      metricLabel: "Avg. Risk Score",
      metricValue: `${Math.round(m2mRiskCustomers.reduce((sum, c) => sum + c.riskScore, 0) / m2mRiskCustomers.length)}%`,
      description: "A high volume of active customers are on rolling month-to-month contracts. Securing annual renewals is the single most effective way to drop churn probability.",
      strategy: "Target cohort with a '1-Year Extension Offer' providing a 10% discount on monthly fees. Run contract outreach program.",
      actionText: "Filter Cohort in Table",
      filterSettings: { contract: "Month-to-month", risk: "high", churn: "no" }
    });
  }
  
  // 2. Customer Support Overload
  const ticketRiskCustomers = activeCustomers.filter(c => 
    c.supportTickets >= 4 && c.riskScore >= 50
  );
  if (ticketRiskCustomers.length > 0) {
    const atRiskMRR = Math.round(ticketRiskCustomers.reduce((sum, c) => sum + c.monthlyCharges, 0));
    insights.push({
      id: "support-overload",
      title: "Customer Support Friction Point",
      badge: "High Ticket Volume",
      impactText: `$${atRiskMRR.toLocaleString()}/mo MRR at Risk`,
      impactVal: atRiskMRR,
      count: ticketRiskCustomers.length,
      metricLabel: "Active Inquiries",
      metricValue: `${Math.round(ticketRiskCustomers.reduce((sum, c) => sum + c.supportTickets, 0) / ticketRiskCustomers.length)} avg`,
      description: "Customers who submit multiple service requests or complaints in the last 6 months are demonstrating significant dissatisfaction.",
      strategy: "Assign a Customer Success Specialist to run a direct proactive review and follow-up call. Close unresolved tickets within 48 hours.",
      actionText: "Filter Cohort in Table",
      filterSettings: { risk: "high", churn: "no", ticketThreshold: 4 }
    });
  }
  
  // 3. Low Engagement Warning
  let lowEngagementCustomers = [];
  let engagementLabel = "Activity Rate";
  let engagementMetric = "";
  
  if (sector === "saas") {
    lowEngagementCustomers = activeCustomers.filter(c => c.activeDays < 8 && c.riskScore >= 45);
    const avgDays = lowEngagementCustomers.length > 0 ? (lowEngagementCustomers.reduce((sum, c) => sum + c.activeDays, 0) / lowEngagementCustomers.length).toFixed(1) : 0;
    engagementMetric = `${avgDays} active days/mo`;
    engagementLabel = "Avg Platform Activity";
  } else if (sector === "telecom") {
    lowEngagementCustomers = activeCustomers.filter(c => c.dataUsageGB < 15 && c.riskScore >= 45);
    const avgData = lowEngagementCustomers.length > 0 ? (lowEngagementCustomers.reduce((sum, c) => sum + c.dataUsageGB, 0) / lowEngagementCustomers.length).toFixed(1) : 0;
    engagementMetric = `${avgData} GB data usage`;
    engagementLabel = "Avg Data Usage";
  } else if (sector === "banking") {
    lowEngagementCustomers = activeCustomers.filter(c => c.activeStatus === "Inactive" && c.riskScore >= 45);
    engagementMetric = "Inactive Status";
    engagementLabel = "Member Status";
  }
  
  if (lowEngagementCustomers.length > 0) {
    const atRiskMRR = Math.round(lowEngagementCustomers.reduce((sum, c) => sum + c.monthlyCharges, 0));
    insights.push({
      id: "low-engagement",
      title: "Silent Churn: Low Product Engagement",
      badge: "Low Activity",
      impactText: `$${atRiskMRR.toLocaleString()}/mo MRR at Risk`,
      impactVal: atRiskMRR,
      count: lowEngagementCustomers.length,
      metricLabel: engagementLabel,
      metricValue: engagementMetric,
      description: "Customers demonstrating low frequency platform/product interactions. They are likely slipping away silently without submitting support tickets.",
      strategy: "Initiate product-adoption email sequences, invite to training webinars, and launch interactive guided tours inside the product.",
      actionText: "Filter Cohort in Table",
      filterSettings: { risk: "medium_high", churn: "no", lowEngagement: true }
    });
  }
  
  // 4. Premium Pricing Shock (High spend, short tenure)
  const premiumRiskCustomers = activeCustomers.filter(c => 
    c.monthlyCharges >= 120 && c.tenure <= 12 && c.riskScore >= 45
  );
  if (premiumRiskCustomers.length > 0) {
    const atRiskMRR = Math.round(premiumRiskCustomers.reduce((sum, c) => sum + c.monthlyCharges, 0));
    insights.push({
      id: "pricing-shock",
      title: "Onboarding Price Sensitivity",
      badge: "High Ticket Value",
      impactText: `$${atRiskMRR.toLocaleString()}/mo MRR at Risk`,
      impactVal: atRiskMRR,
      count: premiumRiskCustomers.length,
      metricLabel: "Avg Monthly Fee",
      metricValue: `$${Math.round(premiumRiskCustomers.reduce((sum, c) => sum + c.monthlyCharges, 0) / premiumRiskCustomers.length)}`,
      description: "High-paying clients within their first 12 months who exhibit medium to high risk scores. These users are struggling to justify their ROI.",
      strategy: "Conduct a proactive business value review. Align their subscription with exact features utilized, or offer a temporary 3-month fee reduction waiver.",
      actionText: "Filter Cohort in Table",
      filterSettings: { risk: "medium_high", churn: "no", highSpend: true }
    });
  }
  
  return insights;
}

// Render dynamic recommendation card widgets
export function renderInsightsList(insights, containerEl, onActionClick) {
  containerEl.innerHTML = "";
  
  let totalRevenueProtected = 0;
  let totalTargetCustomers = 0;
  
  if (insights.length === 0) {
    containerEl.innerHTML = `
      <div class="card span-12 text-center" style="padding: 48px;">
        <i data-lucide="shield-check" style="width: 48px; height: 48px; color: var(--success); margin: 0 auto 16px auto;"></i>
        <h4>No High Risk Cohorts Found</h4>
        <p class="text-muted">The current customer dataset exhibits extremely low churn rates and healthy general retention.</p>
      </div>
    `;
    updateInsightsMetrics(0, 0);
    lucide.createIcons();
    return;
  }
  
  insights.forEach(item => {
    totalRevenueProtected += item.impactVal;
    totalTargetCustomers += item.count;
    
    const card = document.createElement("div");
    card.className = "card insight-card span-6";
    card.innerHTML = `
      <div class="insight-header">
        <div class="insight-title-group">
          <span class="badge ${item.id === 'contract-vulnerability' ? 'badge-warning' : item.id === 'support-overload' ? 'badge-danger' : 'badge-primary'}">${item.badge}</span>
          <h4 style="margin-top: 8px;">${item.title}</h4>
        </div>
        <span class="insight-impact-pill">${item.impactText}</span>
      </div>
      
      <p class="text-muted text-small" style="margin-top: 12px; line-height: 1.5;">${item.description}</p>
      
      <div class="insight-metric-strip">
        <div class="insight-sub-metric">
          <span>Target Audience</span>
          <p>${item.count} Accounts</p>
        </div>
        <div class="insight-sub-metric" style="border-left: 1px solid var(--border-color); padding-left: 16px;">
          <span>${item.metricLabel}</span>
          <p>${item.metricValue}</p>
        </div>
      </div>
      
      <div style="margin-top: 8px; padding: 10px; border-left: 2px solid var(--primary); background-color: var(--primary-glow); border-radius: 0 6px 6px 0;">
        <span class="info-lbl" style="font-size: 0.7rem; color: var(--primary-light);">Action Plan</span>
        <p style="font-size: 0.8rem; font-weight: 500; margin-top: 2px;">${item.strategy}</p>
      </div>
      
      <div class="insight-card-footer">
        <span class="text-muted text-small">ROI Estimate: <b>~40% Retention</b></span>
        <button class="btn btn-outline btn-text btn-icon-left insight-action-btn" data-insight-id="${item.id}">
          <i data-lucide="filter"></i>
          <span>${item.actionText}</span>
        </button>
      </div>
    `;
    
    // Add event listener to filter action button
    const actionBtn = card.querySelector(".insight-action-btn");
    actionBtn.addEventListener("click", () => {
      onActionClick(item.filterSettings);
    });
    
    containerEl.appendChild(card);
  });
  
  updateInsightsMetrics(totalRevenueProtected, totalTargetCustomers);
  lucide.createIcons();
}

// Update primary metrics on top of Retention Insights panel
function updateInsightsMetrics(revenue, count) {
  const revEl = document.getElementById("insights-revenue-protected");
  const countEl = document.getElementById("insights-target-customers");
  
  if (revEl) revEl.textContent = `$${revenue.toLocaleString()}/mo`;
  if (countEl) countEl.textContent = `${count} Accounts`;
}
