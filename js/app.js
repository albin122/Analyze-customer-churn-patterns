// Main entry point and coordinator module for ChurnInsight
// Manages application state, navigation, filtering, uploader, persistence, batch operations, and report compiling

import { 
  generateSaaSData, 
  generateTelecomData, 
  generateBankingData, 
  parseCSVContent, 
  mapCSVToSchema 
} from './data.js';

import { 
  initAllCharts, 
  handleThemeChange 
} from './charts.js';

import { 
  calculateSimulatedRisk, 
  updateGauge, 
  runWhatIfEngine, 
  getEngagementLevel, 
  adaptSimulatorLabels, 
  initSimulatorAutocomplete 
} from './simulator.js';

import { 
  generateRetentionInsights, 
  renderInsightsList 
} from './insights.js';

import { calculateAndRenderCorrelation } from './correlation.js';
import { exportExecutiveReport } from './report.js';

// Application State
const state = {
  activeSector: 'saas', // 'saas', 'telecom', 'banking', 'custom'
  customerData: [],
  filteredData: [],
  customDataset: null,
  
  // Directory Pagination
  pagination: {
    currentPage: 1,
    pageSize: 25,
    totalPages: 1
  },
  
  // Custom CSV upload headers
  pendingCSV: null,

  // Advanced Operations State
  selectedCustomerIds: new Set(),
  savedCohorts: [] // array of { id, name, sector, filters: { contract, risk, churn, search } }
};

// Document Elements
const DOM = {
  body: document.body,
  navLinks: document.querySelectorAll('.sidebar-menu .menu-item'),
  viewPanels: document.querySelectorAll('.view-panel'),
  viewTitle: document.getElementById('view-title'),
  viewSubtitle: document.getElementById('view-subtitle'),
  
  // Theme Toggle
  themeToggle: document.getElementById('theme-toggle-btn'),
  
  // Sector Selector
  datasetSelect: document.getElementById('dataset-select'),
  activeDatasetName: document.getElementById('active-dataset-name'),
  activeDatasetCount: document.getElementById('active-dataset-count'),
  customOption: document.getElementById('custom-option'),
  
  // CSV Uploader
  uploadTriggerBtn: document.getElementById('upload-trigger-btn'),
  csvFileInput: document.getElementById('csv-file-input'),
  
  // KPI Elements
  kpiActive: document.getElementById('kpi-active-customers'),
  kpiChurnRate: document.getElementById('kpi-churn-rate'),
  kpiMRR: document.getElementById('kpi-mrr-leakage'),
  kpiTenure: document.getElementById('kpi-avg-tenure'),
  
  // Directory Filters
  searchInput: document.getElementById('search-input'),
  filterRisk: document.getElementById('filter-risk'),
  filterChurn: document.getElementById('filter-churn'),
  filterContract: document.getElementById('filter-contract'),
  clearFiltersBtn: document.getElementById('clear-filters-btn'),
  filteredCountText: document.getElementById('filtered-count-text'),
  
  // Directory Table
  directoryTableBody: document.getElementById('directory-table-body'),
  pageSizeSelect: document.getElementById('page-size-select'),
  btnPageFirst: document.getElementById('btn-page-first'),
  btnPagePrev: document.getElementById('btn-page-prev'),
  btnPageNext: document.getElementById('btn-page-next'),
  btnPageLast: document.getElementById('btn-page-last'),
  paginationInfoText: document.getElementById('pagination-info-text'),
  
  // Mobile UI
  mobileSidebarToggle: document.getElementById('mobile-sidebar-toggle-btn'),
  sidebar: document.querySelector('.sidebar'),
  
  // Customer Profile Modal
  customerModal: document.getElementById('customer-modal'),
  customerModalClose: document.getElementById('modal-customer-close-btn'),
  customerModalCancel: document.getElementById('modal-customer-cancel-btn'),
  customerModalSimulate: document.getElementById('modal-customer-simulate-btn'),
  modalName: document.getElementById('modal-customer-name'),
  modalId: document.getElementById('modal-customer-id'),
  modalRiskBadge: document.getElementById('modal-customer-risk-badge'),
  modalChurnBadge: document.getElementById('modal-customer-churn-badge'),
  modalTenure: document.getElementById('modal-customer-tenure'),
  modalContract: document.getElementById('modal-customer-contract'),
  modalCharges: document.getElementById('modal-customer-charges'),
  modalTotalCharges: document.getElementById('modal-customer-total-charges'),
  modalExtraBox: document.getElementById('modal-customer-extra-box'),
  modalTimeline: document.getElementById('modal-customer-timeline'),
  
  // CSV Mapper Modal
  mapperModal: document.getElementById('mapper-modal'),
  mapperForm: document.getElementById('mapper-form'),
  mapperModalClose: document.getElementById('modal-mapper-close-btn'),
  mapperModalCancel: document.getElementById('modal-mapper-cancel-btn'),
  mapperModalSubmit: document.getElementById('modal-mapper-submit-btn'),
  
  // Insights Panel
  insightsCardsContainer: document.getElementById('insights-cards-container'),
  insightsRevenueProtected: document.getElementById('insights-revenue-protected'),
  insightsTargetCustomers: document.getElementById('insights-target-customers'),

  // PDF Report Button
  exportReportBtn: document.getElementById('export-report-btn'),

  // Saved Cohorts Sidebar wrapper
  savedCohortsList: document.getElementById('saved-cohorts-list'),
  saveCurrentCohortBtn: document.getElementById('save-current-cohort-btn'),

  // Batch Action Console
  batchActionConsole: document.getElementById('batch-action-console'),
  batchSelectedCount: document.getElementById('batch-selected-count'),
  batchConsoleCloseBtn: document.getElementById('batch-console-close-btn'),
  batchActionContract: document.getElementById('batch-action-contract'),
  batchActionDiscount: document.getElementById('batch-action-discount'),
  batchActionTickets: document.getElementById('batch-action-tickets')
};

