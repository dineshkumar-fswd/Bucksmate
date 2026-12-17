/* ==========================================================================
   BUCKSMATE — Central LocalStorage Store & Calculation Engine
   ========================================================================== */

const STORAGE_KEY = 'bucksmate_v1_data';
const LEGACY_KEY = 'moneymate_v1_data';

export const FONT_OPTIONS = {
  calibriVerdana: {
    id: 'calibriVerdana',
    label: 'Calibri & Verdana (Default)',
    stack: "'Calibri', 'Verdana', system-ui, -apple-system, sans-serif"
  },
  aptos: {
    id: 'aptos',
    label: 'Aptos',
    stack: "'Aptos', 'Calibri', 'Verdana', system-ui, sans-serif"
  },
  professional: {
    id: 'professional',
    label: 'Professional (Plus Jakarta Sans)',
    stack: "'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif"
  },
  google: {
    id: 'google',
    label: 'Google / YouTube (Roboto)',
    stack: "'Roboto', system-ui, -apple-system, sans-serif"
  },
  inter: {
    id: 'inter',
    label: 'Clean Modern (Inter)',
    stack: "'Inter', system-ui, -apple-system, sans-serif"
  },
  poppins: {
    id: 'poppins',
    label: 'Geometric (Poppins)',
    stack: "'Poppins', system-ui, -apple-system, sans-serif"
  },
  georgia: {
    id: 'georgia',
    label: 'Editorial Serif (Georgia)',
    stack: "Georgia, 'Times New Roman', Times, serif"
  }
};

export const DEFAULT_INCOME_TAGS = [
  'Salary',
  'Freelancing',
  'YouTube',
  'Business',
  'Interest',
  'Rental income',
  'Others'
];

export const INVESTMENT_CATEGORIES = [
  'Stocks',
  'Mutual funds',
  'Gold',
  'Fixed deposits',
  'Recurring deposits',
  'Cryptocurrency',
  'Other investments'
];

