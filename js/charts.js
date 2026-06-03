// Chart.js initialization and management module
// Integrates with document theme variables and handles responsive updates

let chartInstances = {};

// Helper to convert hex colors to RGBA for canvas gradients
function hexToRgba(hex, alpha) {
  hex = hex.replace('#', '').trim();
  if (hex.length === 3) {
    hex = hex.split('').map(c => c + c).join('');
  }
  const r = parseInt(hex.substring(0, 2), 16) || 0;
  const g = parseInt(hex.substring(2, 4), 16) || 0;
  const b = parseInt(hex.substring(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Helper to retrieve CSS variables for chart styling
function getThemeColors() {
  const style = getComputedStyle(document.body);
  const isLight = document.body.classList.contains("light-theme");
  
  return {
    primary: style.getPropertyValue('--primary').trim() || '#6366f1',
    primaryLight: style.getPropertyValue('--primary-light').trim() || '#818cf8',
    secondary: style.getPropertyValue('--secondary').trim() || '#06b6d4',
    danger: style.getPropertyValue('--danger').trim() || '#ef4444',
    warning: style.getPropertyValue('--warning').trim() || '#f59e0b',
    success: style.getPropertyValue('--success').trim() || '#10b981',
    textSecondary: style.getPropertyValue('--text-secondary').trim() || '#94a3b8',
    border: style.getPropertyValue('--border-color').trim() || 'rgba(255, 255, 255, 0.08)',
    gridColor: isLight ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.04)',
    tooltipBg: isLight ? '#ffffff' : '#111425',
    tooltipBorder: style.getPropertyValue('--border-color').trim() || 'rgba(255, 255, 255, 0.08)',
    tooltipText: isLight ? '#111827' : '#f8fafc'
  };
}

// Helper to destroy chart if it exists
function destroyChart(key) {
  if (chartInstances[key]) {
    chartInstances[key].destroy();
    delete chartInstances[key];
  }
}

// Custom tooltip configuration
function getTooltipConfig(colors) {
  return {
    backgroundColor: colors.tooltipBg,
    titleColor: colors.tooltipText,
    bodyColor: colors.textSecondary,
    borderColor: colors.tooltipBorder,
    borderWidth: 1,
    padding: 12,
    cornerRadius: 8,
    titleFont: {
      family: 'Space Grotesk',
      size: 13,
      weight: 'bold'
    },
    bodyFont: {
      family: 'Plus Jakarta Sans',
      size: 12
    },
    boxPadding: 6,
    usePointStyle: true
  };
}

// 1. Churn Distribution by Account Age (Tenure) Line Chart
function buildTenureChart(ctx, data, colors) {
  destroyChart('tenure');
  
  // Aggregate data by tenure buckets: 0-6, 7-12, 13-24, 25-36, 37-48, 49-60, 61-72, 72+
  const buckets = [
    { label: "0-6m", min: 0, max: 6, active: 0, churned: 0 },
    { label: "7-12m", min: 7, max: 12, active: 0, churned: 0 },
    { label: "1-2y", min: 13, max: 24, active: 0, churned: 0 },
    { label: "2-3y", min: 25, max: 36, active: 0, churned: 0 },
    { label: "3-4y", min: 37, max: 48, active: 0, churned: 0 },
    { label: "4-5y", min: 49, max: 60, active: 0, churned: 0 },
    { label: "5y+", min: 61, max: 1000, active: 0, churned: 0 }
  ];
  
  data.forEach(item => {
    const tenure = item.tenure;
    const isChurn = item.churn === "Yes";
    
    for (const b of buckets) {
      if (tenure >= b.min && tenure <= b.max) {
        if (isChurn) b.churned++;
        else b.active++;
        break;
      }
    }
  });
  
  const labels = buckets.map(b => b.label);
  const activeData = buckets.map(b => b.active);
  const churnedData = buckets.map(b => b.churned);
  
  // Create beautiful gradient fills
  const activeColor = colors.secondary;
  const churnedColor = colors.danger;
  
  const gradActive = ctx.createLinearGradient(0, 0, 0, 300);
  gradActive.addColorStop(0, hexToRgba(activeColor, 0.25));
  gradActive.addColorStop(1, hexToRgba(activeColor, 0.0));
  
  const gradChurned = ctx.createLinearGradient(0, 0, 0, 300);
  gradChurned.addColorStop(0, hexToRgba(churnedColor, 0.25));
  gradChurned.addColorStop(1, hexToRgba(churnedColor, 0.0));
  
  chartInstances['tenure'] = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Active Customers',
          data: activeData,
          borderColor: colors.secondary,
          backgroundColor: gradActive,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: colors.secondary,
          pointBorderColor: '#fff',
          pointHoverRadius: 6
        },
        {
          label: 'Churned Customers',
          data: churnedData,
          borderColor: colors.danger,
          backgroundColor: gradChurned,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: colors.danger,
          pointBorderColor: '#fff',
          pointHoverRadius: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: getTooltipConfig(colors)
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: colors.textSecondary, font: { family: 'Plus Jakarta Sans', size: 11 } }
        },
        y: {
          grid: { color: colors.gridColor, drawTicks: false },
          border: { dash: [5, 5] },
          ticks: { color: colors.textSecondary, font: { family: 'Plus Jakarta Sans', size: 11 } }
        }
      }
    }
  });
}

