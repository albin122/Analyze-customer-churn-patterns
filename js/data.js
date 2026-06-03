// High-fidelity customer data generator and parser module
// Handles pre-loaded datasets and custom CSV imports

const FIRST_NAMES = [
  "Liam", "Olivia", "Noah", "Emma", "Oliver", "Ava", "Elijah", "Charlotte", "William", "Sophia",
  "James", "Amelia", "Benjamin", "Isabella", "Lucas", "Mia", "Henry", "Evelyn", "Alexander", "Harper",
  "Mason", "Camila", "Michael", "Gianna", "Ethan", "Abigail", "Daniel", "Luna", "Jacob", "Ella",
  "Logan", "Elizabeth", "Jackson", "Sofia", "Levi", "Avery", "Sebastian", "Scarlett", "Mateo", "Emily",
  "Jack", "Aria", "Owen", "Penelope", "Theodore", "Chloe", "Aiden", "Layla", "Samuel", "Milani"
];

const LAST_NAMES = [
  "Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez",
  "Hernandez", "Lopez", "Gonzalez", "Wilson", "Anderson", "Thomas", "Taylor", "Moore", "Jackson", "Martin",
  "Lee", "Perez", "Thompson", "White", "Harris", "Sanchez", "Clark", "Ramirez", "Lewis", "Robinson",
  "Walker", "Young", "Allen", "King", "Wright", "Scott", "Torres", "Nguyen", "Hill", "Flores",
  "Green", "Adams", "Nelson", "Baker", "Hall", "Rivera", "Campbell", "Mitchell", "Carter", "Roberts"
];

// Helper to generate a random name
function getRandomName(index) {
  // Use index to make it semi-deterministic for reproducibility or mix with random
  const firstIdx = (index * 7 + 13) % FIRST_NAMES.length;
  const lastIdx = (index * 11 + 29) % LAST_NAMES.length;
  return `${FIRST_NAMES[firstIdx]} ${LAST_NAMES[lastIdx]}`;
}

// Generate SaaS Churn Dataset
export function generateSaaSData(count = 500) {
  const data = [];
  const segments = ["Tech", "Finance", "Healthcare", "Retail", "Education"];
  
  for (let i = 1; i <= count; i++) {
    const id = `SaaS-${1000 + i}`;
    const name = getRandomName(i);
    const segment = segments[(i * 3) % segments.length];
    
    // Core parameters
    const tenure = Math.floor(((i * 17) % 71) + 1); // 1 to 72 months
    
    // Contract type: 60% Month-to-month, 25% One year, 15% Two year
    let contract = "Month-to-month";
    const randContract = (i * 13) % 100;
    if (randContract > 60 && randContract <= 85) contract = "One year";
    else if (randContract > 85) contract = "Two year";
    
    // Plan tiers
    const planRand = (i * 19) % 100;
    let plan = "Starter";
    let monthlyCharges = 49;
    if (planRand > 40 && planRand <= 80) {
      plan = "Growth";
      monthlyCharges = 149;
    } else if (planRand > 80) {
      plan = "Enterprise";
      monthlyCharges = 499 + Math.floor((i * 5) % 500); // 499 to 999
    }
    
    // Usage frequency: number of active days per month (0 to 30)
    let activeDays = Math.floor(((i * 7) % 27) + 4); // 4 to 30 days
    
    // Support tickets in last 6 months (0 to 12)
    let supportTickets = Math.floor((i * 11) % 9); // 0 to 8
    
    // Add anomalies or correlations for churn
    // Higher tickets for month-to-month increases churn risk
    if (contract === "Month-to-month" && i % 4 === 0) {
      supportTickets += Math.floor((i % 4) + 2); // 2 to 5 tickets more
      activeDays = Math.max(1, activeDays - 10);
    }
    
    // Calculate Churn Probability (0 to 100)
    let churnProb = 15; // baseline
    
    // Age of account effect
    if (tenure < 6) churnProb += 20;
    else if (tenure > 24) churnProb -= 15;
    
    // Contract effect
    if (contract === "Month-to-month") churnProb += 25;
    else if (contract === "Two year") churnProb -= 20;
    
    // Support tickets effect
    if (supportTickets >= 5) churnProb += 35;
    else if (supportTickets >= 3) churnProb += 15;
    
    // Usage drop effect
    if (activeDays < 8) churnProb += 30;
    else if (activeDays > 25) churnProb -= 10;
    
    // Cap risk score
    churnProb = Math.max(2, Math.min(98, churnProb));
    
    // Churn status (Yes/No) based on probability threshold + small randomness
    const churnThreshold = 55;
    const isChurned = churnProb > churnThreshold ? ( (i % 10 > 1) ? "Yes" : "No" ) : ( (i % 25 === 0) ? "Yes" : "No" );
    
    // If actually churned, make activeDays reflect drop
    const finalActiveDays = isChurned === "Yes" ? Math.max(1, Math.floor(activeDays / 2)) : activeDays;
    
    // Total Charges
    const totalCharges = Number((tenure * monthlyCharges).toFixed(2));
    
    data.push({
      customerId: id,
      name,
      segment,
      tenure,
      contract,
      plan,
      monthlyCharges,
      totalCharges,
      supportTickets,
      activeDays: finalActiveDays,
      riskScore: Math.round(churnProb),
      churn: isChurned
    });
  }
  
  return data;
}