export function toLocalYMD(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function offsetDateYMD(daysOffset) {
  const dt = new Date();
  dt.setDate(dt.getDate() + daysOffset);
  return toLocalYMD(dt);
}

function defaultCategories() {
  return [
    { id: 'cat-exp-acc', type: 'expense', name: 'Accommodation', icon: '🏠', tags: ['Rent', 'Maintenance', 'Utilities'] },
    { id: 'cat-exp-fam', type: 'expense', name: 'Family', icon: '👨‍👩‍👧', tags: ['Parents', 'Gifts', 'Household'] },
    { id: 'cat-exp-gro', type: 'expense', name: 'Groceries', icon: '🛒', tags: ['Vegetables', 'Fruits', 'Dairy', 'Essentials'] },
    { id: 'cat-exp-jnk', type: 'expense', name: 'Junk Food', icon: '🍔', tags: ['Snacks', 'Fast Food', 'Desserts'] },
    { id: 'cat-exp-trn', type: 'expense', name: 'Transportation', icon: '🚗', tags: ['Fuel', 'Metro', 'Cab', 'Bus'] },
    { id: 'cat-exp-ins', type: 'expense', name: 'Insurance', icon: '🛡️', tags: ['Health', 'Life', 'Vehicle'] },
    { id: 'cat-exp-tea', type: 'expense', name: 'Tea & Coffee', icon: '☕', tags: ['Tea', 'Coffee', 'Cafe'] },
    { id: 'cat-exp-inv', type: 'expense', name: 'Investments', icon: '📈', tags: ['SIP', 'Gold', 'Deposit'] },
    { id: 'cat-exp-gym', type: 'expense', name: 'Gym & Fitness', icon: '🏋️', tags: ['Membership', 'Supplements', 'Gear'] },
    { id: 'cat-exp-per', type: 'expense', name: 'Personal', icon: '🧴', tags: ['Grooming', 'Clothing', 'Self-care'] },
    { id: 'cat-exp-ent', type: 'expense', name: 'Entertainment', icon: '🎬', tags: ['Movies', 'Streaming', 'Games'] },
    { id: 'cat-exp-emg', type: 'expense', name: 'Emergency Fund', icon: '🏦', tags: ['Medical', 'Reserve', 'Urgent'] },
    { id: 'cat-exp-oth', type: 'expense', name: 'Others', icon: '📦', tags: ['Misc', 'Other'] },

    { id: 'cat-inc-sal', type: 'income', name: 'Salary', icon: '💼', tags: ['Salary', 'Bonus'] },
    { id: 'cat-inc-frl', type: 'income', name: 'Freelancing', icon: '💻', tags: ['Freelancing', 'Consulting'] },
    { id: 'cat-inc-ytb', type: 'income', name: 'YouTube', icon: '▶️', tags: ['YouTube', 'Sponsorship'] },
    { id: 'cat-inc-biz', type: 'income', name: 'Business', icon: '🏢', tags: ['Business', 'Sales'] },
    { id: 'cat-inc-int', type: 'income', name: 'Interest', icon: '🏦', tags: ['Interest', 'Dividends'] },
    { id: 'cat-inc-rnt', type: 'income', name: 'Rental income', icon: '🏘️', tags: ['Rental income'] },
    { id: 'cat-inc-oth', type: 'income', name: 'Others', icon: '💰', tags: ['Others', 'Gift'] }
  ];
}

function defaultAccounts(withSeedBalances = true) {
  return [
    { id: 'acc-gpay', name: 'GPay', kind: 'UPI / Wallet', balance: withSeedBalances ? 15000 : 0 },
    { id: 'acc-cash', name: 'Cash', kind: 'Cash', balance: withSeedBalances ? 3000 : 0 }
  ];
}

function defaultSettings(setupDone = false) {
  return {
    username: 'Alex Morgan',
    theme: 'light',
    font: 'calibriVerdana',
    currency: '₹',
    setupDone,
    cardVisibility: {
      income: true,
      expenses: true,
      investments: true,
      budget: true,
      charts: true,
      budgetOverview: true,
      recentTransactions: true
    },
    celebratedPeriods: {}
  };
}

function createDemoState(setupDone = false) {
  const today = toLocalYMD(new Date());
  const d1 = offsetDateYMD(-1);
  const d3 = offsetDateYMD(-3);
  const d5 = offsetDateYMD(-5);
  const d10 = offsetDateYMD(-10);

  const now = new Date();
  const prevMonthDate = (monthsAgo, day = 10) => toLocalYMD(new Date(now.getFullYear(), now.getMonth() - monthsAgo, day));

  return {
    settings: defaultSettings(setupDone),
    accounts: defaultAccounts(true),
    categories: defaultCategories(),
    incomeTags: [...DEFAULT_INCOME_TAGS],
    transactions: [
      { id: 'tx-1', type: 'income', incomeType: 'Main income', amount: 35000, date: today, categoryId: 'cat-inc-sal', accountId: 'acc-gpay', tags: ['Salary'], comments: 'Monthly salary credit' },
      { id: 'tx-2', type: 'income', incomeType: 'Passive income', amount: 6500, date: d3, categoryId: 'cat-inc-ytb', accountId: 'acc-gpay', tags: ['YouTube', 'Freelancing'], comments: 'Creator payout & client review' },
      { id: 'tx-3', type: 'expense', amount: 1850, date: today, categoryId: 'cat-exp-gro', accountId: 'acc-gpay', tags: ['Vegetables', 'Dairy'], comments: 'Weekly fresh groceries' },
      { id: 'tx-4', type: 'expense', amount: 240, date: today, categoryId: 'cat-exp-tea', accountId: 'acc-cash', tags: ['Coffee'], comments: 'Morning espresso' },
      { id: 'tx-5', type: 'expense', amount: 950, date: d1, categoryId: 'cat-exp-trn', accountId: 'acc-gpay', tags: ['Fuel', 'Metro'], comments: 'Commute pass & fuel' },
      { id: 'tx-6', type: 'expense', amount: 1200, date: d5, categoryId: 'cat-exp-ent', accountId: 'acc-gpay', tags: ['Movies'], comments: 'Weekend cinema' },
      { id: 'tx-7', type: 'expense', amount: 2200, date: d10, categoryId: 'cat-exp-gym', accountId: 'acc-cash', tags: ['Membership'], comments: 'Monthly gym renewal' },
      { id: 'tx-p1', type: 'income', incomeType: 'Main income', amount: 32000, date: prevMonthDate(1, 5), categoryId: 'cat-inc-sal', accountId: 'acc-gpay', tags: ['Salary'], comments: 'Previous month salary' },
      { id: 'tx-p2', type: 'expense', amount: 14000, date: prevMonthDate(1, 12), categoryId: 'cat-exp-acc', accountId: 'acc-gpay', tags: ['Rent'], comments: 'Apartment rent' },
      { id: 'tx-p3', type: 'income', incomeType: 'Main income', amount: 35000, date: prevMonthDate(2, 5), categoryId: 'cat-inc-sal', accountId: 'acc-gpay', tags: ['Salary'], comments: 'Salary' },
      { id: 'tx-p4', type: 'expense', amount: 18000, date: prevMonthDate(2, 14), categoryId: 'cat-exp-gro', accountId: 'acc-gpay', tags: ['Essentials'], comments: 'Household & groceries' },
      { id: 'tx-p5', type: 'income', incomeType: 'Main income', amount: 28000, date: prevMonthDate(3, 5), categoryId: 'cat-inc-sal', accountId: 'acc-gpay', tags: ['Salary'], comments: 'Salary' },
      { id: 'tx-p6', type: 'expense', amount: 11000, date: prevMonthDate(3, 18), categoryId: 'cat-exp-trn', accountId: 'acc-cash', tags: ['Fuel'], comments: 'Travel & bills' }
    ],
    transfers: [
      { id: 'tr-1', fromId: 'acc-gpay', toId: 'acc-cash', amount: 2000, date: d3, notes: 'Cash withdrawal' }
    ],
    budgets: {
      period: { day: 2500, week: 8000, month: 25000, year: 300000 },
      categories: {
        'cat-exp-gro': 5000,
        'cat-exp-trn': 2000,
        'cat-exp-ent': 1500,
        'cat-exp-tea': 1000
      }
    },
    investments: [
      { id: 'inv-1', name: 'Nifty 50 Index Fund', category: 'Mutual funds', amount: 25000, currentValue: 28400, date: prevMonthDate(2, 10), notes: 'Long-term SIP' },
      { id: 'inv-2', name: 'Sovereign Gold Bond', category: 'Gold', amount: 12000, currentValue: 13150, date: prevMonthDate(1, 15), notes: 'Digital gold allocation' },
      { id: 'inv-3', name: 'Tech Bluechip Equity', category: 'Stocks', amount: 15000, currentValue: 14600, date: d10, notes: 'Long-term hold' }
    ]
  };
}

function createEmptyState(existingSettings = null) {
  return {
    settings: existingSettings
      ? { ...defaultSettings(true), ...existingSettings, setupDone: true, celebratedPeriods: {} }
      : defaultSettings(true),
    accounts: defaultAccounts(false),
    categories: defaultCategories(),
    incomeTags: [...DEFAULT_INCOME_TAGS],
    transactions: [],
    transfers: [],
    budgets: { period: { day: 0, week: 0, month: 0, year: 0 }, categories: {} },
    investments: []
  };
}

export const Store = {
  data: null,

  init() {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY);
    if (raw) {
      try {
        this.data = JSON.parse(raw);
        this.ensureIntegrity();
      } catch {
        this.data = createDemoState(false);
      }
    } else {
      this.data = createDemoState(false);
    }
    this.save();
    return this.getSnapshot();
  },

  ensureIntegrity() {
    if (!this.data.settings) this.data.settings = defaultSettings(false);
    if (typeof this.data.settings.setupDone !== 'boolean') this.data.settings.setupDone = false;
    if (!['light', 'dark', 'ivory', 'emerald'].includes(this.data.settings.theme)) {
      this.data.settings.theme = 'light';
    }
    if (!this.data.settings.font || !FONT_OPTIONS[this.data.settings.font]) {
      this.data.settings.font = 'calibriVerdana';
    }
    delete this.data.settings.customTheme;
    delete this.data.settings.customColors;
    if (!this.data.settings.cardVisibility) this.data.settings.cardVisibility = defaultSettings(true).cardVisibility;
    if (!this.data.settings.celebratedPeriods) this.data.settings.celebratedPeriods = {};
    if (!Array.isArray(this.data.accounts) || this.data.accounts.length === 0) {
      this.data.accounts = defaultAccounts(false);
    }
    if (!Array.isArray(this.data.categories)) this.data.categories = defaultCategories();
    if (!Array.isArray(this.data.incomeTags)) this.data.incomeTags = [...DEFAULT_INCOME_TAGS];
    if (!Array.isArray(this.data.transactions)) this.data.transactions = [];
    if (!Array.isArray(this.data.transfers)) this.data.transfers = [];
    if (!this.data.budgets) this.data.budgets = { period: { day: 0, week: 0, month: 0, year: 0 }, categories: {} };
    if (!this.data.budgets.period) this.data.budgets.period = { day: 0, week: 0, month: 0, year: 0 };
    if (!this.data.budgets.categories) this.data.budgets.categories = {};
    if (!Array.isArray(this.data.investments)) this.data.investments = [];
  },

  getSnapshot() {
    return JSON.parse(JSON.stringify(this.data));
  },

  save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
  },

  startFromScratch(username, currency) {
    const prevTheme = this.data?.settings?.theme || 'light';
    const prevFont = this.data?.settings?.font || 'calibriVerdana';
    this.data = createEmptyState({
      ...defaultSettings(true),
      username: (username || '').trim() || 'User',
      currency: currency || '₹',
      theme: prevTheme,
      font: prevFont,
      setupDone: true
    });
    this.save();
    return this.getSnapshot();
  },

  keepSampleWithProfile(username, currency) {
    this.data.settings.username = (username || '').trim() || this.data.settings.username || 'User';
    this.data.settings.currency = currency || this.data.settings.currency || '₹';
    this.data.settings.setupDone = true;
    this.save();
    return this.getSnapshot();
  },

  resetDemo() {
    const prevSettings = { ...this.data.settings, setupDone: true, celebratedPeriods: {} };
    this.data = createDemoState(true);
    this.data.settings = prevSettings;
    this.save();
    return this.getSnapshot();
  },

  clearAll() {
    this.data = createEmptyState({ ...this.data.settings, setupDone: true });
    this.save();
    return this.getSnapshot();
  },

  formatMoney(val, dataObj = null) {
    const src = dataObj || this.data;
    const curr = src?.settings?.currency || '₹';
    const num = Number(val) || 0;
    const abs = Math.abs(num);
    const formatted = abs.toLocaleString('en-IN', {
      minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2
    });
    return num < 0 ? `-${curr}${formatted}` : `${curr}${formatted}`;
  },

  getCategory(catId, dataObj = null) {
    const src = dataObj || this.data;
    return src.categories.find(c => c.id === catId) || {
      id: catId,
      name: 'Uncategorized',
      icon: '🏷️',
      type: 'expense',
      tags: []
    };
  },

  getAccount(accId, dataObj = null) {
    const src = dataObj || this.data;
    return src.accounts.find(a => a.id === accId) || {
      id: accId,
      name: 'Unknown Account',
      kind: 'Account',
      balance: 0
    };
  },

  getTotalBalance(dataObj = null) {
    const src = dataObj || this.data;
    return src.accounts.reduce((sum, a) => sum + (Number(a.balance) || 0), 0);
  },

  getPeriodBounds(period, customStart = null, customEnd = null) {
    const now = new Date();
    const todayYMD = toLocalYMD(now);

    if (period === 'day') return { start: todayYMD, end: todayYMD, label: 'Today' };
    if (period === 'week') {
      const startDt = new Date(now);
      const dayOfWeek = startDt.getDay();
      startDt.setDate(startDt.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
      const endDt = new Date(startDt);
      endDt.setDate(startDt.getDate() + 6);
      return { start: toLocalYMD(startDt), end: toLocalYMD(endDt), label: 'This week' };
    }
    if (period === 'month') {
      return {
        start: toLocalYMD(new Date(now.getFullYear(), now.getMonth(), 1)),
        end: toLocalYMD(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
        label: 'This month'
      };
    }
    if (period === 'year') {
      return {
        start: toLocalYMD(new Date(now.getFullYear(), 0, 1)),
        end: toLocalYMD(new Date(now.getFullYear(), 11, 31)),
        label: 'This year'
      };
    }
    if (period === 'custom') {
      let s = customStart || '1900-01-01';
      let e = customEnd || '2999-12-31';
      if (s > e) [s, e] = [e, s];
      return { start: s, end: e, label: 'Custom range' };
    }
    return { start: '1900-01-01', end: '2999-12-31', label: 'All time' };
  },

  filterTransactionsByPeriod(period, customStart = null, customEnd = null, dataObj = null) {
    const src = dataObj || this.data;
    if (period === 'all') return [...src.transactions];
    const { start, end } = this.getPeriodBounds(period, customStart, customEnd);
    return src.transactions.filter(tx => tx.date >= start && tx.date <= end);
  },

  sumByType(txList, type) {
    return txList.filter(tx => tx.type === type).reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);
  },

  applyAccountDelta(accountId, delta) {
    const acc = this.data.accounts.find(a => a.id === accountId);
    if (acc) acc.balance = Math.round(((Number(acc.balance) || 0) + delta) * 100) / 100;
  },

  addTransaction(txInput) {
    const tx = {
      id: 'tx-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      ...txInput,
      amount: Number(txInput.amount)
    };
    this.data.transactions.unshift(tx);
    this.applyAccountDelta(tx.accountId, tx.type === 'income' ? tx.amount : -tx.amount);
    this.save();
    return this.getSnapshot();
  },

  updateTransaction(id, txInput) {
    const idx = this.data.transactions.findIndex(t => t.id === id);
    if (idx === -1) return this.getSnapshot();
    const oldTx = this.data.transactions[idx];
    this.applyAccountDelta(oldTx.accountId, oldTx.type === 'income' ? -oldTx.amount : oldTx.amount);

    const updated = { ...oldTx, ...txInput, amount: Number(txInput.amount) };
    this.data.transactions[idx] = updated;
    this.applyAccountDelta(updated.accountId, updated.type === 'income' ? updated.amount : -updated.amount);
    this.save();
    return this.getSnapshot();
  },

  deleteTransaction(id) {
    const idx = this.data.transactions.findIndex(t => t.id === id);
    if (idx === -1) return this.getSnapshot();
    const oldTx = this.data.transactions[idx];
    this.applyAccountDelta(oldTx.accountId, oldTx.type === 'income' ? -oldTx.amount : oldTx.amount);
    this.data.transactions.splice(idx, 1);
    this.save();
    return this.getSnapshot();
  },

  addTransfer({ fromId, toId, amount, date, notes }) {
    const amt = Number(amount);
    const tr = { id: 'tr-' + Date.now(), fromId, toId, amount: amt, date, notes: notes || '' };
    this.applyAccountDelta(fromId, -amt);
    this.applyAccountDelta(toId, amt);
    this.data.transfers.unshift(tr);
    this.save();
    return this.getSnapshot();
  },

  deleteTransfer(id) {
    const idx = this.data.transfers.findIndex(t => t.id === id);
    if (idx === -1) return this.getSnapshot();
    const tr = this.data.transfers[idx];
    this.applyAccountDelta(tr.fromId, tr.amount);
    this.applyAccountDelta(tr.toId, -tr.amount);
    this.data.transfers.splice(idx, 1);
    this.save();
    return this.getSnapshot();
  },

  getInvestmentStats(dataObj = null) {
    const src = dataObj || this.data;
    let invested = 0;
    let current = 0;
    src.investments.forEach(inv => {
      const invAmt = Number(inv.amount) || 0;
      const curAmt = inv.currentValue !== null && inv.currentValue !== undefined && inv.currentValue !== ''
        ? Number(inv.currentValue)
        : invAmt;
      invested += invAmt;
      current += curAmt;
    });
    const pnl = current - invested;
    const pct = invested > 0 ? (pnl / invested) * 100 : 0;
    return { invested, current, pnl, pct };
  },

  checkCompletedPeriodBudgetWin() {
    if (!this.data.settings.setupDone) return null;
    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const yKey = `day:${toLocalYMD(yesterday)}`;

    const prevMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
    const prevMonthStart = new Date(prevMonthEnd.getFullYear(), prevMonthEnd.getMonth(), 1);
    const mKey = `month:${prevMonthStart.getFullYear()}-${String(prevMonthStart.getMonth() + 1).padStart(2, '0')}`;

    const monthBudget = Number(this.data.budgets.period.month) || 0;
    if (monthBudget > 0 && !this.data.settings.celebratedPeriods[mKey]) {
      const start = toLocalYMD(prevMonthStart);
      const end = toLocalYMD(prevMonthEnd);
      const spent = this.sumByType(this.data.transactions.filter(t => t.date >= start && t.date <= end), 'expense');
      if (spent > 0 && spent <= monthBudget) {
        this.data.settings.celebratedPeriods[mKey] = true;
        this.save();
        return { periodLabel: 'Last Month Budget', budget: monthBudget, spent, remaining: monthBudget - spent };
      }
    }

    const dayBudget = Number(this.data.budgets.period.day) || 0;
    if (dayBudget > 0 && !this.data.settings.celebratedPeriods[yKey]) {
      const ymd = toLocalYMD(yesterday);
      const spent = this.sumByType(this.data.transactions.filter(t => t.date === ymd), 'expense');
      if (spent > 0 && spent <= dayBudget) {
        this.data.settings.celebratedPeriods[yKey] = true;
        this.save();
        return { periodLabel: 'Yesterday’s Daily Budget', budget: dayBudget, spent, remaining: dayBudget - spent };
      }
    }

    return null;
  }
};
