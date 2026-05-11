const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxqLve9tzZ-fSBgAnvJjjx1os-igfIbKdmpTX-BQTirylIOwupDYJwhBrQJs6pCCNHl/exec';
let charts = {};

function toggleMobileMenu() {
    const menu = document.getElementById('mobile-menu');
    const icon = document.getElementById('menu-icon');
    
    if (menu.classList.contains('hidden')) {
        menu.classList.remove('hidden');
        // Change icon to 'X' (close)
        icon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>';
    } else {
        menu.classList.add('hidden');
        // Change icon back to Hamburger
        icon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path>';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    initAllCharts();
    fetchDataFromSheet();
    setupFormListeners();
});

function showTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(s => { s.classList.add('hidden'); s.classList.remove('active'); });
    const sel = document.getElementById(tabId);
    if (sel) { sel.classList.remove('hidden'); sel.classList.add('active'); }
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
    const btn = document.getElementById('nav-' + tabId);
    if (btn) btn.classList.add('active');
}

async function fetchDataFromSheet() {
    try {
        const response = await fetch(GOOGLE_SCRIPT_URL, {
            method: 'GET',
            cache: 'no-cache',
            redirect: 'follow' // Required for Google Script redirects
        });
        
        if (!response.ok) throw new Error('Network response was not ok');
        
        const data = await response.json();
        console.log('Success:', data);
        renderDashboard(data);
    } catch (err) {
        console.error("Fetch failed. If this is a CORS error, ensure your Google Script is deployed as 'Anyone' and use a New Version.", err);
    }
}

function initAllCharts() {
    const opts = { 
        responsive: true, 
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom' } },
        scales: { y: { beginAtZero: false } }
    };

    // Percentage Axis Config (Range 0 to 1, shown as 0% to 100%)
    const percentOpts = {
        ...opts,
        scales: {
            y: {
                min: 0,
                max: 1,
                ticks: {
                    callback: function(value) {
                        return (value * 100).toFixed(0) + '%';
                    }
                }
            }
        }
    };

    // 1. Velocity Chart (Wealth Path)
    charts.velocity = new Chart(document.getElementById('velocityChart'), {
        type: 'line', data: { labels: [], datasets: [
            { label: 'Current Path', data: [], borderColor: '#2563eb', tension: 0.3 },
            { label: 'Target Path', data: [], borderColor: '#cbd5e1', borderDash: [5,5] }
        ]}, options: opts
    });

    // 2. Net Worth Pie
    charts.nwPie = new Chart(document.getElementById('netWorthPie'), {
        type: 'pie', data: { 
            labels: ['Stocks', 'SIPs', 'PPF', 'EPF', 'Gold', 'Real Estate', 'Crypto'], 
            datasets: [{ data: [], backgroundColor: ['#3b82f6', '#10b981', '#f59e0b', '#6366f1', '#facc15', '#94a3b8', '#8b5cf6'] }] 
        }, options: opts
    });

    // 3. Savings Chart (Monthly)
    charts.savings = new Chart(document.getElementById('savingsChart'), {
        type: 'line', data: { labels: [], datasets: [
            { label: 'Actual Savings', data: [], borderColor: '#10b981' },
            { label: 'Expected', data: [], borderColor: '#cbd5e1', borderDash: [5,5] }
        ]}, options: opts
    });

    // 4. Investment Chart (Monthly)
    charts.investment = new Chart(document.getElementById('investmentChart'), {
        type: 'line', data: { labels: [], datasets: [
            { label: 'Actual Invested', data: [], borderColor: '#8b5cf6' },
            { label: 'Expected', data: [], borderColor: '#cbd5e1', borderDash: [5,5] }
        ]}, options: opts
    });

    // 5. Expenditure Chart
    charts.expenditure = new Chart(document.getElementById('expenditureChart'), {
        type: 'line', data: { labels: [], datasets: [
            { label: 'Actual Spending', data: [], borderColor: '#ef4444' },
            { label: 'Budget Limit', data: [], borderColor: '#cbd5e1', borderDash: [5,5] }
        ]}, options: opts
    });

    // 7. Mood Tracker (Fixed 1-5 scale)
    charts.mood = new Chart(document.getElementById('moodChart'), {
        type: 'line', data: { labels: [], datasets: [{ label: 'Mood Score', data: [], borderColor: '#f59e0b', tension: 0.4 }] },
        options: { ...opts, scales: { y: { min: 1, max: 5, ticks: { stepSize: 1 } } } }
    });

    // 8. Sleep Duration
    charts.sleep = new Chart(document.getElementById('sleepChart'), {
        type: 'bar', data: { labels: [], datasets: [{ label: 'Hours Slept', data: [], backgroundColor: '#6366f1' }] }, options: opts
    });

    // 9. Body Fat % (Uses Percentage Axis)
    charts.fat = new Chart(document.getElementById('fatChart'), {
        type: 'line', data: { labels: [], datasets: [
            { label: 'Actual Fat %', data: [], borderColor: '#ec4899' },
            { label: 'Target %', data: [], borderColor: '#cbd5e1', borderDash: [5,5] }
        ]}, options: percentOpts
    });

    // 10. Muscle Mass % (Uses Percentage Axis)
    charts.muscle = new Chart(document.getElementById('muscleChart'), {
        type: 'line', data: { labels: [], datasets: [
            { label: 'Actual Muscle %', data: [], borderColor: '#06b6d4' },
            { label: 'Target %', data: [], borderColor: '#cbd5e1', borderDash: [5,5] }
        ]}, options: percentOpts
    });
}