// -------------------------------------------------------------
// LOCAL STATE PERSISTENCE (LocalStorage)
// -------------------------------------------------------------
function saveStateToCache() {
  try {
    localStorage.setItem('churninsight_active_sector', state.activeSector);
    localStorage.setItem('churninsight_saved_cohorts', JSON.stringify(state.savedCohorts));
    
    if (state.customDataset) {
      localStorage.setItem('churninsight_custom_dataset', JSON.stringify(state.customDataset));
    }
  } catch (err) {
    console.warn("Could not save application state to cache:", err);
  }
}

function loadStateFromCache() {
  try {
    const cachedSector = localStorage.getItem('churninsight_active_sector');
    const cachedCohorts = localStorage.getItem('churninsight_saved_cohorts');
    const cachedCustom = localStorage.getItem('churninsight_custom_dataset');
    
    if (cachedCohorts) {
      state.savedCohorts = JSON.parse(cachedCohorts);
    }
    
    if (cachedCustom) {
      state.customDataset = JSON.parse(cachedCustom);
      DOM.customOption.removeAttribute('disabled');
    }
    
    if (cachedSector) {
      return cachedSector;
    }
  } catch (err) {
    console.warn("Could not read application state from cache:", err);
  }
  return 'saas'; // default fallback
}

// -------------------------------------------------------------
// VIEW NAVIGATION
// -------------------------------------------------------------
function navigateToView(viewId) {
  DOM.navLinks.forEach(link => {
    if (link.getAttribute('href') === `#${viewId}`) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });
  
  DOM.viewPanels.forEach(panel => {
    if (panel.getAttribute('id') === `panel-${viewId}`) {
      panel.classList.add('active');
    } else {
      panel.classList.remove('active');
    }
  });
  
  if (viewId === 'dashboard') {
    DOM.viewTitle.textContent = 'Executive Dashboard';
    DOM.viewSubtitle.textContent = 'High-level churn patterns and operations health.';
    initAllCharts(state.customerData);
    calculateAndRenderCorrelation(state.customerData, state.activeSector, document.getElementById('correlation-matrix'));
  } else if (viewId === 'directory') {
    DOM.viewTitle.textContent = 'Customer Directory';
    DOM.viewSubtitle.textContent = 'Granular profiles and database management.';
    renderDirectoryTable();
  } else if (viewId === 'simulator') {
    DOM.viewTitle.textContent = 'Risk Prediction Simulator';
    DOM.viewSubtitle.textContent = 'Run What-If scenarios and simulate retention optimizations.';
    triggerSimulatorDefault();
  } else if (viewId === 'insights') {
    DOM.viewTitle.textContent = 'Retention Insights';
    DOM.viewSubtitle.textContent = 'Targeted strategies to safeguard high-risk cohorts.';
    renderInsights();
  }
  
  const panelContainer = document.querySelector('.view-panel-container');
  if (panelContainer) panelContainer.scrollTop = 0;
  DOM.sidebar.classList.remove('active');
}

// -------------------------------------------------------------
// DATASET GENERATORS & SWITCHER
// -------------------------------------------------------------
function loadSectorDataset(sectorName) {
  state.activeSector = sectorName;
  
  let rawData = [];
  let badgeName = '';
  
  if (sectorName === 'saas') {
    rawData = generateSaaSData(500);
    badgeName = 'SaaS Portal';
    DOM.datasetSelect.value = 'saas';
  } else if (sectorName === 'telecom') {
    rawData = generateTelecomData(500);
    badgeName = 'Telecom Network';
    DOM.datasetSelect.value = 'telecom';
  } else if (sectorName === 'banking') {
    rawData = generateBankingData(500);
    badgeName = 'Banking Accounts';
    DOM.datasetSelect.value = 'banking';
  } else if (sectorName === 'custom' && state.customDataset) {
    rawData = state.customDataset;
    badgeName = 'Custom Import';
    DOM.datasetSelect.value = 'custom';
  } else {
    loadSectorDataset('saas');
    return;
  }
  
  state.customerData = rawData;
  state.filteredData = [...rawData];
  
  // Clear select checkboxes
  clearSelection();
  
  // Reset directory filters
  resetFiltersSilently();
  
  // Update header badges
  DOM.activeDatasetName.textContent = badgeName;
  DOM.activeDatasetCount.textContent = `(${rawData.length} Records)`;
  
  // Recalculate Dashboard KPIs
  calculateDashboardKPIs();
  
  // Redraw charts
  initAllCharts(rawData);
  
  // Redraw Pearson correlation matrix
  calculateAndRenderCorrelation(rawData, sectorName, document.getElementById('correlation-matrix'));
  
  // Setup Autocomplete database
  initSimulatorAutocomplete(rawData, sectorName);
  adaptSimulatorLabels(sectorName);
  
  // Render cohorts sidebar
  renderSavedCohortsList();
  
  // Save current sector state
  saveStateToCache();
}

// -------------------------------------------------------------
// DASHBOARD KPI CALCULATIONS
// -------------------------------------------------------------
function calculateDashboardKPIs() {
  const activeCustomers = state.customerData.filter(c => c.churn === 'No');
  const churnedCustomers = state.customerData.filter(c => c.churn === 'Yes');
  
  const activeCount = activeCustomers.length;
  const totalCount = state.customerData.length;
  const churnRate = totalCount > 0 ? ((churnedCustomers.length / totalCount) * 100).toFixed(1) : '0.0';
  
  const atRiskMRR = activeCustomers
    .filter(c => c.riskScore >= 60)
    .reduce((sum, c) => sum + c.monthlyCharges, 0);
  
  const avgTenure = activeCustomers.length > 0
    ? (activeCustomers.reduce((sum, c) => sum + c.tenure, 0) / activeCustomers.length).toFixed(1)
    : '0.0';
    
  animateValue(DOM.kpiActive, activeCount);
  animateValue(DOM.kpiChurnRate, parseFloat(churnRate), '%');
  animateValue(DOM.kpiMRR, Math.round(atRiskMRR), '$');
  animateValue(DOM.kpiTenure, parseFloat(avgTenure), ' mo');
}