// 2. Churn Rate by Contract Type (Horizontal Bar Chart)
function buildContractChart(ctx, data, colors) {
  destroyChart('contract');
  
  const contracts = {
    "Month-to-month": { total: 0, churned: 0 },
    "One year": { total: 0, churned: 0 },
    "Two year": { total: 0, churned: 0 }
  };
  
  data.forEach(item => {
    const contract = item.contract;
    if (contracts[contract] !== undefined) {
      contracts[contract].total++;
      if (item.churn === "Yes") {
        contracts[contract].churned++;
      }
    }
  });
  
  const labels = Object.keys(contracts);
  const churnRates = labels.map(lbl => {
    const { total, churned } = contracts[lbl];
    return total > 0 ? Number(((churned / total) * 100).toFixed(1)) : 0;
  });
  
  // Custom horizontal gradient bars reflecting risk categories
  const gradM2M = ctx.createLinearGradient(0, 0, 300, 0);
  gradM2M.addColorStop(0, colors.danger);
  gradM2M.addColorStop(1, hexToRgba(colors.danger, 0.6));
  
  const grad1Y = ctx.createLinearGradient(0, 0, 300, 0);
  grad1Y.addColorStop(0, colors.warning);
  grad1Y.addColorStop(1, hexToRgba(colors.warning, 0.6));
  
  const grad2Y = ctx.createLinearGradient(0, 0, 300, 0);
  grad2Y.addColorStop(0, colors.success);
  grad2Y.addColorStop(1, hexToRgba(colors.success, 0.6));
  
  chartInstances['contract'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Churn Rate %',
        data: churnRates,
        backgroundColor: [gradM2M, grad1Y, grad2Y],
        borderRadius: 8,
        barThickness: 24,
        maxBarThickness: 32
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          ...getTooltipConfig(colors),
          callbacks: {
            label: (context) => `Churn Rate: ${context.parsed.x}%`
          }
        }
      },
      scales: {
        x: {
          grid: { color: colors.gridColor },
          border: { dash: [5, 5] },
          ticks: { 
            color: colors.textSecondary, 
            font: { family: 'Plus Jakarta Sans', size: 11 },
            callback: (val) => `${val}%`
          },
          max: 100
        },
        y: {
          grid: { display: false },
          ticks: { color: colors.textSecondary, font: { family: 'Plus Jakarta Sans', size: 11 } }
        }
      }
    }
  });
}