function setupFormListeners() {
    // Targets
    document.getElementById('targetForm').addEventListener('submit', (e) => {
        e.preventDefault();
        sendToSheet({
            action: 'TARGET_UPDATE',
            period: val('t-period'), corpus: val('t-corpus'), invest: val('t-invest'),
            emergency: val('t-emergency'), savings: val('t-savings'), stocks: val('t-stocks'),
            sip: val('t-sip'), liquid: val('t-liquid-funds'), weight: val('t-weight'),
            fat: val('t-fat'), muscle: val('t-muscle'), ldl: val('t-cholesterol-ldl'),
            hdl: val('t-cholesterol-hdl')
        });
    });

    // Current State
    document.getElementById('currentStateForm').addEventListener('submit', (e) => {
        e.preventDefault();
        sendToSheet({
            action: 'CURRENT_STATE_UPDATE',
            corpus: val('c-corpus'), invest: val('c-invest'), emergency: val('c-emergency'),
            savings: val('c-savings'), stocks: val('c-stocks'), sip: val('c-sip'),
            liquid: val('c-liquid-funds'), weight: val('c-weight'), fat: val('c-fat'), muscle: val('c-muscle'),
            ldl: val('c-cholesterol-ldl'), hdl: val('c-cholesterol-hdl')
        });
    });

    // Daily Expenses
    document.getElementById('expenseForm').addEventListener('submit', (e) => {
        e.preventDefault();
        sendToSheet({
            action: 'EXPENSE_LOG',
            credit: val('e-credit'), debit: val('e-debit'), paid: val('e-paid'), given: val('e-given'),
            stocks: val('e-stocks'), sip: val('e-sips'), ppf: val('e-ppf'), epf: val('e-epf'),
            gold: val('e-gold'), realestate: val('e-realestate'), crypto: val('e-crypto'), emi: val('e-emi')
        });
    });

    // Health Routine
    document.getElementById('routineForm').addEventListener('submit', (e) => {
        e.preventDefault();
        sendToSheet({
            action: 'ROUTINE_LOG',
            water: val('r-water'), sleep: val('r-sleep'), steps: val('r-steps'),
            screen: val('r-screen'), sick: check('r-sick'), tired: check('r-tired'),
            fat: val('r-fat'), waterContent: val('r-water-content'), mood: val('r-mood'),
            muscle: val('r-muscle'), ldl: val('r-cholestrol-ldl'), hdl: val('r-cholestrol-hdl')
        });
    });

    // Exercise
    document.getElementById('exerciseForm').addEventListener('submit', (e) => {
        e.preventDefault();
        sendToSheet({
            action: 'EXERCISE_LOG',
            pushups: val('ex-pushups'), squats: val('ex-squats'), pistol: val('ex-pistol'),
            cardio: val('ex-cardio'), crunches: val('ex-crunches'), twists: val('ex-twists')
        });
    });
}