function animateValue(obj, endValue, suffix = '') {
  if (!obj) return;
  
  let startTimestamp = null;
  const duration = 800; // ms
  const isCurrency = suffix === '$';
  
  const isFloat = String(endValue).includes('.');
  const endVal = parseFloat(endValue);
  
  const step = (timestamp) => {
    if (!startTimestamp) startTimestamp = timestamp;
    const progress = Math.min((timestamp - startTimestamp) / duration, 1);
    
    const easedProgress = 1 - Math.pow(1 - progress, 3);
    const current = easedProgress * endVal;
    
    if (isFloat) {
      obj.textContent = current.toFixed(1) + (isCurrency ? '' : suffix);
    } else {
      obj.textContent = (isCurrency ? '$' : '') + Math.floor(current).toLocaleString() + (isCurrency ? '' : suffix);
    }
    
    if (progress < 1) {
      window.requestAnimationFrame(step);
    } else {
      if (isFloat) {
        obj.textContent = endVal.toFixed(1) + (isCurrency ? '' : suffix);
      } else {
        obj.textContent = (isCurrency ? '$' : '') + Math.floor(endVal).toLocaleString() + (isCurrency ? '' : suffix);
      }
    }
  };
  
  window.requestAnimationFrame(step);
}

// -------------------------------------------------------------
// DEBOUNCED ENGINE FOR FILTERING
// -------------------------------------------------------------
function debounce(func, wait) {
  let timeout;
  return function(...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  };
}

function resetFiltersSilently() {
  DOM.searchInput.value = '';
  DOM.filterRisk.value = 'all';
  DOM.filterChurn.value = 'all';
  DOM.filterContract.value = 'all';
  DOM.clearFiltersBtn.style.display = 'none';
  DOM.saveCurrentCohortBtn.style.display = 'none';
  
  state.pagination.currentPage = 1;
}

function handleFiltersChange() {
  const query = DOM.searchInput.value.toLowerCase().trim();
  const riskVal = DOM.filterRisk.value;
  const churnVal = DOM.filterChurn.value;
  const contractVal = DOM.filterContract.value;
  
  const hasActiveFilters = query || riskVal !== 'all' || churnVal !== 'all' || contractVal !== 'all';
  DOM.clearFiltersBtn.style.display = hasActiveFilters ? 'inline-flex' : 'none';
  DOM.saveCurrentCohortBtn.style.display = hasActiveFilters ? 'inline-flex' : 'none';
  
  state.filteredData = state.customerData.filter(item => {
    const matchesSearch = !query || 
      item.name.toLowerCase().includes(query) || 
      item.customerId.toLowerCase().includes(query);
      
    let matchesRisk = true;
    if (riskVal === 'high') matchesRisk = item.riskScore >= 60;
    else if (riskVal === 'medium') matchesRisk = item.riskScore >= 30 && item.riskScore < 60;
    else if (riskVal === 'low') matchesRisk = item.riskScore < 30;
    
    const matchesChurn = churnVal === 'all' || item.churn.toLowerCase() === churnVal;
    const matchesContract = contractVal === 'all' || item.contract === contractVal;
    
    return matchesSearch && matchesRisk && matchesChurn && matchesContract;
  });
  
  state.pagination.currentPage = 1;
  renderDirectoryTable();
}

// Create debounced filters handler for fluid UX search inputs
const handleFiltersChangeDebounced = debounce(handleFiltersChange, 150);