// 3. Service Tickets & Churn Correlation (Bar Chart showing Churn Rate % per ticket count)
function buildSupportChart(ctx, data, colors) {
  destroyChart('support');
  
  // Group support tickets up to 6+
  const maxTicket = 6;
  const groups = Array.from({ length: maxTicket + 1 }, (_, index) => ({
    label: index === maxTicket ? `${index}+` : `${index}`,
    total: 0,
    churned: 0
  }));
  
  data.forEach(item => {
    let ticket = item.supportTickets || 0;
    if (ticket > maxTicket) ticket = maxTicket;
    
    groups[ticket].total++;
    if (item.churn === "Yes") {
      groups[ticket].churned++;
    }
  });
  
  const labels = groups.map(g => g.label);
  const churnRates = groups.map(g => {
    return g.total > 0 ? Number(((g.churned / g.total) * 100).toFixed(1)) : 0;
  });
  
  const grad = ctx.createLinearGradient(0, 0, 0, 300);
  grad.addColorStop(0, colors.danger); // danger
  grad.addColorStop(1, hexToRgba(colors.primary, 0.45)); // brand accent
  
  chartInstances['support'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Churn Rate %',
        data: churnRates,
        backgroundColor: grad,
        borderRadius: 6,
        barPercentage: 0.6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          ...getTooltipConfig(colors),
          callbacks: {
            label: (context) => `Churn Rate: ${context.parsed.y}%`
          }
        }
      },
      scales: {
        x: {
          title: { display: true, text: 'Number of Support Tickets / Inquiries', color: colors.textSecondary, font: { family: 'Plus Jakarta Sans', size: 11, weight: 'bold' } },
          grid: { display: false },
          ticks: { color: colors.textSecondary }
        },
        y: {
          grid: { color: colors.gridColor },
          border: { dash: [5, 5] },
          ticks: { 
            color: colors.textSecondary,
            callback: (val) => `${val}%`
          },
          max: 100
        }
      }
    }
  });
}

// 4. Charges & Value Analysis (Scatter Plot or grouped bar chart of Churn Rate by monthly charge buckets)
function buildChargesChart(ctx, data, colors) {
  destroyChart('charges');
  
  // Dynamic ranges based on dataset charges
  const charges = data.map(d => d.monthlyCharges);
  const minCharge = Math.min(...charges);
  const maxCharge = Math.max(...charges);
  const step = (maxCharge - minCharge) / 5;
  
  const ranges = [];
  for (let i = 0; i < 5; i++) {
    const start = Math.floor(minCharge + i * step);
    const end = Math.floor(minCharge + (i + 1) * step);
    ranges.push({
      label: `$${start}-${end}`,
      min: start,
      max: end,
      total: 0,
      churned: 0
    });
  }
  
  data.forEach(item => {
    const charge = item.monthlyCharges;
    for (const r of ranges) {
      if (charge >= r.min && charge <= r.max) {
        r.total++;
        if (item.churn === "Yes") r.churned++;
        break;
      }
    }
  });
  
  const labels = ranges.map(r => r.label);
  const activeRates = ranges.map(r => r.total - r.churned);
  const churnedRates = ranges.map(r => r.churned);
  
  chartInstances['charges'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Active Accounts',
          data: activeRates,
          backgroundColor: colors.secondary,
          borderRadius: 4
        },
        {
          label: 'Churned Accounts',
          data: churnedRates,
          backgroundColor: colors.danger,
          borderRadius: 4
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: getTooltipConfig(colors)
      },
      scales: {
        x: {
          title: { display: true, text: 'Monthly Spend Ranges', color: colors.textSecondary, font: { family: 'Plus Jakarta Sans', size: 11, weight: 'bold' } },
          grid: { display: false },
          ticks: { color: colors.textSecondary }
        },
        y: {
          stacked: true,
          grid: { color: colors.gridColor },
          border: { dash: [5, 5] },
          ticks: { color: colors.textSecondary }
        }
      }
    }
  });
}

