import * as XLSX from 'xlsx';
import { Store, toLocalYMD } from './store.js';

/* ==========================================================================
   BUCKSMATE — Production Multi-Sheet Spreadsheet (.ods) & CSV Exporter
   Every sheet has clean, consistent columns & accurately typed rows
   ========================================================================== */

function buildSheet(headers, rows) {
  const aoa = [headers, ...rows];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const colWidths = headers.map((h, colIdx) => {
    let maxLen = String(h).length;
    rows.forEach(r => {
      const cellLen = String(r[colIdx] ?? '').length;
      if (cellLen > maxLen) maxLen = cellLen;
    });
    return { wch: Math.min(40, Math.max(12, maxLen + 4)) };
  });
  ws['!cols'] = colWidths;
  return ws;
}

export const SpreadsheetExporter = {
  buildWorkbookData(data) {
    const totalBalance = Store.getTotalBalance(data);
    const totalIncome = Store.sumByType(data.transactions, 'income');
    const totalExpenses = Store.sumByType(data.transactions, 'expense');
    const totalTransfers = data.transfers.reduce((s, tr) => s + (Number(tr.amount) || 0), 0);
    const invStats = Store.getInvestmentStats(data);
    const currency = data.settings.currency || '₹';

    // 1. Summary Sheet (Strict 2-column Key / Value)
    const summaryHeaders = ['Metric', 'Value'];
    const summaryRows = [
      ['Account Owner', data.settings.username || 'User'],
      ['Export Date', toLocalYMD(new Date())],
      ['Currency', currency],
      ['Total Balance (All Accounts)', Number(totalBalance.toFixed(2))],
      ['Total Income (All Time)', Number(totalIncome.toFixed(2))],
      ['Total Expenses (All Time)', Number(totalExpenses.toFixed(2))],
      ['Net Savings (Income - Expenses)', Number((totalIncome - totalExpenses).toFixed(2))],
      ['Total Account Transfers', Number(totalTransfers.toFixed(2))],
      ['Total Invested', Number(invStats.invested.toFixed(2))],
      ['Current Investment Value', Number(invStats.current.toFixed(2))],
      ['Investment Profit / Loss', Number(invStats.pnl.toFixed(2))],
      ['Investment Return (%)', Number(invStats.pct.toFixed(2))]
    ];

    // 2. Transactions Sheet (Clean relational columns, signed Net Impact, no misaligned totals)
    const txHeaders = ['Date', 'Type', 'Income Type', 'Category', 'Tags', 'Account', 'Amount', 'Signed Impact', 'Comments'];
    const sortedTx = [...data.transactions].sort((a, b) => b.date.localeCompare(a.date));
    const txRows = sortedTx.map(tx => {
      const cat = Store.getCategory(tx.categoryId, data);
      const acc = Store.getAccount(tx.accountId, data);
      const amt = Number(tx.amount) || 0;
      const isInc = tx.type === 'income';
      return [
        tx.date,
        isInc ? 'Income' : 'Expense',
        isInc ? (tx.incomeType || 'Main income') : 'N/A',
        cat.name,
        (tx.tags || []).join(', '),
        acc.name,
        amt,
        isInc ? amt : -amt,
        tx.comments || ''
      ];
    });

    // 3. Accounts Sheet
    const accHeaders = ['Account Name', 'Account Type', 'Current Balance', 'Total Income', 'Total Expenses', 'Transfers In', 'Transfers Out', 'Transaction Count'];
    const accRows = data.accounts.map(acc => {
      const accTx = data.transactions.filter(t => t.accountId === acc.id);
      const trIn = data.transfers.filter(tr => tr.toId === acc.id).reduce((s, tr) => s + (Number(tr.amount) || 0), 0);
      const trOut = data.transfers.filter(tr => tr.fromId === acc.id).reduce((s, tr) => s + (Number(tr.amount) || 0), 0);
      return [
        acc.name,
        acc.kind,
        Number((Number(acc.balance) || 0).toFixed(2)),
        Number(Store.sumByType(accTx, 'income').toFixed(2)),
        Number(Store.sumByType(accTx, 'expense').toFixed(2)),
        Number(trIn.toFixed(2)),
        Number(trOut.toFixed(2)),
        accTx.length
      ];
    });

    // 4. Transfers Sheet
    const trHeaders = ['Date', 'From Account', 'To Account', 'Amount', 'Notes'];
    const trRows = [...data.transfers]
      .sort((a, b) => b.date.localeCompare(a.date))
      .map(tr => [
        tr.date,
        Store.getAccount(tr.fromId, data).name,
        Store.getAccount(tr.toId, data).name,
        Number(tr.amount) || 0,
        tr.notes || ''
      ]);

    // 5. Budgets Sheet
    const budgetHeaders = ['Scope', 'Budget Name', 'Budget Limit', 'Spent', 'Remaining', 'Usage (%)', 'Status'];
    const budgetRows = [];
    ['day', 'week', 'month', 'year'].forEach(p => {
      const limit = Number(data.budgets.period[p]) || 0;
      const spent = Store.sumByType(Store.filterTransactionsByPeriod(p, null, null, data), 'expense');
      const rem = limit > 0 ? limit - spent : 0;
      const pct = limit > 0 ? Number(((spent / limit) * 100).toFixed(1)) : 0;
      const status = limit === 0 ? 'Not Set' : rem >= 0 ? 'Within Budget' : 'Over Budget';
      budgetRows.push(['Period', p.charAt(0).toUpperCase() + p.slice(1) + 'ly', limit, spent, rem, pct, status]);
    });

    const monthTx = Store.filterTransactionsByPeriod('month', null, null, data);
    data.categories
      .filter(c => c.type === 'expense')
      .forEach(cat => {
        const limit = Number(data.budgets.categories[cat.id]) || 0;
        const spent = monthTx
          .filter(t => t.type === 'expense' && t.categoryId === cat.id)
          .reduce((s, t) => s + (Number(t.amount) || 0), 0);
        if (limit > 0 || spent > 0) {
          const rem = limit > 0 ? limit - spent : 0;
          const pct = limit > 0 ? Number(((spent / limit) * 100).toFixed(1)) : 0;
          const status = limit === 0 ? 'No Limit' : rem >= 0 ? 'Within Budget' : 'Over Budget';
          budgetRows.push(['Category (Monthly)', cat.name, limit, spent, rem, pct, status]);
        }
      });

    // 6. Investments Sheet
    const invHeaders = ['Date', 'Investment Name', 'Category', 'Invested Amount', 'Current Value', 'Profit / Loss', 'Return (%)', 'Notes'];
    const invRows = [...data.investments]
      .sort((a, b) => b.date.localeCompare(a.date))
      .map(inv => {
        const invested = Number(inv.amount) || 0;
        const cur = inv.currentValue !== '' && inv.currentValue !== null && inv.currentValue !== undefined
          ? Number(inv.currentValue)
          : invested;
        const pnl = cur - invested;
        const pct = invested > 0 ? Number(((pnl / invested) * 100).toFixed(2)) : 0;
        return [inv.date, inv.name, inv.category, invested, cur, pnl, pct, inv.notes || ''];
      });

    return {
      summary: { headers: summaryHeaders, rows: summaryRows },
      transactions: { headers: txHeaders, rows: txRows },
      accounts: { headers: accHeaders, rows: accRows },
      transfers: { headers: trHeaders, rows: trRows },
      budgets: { headers: budgetHeaders, rows: budgetRows },
      investments: { headers: invHeaders, rows: invRows }
    };
  },

  exportODS(data) {
    const sheets = this.buildWorkbookData(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, buildSheet(sheets.summary.headers, sheets.summary.rows), 'Summary');
    XLSX.utils.book_append_sheet(wb, buildSheet(sheets.transactions.headers, sheets.transactions.rows), 'Transactions');
    XLSX.utils.book_append_sheet(wb, buildSheet(sheets.accounts.headers, sheets.accounts.rows), 'Accounts');
    XLSX.utils.book_append_sheet(wb, buildSheet(sheets.transfers.headers, sheets.transfers.rows), 'Transfers');
    XLSX.utils.book_append_sheet(wb, buildSheet(sheets.budgets.headers, sheets.budgets.rows), 'Budgets');
    XLSX.utils.book_append_sheet(wb, buildSheet(sheets.investments.headers, sheets.investments.rows), 'Investments');

    XLSX.writeFile(wb, `BucksMate_${toLocalYMD(new Date())}.ods`, { bookType: 'ods' });
  },

  exportCSV(data) {
    const sheets = this.buildWorkbookData(data);
    const ws = buildSheet(sheets.transactions.headers, sheets.transactions.rows);
    const csv = XLSX.utils.sheet_to_csv(ws);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `BucksMate_Transactions_${toLocalYMD(new Date())}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
};