// -------------------------------------------------------------
// HIGH-PERFORMANCE CUSTOMER TABLE RENDERING
// -------------------------------------------------------------
function renderDirectoryTable() {
  const tableBody = DOM.directoryTableBody;
  if (!tableBody) return;
  
  tableBody.innerHTML = '';
  
  DOM.filteredCountText.textContent = `Showing ${state.filteredData.length} of ${state.customerData.length} customers`;
  
  if (state.filteredData.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="11" class="text-center" style="padding: 48px; color: var(--text-muted);">
          <i data-lucide="users-2" style="width: 32px; height: 32px; margin-bottom: 8px;"></i>
          <p>No matching customer records found in active database.</p>
        </td>
      </tr>
    `;
    updatePaginationControls();
    lucide.createIcons();
    return;
  }
  
  const size = state.pagination.pageSize;
  const page = state.pagination.currentPage;
  const startIdx = (page - 1) * size;
  const endIdx = Math.min(startIdx + size, state.filteredData.length);
  
  state.pagination.totalPages = Math.ceil(state.filteredData.length / size);
  
  const pageItems = state.filteredData.slice(startIdx, endIdx);
  
  // Use DocumentFragment for fast render speeds (optimizes DOM additions)
  const fragment = document.createDocumentFragment();
  
  pageItems.forEach(item => {
    const tr = document.createElement('tr');
    
    const isSelected = state.selectedCustomerIds.has(item.customerId);
    if (isSelected) {
      tr.classList.add('row-selected');
    }
    
    let riskBadgeClass = 'badge-success';
    if (item.riskScore >= 60) riskBadgeClass = 'badge-danger';
    else if (item.riskScore >= 30) riskBadgeClass = 'badge-warning';
    
    let sectorDetails = item.segment || item.deviceBrand || item.cardType || 'Direct';
    
    tr.innerHTML = `
      <td style="width: 40px; padding: 16px 12px 16px 24px;">
        <input type="checkbox" class="select-customer-checkbox" data-customer-id="${item.customerId}" ${isSelected ? 'checked' : ''} style="width: 16px; height: 16px; cursor: pointer; accent-color: var(--primary);">
      </td>
      <td style="font-weight: 600;">${item.customerId}</td>
      <td style="font-weight: 500;">${item.name}</td>
      <td class="text-muted text-small">${sectorDetails}</td>
      <td>${item.tenure} mo</td>
      <td>${item.contract}</td>
      <td class="text-center">${item.supportTickets}</td>
      <td style="font-weight: 500;">$${Math.round(item.monthlyCharges)}</td>
      <td>
        <span class="badge ${riskBadgeClass}">${item.riskScore}%</span>
      </td>
      <td>
        <span class="status-pill ${item.churn === 'Yes' ? 'churned' : 'active'}">
          ${item.churn === 'Yes' ? 'Churned' : 'Active'}
        </span>
      </td>
      <td>
        <span class="action-link view-profile-btn" data-customer-id="${item.customerId}">
          <i data-lucide="eye" style="width: 14px; height: 14px;"></i> View
        </span>
      </td>
    `;
    
    // Checkbox listener
    const chk = tr.querySelector('.select-customer-checkbox');
    chk.addEventListener('change', (e) => handleRowCheckboxToggle(e, tr));
    
    // Profile view listener
    const viewBtn = tr.querySelector('.view-profile-btn');
    viewBtn.addEventListener('click', () => openCustomerProfileModal(item.customerId));
    
    fragment.appendChild(tr);
  });
  
  tableBody.appendChild(fragment);
  
  // Sync general Select All checkbox status
  updateSelectAllCheckboxState(pageItems);
  
  updatePaginationControls();
  lucide.createIcons();
}

function updatePaginationControls() {
  const page = state.pagination.currentPage;
  const total = Math.max(1, state.pagination.totalPages);
  
  DOM.paginationInfoText.textContent = `Page ${page} of ${total}`;
  DOM.btnPageFirst.disabled = page === 1;
  DOM.btnPagePrev.disabled = page === 1;
  DOM.btnPageNext.disabled = page === total;
  DOM.btnPageLast.disabled = page === total;
}

// -------------------------------------------------------------
// CHECKBOX SELECTION & BATCH ACTION CONSOLE
// -------------------------------------------------------------
function handleRowCheckboxToggle(e, trElement) {
  const customerId = e.target.getAttribute('data-customer-id');
  const checked = e.target.checked;
  
  if (checked) {
    state.selectedCustomerIds.add(customerId);
    trElement.classList.add('row-selected');
  } else {
    state.selectedCustomerIds.delete(customerId);
    trElement.classList.remove('row-selected');
  }
  
  updateBatchConsoleUI();
}

function handleSelectAllToggle(e) {
  const checked = e.target.checked;
  
  // Slice visible items in current page layout
  const size = state.pagination.pageSize;
  const page = state.pagination.currentPage;
  const startIdx = (page - 1) * size;
  const endIdx = Math.min(startIdx + size, state.filteredData.length);
  const visibleItems = state.filteredData.slice(startIdx, endIdx);
  
  const checkboxes = DOM.directoryTableBody.querySelectorAll('.select-customer-checkbox');
  const rows = DOM.directoryTableBody.querySelectorAll('tr');
  
  visibleItems.forEach((item, index) => {
    if (checked) {
      state.selectedCustomerIds.add(item.customerId);
      if (checkboxes[index]) checkboxes[index].checked = true;
      if (rows[index]) rows[index].classList.add('row-selected');
    } else {
      state.selectedCustomerIds.delete(item.customerId);
      if (checkboxes[index]) checkboxes[index].checked = false;
      if (rows[index]) rows[index].classList.remove('row-selected');
    }
  });
  
  updateBatchConsoleUI();
}

function updateSelectAllCheckboxState(visibleItems) {
  const selectAllChk = document.getElementById('select-all-customers');
  if (!selectAllChk || visibleItems.length === 0) return;
  
  const allSelected = visibleItems.every(item => state.selectedCustomerIds.has(item.customerId));
  const someSelected = visibleItems.some(item => state.selectedCustomerIds.has(item.customerId));
  
  selectAllChk.checked = allSelected;
  selectAllChk.indeterminate = someSelected && !allSelected;
}

function updateBatchConsoleUI() {
  const count = state.selectedCustomerIds.size;
  DOM.batchSelectedCount.textContent = count;
  
  if (count > 0) {
    DOM.batchActionConsole.classList.add('active');
  } else {
    DOM.batchActionConsole.classList.remove('active');
  }
}

function clearSelection() {
  state.selectedCustomerIds.clear();
  updateBatchConsoleUI();
  const selectAllChk = document.getElementById('select-all-customers');
  if (selectAllChk) selectAllChk.checked = false;
  
  const checkboxes = DOM.directoryTableBody.querySelectorAll('.select-customer-checkbox');
  const rows = DOM.directoryTableBody.querySelectorAll('tr');
  checkboxes.forEach(c => c.checked = false);
  rows.forEach(r => r.classList.remove('row-selected'));
}

// -------------------------------------------------------------
// BATCH OPERATIONS EXECUTION
// -------------------------------------------------------------
function executeBatchAction(actionType) {
  const selectedCount = state.selectedCustomerIds.size;
  if (selectedCount === 0) return;
  
  let modificationCount = 0;
  
  state.customerData.forEach(item => {
    if (state.selectedCustomerIds.has(item.customerId)) {
      modificationCount++;
      
      if (actionType === 'contract') {
        item.contract = 'One year';
      } else if (actionType === 'discount') {
        item.monthlyCharges = Number((item.monthlyCharges * 0.85).toFixed(2));
        item.totalCharges = Number((item.monthlyCharges * item.tenure).toFixed(2));
      } else if (actionType === 'tickets') {
        item.supportTickets = 0;
      }
      
      // Recalculate Risk Score dynamically based on new parameters
      // Maps simulated level for use
      const sectorUsage = getEngagementLevel(item, state.activeSector);
      item.riskScore = calculateSimulatedRisk({
        tenure: item.tenure,
        supportTickets: item.supportTickets,
        monthlyCharges: item.monthlyCharges,
        contract: item.contract,
        usage: sectorUsage
      });
      
      // If risk score dropped below 50, standard flag can also revert churn state if was high risk active
      if (item.riskScore < 50 && item.churn === 'Yes') {
        item.churn = 'No'; // recover
      }
    }
  });
  
  // Save custom mappings if working with custom sector uploads
  if (state.activeSector === 'custom') {
    saveStateToCache();
  }
  
  alert(`Successfully executed action across ${modificationCount} selected accounts. Churn Risk scores recalculated!`);
  
  // Clear console, selections, and redraw views
  clearSelection();
  
  // Recalculate Dashboard KPIs
  calculateDashboardKPIs();
  
  // Redraw charts
  initAllCharts(state.customerData);
  
  // Recalculate correlations
  calculateAndRenderCorrelation(state.customerData, state.activeSector, document.getElementById('correlation-matrix'));
  
  // Re-run filter rows
  handleFiltersChange();
}

// -------------------------------------------------------------
// DYNAMIC SAVED COHORTS MANAGER
// -------------------------------------------------------------
function saveCurrentCohort() {
  const query = DOM.searchInput.value.trim();
  const riskVal = DOM.filterRisk.value;
  const churnVal = DOM.filterChurn.value;
  const contractVal = DOM.filterContract.value;
  
  // Make sure at least one filter is active
  if (!query && riskVal === 'all' && churnVal === 'all' && contractVal === 'all') {
    alert("Please apply at least one directory filter before saving a cohort.");
    return;
  }
  
  const cohortName = prompt("Enter a description name for this cohort filter set:", "High Risk Segment");
  if (!cohortName) return;
  
  const newCohort = {
    id: 'cohort_' + Date.now(),
    name: cohortName,
    sector: state.activeSector,
    filters: {
      search: query,
      risk: riskVal,
      churn: churnVal,
      contract: contractVal
    }
  };
  
  state.savedCohorts.push(newCohort);
  saveStateToCache();
  renderSavedCohortsList();
}

function renderSavedCohortsList() {
  const container = DOM.savedCohortsList;
  if (!container) return;
  
  container.innerHTML = '';
  
  // Filter cohorts matching current active sector
  const sectorCohorts = state.savedCohorts.filter(c => c.sector === state.activeSector);
  
  if (sectorCohorts.length === 0) {
    container.innerHTML = '<span class="text-muted text-small" style="padding: 4px 8px;">No saved cohorts.</span>';
    return;
  }
  
  sectorCohorts.forEach(cohort => {
    const div = document.createElement('div');
    div.className = 'saved-cohort-item';
    div.setAttribute('data-cohort-id', cohort.id);
    div.innerHTML = `
      <span class="cohort-name-text" style="flex-grow: 1; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;">${cohort.name}</span>
      <button class="cohort-delete-btn" aria-label="Delete Cohort">
        <i data-lucide="x" style="width: 12px; height: 12px;"></i>
      </button>
    `;
    
    // Apply cohort filter on click
    div.querySelector('.cohort-name-text').addEventListener('click', () => applySavedCohort(cohort.id));
    
    // Delete cohort
    div.querySelector('.cohort-delete-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      deleteSavedCohort(cohort.id);
    });
    
    container.appendChild(div);
  });
  
  lucide.createIcons();
}

function applySavedCohort(cohortId) {
  const cohort = state.savedCohorts.find(c => c.id === cohortId);
  if (!cohort) return;
  
  // Set filter DOM elements
  DOM.searchInput.value = cohort.filters.search;
  DOM.filterRisk.value = cohort.filters.risk;
  DOM.filterChurn.value = cohort.filters.churn;
  DOM.filterContract.value = cohort.filters.contract;
  
  // Highlight active cohort
  const items = DOM.savedCohortsList.querySelectorAll('.saved-cohort-item');
  items.forEach(el => {
    if (el.getAttribute('data-cohort-id') === cohortId) {
      el.classList.add('active');
    } else {
      el.classList.remove('active');
    }
  });
  
  // Trigger filter list
  handleFiltersChange();
  
  // Direct view to Directory
  navigateToView('directory');
}

function deleteSavedCohort(cohortId) {
  state.savedCohorts = state.savedCohorts.filter(c => c.id !== cohortId);
  saveStateToCache();
  renderSavedCohortsList();
}

// -------------------------------------------------------------
// CUSTOMER PROFILE MODAL WINDOW
// -------------------------------------------------------------
function openCustomerProfileModal(customerId) {
  const customer = state.customerData.find(c => c.customerId === customerId);
  if (!customer) return;
  
  DOM.modalName.textContent = customer.name;
  DOM.modalId.textContent = customer.customerId;
  
  DOM.modalTenure.textContent = `${customer.tenure} Months`;
  DOM.modalContract.textContent = customer.contract;
  DOM.modalCharges.textContent = `$${customer.monthlyCharges.toFixed(2)}`;
  DOM.modalTotalCharges.textContent = `$${customer.totalCharges.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
  
  DOM.modalRiskBadge.textContent = `${customer.riskScore}% Churn Risk`;
  DOM.modalRiskBadge.className = 'badge';
  if (customer.riskScore >= 60) DOM.modalRiskBadge.classList.add('badge-danger');
  else if (customer.riskScore >= 30) DOM.modalRiskBadge.classList.add('badge-warning');
  else DOM.modalRiskBadge.classList.add('badge-success');
  
  DOM.modalChurnBadge.textContent = customer.churn === 'Yes' ? 'Churned' : 'Active';
  DOM.modalChurnBadge.className = 'badge';
  DOM.modalChurnBadge.classList.add(customer.churn === 'Yes' ? 'badge-danger' : 'badge-success');
  
  DOM.modalExtraBox.innerHTML = '';
  if (state.activeSector === 'saas') {
    DOM.modalExtraBox.innerHTML = `
      <div class="info-group-grid">
        <div class="info-group">
          <span class="info-lbl">Company Segment</span>
          <span class="info-val">${customer.segment}</span>
        </div>
        <div class="info-group">
          <span class="info-lbl">Active Days (Month)</span>
          <span class="info-val">${customer.activeDays} Days</span>
        </div>
        <div class="info-group">
          <span class="info-lbl">Plan Level</span>
          <span class="info-val">${customer.plan}</span>
        </div>
        <div class="info-group">
          <span class="info-lbl">Support Tickets</span>
          <span class="info-val">${customer.supportTickets} Opened</span>
        </div>
      </div>
    `;
  } else if (state.activeSector === 'telecom') {
    DOM.modalExtraBox.innerHTML = `
      <div class="info-group-grid">
        <div class="info-group">
          <span class="info-lbl">Internet Service</span>
          <span class="info-val">${customer.internetService}</span>
        </div>
        <div class="info-group">
          <span class="info-lbl">Device Brand</span>
          <span class="info-val">${customer.deviceBrand}</span>
        </div>
        <div class="info-group">
          <span class="info-lbl">Data Usage (GB)</span>
          <span class="info-val">${customer.dataUsageGB} GB</span>
        </div>
        <div class="info-group">
          <span class="info-lbl">Support Inquiries</span>
          <span class="info-val">${customer.supportTickets} Calls</span>
        </div>
      </div>
    `;
  } else if (state.activeSector === 'banking') {
    DOM.modalExtraBox.innerHTML = `
      <div class="info-group-grid">
        <div class="info-group">
          <span class="info-lbl">Account Balance</span>
          <span class="info-val">$${customer.balance.toLocaleString()}</span>
        </div>
        <div class="info-group">
          <span class="info-lbl">Credit Score</span>
          <span class="info-val">${customer.creditScore}</span>
        </div>
        <div class="info-group">
          <span class="info-lbl">Active Products</span>
          <span class="info-val">${customer.activeProducts} Products</span>
        </div>
        <div class="info-group">
          <span class="info-lbl">Account Status</span>
          <span class="info-val">${customer.activeStatus}</span>
        </div>
      </div>
    `;
  } else {
    let extraHTML = '<div class="info-group-grid">';
    let counter = 0;
    for (const key in customer) {
      const coreKeys = ['customerId', 'name', 'tenure', 'contract', 'monthlyCharges', 'totalCharges', 'supportTickets', 'riskScore', 'churn'];
      if (!coreKeys.includes(key) && typeof customer[key] !== 'object' && counter < 4) {
        extraHTML += `
          <div class="info-group">
            <span class="info-lbl">${key}</span>
            <span class="info-val">${customer[key]}</span>
          </div>
        `;
        counter++;
      }
    }
    extraHTML += '</div>';
    DOM.modalExtraBox.innerHTML = extraHTML;
  }
  
  generateProfileTimeline(customer);
  DOM.customerModalSimulate.setAttribute('data-target-id', customerId);
  DOM.customerModal.classList.add('active');
}

function generateProfileTimeline(customer) {
  DOM.modalTimeline.innerHTML = '';
  
  const timelinePoints = [];
  timelinePoints.push({
    class: 'success',
    time: `${customer.tenure} months ago`,
    desc: 'Account opened successfully.'
  });
  
  if (customer.tenure > 12) {
    timelinePoints.push({
      class: 'success',
      time: '12 months ago',
      desc: 'Annual billing review completed.'
    });
  }
  
  if (customer.supportTickets > 0) {
    const isCritical = customer.supportTickets >= 4;
    timelinePoints.push({
      class: isCritical ? 'critical' : 'action',
      time: '2 weeks ago',
      desc: `Submitted ${customer.supportTickets} support ticket inquiries.`
    });
  }
  
  if (customer.churn === 'Yes') {
    timelinePoints.push({
      class: 'critical',
      time: '3 days ago',
      desc: 'Account terminated. Relationship closed.'
    });
  } else if (customer.riskScore >= 60) {
    timelinePoints.push({
      class: 'critical',
      time: 'Yesterday',
      desc: 'System flagged high risk: low activity metrics.'
    });
  } else if (customer.riskScore >= 30) {
    timelinePoints.push({
      class: 'action',
      time: '5 days ago',
      desc: 'System flagged medium risk: pricing vulnerability.'
    });
  } else {
    timelinePoints.push({
      class: 'success',
      time: '4 days ago',
      desc: 'Healthy account engagement checked.'
    });
  }
  
  timelinePoints.reverse().forEach(pt => {
    const div = document.createElement('div');
    div.className = `timeline-point ${pt.class}`;
    div.innerHTML = `
      <div class="timeline-marker"></div>
      <div class="timeline-content">
        <span class="timeline-time">${pt.time}</span>
        <p class="timeline-desc">${pt.desc}</p>
      </div>
    `;
    DOM.modalTimeline.appendChild(div);
  });
}

function closeCustomerProfileModal() {
  DOM.customerModal.classList.remove('active');
}

// -------------------------------------------------------------
// RISK SIMULATOR COORDINATOR
// -------------------------------------------------------------
function triggerSimulatorDefault() {
  const tenure = document.getElementById("sim-tenure").value;
  const supportTickets = document.getElementById("sim-tickets").value;
  const monthlyCharges = document.getElementById("sim-charges").value;
  const contract = document.getElementById("sim-contract").value;
  const usage = document.getElementById("sim-usage").value;
  
  const score = calculateSimulatedRisk({
    tenure,
    supportTickets,
    monthlyCharges,
    contract,
    usage
  });
  
  updateGauge(score);
  runWhatIfEngine({
    tenure,
    supportTickets,
    monthlyCharges,
    contract,
    usage
  });
}

function handleSimulationFieldUpdates() {
  document.getElementById("sim-value-tenure").textContent = document.getElementById("sim-tenure").value;
  document.getElementById("sim-value-tickets").textContent = document.getElementById("sim-tickets").value;
  document.getElementById("sim-value-charges").textContent = `$${document.getElementById("sim-charges").value}`;
  
  triggerSimulatorDefault();
}

function redirectProfileToSimulator(customerId) {
  const customer = state.customerData.find(c => c.customerId === customerId);
  if (!customer) return;
  
  document.getElementById("sim-tenure").value = customer.tenure;
  document.getElementById("sim-value-tenure").textContent = customer.tenure;
  
  document.getElementById("sim-tickets").value = customer.supportTickets;
  document.getElementById("sim-value-tickets").textContent = customer.supportTickets;
  
  document.getElementById("sim-charges").value = Math.round(customer.monthlyCharges);
  document.getElementById("sim-value-charges").textContent = `$${Math.round(customer.monthlyCharges)}`;
  
  document.getElementById("sim-contract").value = customer.contract;
  
  const usageLevel = getEngagementLevel(customer, state.activeSector);
  document.getElementById("sim-usage").value = usageLevel;
  
  document.getElementById("simulator-search-customer").value = customer.name;
  
  closeCustomerProfileModal();
  navigateToView('simulator');
}

// -------------------------------------------------------------
// RETENTION INSIGHTS LOGIC
// -------------------------------------------------------------
function renderInsights() {
  const container = DOM.insightsCardsContainer;
  if (!container) return;
  
  const list = generateRetentionInsights(state.customerData, state.activeSector);
  
  renderInsightsList(list, container, (filterSettings) => {
    resetFiltersSilently();
    
    if (filterSettings.contract) {
      DOM.filterContract.value = filterSettings.contract;
    }
    if (filterSettings.risk === 'high') {
      DOM.filterRisk.value = 'high';
    } else if (filterSettings.risk === 'medium_high') {
      DOM.filterRisk.value = 'medium';
    }
    if (filterSettings.churn) {
      DOM.filterChurn.value = filterSettings.churn;
    }
    
    if (filterSettings.ticketThreshold) {
      DOM.searchInput.value = `Tickets >= ${filterSettings.ticketThreshold}`;
    } else if (filterSettings.lowEngagement) {
      DOM.searchInput.value = "Low Activity engagement";
    } else if (filterSettings.highSpend) {
      DOM.searchInput.value = "High Spend onboarding";
    }
    
    state.filteredData = state.customerData.filter(item => {
      const matchesContract = DOM.filterContract.value === 'all' || item.contract === DOM.filterContract.value;
      const matchesChurn = DOM.filterChurn.value === 'all' || item.churn.toLowerCase() === DOM.filterChurn.value;
      
      let matchesRisk = true;
      if (DOM.filterRisk.value === 'high') matchesRisk = item.riskScore >= 60;
      else if (DOM.filterRisk.value === 'medium') matchesRisk = item.riskScore >= 30;
      
      let matchesSpecial = true;
      if (filterSettings.ticketThreshold) {
        matchesSpecial = item.supportTickets >= filterSettings.ticketThreshold;
      } else if (filterSettings.lowEngagement) {
        const usageLevel = getEngagementLevel(item, state.activeSector);
        matchesSpecial = usageLevel === 'low';
      } else if (filterSettings.highSpend) {
        matchesSpecial = item.monthlyCharges >= 120 && item.tenure <= 12;
      }
      
      return matchesContract && matchesChurn && matchesRisk && matchesSpecial;
    });
    
    DOM.clearFiltersBtn.style.display = 'inline-flex';
    DOM.saveCurrentCohortBtn.style.display = 'inline-flex';
    
    state.pagination.currentPage = 1;
    navigateToView('directory');
  });
}

// -------------------------------------------------------------
// CSV FILE LOADER & COLUMN MAPPER
// -------------------------------------------------------------
function handleCSVFileUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  
  const reader = new FileReader();
  reader.onload = function(evt) {
    const text = evt.target.result;
    const parsed = parseCSVContent(text);
    
    if (!parsed || parsed.rows.length === 0) {
      alert("Invalid CSV format. Please ensure your file has headers and rows populated.");
      return;
    }
    
    state.pendingCSV = parsed;
    openColumnMapper(parsed.headers);
  };
  reader.readAsText(file);
}

function openColumnMapper(headers) {
  const selectElements = DOM.mapperForm.querySelectorAll('select');
  
  selectElements.forEach(selectEl => {
    selectEl.innerHTML = '';
    
    if (!selectEl.required) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = '-- Unmapped (Optional) --';
      selectEl.appendChild(opt);
    }
    
    headers.forEach(h => {
      const opt = document.createElement('option');
      opt.value = h;
      opt.textContent = h;
      selectEl.appendChild(opt);
    });
    
    attemptAutoMapping(selectEl, headers);
  });
  
  DOM.mapperModal.classList.add('active');
}

