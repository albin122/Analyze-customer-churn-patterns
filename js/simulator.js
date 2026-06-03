// Churn prediction simulator engine
// Simulates risk scores in real-time and evaluates optimized alternative scenarios

// Core prediction formula simulating a classification model
export function calculateSimulatedRisk(attributes) {
  let risk = 15; // baseline
  
  // 1. Tenure effect: high tenure reduces risk, low tenure increases
  const tenure = parseInt(attributes.tenure) || 0;
  if (tenure < 6) risk += 25;
  else if (tenure < 12) risk += 15;
  else if (tenure > 36) risk -= 15;
  else if (tenure > 24) risk -= 10;
  
  // 2. Support tickets effect: massive driver of churn
  const tickets = parseInt(attributes.supportTickets) || 0;
  if (tickets === 0) risk -= 10;
  else if (tickets >= 5) risk += 38;
  else if (tickets >= 3) risk += 20;
  else if (tickets >= 1) risk += 5;
  
  // 3. Contract effect: month-to-month is highly vulnerable
  const contract = attributes.contract;
  if (contract === "Month-to-month") risk += 25;
  else if (contract === "One year") risk += 5;
  else if (contract === "Two year") risk -= 20;
  
  // 4. Monthly charges effect
  const charges = parseFloat(attributes.monthlyCharges) || 0;
  if (charges > 150) risk += 10;
  else if (charges < 40) risk -= 5;
  
  // 5. Engagement/Usage effect
  const usage = attributes.usage; // 'low', 'medium', 'high'
  if (usage === "low") risk += 20;
  if (usage === "high") risk -= 12;
  
  // Boundary constraints
  return Math.max(2, Math.min(98, Math.round(risk)));
}

// Updates the custom visual SVG gauge
export function updateGauge(score) {
  const fillEl = document.getElementById("sim-gauge-fill");
  const valueEl = document.getElementById("sim-risk-value");
  const statusEl = document.getElementById("sim-risk-status");
  
  if (!fillEl || !valueEl || !statusEl) return;
  
  // Circumference of semi-circle is ~125.6
  const maxCircumference = 125.6;
  const offset = maxCircumference - (score / 100) * maxCircumference;
  
  // Animate path offset
  fillEl.style.strokeDashoffset = offset;
  valueEl.textContent = `${score}%`;
  
  // Color code gauge based on score thresholds
  let statusText = "Low Risk";
  let statusColor = "var(--success)"; // Green
  
  if (score >= 60) {
    statusText = "Critical Risk";
    statusColor = "var(--danger)"; // Red
  } else if (score >= 30) {
    statusText = "Moderate Risk";
    statusColor = "var(--warning)"; // Orange
  }
  
  fillEl.style.stroke = statusColor;
  statusEl.textContent = statusText;
  statusEl.style.color = statusColor;
}

