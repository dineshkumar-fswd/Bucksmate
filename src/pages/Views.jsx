import React, { useMemo, useState } from 'react';
import { Store, FONT_OPTIONS, INVESTMENT_CATEGORIES, toLocalYMD } from '../utils/store.js';
import { FlowBarChart, SavingsLineChart, CategoryDoughnutChart, getChartPalette } from '../components/Charts.jsx';
import { AnimatedMoney, ResponsiveTxList } from '../components/Common.jsx';

function groupExpensesByCategory(txList, data) {
  const map = {};
  txList.filter(t => t.type === 'expense').forEach(t => {
    const cat = Store.getCategory(t.categoryId, data);
    if (!map[cat.id]) map[cat.id] = { name: `${cat.icon} ${cat.name}`, value: 0 };
    map[cat.id].value += Number(t.amount) || 0;
  });
  return Object.values(map).sort((a, b) => b.value - a.value);
}

function buildChartBuckets(period, data) {
  const now = new Date();
  const labels = [];
  const incomes = [];
  const expenses = [];

  if (period === 'day') {
    for (let i = 6; i >= 0; i--) {
      const dt = new Date(now);
      dt.setDate(now.getDate() - i);
      const ymd = toLocalYMD(dt);
      labels.push(dt.toLocaleDateString('en-US', { weekday: 'short' }));
      const dayTx = data.transactions.filter(t => t.date === ymd);
      incomes.push(Store.sumByType(dayTx, 'income'));
      expenses.push(Store.sumByType(dayTx, 'expense'));
    }
    return { labels, incomes, expenses, subtitle: 'Last 7 days (Daily)' };
  }

  if (period === 'week') {
    for (let w = 5; w >= 0; w--) {
      const ref = new Date(now);
      ref.setDate(now.getDate() - w * 7);
      const dow = ref.getDay();
      const mon = new Date(ref);
      mon.setDate(ref.getDate() - (dow === 0 ? 6 : dow - 1));
      const sun = new Date(mon);
      sun.setDate(mon.getDate() + 6);
      const sYmd = toLocalYMD(mon);
      const eYmd = toLocalYMD(sun);
      labels.push(`${mon.getDate()}/${mon.getMonth() + 1}`);
      const wTx = data.transactions.filter(t => t.date >= sYmd && t.date <= eYmd);
      incomes.push(Store.sumByType(wTx, 'income'));
      expenses.push(Store.sumByType(wTx, 'expense'));
    }
    return { labels, incomes, expenses, subtitle: 'Last 6 weeks (Weekly)' };
  }

  if (period === 'year') {
    const curY = now.getFullYear();
    for (let y = curY - 3; y <= curY; y++) {
      labels.push(String(y));
      const yTx = data.transactions.filter(t => t.date >= `${y}-01-01` && t.date <= `${y}-12-31`);
      incomes.push(Store.sumByType(yTx, 'income'));
      expenses.push(Store.sumByType(yTx, 'expense'));
    }
    return { labels, incomes, expenses, subtitle: 'Yearly comparison' };
  }

  for (let m = 5; m >= 0; m--) {
    const dt = new Date(now.getFullYear(), now.getMonth() - m, 1);
    const start = toLocalYMD(dt);
    const end = toLocalYMD(new Date(dt.getFullYear(), dt.getMonth() + 1, 0));
    labels.push(dt.toLocaleDateString('en-US', { month: 'short' }));
    const mTx = data.transactions.filter(t => t.date >= start && t.date <= end);
    incomes.push(Store.sumByType(mTx, 'income'));
    expenses.push(Store.sumByType(mTx, 'expense'));
  }
  return { labels, incomes, expenses, subtitle: 'Last 6 months (Monthly)' };
}

function matchesSearch(tx, query, data) {
  if (!query) return true;
  const cat = Store.getCategory(tx.categoryId, data).name;
  const acc = Store.getAccount(tx.accountId, data).name;
  const tags = (tx.tags || []).join(' ');
  return `${cat} ${acc} ${tags} ${tx.comments || ''} ${tx.incomeType || ''} ${tx.amount}`.toLowerCase().includes(query);
}

