import React, { useState } from 'react';
import { Store, INVESTMENT_CATEGORIES, toLocalYMD, offsetDateYMD } from '../utils/store.js';

export function WelcomeModal({ initialName, initialCurrency, onStartFresh, onKeepSample }) {
  const [name, setName] = useState(initialName === 'Alex Morgan' ? '' : (initialName || ''));
  const [currency, setCurrency] = useState(initialCurrency || '₹');

  return (
    <div className="modal-backdrop">
      <div className="modal-dialog modal-sm">
        <div className="modal-header">
          <h3>Welcome to BucksMate</h3>
        </div>
        <div className="modal-body form-stack">
          <p className="muted">
            Create your personal ledger from scratch by deleting the default sample data, or explore with sample entries first.
          </p>
          <div className="form-group">
            <label htmlFor="welcomeName">Your Name</label>
            <input
              id="welcomeName"
              type="text"
              className="input"
              placeholder="Enter your name..."
              value={name}
              onChange={e => setName(e.target.value)}
              autoFocus
            />
          </div>
          <div className="form-group">
            <label htmlFor="welcomeCurrency">Currency</label>
            <select
              id="welcomeCurrency"
              className="input"
              value={currency}
              onChange={e => setCurrency(e.target.value)}
            >
              <option value="₹">₹ — Indian Rupee (INR)</option>
              <option value="$">$ — US Dollar (USD)</option>
              <option value="€">€ — Euro (EUR)</option>
              <option value="£">£ — British Pound (GBP)</option>
              <option value="¥">¥ — Japanese Yen (JPY)</option>
            </select>
          </div>
        </div>
        <div className="modal-footer" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <button type="button" className="btn btn-primary" onClick={() => onStartFresh(name || 'My Ledger', currency)}>
            Delete Default Data & Start From Scratch
          </button>
          <button type="button" className="btn btn-outline" onClick={() => onKeepSample(name || 'Alex Morgan', currency)}>
            Keep Sample Data to Preview
          </button>
        </div>
      </div>
    </div>
  );
}

