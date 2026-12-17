import React, { useCallback, useEffect, useState } from 'react';
import { Store, FONT_OPTIONS } from './utils/store.js';
import { SpreadsheetExporter } from './utils/excel.js';
import { CelebrationOverlay } from './components/Celebration.jsx';
import {
  WelcomeModal,
  TransactionModal,
  AccountModal,
  TransferModal,
  CategoryModal,
  InvestmentModal
} from './components/Modals.jsx';
import {
  DashboardView,
  IncomeView,
  ExpensesView,
  TransactionsView,
  AccountsView,
  CategoriesView,
  BudgetsView,
  InvestmentsView,
  ReportsView,
  SettingsView
} from './pages/Views.jsx';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: '⊞' },
  { id: 'income', label: 'Income', icon: '↑' },
  { id: 'expenses', label: 'Expenses', icon: '↓' },
  { id: 'transactions', label: 'Transactions', icon: '≡' },
  { id: 'accounts', label: 'Accounts', icon: '◫' },
  { id: 'categories', label: 'Categories', icon: '◈' },
  { id: 'budgets', label: 'Budget Planner', icon: '◎' },
  { id: 'investments', label: 'Investments', icon: '↗' },
  { id: 'reports', label: 'Reports & Analytics', icon: '▤' },
  { id: 'settings', label: 'Settings', icon: '⚙' }
];

const THEME_META = {
  light: { label: 'Light', color: '#f5f6f8' },
  dark: { label: 'Black', color: '#050507' },
  ivory: { label: 'Warm Ivory', color: '#faf6ef' },
  emerald: { label: 'Emerald Obsidian', color: '#07130f' }
};

const THEME_ORDER = ['light', 'dark', 'ivory', 'emerald'];