// Build and render cohort retention table heatmap
export function renderCohortHeatmap(data, tableBodyEl) {
  // Clear table first
  tableBodyEl.innerHTML = "";
  
  // Generate mock cohorts representing tenure cohorts
  // Let's create cohorts: Jan 2025, Apr 2025, Jul 2025, Oct 2025, Jan 2026
  const cohorts = [
    { name: "Jan 2025", size: 120, retention: [100, 94, 88, 79, 72, 68, 59] },
    { name: "Apr 2025", size: 145, retention: [100, 92, 85, 75, 68, 64, null] },
    { name: "Jul 2025", size: 160, retention: [100, 89, 81, 71, 62, null, null] },
    { name: "Oct 2025", size: 185, retention: [100, 87, 78, 68, null, null, null] },
    { name: "Jan 2026", size: 210, retention: [100, 85, 74, null, null, null, null] }
  ];
  
  // Real datasets can skew retention values slightly to reflect sector churn rates
  const totalChurn = data.filter(d => d.churn === "Yes").length;
  const churnFactor = totalChurn / data.length; // e.g. 0.20
  
  // Adjust retention based on actual churn rate of selected dataset
  cohorts.forEach(c => {
    for (let i = 1; i < c.retention.length; i++) {
      if (c.retention[i] !== null) {
        // Skew retention to tie to actual churn rate of current dataset
        // If churn is high, decrease retention faster
        const baselineDrop = (100 - c.retention[i]);
        const adjustedDrop = baselineDrop * (churnFactor / 0.18); // normalized around 18% churn
        c.retention[i] = Math.max(15, Math.min(100, Math.round(100 - adjustedDrop)));
      }
    }
  });
  
  cohorts.forEach(c => {
    const tr = document.createElement("tr");
    
    // Cohort name
    const tdName = document.createElement("td");
    tdName.textContent = c.name;
    tr.appendChild(tdName);
    
    // Cohort size
    const tdSize = document.createElement("td");
    tdSize.textContent = c.size;
    tr.appendChild(tdSize);
    
    // Monthly columns
    c.retention.forEach(pct => {
      const td = document.createElement("td");
      if (pct === null) {
        td.textContent = "-";
        td.style.backgroundColor = "transparent";
        td.style.color = "var(--text-muted)";
      } else {
        td.textContent = `${pct}%`;
        td.classList.add("heatmap-cell");
        
        // Calculate heatmap cell background colors based on percentage
        // Green/cyan for high retention, shifting to red/orange for low retention
        // We'll use HSL mapping: HSL 200 (Active blue) to HSL 350 (Danger red)
        // Let's map 100% -> Blue-Green (hue 160), 50% -> Orange (hue 30), 20% -> Red (hue 0)
        let hue, saturation, lightness;
        if (pct >= 80) {
          hue = 160 - ((100 - pct) * 2.5); // 160 -> 110
          saturation = 65;
          lightness = 75;
        } else if (pct >= 50) {
          hue = 110 - ((80 - pct) * 2.33); // 110 -> 40
          saturation = 70;
          lightness = 72;
        } else {
          hue = 40 - ((50 - pct) * 1.33); // 40 -> 0
          saturation = 80;
          lightness = 68;
        }
        
        td.style.backgroundColor = `hsl(${hue}, ${saturation}%, ${lightness}%)`;
      }
      tr.appendChild(td);
    });
    
    tableBodyEl.appendChild(tr);
  });
}

// Master build function to re-draw all charts
export function initAllCharts(data) {
  const colors = getThemeColors();
  
  const ctxTenure = document.getElementById('chart-tenure-churn');
  const ctxContract = document.getElementById('chart-contract-churn');
  const ctxSupport = document.getElementById('chart-support-churn');
  const ctxCharges = document.getElementById('chart-charges-churn');
  
  if (ctxTenure) buildTenureChart(ctxTenure, data, colors);
  if (ctxContract) buildContractChart(ctxContract, data, colors);
  if (ctxSupport) buildSupportChart(ctxSupport, data, colors);
  if (ctxCharges) buildChargesChart(ctxCharges, data, colors);
  
  const cohortBody = document.getElementById('cohort-heatmap-body');
  if (cohortBody) renderCohortHeatmap(data, cohortBody);
}

// Redraw charts on theme change (re-uses current dataset)
export function handleThemeChange(data) {
  initAllCharts(data);
}