// Generate Telecom Churn Dataset
export function generateTelecomData(count = 500) {
  const data = [];
  const deviceBrands = ["Apple", "Samsung", "Google", "OnePlus", "Other"];
  const internetTypes = ["Fiber Optic", "DSL", "None", "Cable"];
  
  for (let i = 1; i <= count; i++) {
    const id = `Tel-${2000 + i}`;
    const name = getRandomName(i + 100);
    const device = deviceBrands[(i * 2) % deviceBrands.length];
    const internet = internetTypes[(i * 4) % internetTypes.length];
    
    const tenure = Math.floor(((i * 23) % 71) + 1); // 1 to 72 months
    
    // Contract type: 65% Month-to-month, 20% One year, 15% Two year
    let contract = "Month-to-month";
    const randContract = (i * 7) % 100;
    if (randContract > 65 && randContract <= 85) contract = "One year";
    else if (randContract > 85) contract = "Two year";
    
    // Monthly charges
    let monthlyCharges = 30 + Math.floor((i * 11) % 80); // base 30 to 110
    if (internet === "Fiber Optic") monthlyCharges += 35;
    if (internet === "DSL") monthlyCharges += 15;
    
    // Usage: GB data used per month (0 to 150)
    let dataUsage = Math.floor(((i * 13) % 120) + (internet === "Fiber Optic" ? 40 : 5));
    
    // Support calls
    let supportCalls = Math.floor((i * 3) % 8); // 0 to 7 calls
    
    // Billing preference
    const paperlessBilling = (i * 9) % 2 === 0 ? "Yes" : "No";
    
    // Churn correlation rules
    if (internet === "Fiber Optic" && supportCalls > 3 && contract === "Month-to-month") {
      supportCalls += 2;
      dataUsage = Math.max(2, dataUsage - 20); // dropped usage
    }
    
    // Calculate Churn Probability
    let churnProb = 20; // baseline
    
    if (tenure < 12) churnProb += 15;
    else if (tenure > 36) churnProb -= 15;
    
    if (contract === "Month-to-month") churnProb += 20;
    else if (contract === "Two year") churnProb -= 25;
    
    if (internet === "Fiber Optic") churnProb += 10; // Fiber customers sometimes churn due to tech issues or price
    
    if (supportCalls >= 4) churnProb += 30;
    
    if (paperlessBilling === "No") churnProb += 5; // correlation
    
    churnProb = Math.max(3, Math.min(97, churnProb));
    
    const churnThreshold = 52;
    const isChurned = churnProb > churnThreshold ? ( (i % 8 > 0) ? "Yes" : "No" ) : ( (i % 30 === 0) ? "Yes" : "No" );
    
    const totalCharges = Number((tenure * monthlyCharges).toFixed(2));
    
    data.push({
      customerId: id,
      name,
      deviceBrand: device,
      internetService: internet,
      tenure,
      contract,
      monthlyCharges,
      totalCharges,
      supportTickets: supportCalls, // standardize name for mapper
      dataUsageGB: dataUsage,
      paperlessBilling,
      riskScore: Math.round(churnProb),
      churn: isChurned
    });
  }
  
  return data;
}