function attemptAutoMapping(selectEl, headers) {
  const id = selectEl.getAttribute('id');
  let searchTerms = [];
  
  if (id === 'map-customer-id') searchTerms = ['id', 'cust', 'key', 'number'];
  else if (id === 'map-name') searchTerms = ['name', 'client', 'title', 'user'];
  else if (id === 'map-tenure') searchTerms = ['tenure', 'month', 'age', 'period'];
  else if (id === 'map-contract') searchTerms = ['contract', 'agreement', 'plan_type'];
  else if (id === 'map-charges') searchTerms = ['charge', 'fee', 'monthly', 'price', 'spend'];
  else if (id === 'map-total-charges') searchTerms = ['total', 'spend_total', 'revenue'];
  else if (id === 'map-tickets') searchTerms = ['ticket', 'call', 'complaint', 'support', 'issue'];
  else if (id === 'map-churn') searchTerms = ['churn', 'status', 'left', 'cancel'];
  else if (id === 'map-risk-score') searchTerms = ['risk', 'score', 'prob'];
  
  for (const h of headers) {
    const termMatched = searchTerms.some(term => h.toLowerCase().includes(term));
    if (termMatched) {
      selectEl.value = h;
      break;
    }
  }
}

function applyCSVColumnMapping() {
  if (!state.pendingCSV) return;
  
  const mapping = {
    customerId: document.getElementById('map-customer-id').value,
    name: document.getElementById('map-name').value,
    tenure: document.getElementById('map-tenure').value,
    contract: document.getElementById('map-contract').value,
    monthlyCharges: document.getElementById('map-charges').value,
    totalCharges: document.getElementById('map-total-charges').value,
    supportTickets: document.getElementById('map-tickets').value,
    churn: document.getElementById('map-churn').value,
    riskScore: document.getElementById('map-risk-score').value
  };
  
  if (!mapping.customerId || !mapping.name || !mapping.tenure || !mapping.monthlyCharges || !mapping.supportTickets || !mapping.churn) {
    alert("Please ensure all required columns marked with * are mapped.");
    return;
  }
  
  const mappedRows = mapCSVToSchema(state.pendingCSV.rows, mapping);
  
  state.customDataset = mappedRows;
  state.pendingCSV = null;
  
  DOM.customOption.removeAttribute('disabled');
  DOM.mapperModal.classList.remove('active');
  DOM.csvFileInput.value = '';
  
  // Save dataset to local storage
  saveStateToCache();
  
  loadSectorDataset('custom');
  navigateToView('dashboard');
}

