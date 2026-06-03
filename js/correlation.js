// Churn Correlation Engine
// Calculates Pearson correlation coefficients between numeric variables and Churn Status

// Pearson correlation helper
function getPearsonCorrelation(x, y) {
  const n = x.length;
  if (n === 0) return 0;
  
  const sumX = x.reduce((a, b) => a + b, 0);
  const sumY = y.reduce((a, b) => a + b, 0);
  
  const meanX = sumX / n;
  const meanY = sumY / n;
  
  let num = 0;
  let denX = 0;
  let denY = 0;
  
  for (let i = 0; i < n; i++) {
    const diffX = x[i] - meanX;
    const diffY = y[i] - meanY;
    
    num += diffX * diffY;
    denX += diffX * diffX;
    denY += diffY * diffY;
  }
  
  if (denX === 0 || denY === 0) return 0;
  return num / Math.sqrt(denX * denY);
}

// Map numeric fields based on sector
function getSectorFeatures(sector) {
  if (sector === 'saas') {
    return [
      { key: 'supportTickets', name: 'Support Inquiries', desc: 'Active complaints submitting frequency' },
      { key: 'monthlyCharges', name: 'Monthly Fees', desc: 'Monthly subscription pricing rates' },
      { key: 'tenure', name: 'Customer Tenure', desc: 'Total relationship months active' },
      { key: 'activeDays', name: 'Platform Activity', desc: 'Active usage days per month' }
    ];
  } else if (sector === 'telecom') {
    return [
      { key: 'supportTickets', name: 'Support Calls', desc: 'Billing or network inquiries' },
      { key: 'monthlyCharges', name: 'Monthly Bill', desc: 'Monthly plan and device charges' },
      { key: 'tenure', name: 'Account Age', desc: 'Line active duration' },
      { key: 'dataUsageGB', name: 'Data Consumed (GB)', desc: 'Monthly GB usage volume' }
    ];
  } else if (sector === 'banking') {
    return [
      { key: 'supportTickets', name: 'Complaints Logged', desc: 'Formal service feedback records' },
      { key: 'monthlyCharges', name: 'Account Service Fees', desc: 'Monthly account maintenance fees' },
      { key: 'tenure', name: 'Membership Months', desc: 'Total customer relationship age' },
      { key: 'balance', name: 'Deposited Balance', desc: 'Average balance assets' }
    ];
  } else {
    // Custom uploaded mapping fallbacks
    return [
      { key: 'supportTickets', name: 'Support Tickets', desc: 'Customer support request counts' },
      { key: 'monthlyCharges', name: 'Monthly Charges', desc: 'Monthly subscription fees' },
      { key: 'tenure', name: 'Tenure', desc: 'Account lifetime length' }
    ];
  }
}

// Compute Pearson correlations and populate HTML cells
export function calculateAndRenderCorrelation(data, sector, containerEl) {
  if (!containerEl) return;
  containerEl.innerHTML = '';
  
  if (data.length === 0) {
    containerEl.innerHTML = '<span class="text-muted text-small" style="grid-column: span 4; text-align: center; padding: 12px 0;">No active dataset records.</span>';
    return;
  }
  
  const features = getSectorFeatures(sector);
  
  // Map Churn status to numerical binary array (Yes = 1, No = 0)
  const churnY = data.map(item => item.churn === 'Yes' ? 1 : 0);
  
  features.forEach(feat => {
    const x = data.map(item => parseFloat(item[feat.key]) || 0);
    const coef = getPearsonCorrelation(x, churnY);
    
    // Determine label and category coloring
    let categoryClass = 'correlation-neutral';
    let labelText = 'Weak Connection';
    
    if (coef >= 0.4) {
      categoryClass = 'correlation-positive';
      labelText = 'Strong Churn Trigger';
    } else if (coef >= 0.15) {
      categoryClass = 'correlation-positive';
      labelText = 'Moderate Churn Trigger';
    } else if (coef <= -0.4) {
      categoryClass = 'correlation-negative';
      labelText = 'Strong Retention Driver';
    } else if (coef <= -0.15) {
      categoryClass = 'correlation-negative';
      labelText = 'Moderate Retention Driver';
    }
    
    const sign = coef >= 0 ? '+' : '';
    const formattedCoef = sign + coef.toFixed(2);
    
    const cell = document.createElement('div');
    cell.className = `correlation-cell ${categoryClass}`;
    cell.innerHTML = `
      <div>
        <span class="correlation-cell-title">${feat.name}</span>
        <p class="text-muted" style="font-size: 0.65rem; margin-top: 2px; line-height: 1.2;">${feat.desc}</p>
      </div>
      <div class="correlation-cell-value-group">
        <span class="correlation-cell-coef">${formattedCoef}</span>
        <span class="correlation-cell-label">${labelText}</span>
      </div>
    `;
    
    containerEl.appendChild(cell);
  });
}
