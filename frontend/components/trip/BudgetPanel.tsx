"use client";
import { FormEvent, useMemo, useState } from 'react';
import { ArrowRightLeft, Download, Pencil, Plus, Receipt, Trash2, Users } from 'lucide-react';
import { Expense, Plan, Trip, Workspace, money } from '@/lib/api';
import { Modal } from '@/components/ui';

type Transfer = { from: string; to: string; amount: number };

function computeSettlements(expenses: Expense[], totalTravelers: number): { perPerson: { name: string; paid: number }[]; share: number; transfers: Transfer[] } {
  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  if (!expenses.length || total <= 0) return { perPerson: [], share: 0, transfers: [] };

  const map = new Map<string, number>();
  for (const e of expenses) {
    const payer = (e.paid_by || 'Me').trim() || 'Me';
    map.set(payer, (map.get(payer) || 0) + e.amount);
  }
  const count = Math.max(totalTravelers, map.size);
  const share = total / count;
  const perPerson = Array.from(map.entries()).map(([name, paid]) => ({ name, paid }));
  for (let i = perPerson.length; i < count; i++) {
    perPerson.push({ name: `Traveler ${i + 1}`, paid: 0 });
  }

  const creditors = perPerson
    .map((p) => ({ name: p.name, bal: Math.round((p.paid - share) * 100) / 100 }))
    .filter((p) => p.bal > 1)
    .sort((a, b) => b.bal - a.bal);
  const debtors = perPerson
    .map((p) => ({ name: p.name, bal: Math.round((share - p.paid) * 100) / 100 }))
    .filter((p) => p.bal > 1)
    .sort((a, b) => b.bal - a.bal);

  const transfers: Transfer[] = [];
  let ci = 0;
  let di = 0;
  while (ci < creditors.length && di < debtors.length) {
    const amt = Math.min(creditors[ci].bal, debtors[di].bal);
    if (amt >= 1) {
      transfers.push({ from: debtors[di].name, to: creditors[ci].name, amount: Math.round(amt) });
    }
    creditors[ci].bal -= amt;
    debtors[di].bal -= amt;
    if (creditors[ci].bal < 1) ci++;
    if (debtors[di].bal < 1) di++;
  }
  return { perPerson, share, transfers };
}