// Generate what-if optimize scenario cards
export function runWhatIfEngine(attributes) {
  const container = document.getElementById("sim-scenario-results");
  if (!container) return;
  
  container.innerHTML = "";
  
  const currentRisk = calculateSimulatedRisk(attributes);
  const scenarios = [];
  
  // Scenario 1: Upgrade Contract
  if (attributes.contract !== "Two year") {
    const targetContract = attributes.contract === "Month-to-month" ? "One year" : "Two year";
    const modAttributes = { ...attributes, contract: targetContract };
    const newRisk = calculateSimulatedRisk(modAttributes);
    const drop = currentRisk - newRisk;
    
    if (drop > 0) {
      const contractLabel = targetContract === "One year" ? "1-Year Agreement" : "2-Year Agreement";
      const mrrValue = parseFloat(attributes.monthlyCharges) || 0;
      const annualizedVal = Math.round(mrrValue * (targetContract === "One year" ? 12 : 24));
      
      scenarios.push({
        title: `Upgrade Contract to ${contractLabel}`,
        description: `Secure contract terms to reduce account volatility. Secures $${annualizedVal} in contract revenue.`,
        drop,
        icon: "shield-alert",
        class: "positive",
        badgeText: `Risk Drops by ${drop}%`
      });
    }
  }
  
  // Scenario 2: Resolve Support Tickets
  if (parseInt(attributes.supportTickets) > 0) {
    const modAttributes = { ...attributes, supportTickets: 0 };
    const newRisk = calculateSimulatedRisk(modAttributes);
    const drop = currentRisk - newRisk;
    
    if (drop > 0) {
      scenarios.push({
        title: "Proactive Ticket Resolution",
        description: "Close out outstanding support inquiries. High priority support response improves relationship sentiment.",
        drop,
        icon: "heart-handshake",
        class: "positive",
        badgeText: `Risk Drops by ${drop}%`
      });
    }
  }
  
  // Scenario 3: Increase User Engagement
  if (attributes.usage !== "high") {
    const modAttributes = { ...attributes, usage: "high" };
    const newRisk = calculateSimulatedRisk(modAttributes);
    const drop = currentRisk - newRisk;
    
    if (drop > 0) {
      scenarios.push({
        title: "Increase Engagement Frequency",
        description: "Run onboarding webinars or training. Moving customer to active daily engagement lowers churn potential.",
        drop,
        icon: "zap",
        class: "positive",
        badgeText: `Risk Drops by ${drop}%`
      });
    }
  }
  
  // Scenario 4: Price adjustment / discount promotion
  if (parseFloat(attributes.monthlyCharges) > 60 && currentRisk > 40) {
    const modAttributes = { ...attributes, monthlyCharges: attributes.monthlyCharges * 0.85 }; // 15% discount
    const newRisk = calculateSimulatedRisk(modAttributes);
    const drop = currentRisk - newRisk;
    
    if (drop > 0) {
      scenarios.push({
        title: "Deploy 15% Loyalty Discount",
        description: "Deliver a pricing incentive. Offsets pricing sensitivity risks, retaining the recurring relationship.",
        drop,
        icon: "percent",
        class: "neutral",
        badgeText: `Risk Drops by ${drop}%`
      });
    }
  }
  
  // If no scenarios are found (customer is already perfectly safe)
  if (scenarios.length === 0 || currentRisk <= 15) {
    container.innerHTML = `
      <div class="whatif-row">
        <div class="whatif-icon positive">
          <i data-lucide="check-circle-2"></i>
        </div>
        <div class="whatif-details">
          <h5>Account is Highly Stable</h5>
          <p>No interventions are required. This customer exhibits healthy retention metrics and low churn probability.</p>
        </div>
      </div>
    `;
    lucide.createIcons();
    return;
  }
  
  // Sort scenarios by risk drop amount descending
  scenarios.sort((a, b) => b.drop - a.drop);
  
  scenarios.forEach(sc => {
    const div = document.createElement("div");
    div.className = "whatif-row";
    
    let lucideIconName = "trending-down";
    if (sc.icon === "shield-alert") lucideIconName = "shield-check";
    else if (sc.icon === "heart-handshake") lucideIconName = "smile";
    else if (sc.icon === "zap") lucideIconName = "zap";
    else if (sc.icon === "percent") lucideIconName = "tags";
    
    div.innerHTML = `
      <div class="whatif-icon ${sc.class}">
        <i data-lucide="${lucideIconName}"></i>
      </div>
      <div class="whatif-details">
        <h5>${sc.title}</h5>
        <p>${sc.description}</p>
      </div>
      <span class="whatif-impact-badge saving">${sc.badgeText}</span>
    `;
    container.appendChild(div);
  });
  
  lucide.createIcons();
}

// Standardize usage parameter based on sector
export function getEngagementLevel(item, sector) {
  if (sector === "saas") {
    const days = item.activeDays || 15;
    if (days < 8) return "low";
    if (days > 25) return "high";
    return "medium";
  } else if (sector === "telecom") {
    const usage = item.dataUsageGB || 40;
    if (usage < 15) return "low";
    if (usage > 80) return "high";
    return "medium";
  } else if (sector === "banking") {
    const status = item.activeStatus; // 'Active' or 'Inactive'
    if (status === "Inactive") return "low";
    const balance = item.balance || 5000;
    if (balance > 60000) return "high";
    return "medium";
  }
  return "medium"; // fallback
}