export function TransactionModal({ data, initialType, editTx, onClose, onSave }) {
  const [type, setType] = useState(editTx ? editTx.type : (initialType || 'expense'));
  const [amount, setAmount] = useState(editTx ? String(editTx.amount) : '');
  const [date, setDate] = useState(editTx ? editTx.date : toLocalYMD(new Date()));
  const [incomeType, setIncomeType] = useState(editTx?.incomeType || 'Main income');
  const [categoryId, setCategoryId] = useState(() => {
    if (editTx?.categoryId) return editTx.categoryId;
    const first = data.categories.find(c => c.type === (initialType || 'expense'));
    return first ? first.id : '';
  });
  const [accountId, setAccountId] = useState(() => editTx?.accountId || data.accounts[0]?.id || '');
  const [tags, setTags] = useState(Array.isArray(editTx?.tags) ? [...editTx.tags] : []);
  const [customTag, setCustomTag] = useState('');
  const [comments, setComments] = useState(editTx?.comments || '');
  const [errorMsg, setErrorMsg] = useState('');

  const categories = data.categories.filter(c => c.type === type);
  const activeCat = categories.find(c => c.id === categoryId) || categories[0];
  const effectiveCatId = activeCat ? activeCat.id : '';
  const effectiveAccId = data.accounts.some(a => a.id === accountId) ? accountId : (data.accounts[0]?.id || '');

  const suggestedTags = type === 'income'
    ? Array.from(new Set([...(activeCat?.tags || []), ...data.incomeTags]))
    : (activeCat?.tags || []);

  const switchType = (nextType) => {
    setType(nextType);
    setErrorMsg('');
    const first = data.categories.find(c => c.type === nextType);
    if (first) setCategoryId(first.id);
  };

  const bumpAmount = (delta) => {
    setErrorMsg('');
    setAmount(String((parseFloat(amount) || 0) + delta));
  };

  const toggleTag = (tg) => setTags(prev => (prev.includes(tg) ? prev.filter(t => t !== tg) : [...prev, tg]));

  const addCustomTag = () => {
    const clean = customTag.trim();
    if (!clean) return;
    if (!tags.includes(clean)) setTags(prev => [...prev, clean]);
    setCustomTag('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!num || num <= 0) {
      setErrorMsg('Please enter an amount greater than 0.');
      return;
    }
    if (!effectiveAccId) {
      setErrorMsg('Please create an account first.');
      return;
    }
    onSave({
      id: editTx ? editTx.id : null,
      payload: {
        type,
        amount: num,
        date: date || toLocalYMD(new Date()),
        categoryId: effectiveCatId,
        accountId: effectiveAccId,
        tags,
        comments: comments.trim(),
        incomeType: type === 'income' ? incomeType : undefined
      }
    });
  };

  const todayYMD = toLocalYMD(new Date());
  const yesterdayYMD = offsetDateYMD(-1);
  const curr = data.settings.currency || '₹';

  return (
    <div className="modal-backdrop" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-dialog">
        <div className="modal-header">
          <h3>{editTx ? `Edit ${type === 'income' ? 'Income' : 'Expense'}` : `Record ${type === 'income' ? 'Income' : 'Expense'}`}</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body form-stack">
            {errorMsg && <div className="form-error">{errorMsg}</div>}
            <div className="segmented-control">
              <button type="button" className={`seg-btn ${type === 'expense' ? 'active' : ''}`} onClick={() => switchType('expense')}>
                − Expense
              </button>
              <button type="button" className={`seg-btn ${type === 'income' ? 'active' : ''}`} onClick={() => switchType('income')}>
                + Income
              </button>
            </div>

            <div className="hero-amount-wrap">
              <div className="hero-amount-row">
                <span className="hero-currency">{curr}</span>
                <input
                  type="number"
                  className="hero-amount-input"
                  step="0.01"
                  min="0.01"
                  placeholder="0"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  required
                  autoFocus
                />
              </div>
              <div className="quick-amt-chips">
                {[50, 100, 500, 1000, 5000].map(val => (
                  <button key={val} type="button" className="amt-chip" onClick={() => bumpAmount(val)}>+{val}</button>
                ))}
                <button type="button" className="amt-chip" onClick={() => setAmount('')}>Clear</button>
              </div>
            </div>

            <div className="form-group">
              <label>Date</label>
              <div className="date-quick-row">
                <input
                  type="date"
                  className="input"
                  style={{ flex: 1, minWidth: '150px' }}
                  value={date}
                  onChange={e => setDate(e.target.value)}
                  required
                />
                <button type="button" className={`pill-btn ${date === todayYMD ? 'active' : ''}`} onClick={() => setDate(todayYMD)}>Today</button>
                <button type="button" className={`pill-btn ${date === yesterdayYMD ? 'active' : ''}`} onClick={() => setDate(yesterdayYMD)}>Yesterday</button>
              </div>
            </div>

            {type === 'income' && (
              <div className="form-group">
                <label>Income Type</label>
                <div className="segmented-control">
                  <button type="button" className={`seg-btn ${incomeType === 'Main income' ? 'active' : ''}`} onClick={() => setIncomeType('Main income')}>Main income</button>
                  <button type="button" className={`seg-btn ${incomeType === 'Passive income' ? 'active' : ''}`} onClick={() => setIncomeType('Passive income')}>Passive income</button>
                </div>
              </div>
            )}

            <div className="form-group">
              <label>Account</label>
              <div className="picker-pill-grid">
                {data.accounts.map(acc => (
                  <button
                    key={acc.id}
                    type="button"
                    className={`picker-pill ${effectiveAccId === acc.id ? 'selected' : ''}`}
                    onClick={() => setAccountId(acc.id)}
                  >
                    <strong>{acc.name}</strong>
                    <small>{Store.formatMoney(acc.balance, data)}</small>
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label>Category</label>
              <div className="cat-pill-grid">
                {categories.map(cat => (
                  <button
                    key={cat.id}
                    type="button"
                    className={`cat-choice-btn ${effectiveCatId === cat.id ? 'selected' : ''}`}
                    onClick={() => setCategoryId(cat.id)}
                  >
                    <span>{cat.icon}</span>
                    <span>{cat.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label>Tags <span className="muted">(optional)</span></label>
              <div className="tag-picker-chips">
                {suggestedTags.map(tg => (
                  <button
                    key={tg}
                    type="button"
                    className={`tag-option-btn ${tags.includes(tg) ? 'selected' : ''}`}
                    onClick={() => toggleTag(tg)}
                  >{tg}</button>
                ))}
              </div>
              <div className="tag-input-row">
                <input
                  type="text"
                  className="input-sm"
                  placeholder="Type a custom tag..."
                  value={customTag}
                  onChange={e => setCustomTag(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCustomTag(); } }}
                />
                <button type="button" className="btn btn-outline btn-sm" onClick={addCustomTag}>Add Tag</button>
              </div>
              {tags.length > 0 && (
                <div className="selected-tags-row">
                  {tags.map(tg => (
                    <span key={tg} className="tag-chip">
                      {tg}
                      <button type="button" style={{ border: 'none', background: 'none', cursor: 'pointer', fontWeight: 700 }} onClick={() => toggleTag(tg)}>×</button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="txCommentInput">Comments <span className="muted">(optional)</span></label>
              <input
                id="txCommentInput"
                type="text"
                className="input"
                placeholder="Add a short note if needed..."
                value={comments}
                onChange={e => setComments(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">
              {editTx ? 'Update Entry' : `Save ${type === 'income' ? 'Income' : 'Expense'}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AccountModal({ editAccount, onClose, onSave }) {
  const [name, setName] = useState(editAccount ? editAccount.name : '');
  const [kind, setKind] = useState(editAccount ? editAccount.kind : 'Bank Account');
  const [balance, setBalance] = useState(editAccount ? String(editAccount.balance) : '0');

  const submit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({ id: editAccount ? editAccount.id : null, name: name.trim(), kind, balance: parseFloat(balance) || 0 });
  };

  return (
    <div className="modal-backdrop" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-dialog modal-sm">
        <div className="modal-header">
          <h3>{editAccount ? 'Edit Account' : 'New Account'}</h3>
          <button type="button" className="icon-btn" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={submit}>
          <div className="modal-body form-stack">
            <div className="form-group">
              <label>Account Name</label>
              <input type="text" className="input" placeholder="e.g. GPay, Bank 1, Cash" value={name} onChange={e => setName(e.target.value)} required autoFocus />
            </div>
            <div className="form-group">
              <label>Account Type</label>
              <select className="input" value={kind} onChange={e => setKind(e.target.value)}>
                <option value="UPI / Wallet">UPI / Wallet</option>
                <option value="Bank Account">Bank Account</option>
                <option value="Cash">Cash</option>
                <option value="Credit / Card">Credit / Card</option>
              </select>
            </div>
            <div className="form-group">
              <label>Current Balance</label>
              <input type="number" className="input" step="0.01" value={balance} onChange={e => setBalance(e.target.value)} required />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Account</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function TransferModal({ data, initialFromId, onClose, onSave }) {
  const defaultFrom = initialFromId || data.accounts[0]?.id || '';
  const defaultTo = data.accounts.find(a => a.id !== defaultFrom)?.id || '';
  const [fromId, setFromId] = useState(defaultFrom);
  const [toId, setToId] = useState(defaultTo);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(toLocalYMD(new Date()));
  const [notes, setNotes] = useState('');

  const submit = (e) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!num || num <= 0 || fromId === toId) return;
    onSave({ fromId, toId, amount: num, date, notes: notes.trim() });
  };

  return (
    <div className="modal-backdrop" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-dialog modal-sm">
        <div className="modal-header">
          <h3>Transfer Between Accounts</h3>
          <button type="button" className="icon-btn" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={submit}>
          <div className="modal-body form-stack">
            <p className="muted">Transfers update balances without affecting income or expense totals.</p>
            <div className="form-group">
              <label>From Account</label>
              <select className="input" value={fromId} onChange={e => setFromId(e.target.value)}>
                {data.accounts.map(a => <option key={a.id} value={a.id}>{a.name} ({Store.formatMoney(a.balance, data)})</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>To Account</label>
              <select className="input" value={toId} onChange={e => setToId(e.target.value)}>
                {data.accounts.map(a => <option key={a.id} value={a.id}>{a.name} ({Store.formatMoney(a.balance, data)})</option>)}
              </select>
            </div>
            <div className="form-row-2">
              <div className="form-group">
                <label>Amount</label>
                <input type="number" className="input" step="0.01" min="0.01" value={amount} onChange={e => setAmount(e.target.value)} required autoFocus />
              </div>
              <div className="form-group">
                <label>Date</label>
                <input type="date" className="input" value={date} onChange={e => setDate(e.target.value)} required />
              </div>
            </div>
            <div className="form-group">
              <label>Notes <span className="muted">(optional)</span></label>
              <input type="text" className="input" placeholder="e.g. Cash withdrawal" value={notes} onChange={e => setNotes(e.target.value)} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={fromId === toId}>Transfer Funds</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function CategoryModal({ defaultType, editCategory, onClose, onSave }) {
  const [type, setType] = useState(editCategory ? editCategory.type : (defaultType || 'expense'));
  const [name, setName] = useState(editCategory ? editCategory.name : '');
  const [icon, setIcon] = useState(editCategory ? editCategory.icon : '🏷️');
  const [tagsStr, setTagsStr] = useState(editCategory?.tags ? editCategory.tags.join(', ') : '');

  const submit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      id: editCategory ? editCategory.id : null,
      type,
      name: name.trim(),
      icon: icon.trim() || '🏷️',
      tags: tagsStr.split(',').map(t => t.trim()).filter(Boolean)
    });
  };

  return (
    <div className="modal-backdrop" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-dialog modal-sm">
        <div className="modal-header">
          <h3>{editCategory ? 'Edit Category' : 'New Category'}</h3>
          <button type="button" className="icon-btn" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={submit}>
          <div className="modal-body form-stack">
            <div className="form-group">
              <label>Category For</label>
              <select className="input" value={type} disabled={Boolean(editCategory)} onChange={e => setType(e.target.value)}>
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>
            <div className="form-group">
              <label>Category Name</label>
              <input type="text" className="input" value={name} onChange={e => setName(e.target.value)} required autoFocus />
            </div>
            <div className="form-group">
              <label>Icon Emoji</label>
              <input type="text" className="input" maxLength="4" value={icon} onChange={e => setIcon(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Tags <span className="muted">(comma separated, optional)</span></label>
              <input type="text" className="input" placeholder="e.g. Vegetables, Fruits" value={tagsStr} onChange={e => setTagsStr(e.target.value)} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Category</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function InvestmentModal({ editInvestment, onClose, onSave }) {
  const [name, setName] = useState(editInvestment ? editInvestment.name : '');
  const [category, setCategory] = useState(editInvestment ? editInvestment.category : 'Stocks');
  const [amount, setAmount] = useState(editInvestment ? String(editInvestment.amount) : '');
  const [currentValue, setCurrentValue] = useState(
    editInvestment && editInvestment.currentValue !== '' && editInvestment.currentValue !== null && editInvestment.currentValue !== undefined
      ? String(editInvestment.currentValue)
      : ''
  );
  const [date, setDate] = useState(editInvestment ? editInvestment.date : toLocalYMD(new Date()));
  const [notes, setNotes] = useState(editInvestment ? (editInvestment.notes || '') : '');

  const submit = (e) => {
    e.preventDefault();
    const amt = parseFloat(amount);
    if (!name.trim() || !amt || amt <= 0) return;
    onSave({
      id: editInvestment ? editInvestment.id : null,
      payload: {
        name: name.trim(),
        category,
        amount: amt,
        currentValue: currentValue === '' ? '' : parseFloat(currentValue),
        date,
        notes: notes.trim()
      }
    });
  };

  return (
    <div className="modal-backdrop" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-dialog">
        <div className="modal-header">
          <h3>{editInvestment ? 'Edit Investment' : 'Add Investment'}</h3>
          <button type="button" className="icon-btn" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={submit}>
          <div className="modal-body form-stack">
            <div className="form-row-2">
              <div className="form-group">
                <label>Investment Name</label>
                <input type="text" className="input" placeholder="e.g. Nifty 50 Index Fund" value={name} onChange={e => setName(e.target.value)} required autoFocus />
              </div>
              <div className="form-group">
                <label>Category</label>
                <select className="input" value={category} onChange={e => setCategory(e.target.value)}>
                  {INVESTMENT_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="form-row-2">
              <div className="form-group">
                <label>Invested Amount</label>
                <input type="number" className="input" step="0.01" min="0.01" value={amount} onChange={e => setAmount(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Current Value <span className="muted">(optional)</span></label>
                <input type="number" className="input" step="0.01" min="0" placeholder="Optional" value={currentValue} onChange={e => setCurrentValue(e.target.value)} />
              </div>
            </div>
            <div className="form-group">
              <label>Investment Date</label>
              <input type="date" className="input" value={date} onChange={e => setDate(e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Notes <span className="muted">(optional)</span></label>
              <textarea className="input" rows="2" value={notes} onChange={e => setNotes(e.target.value)} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Investment</button>
          </div>
        </form>
      </div>
    </div>
  );
}