export default function BudgetPanel({
  trip,
  plan,
  save,
}: {
  trip: Trip;
  plan: Plan;
  save: (value: Partial<Workspace>) => Promise<void>;
}) {
  const expenses = trip.workspace.expenses || [];
  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  const estimated = Object.values(plan.budget_breakdown).reduce((s, v) => s + v, 0);
  const budget = trip.budget || estimated;

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [filterCat, setFilterCat] = useState('All');
  const [editing, setEditing] = useState<Expense | null>(null);

  const settlement = useMemo(() => computeSettlements(expenses, trip.travelers), [expenses, trip.travelers]);
  const visibleExpenses = filterCat === 'All' ? expenses : expenses.filter((e) => e.category === filterCat);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const title = String(data.get('title') || '').trim();
    if (!title) {
      setError('Enter an expense description.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const entry: Expense = {
        id: crypto.randomUUID(),
        title,
        amount: Number(data.get('amount')),
        category: String(data.get('category')),
        paid_by: String(data.get('paid_by') || '').trim() || 'Me',
      };
      await save({ expenses: [...expenses, entry] });
      form.reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save expense');
    } finally {
      setBusy(false);
    }
  }

  async function saveEdit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;
    const data = new FormData(e.currentTarget);
    const title = String(data.get('title') || '').trim();
    if (!title) return;
    setBusy(true);
    try {
      const updated = expenses.map((ex) =>
        ex.id === editing.id
          ? {
              ...ex,
              title,
              amount: Number(data.get('amount')),
              category: String(data.get('category')),
              paid_by: String(data.get('paid_by') || '').trim() || 'Me',
            }
          : ex
      );
      await save({ expenses: updated });
      setEditing(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update expense');
    } finally {
      setBusy(false);
    }
  }

  function exportCsv() {
    const header = ['Title', 'Category', 'Amount (INR)', 'Paid By'];
    const rows = expenses.map((e) => [
      `"${e.title.replace(/"/g, '""')}"`,
      e.category,
      String(e.amount),
      `"${(e.paid_by || 'Me').replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wandiamo-expenses-${trip.id}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="budget-layout">
      <div>
        <div className="budget-overview panel">
          <div>
            <span className="eyebrow">TRIP BUDGET CAP</span>
            <h2 className="mono">{money(budget)}</h2>
            <p>
              <strong className="mono">{money(total)}</strong> spent ·{' '}
              <strong className="mono">{money(Math.max(0, budget - total))}</strong> remaining
            </p>
          </div>
          <div
            className="budget-ring"
            style={{
              background: `conic-gradient(var(--accent) ${budget ? Math.min(total / budget, 1) * 100 : 0}%, var(--border) 0)`,
            }}
          >
            <div>
              <strong className="mono">{budget ? Math.round((total / budget) * 100) : 0}%</strong>
              <span>used</span>
            </div>
          </div>
          <div className="budget-progress">
            <span style={{ width: (budget ? Math.min(total / budget, 1) * 100 : 0) + '%' }} />
          </div>
          {total > budget && (
            <p className="over-budget">You are {money(total - budget)} over your planned budget.</p>
          )}
        </div>

        <section className="panel itemized-budget">
          <span className="eyebrow">ITEMIZED PLANNING ESTIMATE</span>
          <h2>Expected trip costs</h2>
          <p>
            Group estimate: <strong className="mono">{money(estimated)}</strong> ·{' '}
            <span className="mono">{money(estimated / trip.travelers)}</span> per traveler
          </p>
          {!!plan.budget_line_items?.length ? (
            <div className="budget-line-table">
              {plan.budget_line_items.map((line, index) => (
                <article key={index}>
                  <div>
                    <h3>{line.item}</h3>
                    <span className="mono">
                      {line.quantity} × {money(line.unit_cost)}
                    </span>
                    <p>{line.notes}</p>
                  </div>
                  <strong className="mono">{money(line.total)}</strong>
                </article>
              ))}
            </div>
          ) : (
            <p>See the category breakdown for your planning outline.</p>
          )}
          <footer>
            <span>Total group estimate</span>
            <strong className="mono">{money(estimated)}</strong>
          </footer>
        </section>

        <section className="panel expense-panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">SHARED LEDGER</span>
              <h2>Expenses</h2>
            </div>
            {expenses.length > 0 && (
              <button type="button" className="btn secondary small" onClick={exportCsv}>
                <Download size={14} />
                Export CSV
              </button>
            )}
          </div>

          <form className="expense-form" onSubmit={submit}>
            <label className="field">
              Description
              <input name="title" placeholder="Lunch at Old Manali" maxLength={150} required />
            </label>
            <label className="field">
              Amount (INR)
              <input name="amount" type="number" min="0" max="10000000" step="0.01" placeholder="850" required />
            </label>
            <label className="field">
              Category
              <select name="category">
                {['Food', 'Stay', 'Activities', 'Transport', 'Misc'].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="field">
              Paid by
              <input name="paid_by" placeholder="Agrim" maxLength={80} />
            </label>
            <button className="btn primary" disabled={busy}>
              <Plus size={15} />
              {busy ? 'Saving…' : 'Add expense'}
            </button>
          </form>

          {error && (
            <div className="alert error" role="alert">
              {error}
            </div>
          )}

          {expenses.length > 0 && (
            <div className="chips expense-filters" role="group" aria-label="Filter expenses by category">
              {['All', 'Food', 'Stay', 'Activities', 'Transport', 'Misc'].map((cat) => (
                <button
                  type="button"
                  key={cat}
                  className={filterCat === cat ? 'selected' : ''}
                  onClick={() => setFilterCat(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          <div className="expense-list">
            {visibleExpenses.length ? (
              visibleExpenses.map((e) => (
                <div className="expense-row" key={e.id}>
                  <span className="expense-icon">
                    <Receipt size={15} />
                  </span>
                  <div>
                    <strong>{e.title}</strong>
                    <small>
                      {e.category} · Paid by {e.paid_by}
                    </small>
                  </div>
                  <b className="mono">{money(e.amount)}</b>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={'Edit ' + e.title}
                    onClick={() => setEditing(e)}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn danger"
                    aria-label={'Delete ' + e.title}
                    onClick={() => save({ expenses: expenses.filter((x) => x.id !== e.id) }).catch(() => {})}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            ) : (
              <div className="inline-empty">
                <Receipt size={24} />
                <strong>{expenses.length ? 'No expenses in this category' : 'No expenses logged yet'}</strong>
                <p>Add meals, stays, or tickets here to track spending and split settlements.</p>
              </div>
            )}
          </div>
        </section>
      </div>

      <aside>
        <section className="panel budget-breakdown">
          <span className="eyebrow">CATEGORY SHARE</span>
          <h3>Where the estimate goes</h3>
          {Object.entries(plan.budget_breakdown).map(([name, value], i) => (
            <div className="budget-category" key={name}>
              <div>
                <span>
                  <i style={{ opacity: 1 - i * 0.14 }} />
                  {name}
                </span>
                <strong className="mono">{money(value)}</strong>
              </div>
              <div className="category-bar">
                <span style={{ width: (estimated ? (value / estimated) * 100 : 0) + '%', opacity: 1 - i * 0.12 }} />
              </div>
            </div>
          ))}
          <footer>
            <span>Total estimate</span>
            <strong className="mono">{money(estimated)}</strong>
          </footer>
          <p>Estimates guide planning; your ledger tracks actual spend.</p>
        </section>

        <div className="split-card panel">
          <div className="split-head">
            <Users size={19} />
            <span className="eyebrow">GROUP SETTLEMENT</span>
          </div>
          <span>Equal split per traveler</span>
          <strong className="mono">{money(total / trip.travelers)}</strong>
          <p>
            Across {trip.travelers} traveler{trip.travelers === 1 ? '' : 's'}.
          </p>

          {settlement.perPerson.length > 0 && (
            <div className="settlement-box">
              <h4>Paid so far</h4>
              {settlement.perPerson.map((p) => (
                <div className="settlement-row" key={p.name}>
                  <span>{p.name}</span>
                  <strong className="mono">{money(p.paid)}</strong>
                </div>
              ))}
              {settlement.transfers.length > 0 && (
                <>
                  <h4>
                    <ArrowRightLeft size={13} /> Who owes whom
                  </h4>
                  {settlement.transfers.map((t, idx) => (
                    <div className="settlement-transfer" key={idx}>
                      <span>
                        <b>{t.from}</b> → <b>{t.to}</b>
                      </span>
                      <strong className="mono">{money(t.amount)}</strong>
                    </div>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      </aside>

      <Modal title="Edit expense" open={!!editing} onClose={() => setEditing(null)}>
        {editing && (
          <form onSubmit={saveEdit}>
            <label className="field">
              Description
              <input name="title" defaultValue={editing.title} maxLength={150} required />
            </label>
            <div className="field-grid">
              <label className="field">
                Amount (INR)
                <input
                  name="amount"
                  type="number"
                  min="0"
                  max="10000000"
                  step="0.01"
                  defaultValue={editing.amount}
                  required
                />
              </label>
              <label className="field">
                Category
                <select name="category" defaultValue={editing.category}>
                  {['Food', 'Stay', 'Activities', 'Transport', 'Misc'].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="field">
              Paid by
              <input name="paid_by" defaultValue={editing.paid_by} maxLength={80} />
            </label>
            <footer className="modal-actions">
              <button type="button" className="btn secondary" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button type="submit" className="btn primary" disabled={busy}>
                {busy ? 'Saving…' : 'Update expense'}
              </button>
            </footer>
          </form>
        )}
      </Modal>
    </div>
  );
}