// Generate Banking Churn Dataset
export function generateBankingData(count = 500) {
  const data = [];
  const cardTypes = ["Bronze", "Silver", "Gold", "Platinum"];
  
  for (let i = 1; i <= count; i++) {
    const id = `Bank-${3000 + i}`;
    const name = getRandomName(i + 200);
    const card = cardTypes[(i * 3) % cardTypes.length];
    
    // Tenure in months (usually banks measure in years, let's keep months: 1 to 120)
    const tenure = Math.floor(((i * 29) % 119) + 1);
    
    const creditScore = 400 + Math.floor((i * 17) % 450); // 400 to 850
    const balance = Math.floor(((i * 997) % 150000) + ((i % 5 === 0) ? 0 : 500)); // $0 to $150,500
    const activeProducts = Math.floor((i * 7) % 4) + 1; // 1 to 4 products
    const hasCreditCard = (i * 9) % 5 > 0 ? "Yes" : "No";
    const isCustomerActive = (i * 11) % 6 > 1 ? "Active" : "Inactive";
    
    // Support tickets or complaints (0 to 6)
    let complaints = Math.floor((i * 3) % 6);
    
    // Churn correlation
    if (balance < 1000 && isCustomerActive === "Inactive") {
      complaints += 2;
    }
    
    // Calculate Churn Probability
    let churnProb = 15; // baseline
    
    if (creditScore < 550) churnProb += 20;
    else if (creditScore > 750) churnProb -= 10;
    
    if (balance < 500) churnProb += 25;
    else if (balance > 50000) churnProb -= 15;
    
    if (activeProducts === 1) churnProb += 15;
    else if (activeProducts >= 3) churnProb -= 15;
    
    if (isCustomerActive === "Inactive") churnProb += 25;
    if (complaints >= 3) churnProb += 30;
    
    churnProb = Math.max(1, Math.min(99, churnProb));
    
    const churnThreshold = 50;
    const isChurned = churnProb > churnThreshold ? ( (i % 6 > 0) ? "Yes" : "No" ) : ( (i % 40 === 0) ? "Yes" : "No" );
    
    data.push({
      customerId: id,
      name,
      cardType: card,
      tenure,
      creditScore,
      balance,
      activeProducts,
      hasCreditCard,
      activeStatus: isCustomerActive,
      supportTickets: complaints, // standardized
      monthlyCharges: Math.round(balance * 0.0001), // service fees proxy
      totalCharges: Math.round(balance * 0.0001 * tenure),
      riskScore: Math.round(churnProb),
      churn: isChurned
    });
  }
  
  return data;
}

// Parses raw CSV text into array of objects
export function parseCSVContent(csvText) {
  const lines = [];
  let row = [""];
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const c = csvText[i];
    const next = csvText[i + 1];
    
    if (c === '"') {
      if (inQuotes && next === '"') {
        row[row.length - 1] += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (c === ',' && !inQuotes) {
      row.push("");
    } else if ((c === '\r' || c === '\n') && !inQuotes) {
      if (c === '\r' && next === '\n') {
        i++;
      }
      lines.push(row);
      row = [""];
    } else {
      row[row.length - 1] += c;
    }
  }
  
  if (row.length > 1 || row[0] !== "") {
    lines.push(row);
  }
  
  if (lines.length < 2) return null;
  
  const headers = lines[0].map(h => h.trim());
  const rows = [];
  
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i];
    if (values.length !== headers.length) continue;
    
    const entry = {};
    for (let j = 0; j < headers.length; j++) {
      entry[headers[j]] = values[j].trim();
    }
    rows.push(entry);
  }
  
  return { headers, rows };
}

// Maps uploaded CSV columns to target schemas
export function mapCSVToSchema(rows, mapping) {
  return rows.map((row, idx) => {
    const mapped = {
      customerId: row[mapping.customerId] || `Cust-${1000 + idx}`,
      name: row[mapping.name] || `Customer #${idx + 1}`,
      tenure: parseInt(row[mapping.tenure]) || 12,
      contract: row[mapping.contract] || "Month-to-month",
      monthlyCharges: parseFloat(row[mapping.monthlyCharges]) || 50.0,
      totalCharges: parseFloat(row[mapping.totalCharges]) || (parseInt(row[mapping.tenure]) || 12) * (parseFloat(row[mapping.monthlyCharges]) || 50.0),
      supportTickets: parseInt(row[mapping.supportTickets]) || 0,
      churn: (row[mapping.churn] || "No").trim().toLowerCase() === "yes" || row[mapping.churn] === "1" || row[mapping.churn] === true || (row[mapping.churn] || "").trim().toLowerCase() === "true" ? "Yes" : "No",
      riskScore: 0 // Will compute dynamically
    };
    
    // Dynamically calculate risk score if not provided
    if (mapping.riskScore && row[mapping.riskScore]) {
      mapped.riskScore = Math.round(parseFloat(row[mapping.riskScore]));
    } else {
      // Basic risk scoring formula
      let prob = 15;
      if (mapped.tenure < 6) prob += 25;
      if (mapped.contract.toLowerCase().includes("month")) prob += 25;
      if (mapped.supportTickets >= 4) prob += 35;
      if (mapped.monthlyCharges > 100) prob += 10;
      mapped.riskScore = Math.max(3, Math.min(97, prob));
    }
    
    // Retain extra properties from row
    for (const key in row) {
      if (!Object.values(mapping).includes(key)) {
        mapped[key] = row[key];
      }
    }
    
    return mapped;
  });
}