// -------------------------------------------------------------
// MAIN ATTACHMENTS & EVENT BINDINGS
// -------------------------------------------------------------
function bindApplicationEvents() {
  // Navigation Router Links
  DOM.navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const href = link.getAttribute('href');
      const viewId = href.substring(1);
      navigateToView(viewId);
    });
  });
  
  // Mobile Sidebar Toggler
  DOM.mobileSidebarToggle.addEventListener('click', () => {
    DOM.sidebar.classList.toggle('active');
  });
  
  // Theme Toggle Button
  DOM.themeToggle.addEventListener('click', () => {
    DOM.body.classList.toggle('light-theme');
    
    const label = DOM.themeToggle.querySelector('.toggle-label');
    const isLight = DOM.body.classList.contains('light-theme');
    if (label) label.textContent = isLight ? 'Light Mode' : 'Dark Mode';
    
    handleThemeChange(state.customerData);
  });
  
  // Dataset Select Dropdown
  DOM.datasetSelect.addEventListener('change', (e) => {
    loadSectorDataset(e.target.value);
  });
  
  // CSV Uploader trigger
  DOM.uploadTriggerBtn.addEventListener('click', () => {
    DOM.csvFileInput.click();
  });
  
  DOM.csvFileInput.addEventListener('change', handleCSVFileUpload);
  
  // Directory Filtering Listeners (Debounced Search)
  DOM.searchInput.addEventListener('input', handleFiltersChangeDebounced);
  DOM.filterRisk.addEventListener('change', handleFiltersChange);
  DOM.filterChurn.addEventListener('change', handleFiltersChange);
  DOM.filterContract.addEventListener('change', handleFiltersChange);
  
  DOM.clearFiltersBtn.addEventListener('click', () => {
    resetFiltersSilently();
    state.filteredData = [...state.customerData];
    renderDirectoryTable();
  });

  // Saved Cohorts triggers
  DOM.saveCurrentCohortBtn.addEventListener('click', saveCurrentCohort);
  
  // Select All Checkbox Trigger
  const selectAllChk = document.getElementById('select-all-customers');
  if (selectAllChk) {
    selectAllChk.addEventListener('change', handleSelectAllToggle);
  }

  // Batch Action Buttons Triggers
  DOM.batchConsoleCloseBtn.addEventListener('click', clearSelection);
  DOM.batchActionContract.addEventListener('click', () => executeBatchAction('contract'));
  DOM.batchActionDiscount.addEventListener('click', () => executeBatchAction('discount'));
  DOM.batchActionTickets.addEventListener('click', () => executeBatchAction('tickets'));

  // Export PDF Report Trigger
  DOM.exportReportBtn.addEventListener('click', () => {
    const activeCustomers = state.customerData.filter(c => c.churn === 'No');
    const total = state.customerData.length;
    const churnedCount = state.customerData.filter(c => c.churn === 'Yes').length;
    const churnRate = total > 0 ? ((churnedCount / total) * 100).toFixed(1) + '%' : '0.0%';
    const atRiskMRR = activeCustomers.filter(c => c.riskScore >= 60).reduce((sum, c) => sum + c.monthlyCharges, 0);
    const avgTenure = activeCustomers.length > 0 ? (activeCustomers.reduce((sum, c) => sum + c.tenure, 0) / activeCustomers.length).toFixed(1) + ' mo' : '0.0 mo';
    
    exportExecutiveReport(state, {
      active: activeCustomers.length,
      churnRate: churnRate,
      mrrLeakage: '$' + Math.round(atRiskMRR).toLocaleString(),
      avgTenure: avgTenure
    });
  });
  
  // Directory Pagination Buttons
  DOM.pageSizeSelect.addEventListener('change', (e) => {
    state.pagination.pageSize = parseInt(e.target.value);
    state.pagination.currentPage = 1;
    renderDirectoryTable();
  });
  
  DOM.btnPageFirst.addEventListener('click', () => {
    state.pagination.currentPage = 1;
    renderDirectoryTable();
  });
  
  DOM.btnPagePrev.addEventListener('click', () => {
    if (state.pagination.currentPage > 1) {
      state.pagination.currentPage--;
      renderDirectoryTable();
    }
  });
  
  DOM.btnPageNext.addEventListener('click', () => {
    if (state.pagination.currentPage < state.pagination.totalPages) {
      state.pagination.currentPage++;
      renderDirectoryTable();
    }
  });
  
  DOM.btnPageLast.addEventListener('click', () => {
    state.pagination.currentPage = state.pagination.totalPages;
    renderDirectoryTable();
  });
  
  // Customer Details Modal Buttons
  DOM.customerModalClose.addEventListener('click', closeCustomerProfileModal);
  DOM.customerModalCancel.addEventListener('click', closeCustomerProfileModal);
  DOM.customerModalSimulate.addEventListener('click', (e) => {
    const custId = e.currentTarget.getAttribute('data-target-id');
    redirectProfileToSimulator(custId);
  });
  
  window.addEventListener('click', (e) => {
    if (e.target === DOM.customerModal) closeCustomerProfileModal();
    if (e.target === DOM.mapperModal) DOM.mapperModal.classList.remove('active');
  });
  
  const simulatorInputs = document.querySelectorAll('#simulator-form input, #simulator-form select');
  simulatorInputs.forEach(input => {
    input.addEventListener('input', handleSimulationFieldUpdates);
    input.addEventListener('change', handleSimulationFieldUpdates);
  });
  
  DOM.mapperModalClose.addEventListener('click', () => DOM.mapperModal.classList.remove('active'));
  DOM.mapperModalCancel.addEventListener('click', () => DOM.mapperModal.classList.remove('active'));
  DOM.mapperModalSubmit.addEventListener('click', (e) => {
    e.preventDefault();
    applyCSVColumnMapping();
  });
}

// Page load initialization entry point
document.addEventListener('DOMContentLoaded', () => {
  bindApplicationEvents();
  
  // Load state from local storage cache if available
  const startSector = loadStateFromCache();
  loadSectorDataset(startSector);
  
  lucide.createIcons();
});