export function DashboardView({ data, actions }) {
  const [period, setPeriod] = useState('month');
  const [customStart, setCustomStart] = useState(() => toLocalYMD(new Date(new Date().getFullYear(), new Date().getMonth(), 1)));
  const [customEnd, setCustomEnd] = useState(() => toLocalYMD(new Date()));

  const txs = useMemo(() => Store.filterTransactionsByPeriod(period, customStart, customEnd, data), [data, period, customStart, customEnd]);
  const totalBal = Store.getTotalBalance(data);
  const totalInc = Store.sumByType(txs, 'income');
  const totalExp = Store.sumByType(txs, 'expense');
  const invStats = Store.getInvestmentStats(data);

  const budgetKey = ['day', 'week', 'month', 'year'].includes(period) ? period : 'month';
  const budgetLimit = Number(data.budgets.period[budgetKey]) || 0;
  const budgetExp = budgetKey === period ? totalExp : Store.sumByType(Store.filterTransactionsByPeriod(budgetKey, null, null, data), 'expense');
  const remainingBudget = budgetLimit > 0 ? budgetLimit - budgetExp : 0;

  const vis = data.settings.cardVisibility;
  const buckets = useMemo(() => buildChartBuckets(period === 'custom' ? 'month' : period, data), [data, period]);
  const catItems = useMemo(() => groupExpensesByCategory(txs, data), [txs, data]);
  const catTotal = catItems.reduce((s, i) => s + i.value, 0);
  const palette = getChartPalette(data.settings.theme);

  const recent = [...txs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  const pct = budgetLimit > 0 ? Math.min(100, Math.round((budgetExp / budgetLimit) * 100)) : 0;
  const budgetStatusClass = remainingBudget < 0 ? 'over' : pct >= 85 ? 'warn' : 'safe';
  const monthTxs = useMemo(() => Store.filterTransactionsByPeriod('month', null, null, data), [data]);
  const hour = new Date().getHours();
  const timeGreeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="view-animate">
      <div className="home-hero-card">
        <span className="home-greeting-pill">{timeGreeting}</span>
        <div className="home-name-row">
          <h1 className="home-username">{data.settings.username}</h1>
          <button type="button" className="inline-edit-btn" onClick={actions.quickEditUsername} title="Edit name" aria-label="Edit name">
            ✎
          </button>
        </div>

        <div className="home-balance-block">
          <span className="home-balance-label">Available Balance</span>
          <div className="home-balance-amount" onClick={() => actions.navigate('accounts')} style={{ cursor: 'pointer' }}>
            <AnimatedMoney value={totalBal} data={data} />
          </div>
          <div className="home-account-chips">
            {data.accounts.map(acc => (
              <button
                key={acc.id}
                type="button"
                className="home-acc-pill"
                onClick={() => actions.viewAccountLedger(acc.id)}
              >
                <span className="muted">{acc.name}:</span>
                <span>{Store.formatMoney(acc.balance, data)}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="home-hero-actions">
          <button type="button" className="btn btn-primary" onClick={() => actions.openTxModal('expense')}>
            − Add Expense
          </button>
          <button type="button" className="btn btn-outline" onClick={() => actions.openTxModal('income')}>
            + Add Income
          </button>
          <button type="button" className="btn btn-outline" onClick={() => actions.openTransferModal()}>
            ⇄ Transfer
          </button>
        </div>
      </div>

      <div className="toolbar-card toolbar-center">
        <div className="period-pills">
          {[
            { id: 'day', label: 'Today' },
            { id: 'week', label: 'This week' },
            { id: 'month', label: 'This month' },
            { id: 'year', label: 'This year' },
            { id: 'custom', label: 'Custom range' }
          ].map(p => (
            <button key={p.id} type="button" className={`pill-btn ${period === p.id ? 'active' : ''}`} onClick={() => setPeriod(p.id)}>
              {p.label}
            </button>
          ))}
        </div>
        {period === 'custom' && (
          <div className="custom-range-inputs">
            <input type="date" className="input-sm" value={customStart} onChange={e => setCustomStart(e.target.value)} />
            <span className="muted">to</span>
            <input type="date" className="input-sm" value={customEnd} onChange={e => setCustomEnd(e.target.value)} />
          </div>
        )}
      </div>

      <div className="kpi-grid kpi-grid-4">
        {vis.income !== false && (
          <div className="kpi-card stagger-card stagger-1">
            <div className="kpi-head"><span>Total Income</span><span className="kpi-dot dot-positive" /></div>
            <div className="kpi-value positive"><AnimatedMoney value={totalInc} data={data} /></div>
            <div className="kpi-foot">{Store.getPeriodBounds(period, customStart, customEnd).label}</div>
          </div>
        )}
        {vis.expenses !== false && (
          <div className="kpi-card stagger-card stagger-2">
            <div className="kpi-head"><span>Total Expenses</span><span className="kpi-dot dot-negative" /></div>
            <div className="kpi-value negative"><AnimatedMoney value={totalExp} data={data} /></div>
            <div className="kpi-foot">{Store.getPeriodBounds(period, customStart, customEnd).label}</div>
          </div>
        )}
        {vis.investments !== false && (
          <div className="kpi-card stagger-card stagger-3">
            <div className="kpi-head"><span>Total Investments</span><span className="kpi-badge">Portfolio</span></div>
            <div className="kpi-value"><AnimatedMoney value={invStats.current} data={data} /></div>
            <div className="kpi-foot">
              Invested {Store.formatMoney(invStats.invested, data)} ({invStats.pnl >= 0 ? '+' : ''}{Store.formatMoney(invStats.pnl, data)})
            </div>
          </div>
        )}
        {vis.budget !== false && (
          <div className="kpi-card stagger-card stagger-4">
            <div className="kpi-head"><span>Remaining Budget</span><span className="kpi-badge">{budgetKey}</span></div>
            <div className={`kpi-value ${budgetLimit > 0 ? (remainingBudget >= 0 ? 'positive' : 'negative') : ''}`}>
              {budgetLimit > 0 ? <AnimatedMoney value={remainingBudget} data={data} /> : 'Not set'}
            </div>
            {budgetLimit > 0 && (
              <div className="progress-track"><div className={`progress-fill ${budgetStatusClass}`} style={{ width: `${pct}%` }} /></div>
            )}
            <div className="kpi-foot">
              {budgetLimit > 0 ? `${Store.formatMoney(budgetExp, data)} of ${Store.formatMoney(budgetLimit, data)} (${pct}%)` : 'Set in Budget Planner'}
            </div>
          </div>
        )}
      </div>

      {vis.charts !== false && (
        <div className="grid-2-1">
          <div className="panel-card">
            <div className="panel-head">
              <div><h3>Income vs Expenses</h3><p className="muted">{buckets.subtitle}</p></div>
              <button type="button" className="btn btn-ghost btn-xs" onClick={() => actions.navigate('reports')}>Full Reports →</button>
            </div>
            <FlowBarChart labels={buckets.labels} seriesA={buckets.incomes} seriesB={buckets.expenses} data={data} />
          </div>

          <div className="panel-card">
            <div className="panel-head"><div><h3>Category Spending</h3><p className="muted">Expense distribution</p></div></div>
            <CategoryDoughnutChart items={catItems} data={data} />
            <div className="legend-list">
              {catItems.length === 0
                ? <div className="muted" style={{ textAlign: 'center' }}>No expenses in this period.</div>
                : catItems.slice(0, 5).map((item, idx) => (
                  <div key={item.name} className="legend-row">
                    <span className="legend-left">
                      <span className="legend-swatch" style={{ background: palette[idx % palette.length] }} />
                      <span>{item.name}</span>
                    </span>
                    <strong>{Store.formatMoney(item.value, data)} ({((item.value / catTotal) * 100).toFixed(0)}%)</strong>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      <div className="grid-1-1">
        {vis.budgetOverview !== false && (
          <div className="panel-card">
            <div className="panel-head">
              <div><h3>Budget Health</h3><p className="muted">Stay within budget to unlock celebrations</p></div>
              <button type="button" className="btn btn-outline btn-xs" onClick={() => actions.navigate('budgets')}>Manage Budgets</button>
            </div>
            {budgetLimit <= 0 ? (
              <div className="empty-state">
                No {budgetKey} budget set yet.
                <div style={{ marginTop: '10px' }}>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => actions.navigate('budgets')}>Set Budget</button>
                </div>
              </div>
            ) : (
              <div>
                <div style={{ padding: '12px', borderRadius: '10px', background: 'var(--bg-canvas)', border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <strong style={{ textTransform: 'capitalize' }}>{budgetKey} Budget</strong>
                    <span className={remainingBudget >= 0 ? 'positive' : 'negative'} style={{ fontWeight: 700, fontSize: '0.86rem' }}>
                      {remainingBudget >= 0 ? `${Store.formatMoney(remainingBudget, data)} remaining` : `${Store.formatMoney(Math.abs(remainingBudget), data)} over`}
                    </span>
                  </div>
                  <div className="progress-track"><div className={`progress-fill ${budgetStatusClass}`} style={{ width: `${pct}%` }} /></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    <span>Spent: {Store.formatMoney(budgetExp, data)}</span>
                    <span>Limit: {Store.formatMoney(budgetLimit, data)} ({pct}%)</span>
                  </div>
                </div>
                {Object.entries(data.budgets.categories || {}).slice(0, 4).map(([catId, limitVal]) => {
                  const cat = Store.getCategory(catId, data);
                  const cSpent = monthTxs.filter(t => t.type === 'expense' && t.categoryId === catId).reduce((s, t) => s + t.amount, 0);
                  const cPct = limitVal > 0 ? Math.min(100, Math.round((cSpent / limitVal) * 100)) : 0;
                  const cClass = cSpent > limitVal ? 'over' : cPct >= 85 ? 'warn' : 'safe';
                  return (
                    <div key={catId} style={{ marginTop: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                        <span>{cat.icon} {cat.name}</span>
                        <span>{Store.formatMoney(cSpent, data)} / {Store.formatMoney(limitVal, data)}</span>
                      </div>
                      <div className="progress-track"><div className={`progress-fill ${cClass}`} style={{ width: `${cPct}%` }} /></div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {vis.recentTransactions !== false && (
          <div className="panel-card">
            <div className="panel-head">
              <div><h3>Recent Activity</h3><p className="muted">Latest entries in selected period</p></div>
              <button type="button" className="btn btn-ghost btn-xs" onClick={() => actions.navigate('transactions')}>View All →</button>
            </div>
            <div className="compact-list">
              {recent.length === 0 ? (
                <div className="empty-state">No entries in this period yet.</div>
              ) : recent.map(tx => {
                const cat = Store.getCategory(tx.categoryId, data);
                const acc = Store.getAccount(tx.accountId, data);
                const isInc = tx.type === 'income';
                return (
                  <div key={tx.id} className="compact-item">
                    <div className="tx-cat-cell">
                      <div className="tx-icon-box">{cat.icon}</div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{cat.name}</div>
                        <div className="muted" style={{ fontSize: '0.75rem' }}>{tx.date} • {acc.name}</div>
                      </div>
                    </div>
                    <strong className={isInc ? 'positive' : 'negative'}>
                      {isInc ? '+' : '−'}{Store.formatMoney(tx.amount, data)}
                    </strong>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function IncomeView({ data, actions }) {
  const [period, setPeriod] = useState('month');
  const [incType, setIncType] = useState('all');
  const [accId, setAccId] = useState('all');
  const [search, setSearch] = useState('');

  const periodIncome = useMemo(() => Store.filterTransactionsByPeriod(period, null, null, data).filter(t => t.type === 'income'), [data, period]);
  const total = periodIncome.reduce((s, t) => s + t.amount, 0);
  const mainSum = periodIncome.filter(t => (t.incomeType || 'Main income') === 'Main income').reduce((s, t) => s + t.amount, 0);
  const passiveSum = periodIncome.filter(t => t.incomeType === 'Passive income').reduce((s, t) => s + t.amount, 0);

  const rows = periodIncome
    .filter(t => incType === 'all' || (t.incomeType || 'Main income') === incType)
    .filter(t => accId === 'all' || t.accountId === accId)
    .filter(t => matchesSearch(t, search.trim().toLowerCase(), data))
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(t => ({ kind: 'tx', data: t }));

  return (
    <div className="view-animate">
      <div className="section-header">
        <div><h2>Income Management</h2><p className="muted">Track main income, passive income, tags & receiving accounts.</p></div>
        <button type="button" className="btn btn-primary" onClick={() => actions.openTxModal('income')}>+ Add Income</button>
      </div>
      <div className="kpi-grid kpi-grid-3">
        <div className="kpi-card stagger-card stagger-1"><div className="kpi-head"><span>Total Income</span></div><div className="kpi-value positive"><AnimatedMoney value={total} data={data} /></div></div>
        <div className="kpi-card stagger-card stagger-2"><div className="kpi-head"><span>Main Income</span></div><div className="kpi-value"><AnimatedMoney value={mainSum} data={data} /></div></div>
        <div className="kpi-card stagger-card stagger-3"><div className="kpi-head"><span>Passive Income</span></div><div className="kpi-value"><AnimatedMoney value={passiveSum} data={data} /></div></div>
      </div>
      <div className="toolbar-card">
        <div className="period-pills">
          {['day', 'week', 'month', 'year', 'all'].map(p => (
            <button key={p} type="button" className={`pill-btn ${period === p ? 'active' : ''}`} onClick={() => setPeriod(p)}>
              {p === 'day' ? 'Today' : p === 'all' ? 'All' : p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
        <div className="filter-controls">
          <select className="input-sm" value={incType} onChange={e => setIncType(e.target.value)}>
            <option value="all">All Income Types</option>
            <option value="Main income">Main income</option>
            <option value="Passive income">Passive income</option>
          </select>
          <select className="input-sm" value={accId} onChange={e => setAccId(e.target.value)}>
            <option value="all">All Accounts</option>
            {data.accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <input type="search" className="input-sm" placeholder="Search tag, category..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>
      <div className="panel-card">
        <ResponsiveTxList rows={rows} data={data} showIncomeType onEditTx={tx => actions.openTxModal(tx.type, tx)} onDeleteTx={actions.deleteTransaction} />
      </div>
    </div>
  );
}

export function ExpensesView({ data, actions }) {
  const [period, setPeriod] = useState('month');
  const [catId, setCatId] = useState('all');
  const [accId, setAccId] = useState('all');
  const [search, setSearch] = useState('');

  const periodExp = useMemo(() => Store.filterTransactionsByPeriod(period, null, null, data).filter(t => t.type === 'expense'), [data, period]);
  const total = periodExp.reduce((s, t) => s + t.amount, 0);
  const grouped = groupExpensesByCategory(periodExp, data);

  const rows = periodExp
    .filter(t => catId === 'all' || t.categoryId === catId)
    .filter(t => accId === 'all' || t.accountId === accId)
    .filter(t => matchesSearch(t, search.trim().toLowerCase(), data))
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(t => ({ kind: 'tx', data: t }));

  return (
    <div className="view-animate">
      <div className="section-header">
        <div><h2>Expense Management</h2><p className="muted">Track spending across categories, optional tags & payment accounts.</p></div>
        <button type="button" className="btn btn-primary" onClick={() => actions.openTxModal('expense')}>+ Add Expense</button>
      </div>
      <div className="kpi-grid kpi-grid-3">
        <div className="kpi-card stagger-card stagger-1"><div className="kpi-head"><span>Total Expenses</span></div><div className="kpi-value negative"><AnimatedMoney value={total} data={data} /></div></div>
        <div className="kpi-card stagger-card stagger-2"><div className="kpi-head"><span>Top Category</span></div><div className="kpi-value" style={{ fontSize: '1.25rem' }}>{grouped.length ? grouped[0].name : '—'}</div></div>
        <div className="kpi-card stagger-card stagger-3"><div className="kpi-head"><span>Entries</span></div><div className="kpi-value">{periodExp.length}</div></div>
      </div>
      <div className="toolbar-card">
        <div className="period-pills">
          {['day', 'week', 'month', 'year', 'all'].map(p => (
            <button key={p} type="button" className={`pill-btn ${period === p ? 'active' : ''}`} onClick={() => setPeriod(p)}>
              {p === 'day' ? 'Today' : p === 'all' ? 'All' : p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
        <div className="filter-controls">
          <select className="input-sm" value={catId} onChange={e => setCatId(e.target.value)}>
            <option value="all">All Categories</option>
            {data.categories.filter(c => c.type === 'expense').map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
          </select>
          <select className="input-sm" value={accId} onChange={e => setAccId(e.target.value)}>
            <option value="all">All Accounts</option>
            {data.accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <input type="search" className="input-sm" placeholder="Search tag, comment..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>
      <div className="panel-card">
        <ResponsiveTxList rows={rows} data={data} onEditTx={tx => actions.openTxModal(tx.type, tx)} onDeleteTx={actions.deleteTransaction} />
      </div>
    </div>
  );
}

export function TransactionsView({ data, actions, initialAccountFilter = 'all' }) {
  const [typeFilter, setTypeFilter] = useState('all');
  const [accFilter, setAccFilter] = useState(initialAccountFilter);
  const [period, setPeriod] = useState(initialAccountFilter !== 'all' ? 'all' : 'month');
  const [search, setSearch] = useState('');

  const rows = useMemo(() => {
    const bounds = period === 'all' ? null : Store.getPeriodBounds(period);
    const q = search.trim().toLowerCase();
    const out = [];

    if (typeFilter === 'all' || typeFilter === 'income' || typeFilter === 'expense') {
      data.transactions.forEach(t => {
        if (typeFilter !== 'all' && t.type !== typeFilter) return;
        if (bounds && (t.date < bounds.start || t.date > bounds.end)) return;
        if (accFilter !== 'all' && t.accountId !== accFilter) return;
        if (!matchesSearch(t, q, data)) return;
        out.push({ kind: 'tx', data: t, date: t.date });
      });
    }

    if (typeFilter === 'all' || typeFilter === 'transfer') {
      data.transfers.forEach(tr => {
        if (bounds && (tr.date < bounds.start || tr.date > bounds.end)) return;
        if (accFilter !== 'all' && tr.fromId !== accFilter && tr.toId !== accFilter) return;
        const fn = Store.getAccount(tr.fromId, data).name;
        const tn = Store.getAccount(tr.toId, data).name;
        if (q && !`${fn} ${tn} ${tr.notes} transfer`.toLowerCase().includes(q)) return;
        out.push({ kind: 'transfer', data: tr, date: tr.date });
      });
    }

    return out.sort((a, b) => b.date.localeCompare(a.date));
  }, [data, typeFilter, accFilter, period, search]);

  return (
    <div className="view-animate">
      <div className="section-header">
        <div><h2>All Transactions</h2><p className="muted">Complete ledger of income, expenses & account transfers.</p></div>
        <div className="btn-group">
          <button type="button" className="btn btn-outline" onClick={() => actions.openTransferModal()}>⇄ Transfer</button>
          <button type="button" className="btn btn-primary" onClick={() => actions.openTxModal('expense')}>+ Add Entry</button>
        </div>
      </div>
      <div className="toolbar-card">
        <div className="filter-controls" style={{ justifyContent: 'flex-start' }}>
          <select className="input-sm" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
            <option value="all">All Entries</option>
            <option value="income">Income Only</option>
            <option value="expense">Expenses Only</option>
            <option value="transfer">Transfers Only</option>
          </select>
          <select className="input-sm" value={accFilter} onChange={e => setAccFilter(e.target.value)}>
            <option value="all">All Accounts</option>
            {data.accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <select className="input-sm" value={period} onChange={e => setPeriod(e.target.value)}>
            <option value="all">All Time</option>
            <option value="day">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="year">This Year</option>
          </select>
          <input type="search" className="input-sm" placeholder="Search category, tag, comment..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>
      <div className="panel-card">
        <ResponsiveTxList rows={rows} data={data} showIncomeType onEditTx={tx => actions.openTxModal(tx.type, tx)} onDeleteTx={actions.deleteTransaction} onDeleteTransfer={actions.deleteTransfer} />
      </div>
    </div>
  );
}

export function AccountsView({ data, actions }) {
  const grand = Store.getTotalBalance(data);

  return (
    <div className="view-animate">
      <div className="section-header">
        <div><h2>Accounts & Transfers</h2><p className="muted">Transfers adjust balances without counting as income or expenses.</p></div>
        <div className="btn-group">
          <button type="button" className="btn btn-outline" onClick={() => actions.openTransferModal()}>⇄ Transfer Money</button>
          <button type="button" className="btn btn-primary" onClick={() => actions.openAccountModal()}>+ New Account</button>
        </div>
      </div>

      <div className="panel-card account-summary-banner">
        <div><div className="muted">Combined Net Balance</div><div className="banner-total"><AnimatedMoney value={grand} data={data} /></div></div>
        <div className="muted">{data.accounts.length} active accounts</div>
      </div>

      <div className="cards-grid">
        {data.accounts.map((acc, idx) => {
          const accTx = data.transactions.filter(t => t.accountId === acc.id);
          return (
            <div key={acc.id} className={`account-card stagger-card stagger-${(idx % 5) + 1}`}>
              <div className="account-card-top">
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>{acc.name}</div>
                  <div className="muted" style={{ fontSize: '0.76rem' }}>{acc.kind}</div>
                </div>
                <div className="btn-group">
                  <button type="button" className="btn btn-edit btn-xs" onClick={() => actions.openAccountModal(acc)}>Edit</button>
                  <button type="button" className="btn btn-delete btn-xs" onClick={() => actions.deleteAccount(acc.id)}>Delete</button>
                </div>
              </div>
              <div className="account-balance">{Store.formatMoney(acc.balance, data)}</div>
              <div className="account-stats">
                <span className="positive">In: {Store.formatMoney(Store.sumByType(accTx, 'income'), data)}</span>
                <span className="negative">Out: {Store.formatMoney(Store.sumByType(accTx, 'expense'), data)}</span>
              </div>
              <div className="btn-group">
                <button type="button" className="btn btn-outline btn-xs" style={{ flex: 1 }} onClick={() => actions.viewAccountLedger(acc.id)}>Transactions</button>
                <button type="button" className="btn btn-outline btn-xs" style={{ flex: 1 }} onClick={() => actions.openTransferModal(acc.id)}>⇄ Transfer</button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="panel-card" style={{ marginTop: '20px' }}>
        <div className="panel-head"><div><h3>Account Transfers History</h3><p className="muted">Excluded from Income & Expense totals</p></div></div>
        {data.transfers.length === 0
          ? <div className="empty-state">No transfers recorded yet.</div>
          : <ResponsiveTxList rows={data.transfers.map(tr => ({ kind: 'transfer', data: tr }))} data={data} onDeleteTransfer={actions.deleteTransfer} />}
      </div>
    </div>
  );
}

export function CategoriesView({ data, actions }) {
  const [tab, setTab] = useState('expense');
  const [draggedId, setDraggedId] = useState(null);
  const [overId, setOverId] = useState(null);
  const list = data.categories.filter(c => c.type === tab);

  return (
    <div className="view-animate">
      <div className="section-header">
        <div><h2>Categories & Tags</h2><p className="muted">Create, edit, delete, add custom tags & drag or use arrows to rearrange.</p></div>
        <button type="button" className="btn btn-primary" onClick={() => actions.openCategoryModal(tab)}>+ New Category</button>
      </div>
      <div className="toolbar-card">
        <div className="period-pills">
          <button type="button" className={`pill-btn ${tab === 'expense' ? 'active' : ''}`} onClick={() => setTab('expense')}>Expense Categories</button>
          <button type="button" className={`pill-btn ${tab === 'income' ? 'active' : ''}`} onClick={() => setTab('income')}>Income Categories</button>
        </div>
        <span className="muted" style={{ fontSize: '0.82rem' }}>Drag ⋮⋮ or tap ↑↓ to reorder</span>
      </div>
      <div className="categories-list">
        {list.map((cat, idx) => (
          <div
            key={cat.id}
            className={`category-drag-card ${draggedId === cat.id ? 'dragging' : ''} ${overId === cat.id ? 'drag-over' : ''}`}
            draggable
            onDragStart={() => setDraggedId(cat.id)}
            onDragOver={e => { e.preventDefault(); setOverId(cat.id); }}
            onDragLeave={() => setOverId(null)}
            onDrop={e => {
              e.preventDefault();
              if (draggedId && draggedId !== cat.id) actions.reorderCategory(draggedId, cat.id);
              setDraggedId(null);
              setOverId(null);
            }}
            onDragEnd={() => { setDraggedId(null); setOverId(null); }}
          >
            <div className="category-card-left">
              <span className="drag-handle" title="Drag to reorder">⋮⋮</span>
              <div className="cat-icon-lg">{cat.icon}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '0.98rem' }}>{cat.name}</strong>
                  <span className="kpi-badge">{(cat.tags || []).length} tags</span>
                </div>
                <div className="tags-inline" style={{ marginTop: '8px' }}>
                  {(cat.tags || []).map(tag => (
                    <span key={tag} className="tag-chip">
                      {tag}
                      <button type="button" style={{ border: 'none', background: 'none', cursor: 'pointer', fontWeight: 700 }} onClick={() => actions.removeTagFromCategory(cat.id, tag)}>×</button>
                    </span>
                  ))}
                  <button type="button" className="tag-option-btn" onClick={() => actions.addTagToCategory(cat.id)}>+ Add tag</button>
                </div>
              </div>
            </div>
            <div className="category-card-actions">
              <button type="button" className="icon-btn icon-btn-sm" disabled={idx === 0} onClick={() => actions.moveCategory(cat.id, tab, -1)} title="Move up">↑</button>
              <button type="button" className="icon-btn icon-btn-sm" disabled={idx === list.length - 1} onClick={() => actions.moveCategory(cat.id, tab, 1)} title="Move down">↓</button>
              <button type="button" className="btn btn-edit btn-xs" onClick={() => actions.openCategoryModal(tab, cat)}>Edit</button>
              <button type="button" className="btn btn-delete btn-xs" onClick={() => actions.deleteCategory(cat.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BudgetsView({ data, actions }) {
  const monthTxs = useMemo(() => Store.filterTransactionsByPeriod('month', null, null, data), [data]);
  const expCats = data.categories.filter(c => c.type === 'expense');

  const periods = [
    { key: 'day', title: 'Daily Budget', label: 'Today' },
    { key: 'week', title: 'Weekly Budget', label: 'This Week' },
    { key: 'month', title: 'Monthly Budget', label: 'This Month' },
    { key: 'year', title: 'Yearly Budget', label: 'This Year' }
  ];

  return (
    <div className="view-animate">
      <div className="section-header">
        <div><h2>Budget Planner</h2><p className="muted">Set Daily, Weekly, Monthly, Yearly & category budgets.</p></div>
        <button type="button" className="btn btn-primary" onClick={actions.triggerManualCelebration}>🎉 Celebrate Budget Win</button>
      </div>

      <div className="panel-card" style={{ marginBottom: '20px' }}>
        <div className="panel-head"><div><h3>Period Budgets</h3><p className="muted">Adjust your spending limit for each timeframe</p></div></div>
        <div className="cards-grid cards-grid-4">
          {periods.map(p => {
            const limit = Number(data.budgets.period[p.key]) || 0;
            const spent = Store.sumByType(Store.filterTransactionsByPeriod(p.key, null, null, data), 'expense');
            const rem = limit - spent;
            const pct = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0;
            const status = limit === 0 ? '' : rem < 0 ? 'over' : pct >= 85 ? 'warn' : 'safe';
            return (
              <div key={p.key} className="budget-period-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{p.title}</strong>
                  <span className="kpi-badge">{p.label}</span>
                </div>
                <input type="number" className="input input-sm" min="0" step="100" value={limit} onChange={e => actions.updatePeriodBudget(p.key, e.target.value)} />
                <div className="progress-track"><div className={`progress-fill ${status}`} style={{ width: `${pct}%` }} /></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                  <span className="muted">Spent: {Store.formatMoney(spent, data)}</span>
                  <strong className={limit === 0 ? 'muted' : rem >= 0 ? 'positive' : 'negative'}>
                    {limit === 0 ? 'No limit' : rem >= 0 ? `${Store.formatMoney(rem, data)} left` : `${Store.formatMoney(Math.abs(rem), data)} over`}
                  </strong>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="panel-card">
        <div className="panel-head"><div><h3>Monthly Category Budgets</h3><p className="muted">Set spending limits per expense category</p></div></div>
        <div>
          {expCats.map(cat => {
            const limit = Number(data.budgets.categories[cat.id]) || 0;
            const spent = monthTxs.filter(t => t.type === 'expense' && t.categoryId === cat.id).reduce((s, t) => s + t.amount, 0);
            const rem = limit - spent;
            const pct = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0;
            const status = limit === 0 ? '' : rem < 0 ? 'over' : pct >= 85 ? 'warn' : 'safe';
            return (
              <div key={cat.id} className="budget-cat-row">
                <div className="tx-cat-cell">
                  <div className="tx-icon-box">{cat.icon}</div>
                  <div><strong>{cat.name}</strong><div className="muted" style={{ fontSize: '0.75rem' }}>Spent: {Store.formatMoney(spent, data)}</div></div>
                </div>
                <div>
                  <div className="progress-track"><div className={`progress-fill ${status}`} style={{ width: `${pct}%` }} /></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', marginTop: '4px' }}>
                    <span className="muted">{limit > 0 ? `${pct}% used` : 'No cap set'}</span>
                    <span className={limit === 0 ? 'muted' : rem >= 0 ? 'positive' : 'negative'}>
                      {limit > 0 ? (rem >= 0 ? `${Store.formatMoney(rem, data)} remaining` : `${Store.formatMoney(Math.abs(rem), data)} over`) : ''}
                    </span>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'flex-end' }}>
                  <span className="muted" style={{ fontSize: '0.82rem' }}>{data.settings.currency}</span>
                  <input type="number" className="input-sm" style={{ width: '110px' }} min="0" step="50" value={limit} onChange={e => actions.updateCategoryBudget(cat.id, e.target.value)} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function InvestmentsView({ data, actions }) {
  const [catFilter, setCatFilter] = useState('all');
  const [search, setSearch] = useState('');

  const stats = Store.getInvestmentStats(data);
  const list = data.investments
    .filter(i => catFilter === 'all' || i.category === catFilter)
    .filter(i => !search.trim() || `${i.name} ${i.category} ${i.notes || ''}`.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="view-animate">
      <div className="section-header">
        <div><h2>Investment Portfolio</h2><p className="muted">Tracked separately from everyday expenses to measure wealth & P&L.</p></div>
        <button type="button" className="btn btn-primary" onClick={() => actions.openInvestmentModal()}>+ Add Investment</button>
      </div>
      <div className="kpi-grid kpi-grid-3">
        <div className="kpi-card stagger-card stagger-1"><div className="kpi-head"><span>Total Invested</span></div><div className="kpi-value"><AnimatedMoney value={stats.invested} data={data} /></div></div>
        <div className="kpi-card stagger-card stagger-2"><div className="kpi-head"><span>Current Value</span></div><div className="kpi-value"><AnimatedMoney value={stats.current} data={data} /></div></div>
        <div className="kpi-card stagger-card stagger-3">
          <div className="kpi-head"><span>Total Profit / Loss</span></div>
          <div className={`kpi-value ${stats.pnl >= 0 ? 'positive' : 'negative'}`}><AnimatedMoney value={stats.pnl} data={data} prefix={stats.pnl > 0 ? '+' : ''} /></div>
          <div className="kpi-foot">{stats.pnl >= 0 ? '+' : ''}{stats.pct.toFixed(2)}% overall return</div>
        </div>
      </div>
      <div className="toolbar-card">
        <div className="filter-controls" style={{ justifyContent: 'flex-start' }}>
          <select className="input-sm" value={catFilter} onChange={e => setCatFilter(e.target.value)}>
            <option value="all">All Investment Categories</option>
            {INVESTMENT_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <input type="search" className="input-sm" placeholder="Search investment or notes..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>
      <div className="panel-card">
        {list.length === 0 ? <div className="empty-state">No investments recorded yet.</div> : (
          <div>
            <div className="desktop-table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>Date</th><th>Investment</th><th>Category</th><th style={{ textAlign: 'right' }}>Invested</th><th style={{ textAlign: 'right' }}>Current Value</th><th style={{ textAlign: 'right' }}>Profit / Loss</th><th>Notes</th><th style={{ textAlign: 'right' }}>Actions</th></tr>
                </thead>
                <tbody>
                  {list.map(inv => {
                    const invested = Number(inv.amount) || 0;
                    const hasCur = inv.currentValue !== '' && inv.currentValue !== null && inv.currentValue !== undefined;
                    const current = hasCur ? Number(inv.currentValue) : invested;
                    const pnl = current - invested;
                    const pct = invested > 0 ? (pnl / invested) * 100 : 0;
                    return (
                      <tr key={inv.id}>
                        <td>{inv.date}</td>
                        <td><strong>{inv.name}</strong></td>
                        <td><span className="tag-chip">{inv.category}</span></td>
                        <td style={{ textAlign: 'right' }}>{Store.formatMoney(invested, data)}</td>
                        <td style={{ textAlign: 'right' }}>{hasCur ? Store.formatMoney(current, data) : <span className="muted">Not updated</span>}</td>
                        <td style={{ textAlign: 'right', fontWeight: 700 }} className={pnl >= 0 ? 'positive' : 'negative'}>
                          {pnl >= 0 ? '+' : ''}{Store.formatMoney(pnl, data)} ({pct >= 0 ? '+' : ''}{pct.toFixed(1)}%)
                        </td>
                        <td className="muted">{inv.notes || '—'}</td>
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <div className="btn-group" style={{ justifyContent: 'flex-end' }}>
                            <button type="button" className="btn btn-edit btn-xs" onClick={() => actions.openInvestmentModal(inv)}>Edit</button>
                            <button type="button" className="btn btn-delete btn-xs" onClick={() => actions.deleteInvestment(inv.id)}>Delete</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="mobile-card-list">
              {list.map(inv => {
                const invested = Number(inv.amount) || 0;
                const hasCur = inv.currentValue !== '' && inv.currentValue !== null && inv.currentValue !== undefined;
                const current = hasCur ? Number(inv.currentValue) : invested;
                const pnl = current - invested;
                const pct = invested > 0 ? (pnl / invested) * 100 : 0;
                return (
                  <div key={inv.id} className="mobile-entry-card">
                    <div className="mobile-entry-top">
                      <div><strong>{inv.name}</strong><div className="muted" style={{ fontSize: '0.75rem' }}>{inv.date} • {inv.category}</div></div>
                      <strong className={pnl >= 0 ? 'positive' : 'negative'}>{pnl >= 0 ? '+' : ''}{Store.formatMoney(pnl, data)} ({pct.toFixed(1)}%)</strong>
                    </div>
                    <div className="mobile-entry-meta">
                      <span>Invested: {Store.formatMoney(invested, data)} • Current: {Store.formatMoney(current, data)}</span>
                      <div className="btn-group">
                        <button type="button" className="btn btn-edit btn-xs" onClick={() => actions.openInvestmentModal(inv)}>Edit</button>
                        <button type="button" className="btn btn-delete btn-xs" onClick={() => actions.deleteInvestment(inv.id)}>Delete</button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function ReportsView({ data, actions }) {
  const [period, setPeriod] = useState('month');
  const chartPeriod = period === 'all' ? 'month' : period;
  const buckets = useMemo(() => buildChartBuckets(chartPeriod, data), [chartPeriod, data]);
  const savings = useMemo(() => buckets.incomes.map((inc, i) => inc - buckets.expenses[i]), [buckets]);
  const txs = useMemo(() => Store.filterTransactionsByPeriod(period, null, null, data), [period, data]);

  const periodIncome = Store.sumByType(txs, 'income');
  const periodExpenses = Store.sumByType(txs, 'expense');
  const netSavings = periodIncome - periodExpenses;
  const savingsRate = periodIncome > 0 ? Math.round((netSavings / periodIncome) * 100) : 0;

  const catItems = useMemo(() => groupExpensesByCategory(txs, data), [txs, data]);
  const catTotal = catItems.reduce((s, i) => s + i.value, 0);
  const palette = getChartPalette(data.settings.theme);

  const invChartData = useMemo(() => {
    const labels = [];
    const curArr = [];
    const invArr = [];
    INVESTMENT_CATEGORIES.forEach(cat => {
      const items = data.investments.filter(i => i.category === cat);
      if (!items.length) return;
      labels.push(cat.replace(' investments', ''));
      invArr.push(items.reduce((s, i) => s + (Number(i.amount) || 0), 0));
      curArr.push(items.reduce((s, i) => {
        const cur = i.currentValue !== '' && i.currentValue !== null && i.currentValue !== undefined ? Number(i.currentValue) : Number(i.amount) || 0;
        return s + cur;
      }, 0));
    });
    return { labels, curArr, invArr };
  }, [data]);

  return (
    <div className="view-animate">
      <div className="section-header">
        <div><h2>Reports & Analytics</h2><p className="muted">Daily, weekly, monthly, yearly & all-time analytics + spreadsheet export.</p></div>
        <div className="btn-group">
          <div className="period-pills">
            {[
              { id: 'day', label: 'Daily' },
              { id: 'week', label: 'Weekly' },
              { id: 'month', label: 'Monthly' },
              { id: 'year', label: 'Yearly' },
              { id: 'all', label: 'All Time' }
            ].map(p => (
              <button key={p.id} type="button" className={`pill-btn ${period === p.id ? 'active' : ''}`} onClick={() => setPeriod(p.id)}>{p.label}</button>
            ))}
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={actions.exportSpreadsheet}>Export Spreadsheet (.ods)</button>
          <button type="button" className="btn btn-outline btn-sm" onClick={actions.exportCSV}>Export CSV</button>
        </div>
      </div>

      <div className="kpi-grid kpi-grid-4">
        <div className="kpi-card"><div className="kpi-head"><span>Period Income</span></div><div className="kpi-value positive"><AnimatedMoney value={periodIncome} data={data} /></div></div>
        <div className="kpi-card"><div className="kpi-head"><span>Period Expenses</span></div><div className="kpi-value negative"><AnimatedMoney value={periodExpenses} data={data} /></div></div>
        <div className="kpi-card"><div className="kpi-head"><span>Net Savings</span></div><div className={`kpi-value ${netSavings >= 0 ? 'positive' : 'negative'}`}><AnimatedMoney value={netSavings} data={data} /></div></div>
        <div className="kpi-card"><div className="kpi-head"><span>Savings Rate</span></div><div className="kpi-value">{savingsRate}%</div><div className="kpi-foot">{Store.getPeriodBounds(period).label}</div></div>
      </div>

      <div className="grid-1-1">
        <div className="panel-card">
          <div className="panel-head"><div><h3>Income vs Expenses</h3><p className="muted">{buckets.subtitle}</p></div></div>
          <FlowBarChart labels={buckets.labels} seriesA={buckets.incomes} seriesB={buckets.expenses} data={data} />
        </div>
        <div className="panel-card">
          <div className="panel-head"><div><h3>Savings Trend</h3><p className="muted">Net savings (Income − Expenses)</p></div></div>
          <SavingsLineChart labels={buckets.labels} values={savings} data={data} />
        </div>
      </div>

      <div className="grid-1-1" style={{ marginTop: '20px' }}>
        <div className="panel-card">
          <div className="panel-head"><div><h3>Category-wise Expenses</h3><p className="muted">{Store.getPeriodBounds(period).label}</p></div></div>
          <CategoryDoughnutChart items={catItems} data={data} />
          <div className="breakdown-list">
            {catItems.length === 0 ? <div className="muted" style={{ textAlign: 'center' }}>No expenses in this period.</div> : catItems.map((item, idx) => {
              const pct = catTotal > 0 ? (item.value / catTotal) * 100 : 0;
              const color = palette[idx % palette.length];
              return (
                <div key={item.name}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '4px' }}>
                    <span><span className="legend-swatch" style={{ display: 'inline-block', background: color, marginRight: '6px' }} />{item.name}</span>
                    <strong>{Store.formatMoney(item.value, data)} ({pct.toFixed(1)}%)</strong>
                  </div>
                  <div className="progress-track"><div className="progress-fill" style={{ width: `${pct}%`, background: color }} /></div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="panel-card">
          <div className="panel-head"><div><h3>Investment Growth</h3><p className="muted">Invested vs Current Value</p></div></div>
          <FlowBarChart labels={invChartData.labels} seriesA={invChartData.curArr} seriesB={invChartData.invArr} labelA="Current" labelB="Invested" data={data} />
        </div>
      </div>

      <div className="panel-card" style={{ marginTop: '20px' }}>
        <div className="panel-head"><div><h3>Account-wise Summary</h3><p className="muted">Inflow, outflow, net flow & balance per account ({Store.getPeriodBounds(period).label})</p></div></div>
        <div className="desktop-table-wrap" style={{ display: 'block' }}>
          <table className="data-table">
            <thead>
              <tr><th>Account</th><th>Type</th><th style={{ textAlign: 'right' }}>Income</th><th style={{ textAlign: 'right' }}>Expenses</th><th style={{ textAlign: 'right' }}>Net Flow</th><th style={{ textAlign: 'right' }}>Entries</th><th style={{ textAlign: 'right' }}>Balance</th></tr>
            </thead>
            <tbody>
              {data.accounts.map(acc => {
                const list = txs.filter(t => t.accountId === acc.id);
                const inc = Store.sumByType(list, 'income');
                const exp = Store.sumByType(list, 'expense');
                const net = inc - exp;
                return (
                  <tr key={acc.id}>
                    <td><strong>{acc.name}</strong></td>
                    <td className="muted">{acc.kind}</td>
                    <td style={{ textAlign: 'right' }} className="positive">{Store.formatMoney(inc, data)}</td>
                    <td style={{ textAlign: 'right' }} className="negative">{Store.formatMoney(exp, data)}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }} className={net >= 0 ? 'positive' : 'negative'}>{net >= 0 ? '+' : ''}{Store.formatMoney(net, data)}</td>
                    <td style={{ textAlign: 'right' }}>{list.length}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>{Store.formatMoney(acc.balance, data)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function SettingsView({ data, actions }) {
  const [username, setUsername] = useState(data.settings.username || '');
  const [currency, setCurrency] = useState(data.settings.currency || '₹');
  const activeFont = data.settings.font || 'calibriVerdana';

  const cardDefs = [
    { key: 'income', label: 'Total Income Card' },
    { key: 'expenses', label: 'Total Expenses Card' },
    { key: 'investments', label: 'Total Investments Card' },
    { key: 'budget', label: 'Remaining Budget Card' },
    { key: 'charts', label: 'Dashboard Charts' },
    { key: 'budgetOverview', label: 'Budget Health Panel' },
    { key: 'recentTransactions', label: 'Recent Activity Panel' }
  ];

  const themes = [
    { id: 'light', name: 'Light', desc: 'Clean white', cls: 'preview-light' },
    { id: 'dark', name: 'Black', desc: 'Crisp obsidian', cls: 'preview-dark' },
    { id: 'ivory', name: 'Warm Ivory', desc: 'Cream & amber', cls: 'preview-ivory' },
    { id: 'emerald', name: 'Emerald Obsidian', desc: 'Deep emerald', cls: 'preview-emerald' }
  ];

  const saveProfile = (e) => {
    e.preventDefault();
    actions.saveProfile(username.trim() || 'User', currency);
  };

  return (
    <div className="view-animate">
      <div className="section-header">
        <div><h2>Settings & Preferences</h2><p className="muted">Personalize theme, typography, profile, dashboard layout & spreadsheet exports.</p></div>
      </div>

      <div className="settings-stack">
        {/* 1. Appearance & Typography */}
        <div className="panel-card">
          <div className="settings-section-title">
            <div className="settings-icon-badge">🎨</div>
            <div>
              <h3>Appearance & Typography</h3>
              <p>Select your theme mode and font style</p>
            </div>
          </div>

          <div className="theme-options-4" style={{ marginBottom: '18px' }}>
            {themes.map(th => (
              <button
                key={th.id}
                type="button"
                className={`theme-card ${data.settings.theme === th.id ? 'active' : ''}`}
                onClick={() => actions.setTheme(th.id)}
              >
                <div className={`theme-preview ${th.cls}`}>Aa</div>
                <div className="theme-label"><strong>{th.name}</strong><small>{th.desc}</small></div>
              </button>
            ))}
          </div>

          <div className="form-group" style={{ maxWidth: '380px' }}>
            <label htmlFor="setFontSelect">Font Family</label>
            <select id="setFontSelect" className="input" value={activeFont} onChange={e => actions.setFont(e.target.value)}>
              {Object.values(FONT_OPTIONS).map(f => (
                <option key={f.id} value={f.id}>{f.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid-1-1">
          {/* 2. Profile & Currency */}
          <div className="panel-card">
            <div className="settings-section-title">
              <div className="settings-icon-badge">👤</div>
              <div>
                <h3>Profile & Currency</h3>
                <p>Customize your displayed name and currency symbol</p>
              </div>
            </div>
            <form onSubmit={saveProfile} className="form-stack">
              <div className="form-group">
                <label htmlFor="setUserNameInput">Your Name</label>
                <input id="setUserNameInput" type="text" className="input" maxLength="40" value={username} onChange={e => setUsername(e.target.value)} required />
              </div>
              <div className="form-group">
                <label htmlFor="setCurrInput">Currency</label>
                <select id="setCurrInput" className="input" value={currency} onChange={e => setCurrency(e.target.value)}>
                  <option value="₹">₹ — Indian Rupee (INR)</option>
                  <option value="$">$ — US Dollar (USD)</option>
                  <option value="€">€ — Euro (EUR)</option>
                  <option value="£">£ — British Pound (GBP)</option>
                  <option value="¥">¥ — Japanese Yen (JPY)</option>
                </select>
              </div>
              <button type="submit" className="btn btn-primary">Save Profile</button>
            </form>
          </div>

          {/* 3. Spreadsheet Export & Local Data */}
          <div className="panel-card">
            <div className="settings-section-title">
              <div className="settings-icon-badge">📄</div>
              <div>
                <h3>Spreadsheet Export & Data</h3>
                <p>Download clean multi-sheet spreadsheets or reset local data</p>
              </div>
            </div>
            <div className="form-stack">
              <button type="button" className="btn btn-primary" onClick={actions.exportSpreadsheet}>Export Full Spreadsheet (.ods)</button>
              <button type="button" className="btn btn-outline" onClick={actions.exportCSV}>Export Transactions (.csv)</button>
              <button type="button" className="btn btn-outline" onClick={actions.loadDemoData}>Load Sample Portfolio Data</button>
              <button type="button" className="btn btn-delete" onClick={actions.clearAllData}>Delete All Data (Start Fresh at ₹0)</button>
            </div>
          </div>
        </div>

        {/* 4. Dashboard Card Visibility */}
        <div className="panel-card">
          <div className="settings-section-title">
            <div className="settings-icon-badge">⊞</div>
            <div>
              <h3>Home View Modules</h3>
              <p>Choose which cards and panels appear on your Dashboard</p>
            </div>
          </div>
          <div className="toggle-list">
            {cardDefs.map(def => (
              <label key={def.key} className="toggle-row">
                <span>{def.label}</span>
                <input type="checkbox" checked={data.settings.cardVisibility[def.key] !== false} onChange={e => actions.toggleDashboardCard(def.key, e.target.checked)} />
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
