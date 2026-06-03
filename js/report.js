// Client-Side Executive PDF Report Compiler
// Captures dynamic dashboard metrics, canvas visual charts, and exports them as a print-friendly document

export function exportExecutiveReport(state, kpiValues) {
  // Capture chart canvases as base64 image strings
  const chartImages = {};
  
  const ids = ['chart-tenure-churn', 'chart-contract-churn', 'chart-support-churn', 'chart-charges-churn'];
  ids.forEach(id => {
    const canvas = document.getElementById(id);
    if (canvas) {
      try {
        chartImages[id] = canvas.toDataURL('image/png');
      } catch (err) {
        console.warn(`Could not capture chart data URL for ${id}:`, err);
        chartImages[id] = null;
      }
    }
  });
  
  // Compile automated insights
  const insightsListEl = document.getElementById('insights-cards-container');
  let insightsHTML = '';
  if (insightsListEl && insightsListEl.children.length > 0) {
    const cards = insightsListEl.querySelectorAll('.insight-card');
    cards.forEach(card => {
      const title = card.querySelector('h4').textContent;
      const impact = card.querySelector('.insight-impact-pill').textContent;
      const desc = card.querySelector('.text-muted').textContent;
      const stats = Array.from(card.querySelectorAll('.insight-sub-metric')).map(m => {
        const lbl = m.querySelector('span').textContent;
        const val = m.querySelector('p').textContent;
        return `<b>${lbl}:</b> ${val}`;
      }).join(' | ');
      const strategy = card.querySelector('p:last-of-type').textContent;
      
      insightsHTML += `
        <div class="report-insight-card">
          <div class="report-insight-header">
            <h3>${title}</h3>
            <span class="report-badge">${impact}</span>
          </div>
          <p class="report-desc">${desc}</p>
          <div class="report-stats-strip">${stats}</div>
          <div class="report-strategy-box">
            <b>Intervention Plan:</b> ${strategy}
          </div>
        </div>
      `;
    });
  } else {
    insightsHTML = '<p>No critical retention risks flagged for the active dataset.</p>';
  }
  
  // Open print preview window
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert("Pop-up blocker prevented generating the report. Please allow popups for this site.");
    return;
  }
  
  // Format current date
  const now = new Date();
  const dateString = now.toLocaleDateString(undefined, { 
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
  }) + ' - ' + now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  
  // Sector display
  const sectorNames = { saas: 'SaaS Platform', telecom: 'Telecom Network', banking: 'Banking & Retail Accounts', custom: 'Custom Mapped Import' };
  const activeSectorName = sectorNames[state.activeSector] || 'Active Database';
  
  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>ChurnInsight - Executive Retention Report</title>
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@600;700&display=swap');
        
        body {
          font-family: 'Plus Jakarta Sans', sans-serif;
          color: #0f172a;
          line-height: 1.5;
          margin: 0;
          padding: 40px;
          background-color: #ffffff;
        }
        
        header {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          border-bottom: 2px solid #e2e8f0;
          padding-bottom: 20px;
          margin-bottom: 30px;
        }
        
        .title-group h1 {
          font-family: 'Space Grotesk', sans-serif;
          font-size: 2.2rem;
          font-weight: 700;
          margin: 0;
          letter-spacing: -1px;
          color: #dc2626;
        }
        
        .title-group h1 span {
          color: #0f172a;
        }
        
        .title-group p {
          font-size: 0.95rem;
          color: #475569;
          margin: 5px 0 0 0;
          font-weight: 500;
        }
        
        .meta-group {
          text-align: right;
          font-size: 0.85rem;
          color: #64748b;
        }
        
        .meta-group p {
          margin: 2px 0;
        }
        
        .kpi-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 15px;
          margin-bottom: 30px;
        }
        
        .kpi-card {
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 16px;
          background-color: #f8fafc;
          border-left: 4px solid #dc2626;
        }
        
        .kpi-label {
          font-size: 0.75rem;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: #64748b;
          font-weight: 700;
          margin: 0 0 4px 0;
        }
        
        .kpi-value {
          font-family: 'Space Grotesk', sans-serif;
          font-size: 1.6rem;
          font-weight: 700;
          margin: 0;
          color: #0f172a;
        }
        
        .section-title {
          font-family: 'Space Grotesk', sans-serif;
          font-size: 1.4rem;
          font-weight: 700;
          border-bottom: 1px solid #e2e8f0;
          padding-bottom: 6px;
          margin-top: 40px;
          margin-bottom: 20px;
          color: #0f172a;
          page-break-after: avoid;
        }
        
        .charts-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 20px;
          margin-bottom: 30px;
          page-break-inside: avoid;
        }
        
        .chart-card {
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 16px;
          text-align: center;
          background-color: #ffffff;
          page-break-inside: avoid;
        }
        
        .chart-card h4 {
          font-size: 0.95rem;
          margin: 0 0 12px 0;
          color: #334155;
          text-align: left;
          font-family: 'Space Grotesk', sans-serif;
        }
        
        .chart-img {
          max-width: 100%;
          height: auto;
          max-height: 220px;
        }
        
        .report-insight-card {
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 20px;
          margin-bottom: 16px;
          background-color: #ffffff;
          page-break-inside: avoid;
        }
        
        .report-insight-header {
          display: flex;
          justify-content: space-between;
          align-items: start;
        }
        
        .report-insight-header h3 {
          font-size: 1.05rem;
          margin: 0;
          color: #0f172a;
          font-family: 'Space Grotesk', sans-serif;
        }
        
        .report-badge {
          background-color: rgba(220, 38, 38, 0.08);
          color: #dc2626;
          font-size: 0.8rem;
          font-weight: 700;
          padding: 4px 8px;
          border-radius: 6px;
        }
        
        .report-desc {
          font-size: 0.85rem;
          color: #475569;
          margin: 10px 0;
        }
        
        .report-stats-strip {
          font-size: 0.8rem;
          background-color: #f8fafc;
          padding: 8px 12px;
          border-radius: 6px;
          color: #475569;
          margin-bottom: 12px;
        }
        
        .report-strategy-box {
          border-left: 3px solid #dc2626;
          background-color: rgba(220, 38, 38, 0.02);
          padding: 8px 12px;
          font-size: 0.85rem;
          border-radius: 0 6px 6px 0;
        }
        
        footer {
          margin-top: 60px;
          border-top: 1px solid #e2e8f0;
          padding-top: 16px;
          text-align: center;
          font-size: 0.75rem;
          color: #94a3b8;
        }
        
        @media print {
          body {
            padding: 20px;
          }
          .kpi-card {
            background-color: #f8fafc !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .report-badge {
            background-color: #fee2e2 !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .report-stats-strip {
            background-color: #f1f5f9 !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        }
      </style>
    </head>
    <body>
      <header>
        <div class="title-group">
          <h1>Churn<span>Insight</span></h1>
          <p>Executive Customer Retention & Risk Analysis Report</p>
        </div>
        <div class="meta-group">
          <p><b>Sector Scope:</b> ${activeSectorName}</p>
          <p><b>Compiled:</b> ${dateString}</p>
          <p><b>Total Audience Size:</b> ${state.customerData.length} Accounts</p>
        </div>
      </header>
      
      <div class="kpi-grid">
        <div class="kpi-card">
          <p class="kpi-label">Active Customers</p>
          <h3 class="kpi-value">${kpiValues.active}</h3>
        </div>
        <div class="kpi-card">
          <p class="kpi-label">Churn Rate</p>
          <h3 class="kpi-value">${kpiValues.churnRate}</h3>
        </div>
        <div class="kpi-card">
          <p class="kpi-label">At-Risk Revenue (MRR)</p>
          <h3 class="kpi-value">${kpiValues.mrrLeakage}</h3>
        </div>
        <div class="kpi-card">
          <p class="kpi-label">Average Tenure</p>
          <h3 class="kpi-value">${kpiValues.avgTenure}</h3>
        </div>
      </div>
      
      <div class="section-title">Cohort Retention & Churn Distributions</div>
      <div class="charts-grid">
        <div class="chart-card">
          <h4>Tenure Retention Curve</h4>
          ${chartImages['chart-tenure-churn'] ? `<img src="${chartImages['chart-tenure-churn']}" class="chart-img" alt="Tenure Churn">` : '<p class="text-muted">Chart unavailable</p>'}
        </div>
        <div class="chart-card">
          <h4>Contract Agreement Vulnerability</h4>
          ${chartImages['chart-contract-churn'] ? `<img src="${chartImages['chart-contract-churn']}" class="chart-img" alt="Contract Vulnerability">` : '<p class="text-muted">Chart unavailable</p>'}
        </div>
        <div class="chart-card">
          <h4>Customer Service Ticket Correlation</h4>
          ${chartImages['chart-support-churn'] ? `<img src="${chartImages['chart-support-churn']}" class="chart-img" alt="Support Correlation">` : '<p class="text-muted">Chart unavailable</p>'}
        </div>
        <div class="chart-card">
          <h4>Monthly Charge Distributions</h4>
          ${chartImages['chart-charges-churn'] ? `<img src="${chartImages['chart-charges-churn']}" class="chart-img" alt="Charges Distribution">` : '<p class="text-muted">Chart unavailable</p>'}
        </div>
      </div>
      
      <div style="page-break-before: always;"></div>
      
      <div class="section-title">Automated Retention Interventions</div>
      ${insightsHTML}
      
      <footer>
        <p>ChurnInsight © 2026. This is a secure local report containing proprietary client statistics. Keep details confidential.</p>
      </footer>
      
      <script>
        window.onload = function() {
          setTimeout(function() {
            window.print();
          }, 300);
        };
      </script>
    </body>
    </html>
  `);
  
  printWindow.document.close();
}
