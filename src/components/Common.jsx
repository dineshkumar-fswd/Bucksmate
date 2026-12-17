import React, { useEffect, useRef, useState } from 'react';
import { Store } from '../utils/store.js';

export function AnimatedMoney({ value, data, prefix = '' }) {
  const [displayVal, setDisplayVal] = useState(Number(value) || 0);
  const currentRef = useRef(Number(value) || 0);

  useEffect(() => {
    const target = Number(value) || 0;
    const start = currentRef.current;
    if (start === target) {
      setDisplayVal(target);
      return;
    }

    const duration = 340;
    const startTime = performance.now();
    let frameId;

    const tick = (now) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = t >= 1 ? target : start + (target - start) * eased;
      currentRef.current = next;
      setDisplayVal(next);
      if (t < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value]);

  return <span>{prefix}{Store.formatMoney(displayVal, data)}</span>;
}

export function ResponsiveTxList({ rows, data, showIncomeType = false, onEditTx, onDeleteTx, onDeleteTransfer }) {
  if (!rows.length) {
    return <div className="empty-state">No entries found for this filter.</div>;
  }

  return (
    <div>
      <div className="desktop-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Category</th>
              <th>Tags</th>
              <th>Account</th>
              <th>Comments</th>
              <th style={{ textAlign: 'right' }}>Amount</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(r => {
              if (r.kind === 'transfer') {
                const tr = r.data;
                return (
                  <tr key={tr.id}>
                    <td>{tr.date}</td>
                    <td>
                      <div className="tx-cat-cell">
                        <div className="tx-icon-box">⇄</div>
                        <div>
                          <strong>Account Transfer</strong>
                          <div className="muted" style={{ fontSize: '0.74rem' }}>Excluded from totals</div>
                        </div>
                      </div>
                    </td>
                    <td><span className="tag-chip">Transfer</span></td>
                    <td>{Store.getAccount(tr.fromId, data).name} → {Store.getAccount(tr.toId, data).name}</td>
                    <td className="muted">{tr.notes || '—'}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>{Store.formatMoney(tr.amount, data)}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button type="button" className="btn btn-delete btn-xs" onClick={() => onDeleteTransfer(tr.id)}>Reverse</button>
                    </td>
                  </tr>
                );
              }
              const tx = r.data;
              const cat = Store.getCategory(tx.categoryId, data);
              const acc = Store.getAccount(tx.accountId, data);
              const isInc = tx.type === 'income';
              return (
                <tr key={tx.id}>
                  <td>{tx.date}</td>
                  <td>
                    <div className="tx-cat-cell">
                      <div className="tx-icon-box">{cat.icon}</div>
                      <div>
                        <strong>{cat.name}</strong>
                        {isInc && showIncomeType && (
                          <div className="muted" style={{ fontSize: '0.74rem' }}>{tx.incomeType || 'Main income'}</div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td>
                    {tx.tags?.length
                      ? <div className="tags-inline">{tx.tags.map(tg => <span key={tg} className="tag-chip">{tg}</span>)}</div>
                      : <span className="muted">—</span>}
                  </td>
                  <td><span className="tag-chip">{acc.name}</span></td>
                  <td className="muted">{tx.comments || '—'}</td>
                  <td style={{ textAlign: 'right', fontWeight: 700 }} className={isInc ? 'positive' : 'negative'}>
                    {isInc ? '+' : '−'}{Store.formatMoney(tx.amount, data)}
                  </td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <div className="btn-group" style={{ justifyContent: 'flex-end' }}>
                      <button type="button" className="btn btn-edit btn-xs" onClick={() => onEditTx(tx)}>Edit</button>
                      <button type="button" className="btn btn-delete btn-xs" onClick={() => onDeleteTx(tx.id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mobile-card-list">
        {rows.map(r => {
          if (r.kind === 'transfer') {
            const tr = r.data;
            return (
              <div key={tr.id} className="mobile-entry-card">
                <div className="mobile-entry-top">
                  <div className="tx-cat-cell">
                    <div className="tx-icon-box">⇄</div>
                    <div>
                      <strong>{Store.getAccount(tr.fromId, data).name} → {Store.getAccount(tr.toId, data).name}</strong>
                      <div className="muted" style={{ fontSize: '0.75rem' }}>{tr.date} • Transfer</div>
                    </div>
                  </div>
                  <strong>{Store.formatMoney(tr.amount, data)}</strong>
                </div>
                {tr.notes && <div className="muted" style={{ fontSize: '0.8rem' }}>{tr.notes}</div>}
                <div className="mobile-entry-meta">
                  <span className="tag-chip">Excluded from totals</span>
                  <button type="button" className="btn btn-delete btn-xs" onClick={() => onDeleteTransfer(tr.id)}>Reverse</button>
                </div>
              </div>
            );
          }
          const tx = r.data;
          const cat = Store.getCategory(tx.categoryId, data);
          const acc = Store.getAccount(tx.accountId, data);
          const isInc = tx.type === 'income';
          return (
            <div key={tx.id} className="mobile-entry-card">
              <div className="mobile-entry-top">
                <div className="tx-cat-cell">
                  <div className="tx-icon-box">{cat.icon}</div>
                  <div>
                    <strong>{cat.name}</strong>
                    <div className="muted" style={{ fontSize: '0.75rem' }}>
                      {tx.date} • {acc.name}{isInc && showIncomeType ? ` • ${tx.incomeType || 'Main income'}` : ''}
                    </div>
                  </div>
                </div>
                <strong className={isInc ? 'positive' : 'negative'}>
                  {isInc ? '+' : '−'}{Store.formatMoney(tx.amount, data)}
                </strong>
              </div>
              {tx.tags?.length > 0 && (
                <div className="tags-inline">
                  {tx.tags.map(tg => <span key={tg} className="tag-chip">{tg}</span>)}
                </div>
              )}
              {tx.comments && <div className="muted" style={{ fontSize: '0.8rem' }}>{tx.comments}</div>}
              <div className="mobile-entry-meta">
                <span />
                <div className="btn-group">
                  <button type="button" className="btn btn-edit btn-xs" onClick={() => onEditTx(tx)}>Edit</button>
                  <button type="button" className="btn btn-delete btn-xs" onClick={() => onDeleteTx(tx.id)}>Delete</button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