// Adjust label names for variables according to selected industry
export function adaptSimulatorLabels(sector) {
  const usageLabel = document.getElementById("sim-usage-label");
  const usageSelect = document.getElementById("sim-usage");
  
  if (!usageLabel || !usageSelect) return;
  
  if (sector === "saas") {
    usageLabel.textContent = "Customer Platform Usage";
    usageSelect.options[0].textContent = "Low Engagement (<8 active days)";
    usageSelect.options[1].textContent = "Standard Engagement (8-25 active days)";
    usageSelect.options[2].textContent = "High Engagement (>25 active days)";
  } else if (sector === "telecom") {
    usageLabel.textContent = "Data Usage (GB/month)";
    usageSelect.options[0].textContent = "Low Volume (<15 GB)";
    usageSelect.options[1].textContent = "Standard Volume (15-80 GB)";
    usageSelect.options[2].textContent = "Heavy Volume (>80 GB)";
  } else if (sector === "banking") {
    usageLabel.textContent = "Account Status & Assets";
    usageSelect.options[0].textContent = "Inactive Member / Low Balance";
    usageSelect.options[1].textContent = "Active Member / Standard Assets";
    usageSelect.options[2].textContent = "Active Member / High Net Assets";
  } else {
    usageLabel.textContent = "Engagement Index";
    usageSelect.options[0].textContent = "Low Engagement";
    usageSelect.options[1].textContent = "Standard Engagement";
    usageSelect.options[2].textContent = "High Engagement";
  }
}

// Autocomplete loading behavior for the simulator panel
export function initSimulatorAutocomplete(data, activeSector) {
  const searchInput = document.getElementById("simulator-search-customer");
  const dropdownList = document.getElementById("simulator-autocomplete-list");
  
  if (!searchInput || !dropdownList) return;
  
  const handleSearchInput = () => {
    const query = searchInput.value.trim().toLowerCase();
    dropdownList.innerHTML = "";
    
    if (!query) {
      dropdownList.style.display = "none";
      return;
    }
    
    // Filter matching customers (name or ID)
    const matches = data.filter(item => 
      item.name.toLowerCase().includes(query) || 
      item.customerId.toLowerCase().includes(query)
    ).slice(0, 5); // Max 5 matches
    
    if (matches.length === 0) {
      dropdownList.style.display = "none";
      return;
    }
    
    matches.forEach(item => {
      const div = document.createElement("div");
      div.className = "autocomplete-item";
      div.innerHTML = `
        <span>${item.name} <span class="autocomplete-item-id">(${item.customerId})</span></span>
        <span class="badge ${item.riskScore >= 60 ? 'badge-danger' : item.riskScore >= 30 ? 'badge-warning' : 'badge-success'}">${item.riskScore}% Risk</span>
      `;
      
      div.addEventListener("click", () => {
        // Load customer attributes into fields
        document.getElementById("sim-tenure").value = item.tenure;
        document.getElementById("sim-value-tenure").textContent = item.tenure;
        
        document.getElementById("sim-tickets").value = item.supportTickets;
        document.getElementById("sim-value-tickets").textContent = item.supportTickets;
        
        document.getElementById("sim-charges").value = Math.round(item.monthlyCharges);
        document.getElementById("sim-value-charges").textContent = `$${Math.round(item.monthlyCharges)}`;
        
        document.getElementById("sim-contract").value = item.contract;
        
        // Custom usage mapping
        const usageLevel = getEngagementLevel(item, activeSector);
        document.getElementById("sim-usage").value = usageLevel;
        
        // Recalculate
        const newScore = calculateSimulatedRisk({
          tenure: item.tenure,
          supportTickets: item.supportTickets,
          monthlyCharges: item.monthlyCharges,
          contract: item.contract,
          usage: usageLevel
        });
        
        updateGauge(newScore);
        runWhatIfEngine({
          tenure: item.tenure,
          supportTickets: item.supportTickets,
          monthlyCharges: item.monthlyCharges,
          contract: item.contract,
          usage: usageLevel
        });
        
        searchInput.value = item.name;
        dropdownList.style.display = "none";
      });
      
      dropdownList.appendChild(div);
    });
    
    dropdownList.style.display = "block";
  };
  
  searchInput.removeEventListener("input", handleSearchInput);
  searchInput.addEventListener("input", handleSearchInput);
  
  // Close dropdown on click outside
  document.addEventListener("click", (e) => {
    if (!searchInput.contains(e.target) && !dropdownList.contains(e.target)) {
      dropdownList.style.display = "none";
    }
  });
}