const val = id => document.getElementById(id).value;
const check = id => document.getElementById(id).checked;

async function sendToSheet(p) {
    try {
        await fetch(GOOGLE_SCRIPT_URL, { method: 'POST', mode: 'no-cors', body: JSON.stringify(p) });
        alert("Synced!");
        fetchDataFromSheet();
    } catch (e) { alert("Error"); }
}

function renderDashboard(data) {
    console.log("Processing Dashboard Data...", data);

    // --- 1. PROCESS MONTHLY AGGREGATES & CUMULATIVE WEALTH ---
    const monthlyData = {};
    let cumulativeAssets = 0;

    // Start cumulative count from "Current State" Corpus if it exists
    const startCorpus = (data.current && data.current[1]) ? Number(data.current[1]) : 0;
    cumulativeAssets = startCorpus;

    if (data.rawExpenses && data.rawExpenses.length > 0) {
        data.rawExpenses.forEach(row => {
            const date = new Date(row[0]);
            if (isNaN(date)) return;
            
            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

            if (!monthlyData[monthKey]) {
                monthlyData[monthKey] = { savings: 0, investment: 0, expenditure: 0, runningTotal: 0 };
            }

            // Indices: 1=Credit, 2=Debit, 5-11=Assets
            const credit = Number(row[1]) || 0;
            const debit = Number(row[2]) || 0;
            const dailyInvest = row.slice(5, 12).reduce((sum, val) => sum + (Number(val) || 0), 0);

            monthlyData[monthKey].savings += (credit - debit);
            monthlyData[monthKey].investment += dailyInvest;
            monthlyData[monthKey].expenditure += debit;
            
            cumulativeAssets += dailyInvest;
            monthlyData[monthKey].runningTotal = cumulativeAssets;
        });
    }
    const sortedMonths = Object.keys(monthlyData).sort();

    // --- 2. UPDATE VELOCITY CHART (Goal vs Ongoing) ---
    if (sortedMonths.length > 0) {
        charts.velocity.data.labels = sortedMonths;
        charts.velocity.data.datasets[0].data = sortedMonths.map(m => monthlyData[m].runningTotal);

        // Map the Velocity Target Line using the furthest milestone (Max Period)
        if (data.targets && data.targets.length > 0) {
            const finalTarget = data.targets[data.targets.length - 1]; 
            const targetCorpus = Number(finalTarget[2]); 
            const targetYears = Number(finalTarget[1]) || 10;
            const totalMonthsGoal = targetYears * 12;
            
            const monthlyGrowthNeeded = (targetCorpus - startCorpus) / totalMonthsGoal;

            charts.velocity.data.datasets[1].data = sortedMonths.map((_, i) => {
                return startCorpus + (monthlyGrowthNeeded * (i + 1));
            });
        }
    }

    // --- 3. UPDATE FINANCE CHARTS (Savings, Investment, Expenditure) ---
    charts.savings.data.labels = sortedMonths;
    charts.savings.data.datasets[0].data = sortedMonths.map(m => monthlyData[m].savings);
    
    charts.investment.data.labels = sortedMonths;
    charts.investment.data.datasets[0].data = sortedMonths.map(m => monthlyData[m].investment);
    
    charts.expenditure.data.labels = sortedMonths;
    charts.expenditure.data.datasets[0].data = sortedMonths.map(m => monthlyData[m].expenditure);

    // --- 4. UPDATE TOP KPIs ---
    if (data.rawExpenses && data.rawExpenses.length > 0) {
        let totalCredit = 0;
        let totalDebit = 0;
        let totalAssetGrowth = 0;

        data.rawExpenses.forEach(row => {
            totalCredit += (Number(row[1]) || 0);
            totalDebit += (Number(row[2]) || 0);
            totalAssetGrowth += row.slice(5, 12).reduce((a, b) => a + (Number(b) || 0), 0);
        });

        const netWorth = startCorpus + totalAssetGrowth + (totalCredit - totalDebit);
        const latestRow = data.rawExpenses[data.rawExpenses.length - 1];

        document.getElementById('kpi-wealth').innerText = '₹' + netWorth.toLocaleString();
        document.getElementById('kpi-expense').innerText = '₹' + totalDebit.toLocaleString();

        charts.nwPie.data.datasets[0].data = [
            Number(latestRow[5]) || 0, Number(latestRow[6]) || 0, Number(latestRow[7]) || 0,
            Number(latestRow[8]) || 0, Number(latestRow[9]) || 0, Number(latestRow[10]) || 0, Number(latestRow[11]) || 0
        ];
    }

    if (data.current && data.current.length > 0) {
        // We do NOT use [data.current.length - 1] here because 
        // the Apps Script already gave us the latest row.
        const latestRow = data.current; 

        // Mapping based on Current_State Tab Headers:
        // Index 1=Corpus, 2=Investment, 3=Emergency, 7=Liquid
        const latestLiquid = Number(latestRow[7]) || 0;
        const latestEmergency = Number(latestRow[3]) || 0;

        document.getElementById('kpi-liquid').innerText = '₹' + latestLiquid.toLocaleString();
        document.getElementById('kpi-emergency').innerText = '₹' + latestEmergency.toLocaleString();
    }

    // --- 5. PROCESS HEALTH & ROUTINE DATA ---
    if (data.rawHealth && data.rawHealth.length > 0) {
        const healthLabels = data.rawHealth.map(row => new Date(row[0]).toLocaleDateString());

        charts.fat.data.labels = healthLabels;
        charts.fat.data.datasets[0].data = data.rawHealth.map(row => (Number(row[7]) || 0) / 100);

        charts.muscle.data.labels = healthLabels;
        charts.muscle.data.datasets[0].data = data.rawHealth.map(row => (Number(row[10]) || 0) / 100);

        charts.mood.data.labels = healthLabels;
        charts.mood.data.datasets[0].data = data.rawHealth.map(row => Number(row[9]) || 0);

        charts.sleep.data.labels = healthLabels;
        charts.sleep.data.datasets[0].data = data.rawHealth.map(row => Number(row[2]) || 0);
    }

    // --- 6. APPLY TARGET DASHED LINES ---
    if (data.targets && data.targets.length > 0) {
        const immediateTarget = data.targets[0]; // Shortest period target for monthly lines

        charts.savings.data.datasets[1].data = new Array(sortedMonths.length).fill(Number(immediateTarget[5]) || 0);
        charts.investment.data.datasets[1].data = new Array(sortedMonths.length).fill(Number(immediateTarget[3]) || 0);
        charts.expenditure.data.datasets[1].data = new Array(sortedMonths.length).fill(Number(immediateTarget[13]) || 0);

        if (data.rawHealth && data.rawHealth.length > 0) {
            const hLen = data.rawHealth.length;
            charts.fat.data.datasets[1].data = new Array(hLen).fill((Number(immediateTarget[10]) || 0) / 100);
            charts.muscle.data.datasets[1].data = new Array(hLen).fill((Number(immediateTarget[11]) || 0) / 100);
        }
    }

    // --- 7. REFRESH ALL ---
    Object.keys(charts).forEach(key => {
        if (charts[key]) charts[key].update();
    });
}