export default function App() {
  const [data, setData] = useState(() => Store.init());
  const [currentView, setCurrentView] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [ledgerAccountFilter, setLedgerAccountFilter] = useState('all');

  const [txModal, setTxModal] = useState(null);
  const [accModal, setAccModal] = useState(null);
  const [transferModal, setTransferModal] = useState(null);
  const [catModal, setCatModal] = useState(null);
  const [invModal, setInvModal] = useState(null);
  const [celebrationInfo, setCelebrationInfo] = useState(null);
  const [toasts, setToasts] = useState([]);

  const toast = useCallback((message) => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 2600);
  }, []);

  useEffect(() => {
    const theme = data.settings.theme || 'light';
    document.body.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta && THEME_META[theme]) meta.setAttribute('content', THEME_META[theme].color);
  }, [data.settings.theme]);

  useEffect(() => {
    const fontKey = data.settings.font || 'calibriVerdana';
    const fontObj = FONT_OPTIONS[fontKey] || FONT_OPTIONS.calibriVerdana;
    document.documentElement.style.setProperty('--font-main', fontObj.stack);
  }, [data.settings.font]);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then(regs => regs.forEach(reg => reg.unregister())).catch(() => {});
    }

    const win = Store.checkCompletedPeriodBudgetWin();
    if (win) setTimeout(() => setCelebrationInfo(win), 500);

    const onKey = (e) => {
      if (e.key === 'Escape') {
        setTxModal(null);
        setAccModal(null);
        setTransferModal(null);
        setCatModal(null);
        setInvModal(null);
        setCelebrationInfo(null);
        setSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const navigate = (viewId) => {
    if (viewId !== 'transactions') setLedgerAccountFilter('all');
    setCurrentView(viewId);
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const actions = {
    navigate,

    quickEditUsername: () => {
      const next = prompt('Enter your name:', data.settings.username || '');
      if (next !== null && next.trim()) {
        Store.data.settings.username = next.trim();
        Store.save();
        setData(Store.getSnapshot());
        toast('Name updated');
      }
    },

    setTheme: (theme) => {
      Store.data.settings.theme = theme;
      Store.save();
      setData(Store.getSnapshot());
      toast(`Theme switched to ${THEME_META[theme]?.label || theme}`);
    },

    cycleTheme: () => {
      const cur = data.settings.theme || 'light';
      const idx = THEME_ORDER.indexOf(cur);
      const next = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
      actions.setTheme(next);
    },

    setFont: (fontId) => {
      Store.data.settings.font = fontId;
      Store.save();
      setData(Store.getSnapshot());
      toast(`Font updated to ${FONT_OPTIONS[fontId]?.label || fontId}`);
    },

    saveProfile: (username, currency) => {
      Store.data.settings.username = username;
      Store.data.settings.currency = currency;
      Store.save();
      setData(Store.getSnapshot());
      toast('Profile saved');
    },

    toggleDashboardCard: (key, checked) => {
      Store.data.settings.cardVisibility[key] = checked;
      Store.save();
      setData(Store.getSnapshot());
    },

    exportSpreadsheet: () => {
      SpreadsheetExporter.exportODS(Store.data);
      toast('Exported multi-sheet spreadsheet (.ods)');
    },

    exportCSV: () => {
      SpreadsheetExporter.exportCSV(Store.data);
      toast('Exported transactions (.csv)');
    },

    loadDemoData: () => {
      if (!confirm('Replace current data with sample portfolio data?')) return;
      setData(Store.resetDemo());
      toast('Sample data loaded');
    },

    clearAllData: () => {
      if (!confirm('Delete all transactions, investments & reset balances to 0?')) return;
      setData(Store.clearAll());
      toast('Started fresh from scratch');
    },

    openTxModal: (type = 'expense', editTx = null) => setTxModal({ type, editTx }),

    deleteTransaction: (id) => {
      if (!confirm('Delete this transaction? Account balance will update automatically.')) return;
      setData(Store.deleteTransaction(id));
      toast('Transaction deleted');
    },

    openAccountModal: (editAccount = null) => setAccModal({ editAccount }),

    deleteAccount: (id) => {
      if (Store.data.accounts.length <= 1) {
        toast('Keep at least one account');
        return;
      }
      if (!confirm('Delete this account?')) return;
      Store.data.accounts = Store.data.accounts.filter(a => a.id !== id);
      Store.save();
      setData(Store.getSnapshot());
      toast('Account deleted');
    },

    viewAccountLedger: (accId) => {
      setLedgerAccountFilter(accId);
      setCurrentView('transactions');
      setSidebarOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    openTransferModal: (fromId = null) => {
      if (Store.data.accounts.length < 2) {
        toast('Create at least 2 accounts to transfer funds');
        return;
      }
      setTransferModal({ fromId });
    },

    deleteTransfer: (id) => {
      if (!confirm('Reverse and delete this transfer?')) return;
      setData(Store.deleteTransfer(id));
      toast('Transfer reversed');
    },

    openCategoryModal: (defaultType = 'expense', editCategory = null) => setCatModal({ defaultType, editCategory }),

    reorderCategory: (draggedId, targetId) => {
      const cats = Store.data.categories;
      const fromIdx = cats.findIndex(c => c.id === draggedId);
      const toIdx = cats.findIndex(c => c.id === targetId);
      if (fromIdx === -1 || toIdx === -1) return;
      const [moved] = cats.splice(fromIdx, 1);
      cats.splice(toIdx, 0, moved);
      Store.save();
      setData(Store.getSnapshot());
      toast('Category order updated');
    },

    moveCategory: (catId, type, direction) => {
      const typeList = Store.data.categories.filter(c => c.type === type);
      const pos = typeList.findIndex(c => c.id === catId);
      const swapPos = pos + direction;
      if (pos === -1 || swapPos < 0 || swapPos >= typeList.length) return;
      const gA = Store.data.categories.findIndex(c => c.id === typeList[pos].id);
      const gB = Store.data.categories.findIndex(c => c.id === typeList[swapPos].id);
      const tmp = Store.data.categories[gA];
      Store.data.categories[gA] = Store.data.categories[gB];
      Store.data.categories[gB] = tmp;
      Store.save();
      setData(Store.getSnapshot());
    },

    addTagToCategory: (catId) => {
      const tag = prompt('Enter new tag name:');
      if (!tag || !tag.trim()) return;
      const cat = Store.data.categories.find(c => c.id === catId);
      if (!cat) return;
      if (!Array.isArray(cat.tags)) cat.tags = [];
      const clean = tag.trim();
      if (!cat.tags.includes(clean)) {
        cat.tags.push(clean);
        Store.save();
        setData(Store.getSnapshot());
        toast(`Added tag "${clean}"`);
      }
    },

    removeTagFromCategory: (catId, tagName) => {
      const cat = Store.data.categories.find(c => c.id === catId);
      if (!cat || !cat.tags) return;
      cat.tags = cat.tags.filter(t => t !== tagName);
      Store.save();
      setData(Store.getSnapshot());
    },

    deleteCategory: (id) => {
      const cat = Store.getCategory(id);
      const count = Store.data.categories.filter(c => c.type === cat.type).length;
      if (count <= 1) {
        toast(`Keep at least one ${cat.type} category`);
        return;
      }
      if (!confirm(`Delete category "${cat.name}"?`)) return;
      Store.data.categories = Store.data.categories.filter(c => c.id !== id);
      delete Store.data.budgets.categories[id];
      Store.save();
      setData(Store.getSnapshot());
      toast('Category deleted');
    },

    updatePeriodBudget: (key, val) => {
      Store.data.budgets.period[key] = Math.max(0, Number(val) || 0);
      Store.save();
      setData(Store.getSnapshot());
    },

    updateCategoryBudget: (catId, val) => {
      const amt = Math.max(0, Number(val) || 0);
      if (amt === 0) delete Store.data.budgets.categories[catId];
      else Store.data.budgets.categories[catId] = amt;
      Store.save();
      setData(Store.getSnapshot());
    },

    triggerManualCelebration: () => {
      const monthLimit = Number(Store.data.budgets.period.month) || 0;
      const monthSpent = Store.sumByType(Store.filterTransactionsByPeriod('month'), 'expense');

      if (monthLimit > 0 && monthSpent <= monthLimit) {
        if (monthSpent === 0) {
          toast('Log at least one expense first before celebrating!');
          return;
        }
        setCelebrationInfo({ periodLabel: 'Monthly Budget', budget: monthLimit, spent: monthSpent, remaining: monthLimit - monthSpent });
        return;
      }

      const monthTxs = Store.filterTransactionsByPeriod('month');
      for (const [catId, cap] of Object.entries(Store.data.budgets.categories || {})) {
        const cLimit = Number(cap) || 0;
        const cSpent = monthTxs.filter(t => t.type === 'expense' && t.categoryId === catId).reduce((s, t) => s + t.amount, 0);
        if (cLimit > 0 && cSpent > 0 && cSpent <= cLimit) {
          setCelebrationInfo({ periodLabel: `${Store.getCategory(catId).name} Budget`, budget: cLimit, spent: cSpent, remaining: cLimit - cSpent });
          return;
        }
      }

      toast('Set a budget and stay under it (with logged expenses) to celebrate!');
    },

    openInvestmentModal: (editInvestment = null) => setInvModal({ editInvestment }),

    deleteInvestment: (id) => {
      if (!confirm('Delete this investment record?')) return;
      Store.data.investments = Store.data.investments.filter(i => i.id !== id);
      Store.save();
      setData(Store.getSnapshot());
      toast('Investment deleted');
    }
  };

  const totalBal = Store.getTotalBalance(data);
  const activeNavMeta = NAV_ITEMS.find(n => n.id === currentView) || NAV_ITEMS[0];
  const isLight = (data.settings.theme || 'light') === 'light';

  return (
    <div className="app-shell">
      {sidebarOpen && <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />}

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">B</div>
          <div className="brand-name" style={{ flex: 1 }}>BucksMate</div>
          <button type="button" className="icon-btn mobile-only" onClick={() => setSidebarOpen(false)} aria-label="Close menu">✕</button>
        </div>

        <div className="sidebar-quick-actions">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => actions.openTxModal('expense')}>− Expense</button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => actions.openTxModal('income')}>+ Income</button>
        </div>

        <div className="sidebar-excel-wrap">
          <button type="button" className="btn btn-outline btn-sm" style={{ width: '100%' }} onClick={actions.exportSpreadsheet}>
            Export Spreadsheet (.ods)
          </button>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map(item => (
            <button key={item.id} type="button" className={`nav-item ${currentView === item.id ? 'active' : ''}`} onClick={() => navigate(item.id)}>
              <span style={{ width: '18px', textAlign: 'center' }}>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user-card" onClick={() => navigate('settings')}>
            <div className="avatar-circle">{((data.settings.username || 'U').trim()[0] || 'U').toUpperCase()}</div>
            <div className="sidebar-user-name">{data.settings.username}</div>
          </div>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-left">
            <button type="button" className="icon-btn mobile-only" onClick={() => setSidebarOpen(true)} aria-label="Open menu">☰</button>
            <div className="topbar-brand-mobile">
              <div className="brand-mark" style={{ width: '28px', height: '28px', fontSize: '0.9rem' }}>B</div>
              <span>BucksMate</span>
            </div>
            <span className="topbar-view-title">{activeNavMeta.label}</span>
          </div>

          <div className="topbar-right">
            <div className="top-balance-pill" onClick={() => navigate('accounts')} title="Total Balance">
              <span className="pill-label">Balance</span>
              <strong className="pill-value">{Store.formatMoney(totalBal, data)}</strong>
            </div>

            <button type="button" className="icon-btn" onClick={actions.cycleTheme} title="Switch theme" aria-label="Switch theme">
              {isLight || data.settings.theme === 'ivory' ? '☾' : '☀'}
            </button>

            <button type="button" className="btn btn-outline btn-sm desktop-only" onClick={() => actions.openTransferModal()}>
              ⇄ Transfer
            </button>
          </div>
        </header>

        <main className="content-wrap">
          {currentView === 'dashboard' && <DashboardView key="dashboard" data={data} actions={actions} />}
          {currentView === 'income' && <IncomeView key="income" data={data} actions={actions} />}
          {currentView === 'expenses' && <ExpensesView key="expenses" data={data} actions={actions} />}
          {currentView === 'transactions' && <TransactionsView key={`tx-${ledgerAccountFilter}`} data={data} actions={actions} initialAccountFilter={ledgerAccountFilter} />}
          {currentView === 'accounts' && <AccountsView key="accounts" data={data} actions={actions} />}
          {currentView === 'categories' && <CategoriesView key="categories" data={data} actions={actions} />}
          {currentView === 'budgets' && <BudgetsView key="budgets" data={data} actions={actions} />}
          {currentView === 'investments' && <InvestmentsView key="investments" data={data} actions={actions} />}
          {currentView === 'reports' && <ReportsView key="reports" data={data} actions={actions} />}
          {currentView === 'settings' && <SettingsView key="settings" data={data} actions={actions} />}
        </main>

        <footer className="app-footer">
          <span>
            Developed and maintained by{' '}
            <a
              href="https://dineshkumarfswd.netlify.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="app-footer-link"
            >
              Dinesh Kumar ↗
            </a>
          </span>
        </footer>
      </div>

      <nav className="mobile-bottom-nav" aria-label="Mobile Navigation">
        <button type="button" className={`mobile-nav-btn ${currentView === 'dashboard' ? 'active' : ''}`} onClick={() => navigate('dashboard')}>
          <span style={{ fontSize: '1.1rem' }}>⊞</span>
          <span>Home</span>
        </button>
        <button type="button" className={`mobile-nav-btn ${currentView === 'income' ? 'active' : ''}`} onClick={() => navigate('income')}>
          <span style={{ fontSize: '1.1rem' }}>↑</span>
          <span>Income</span>
        </button>
        <button type="button" className="mobile-nav-fab" onClick={() => actions.openTxModal('expense')} aria-label="Quick Add">+</button>
        <button type="button" className={`mobile-nav-btn ${currentView === 'expenses' ? 'active' : ''}`} onClick={() => navigate('expenses')}>
          <span style={{ fontSize: '1.1rem' }}>↓</span>
          <span>Expenses</span>
        </button>
        <button type="button" className={`mobile-nav-btn ${sidebarOpen ? 'active' : ''}`} onClick={() => setSidebarOpen(true)}>
          <span style={{ fontSize: '1.1rem' }}>☰</span>
          <span>More</span>
        </button>
      </nav>

      {!data.settings.setupDone && (
        <WelcomeModal
          initialName={data.settings.username}
          initialCurrency={data.settings.currency}
          onStartFresh={(name, curr) => {
            setData(Store.startFromScratch(name, curr));
            toast('Default data cleared — ready from scratch!');
          }}
          onKeepSample={(name, curr) => {
            setData(Store.keepSampleWithProfile(name, curr));
            toast(`Welcome, ${name}`);
          }}
        />
      )}

      {txModal && (
        <TransactionModal
          data={data}
          initialType={txModal.type}
          editTx={txModal.editTx}
          onClose={() => setTxModal(null)}
          onSave={({ id, payload }) => {
            if (id) {
              setData(Store.updateTransaction(id, payload));
              toast('Entry updated');
            } else {
              setData(Store.addTransaction(payload));
              toast(`${payload.type === 'income' ? 'Income' : 'Expense'} saved`);
            }
            setTxModal(null);
          }}
        />
      )}

      {accModal && (
        <AccountModal
          editAccount={accModal.editAccount}
          onClose={() => setAccModal(null)}
          onSave={({ id, name, kind, balance }) => {
            if (id) {
              const acc = Store.data.accounts.find(a => a.id === id);
              if (acc) { acc.name = name; acc.kind = kind; acc.balance = balance; }
              toast('Account updated');
            } else {
              Store.data.accounts.push({ id: 'acc-' + Date.now(), name, kind, balance });
              toast(`Account "${name}" added`);
            }
            Store.save();
            setData(Store.getSnapshot());
            setAccModal(null);
          }}
        />
      )}

      {transferModal && (
        <TransferModal
          data={data}
          initialFromId={transferModal.fromId}
          onClose={() => setTransferModal(null)}
          onSave={(trInput) => {
            setData(Store.addTransfer(trInput));
            setTransferModal(null);
            toast('Transfer completed');
          }}
        />
      )}

      {catModal && (
        <CategoryModal
          defaultType={catModal.defaultType}
          editCategory={catModal.editCategory}
          onClose={() => setCatModal(null)}
          onSave={({ id, type, name, icon, tags }) => {
            if (id) {
              const cat = Store.data.categories.find(c => c.id === id);
              if (cat) { cat.name = name; cat.icon = icon; cat.tags = tags; }
              toast('Category updated');
            } else {
              Store.data.categories.push({ id: 'cat-' + Date.now(), type, name, icon, tags });
              toast(`Category "${name}" created`);
            }
            Store.save();
            setData(Store.getSnapshot());
            setCatModal(null);
          }}
        />
      )}

      {invModal && (
        <InvestmentModal
          editInvestment={invModal.editInvestment}
          onClose={() => setInvModal(null)}
          onSave={({ id, payload }) => {
            if (id) {
              const idx = Store.data.investments.findIndex(i => i.id === id);
              if (idx !== -1) Store.data.investments[idx] = { ...Store.data.investments[idx], ...payload };
              toast('Investment updated');
            } else {
              Store.data.investments.unshift({ id: 'inv-' + Date.now(), ...payload });
              toast('Investment added');
            }
            Store.save();
            setData(Store.getSnapshot());
            setInvModal(null);
          }}
        />
      )}

      <CelebrationOverlay info={celebrationInfo} data={data} onClose={() => setCelebrationInfo(null)} />

      <div className="toast-stack">
        {toasts.map(t => <div key={t.id} className="toast">{t.message}</div>)}
      </div>
    </div>
  );
}
