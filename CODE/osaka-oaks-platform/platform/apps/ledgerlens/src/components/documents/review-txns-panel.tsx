'use client';

import { Fragment, useMemo, useState } from 'react';
import type { MoneyFlow } from '@/domain/finance';
import { formatUsd } from '@/domain/finance';
import { toDateInputValue, toMilitaryDate, toIsoDate } from '@/domain/military-date';
import {
  REVIEW_FIELD_PATTERNS,
  parseAmountInput,
  parseDateInput,
  parseLast4,
} from '@/domain/review-field-patterns';
import {
  emptyReviewTxn,
  type ReviewTxn,
  type ReviewTxnStatus,
} from '@/domain/review-txn';
import { LabelPicker } from '@/components/label-picker';

type Filter = 'needs' | 'confirmed' | 'ignored' | 'all';

export function ReviewTxnsPanel({
  documentId,
  accountMasked,
  accountTitle,
  accountLast4,
  accountKey,
  company,
  txns,
  onChange,
  onConfirmToRecords,
  canPersist,
}: {
  documentId: string;
  accountMasked?: string | null;
  accountTitle?: string | null;
  accountLast4?: string | null;
  accountKey?: string | null;
  company?: string | null;
  txns: ReviewTxn[];
  onChange: (next: ReviewTxn[]) => void;
  onConfirmToRecords: () => void;
  canPersist: boolean;
}) {
  const [filter, setFilter] = useState<Filter>('needs');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const groups = useMemo(
    () => ({
      needs: txns.filter((t) => t.reviewStatus === 'unreviewed' || t.reviewStatus === 'edited'),
      confirmed: txns.filter((t) => t.reviewStatus === 'confirmed'),
      ignored: txns.filter((t) => t.reviewStatus === 'ignored'),
    }),
    [txns],
  );

  const rows =
    filter === 'all'
      ? txns
      : filter === 'needs'
        ? groups.needs
        : filter === 'confirmed'
          ? groups.confirmed
          : groups.ignored;

  const unposted = groups.confirmed.filter((t) => !t.posted).length;

  function patch(id: string, partial: Partial<ReviewTxn>) {
    onChange(
      txns.map((t) => {
        if (t.id !== id) return t;
        const next = { ...t, ...partial, reviewStatus: partial.reviewStatus ?? 'edited' };
        if ('postedDateIso' in partial || 'transactionDateIso' in partial) {
          next.postedMilitary = toMilitaryDate(next.postedDateIso);
          next.transactionMilitary = toMilitaryDate(next.transactionDateIso);
        }
        if ('city' in partial || 'region' in partial) {
          next.location = [next.city, next.region].filter(Boolean).join(', ') || null;
        }
        return next;
      }),
    );
  }

  function setStatus(id: string, reviewStatus: ReviewTxnStatus) {
    patch(id, { reviewStatus, posted: reviewStatus === 'confirmed' ? false : undefined });
  }

  function dismiss(id: string) {
    // Remove from active list (ignored) — not sent to Records
    setStatus(id, 'ignored');
    if (expandedId === id) setExpandedId(null);
  }

  function remove(id: string) {
    onChange(txns.filter((x) => x.id !== id));
    if (expandedId === id) setExpandedId(null);
  }

  function addRow() {
    const row = emptyReviewTxn({
      documentId,
      company: company ?? null,
      accountNumberMasked: accountMasked ?? null,
      accountTitle: accountTitle ?? null,
      accountLast4: accountLast4 ?? null,
      accountKey: accountKey ?? (accountLast4 ? `acct:${accountLast4}` : null),
      merchant: '',
      description: 'New transaction',
      flow: 'expense',
      direction: 'debit',
      amount: 0,
    });
    onChange([row, ...txns]);
    setExpandedId(row.id);
    setFilter('needs');
  }

  function setErr(id: string, field: string, msg: string | null) {
    const key = `${id}:${field}`;
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (!msg) delete next[key];
      else next[key] = msg;
      return next;
    });
  }

  return (
    <section className="panel txn-review-panel" style={{ marginBottom: '1rem' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.75rem',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: '0.75rem',
        }}
      >
        <div>
          <h3 style={{ margin: 0 }}>Transactions — review before Records</h3>
          <p className="muted" style={{ margin: '0.25rem 0 0', fontSize: '0.85rem' }}>
            Edit merchant, military dates, location, amounts, and account keys. Use{' '}
            <strong>Dismiss</strong> to drop junk (mailer / HQ / unused). Confirmed rows go to
            Records.
          </p>
          <p style={{ margin: '0.35rem 0 0', fontSize: '0.85rem' }}>
            <strong>Account:</strong>{' '}
            {accountTitle ? `${accountTitle} · ` : ''}
            {accountMasked ?? 'not detected — add last4 in a row'}
            {company ? (
              <>
                {' '}
                · <strong>Company:</strong> {company}
              </>
            ) : null}
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          <button type="button" className="btn secondary" onClick={addRow}>
            Add transaction
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!canPersist || unposted === 0}
            onClick={onConfirmToRecords}
          >
            {unposted > 0
              ? `Send ${unposted} confirmed → Records`
              : 'Confirm rows first'}
          </button>
        </div>
      </div>

      <div className="docs-local-nav" role="tablist" aria-label="Txn review groups">
        {(
          [
            ['needs', `Needs review ${groups.needs.length}`],
            ['confirmed', `Confirmed ${groups.confirmed.length}`],
            ['ignored', `Dismissed ${groups.ignored.length}`],
            ['all', `All ${txns.length}`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={filter === id}
            onClick={() => setFilter(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="txn-table-wrap" style={{ marginTop: '0.75rem' }}>
        <table className="txn-table">
          <thead>
            <tr>
              <th>Posted</th>
              <th>Transacted</th>
              <th>Type</th>
              <th>Merchant / company</th>
              <th>Location</th>
              <th>Card / acct</th>
              <th className="num">Amount</th>
              <th>Status</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={9} className="txn-empty">
                  No transactions in this filter. Add one, or dismiss junk from All.
                </td>
              </tr>
            ) : (
              rows.map((t) => {
                const open = expandedId === t.id;
                return (
                  <Fragment key={t.id}>
                    <tr className={open ? 'txn-row-open' : undefined}>
                      <td
                        style={{ cursor: 'pointer' }}
                        onClick={() => setExpandedId(open ? null : t.id)}
                      >
                        <div className="txn-when">{t.postedMilitary}</div>
                        <div className="muted" style={{ fontSize: '0.7rem' }}>
                          {t.postedDateIso ?? '—'}
                        </div>
                      </td>
                      <td
                        style={{ cursor: 'pointer' }}
                        onClick={() => setExpandedId(open ? null : t.id)}
                      >
                        <div className="txn-when">{t.transactionMilitary}</div>
                        <div className="muted" style={{ fontSize: '0.7rem' }}>
                          {t.transactionDateIso ?? '—'}
                        </div>
                      </td>
                      <td
                        style={{ cursor: 'pointer' }}
                        onClick={() => setExpandedId(open ? null : t.id)}
                      >
                        {t.itemType}
                      </td>
                      <td
                        style={{ cursor: 'pointer' }}
                        onClick={() => setExpandedId(open ? null : t.id)}
                      >
                        <strong>{t.merchant || t.description || '—'}</strong>
                        {t.company && t.company !== t.merchant ? (
                          <div className="muted">{t.company}</div>
                        ) : null}
                        <div className="muted" style={{ fontSize: '0.75rem' }}>
                          {t.description !== t.merchant ? t.description : null}
                        </div>
                      </td>
                      <td
                        style={{ cursor: 'pointer' }}
                        onClick={() => setExpandedId(open ? null : t.id)}
                      >
                        {t.location || '—'}
                      </td>
                      <td
                        style={{ cursor: 'pointer' }}
                        onClick={() => setExpandedId(open ? null : t.id)}
                      >
                        {t.cardLast4 ? `card ····${t.cardLast4}` : '—'}
                        {t.accountLast4 ? (
                          <div className="muted">acct ····{t.accountLast4}</div>
                        ) : null}
                        <div className="muted" style={{ fontSize: '0.7rem' }}>
                          {t.documentKey}
                          {t.accountKey ? ` · ${t.accountKey}` : ''}
                        </div>
                      </td>
                      <td
                        className={`num txn-amt ${t.flow === 'income' ? 'in' : 'out'}`}
                        style={{ cursor: 'pointer' }}
                        onClick={() => setExpandedId(open ? null : t.id)}
                      >
                        {t.direction === 'credit' || t.flow === 'income' ? '+' : '−'}
                        {formatUsd(Math.abs(t.amount))}
                      </td>
                      <td
                        style={{ cursor: 'pointer' }}
                        onClick={() => setExpandedId(open ? null : t.id)}
                      >
                        <span className="muted">{t.reviewStatus}</span>
                        {t.posted ? (
                          <div className="muted" style={{ fontSize: '0.7rem' }}>
                            in records
                          </div>
                        ) : null}
                      </td>
                      <td className="txn-row-actions">
                        <button
                          type="button"
                          className="btn secondary txn-dismiss-btn"
                          title="Dismiss — remove from Needs (not used)"
                          onClick={(e) => {
                            e.stopPropagation();
                            dismiss(t.id);
                          }}
                        >
                          Dismiss
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ fontSize: '0.75rem' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setExpandedId(open ? null : t.id);
                          }}
                        >
                          {open ? 'Close' : 'Edit'}
                        </button>
                      </td>
                    </tr>
                    {open ? (
                      <tr className="txn-edit-row">
                        <td colSpan={9}>
                          <div className="txn-edit-grid" onClick={(e) => e.stopPropagation()}>
                            <label>
                              Posted (military / ISO)
                              <input
                                inputMode="text"
                                placeholder="14 NOV 2025"
                                pattern={REVIEW_FIELD_PATTERNS.date}
                                title="DD MMM YYYY, YYYY-MM-DD, or MM/DD/YYYY"
                                defaultValue={t.postedMilitary !== '—' ? t.postedMilitary : ''}
                                key={`posted-${t.id}-${t.postedDateIso}`}
                                onBlur={(e) => {
                                  const iso = parseDateInput(e.target.value);
                                  if (e.target.value.trim() && !iso) {
                                    setErr(t.id, 'posted', 'Use 14 NOV 2025 or YYYY-MM-DD');
                                    return;
                                  }
                                  setErr(t.id, 'posted', null);
                                  patch(t.id, { postedDateIso: iso });
                                }}
                              />
                              <input
                                type="date"
                                value={toDateInputValue(t.postedDateIso)}
                                onChange={(e) =>
                                  patch(t.id, { postedDateIso: toIsoDate(e.target.value) })
                                }
                              />
                              <span className="muted">{toMilitaryDate(t.postedDateIso)}</span>
                              {fieldErrors[`${t.id}:posted`] ? (
                                <span className="field-error">{fieldErrors[`${t.id}:posted`]}</span>
                              ) : null}
                            </label>
                            <label>
                              Transacted
                              <input
                                inputMode="text"
                                placeholder="14 NOV 2025"
                                pattern={REVIEW_FIELD_PATTERNS.date}
                                title="DD MMM YYYY, YYYY-MM-DD, or MM/DD/YYYY"
                                defaultValue={
                                  t.transactionMilitary !== '—' ? t.transactionMilitary : ''
                                }
                                key={`txn-${t.id}-${t.transactionDateIso}`}
                                onBlur={(e) => {
                                  const iso = parseDateInput(e.target.value);
                                  if (e.target.value.trim() && !iso) {
                                    setErr(t.id, 'txn', 'Use 14 NOV 2025 or YYYY-MM-DD');
                                    return;
                                  }
                                  setErr(t.id, 'txn', null);
                                  patch(t.id, { transactionDateIso: iso });
                                }}
                              />
                              <input
                                type="date"
                                value={toDateInputValue(t.transactionDateIso)}
                                onChange={(e) =>
                                  patch(t.id, {
                                    transactionDateIso: toIsoDate(e.target.value),
                                  })
                                }
                              />
                              <span className="muted">
                                {toMilitaryDate(t.transactionDateIso)}
                              </span>
                              {fieldErrors[`${t.id}:txn`] ? (
                                <span className="field-error">{fieldErrors[`${t.id}:txn`]}</span>
                              ) : null}
                            </label>
                            <label>
                              Item type
                              <input
                                value={t.itemType}
                                pattern={REVIEW_FIELD_PATTERNS.merchant}
                                onChange={(e) => patch(t.id, { itemType: e.target.value })}
                              />
                            </label>
                            <label>
                              Flow
                              <select
                                value={t.flow ?? ''}
                                onChange={(e) =>
                                  patch(t.id, {
                                    flow: (e.target.value || null) as MoneyFlow | null,
                                    direction:
                                      e.target.value === 'income' ? 'credit' : 'debit',
                                  })
                                }
                              >
                                <option value="">—</option>
                                <option value="expense">Expense</option>
                                <option value="income">Income</option>
                                <option value="debt">Debt</option>
                              </select>
                            </label>
                            <label>
                              Merchant
                              <input
                                value={t.merchant ?? ''}
                                pattern={REVIEW_FIELD_PATTERNS.merchant}
                                title="Letters, numbers, & . ' * - / # , ( )"
                                onChange={(e) =>
                                  patch(t.id, {
                                    merchant: e.target.value || null,
                                    description: e.target.value || t.description,
                                  })
                                }
                              />
                            </label>
                            <label>
                              Company
                              <input
                                value={t.company ?? ''}
                                pattern={REVIEW_FIELD_PATTERNS.merchant}
                                onChange={(e) =>
                                  patch(t.id, { company: e.target.value || null })
                                }
                              />
                            </label>
                            <label>
                              Details
                              <input
                                value={t.description}
                                onChange={(e) =>
                                  patch(t.id, { description: e.target.value })
                                }
                              />
                            </label>
                            <label>
                              Amount
                              <input
                                inputMode="decimal"
                                pattern={REVIEW_FIELD_PATTERNS.amount}
                                title="e.g. 215.67"
                                defaultValue={t.amount || ''}
                                key={`amt-${t.id}-${t.amount}`}
                                onBlur={(e) => {
                                  const n = parseAmountInput(e.target.value);
                                  if (e.target.value.trim() && n == null) {
                                    setErr(t.id, 'amount', 'Use digits with optional .cc');
                                    return;
                                  }
                                  setErr(t.id, 'amount', null);
                                  if (n != null) patch(t.id, { amount: n });
                                }}
                              />
                              {fieldErrors[`${t.id}:amount`] ? (
                                <span className="field-error">
                                  {fieldErrors[`${t.id}:amount`]}
                                </span>
                              ) : null}
                            </label>
                            <label>
                              City
                              <input
                                value={t.city ?? ''}
                                pattern={REVIEW_FIELD_PATTERNS.city}
                                title="City name"
                                onChange={(e) =>
                                  patch(t.id, { city: e.target.value || null })
                                }
                              />
                            </label>
                            <label>
                              State / region
                              <input
                                value={t.region ?? ''}
                                maxLength={2}
                                pattern={REVIEW_FIELD_PATTERNS.state}
                                title="2-letter state"
                                onChange={(e) =>
                                  patch(t.id, {
                                    region: e.target.value.toUpperCase() || null,
                                  })
                                }
                              />
                            </label>
                            <label>
                              Card last4
                              <input
                                value={t.cardLast4 ?? ''}
                                maxLength={4}
                                pattern={REVIEW_FIELD_PATTERNS.last4}
                                inputMode="numeric"
                                title="4 digits"
                                onChange={(e) => {
                                  const last4 = parseLast4(e.target.value);
                                  patch(t.id, {
                                    cardLast4:
                                      e.target.value.replace(/\D/g, '').slice(0, 4) || null,
                                  });
                                  if (e.target.value && last4 == null && e.target.value.length >= 4) {
                                    setErr(t.id, 'card', 'Need exactly 4 digits');
                                  } else setErr(t.id, 'card', null);
                                }}
                              />
                            </label>
                            <label>
                              Account last4
                              <input
                                value={t.accountLast4 ?? ''}
                                maxLength={4}
                                pattern={REVIEW_FIELD_PATTERNS.last4}
                                inputMode="numeric"
                                title="4 digits"
                                onChange={(e) => {
                                  const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                                  const last4 = digits.length === 4 ? digits : digits || null;
                                  patch(t.id, {
                                    accountLast4: last4 && last4.length === 4 ? last4 : digits || null,
                                    accountNumberMasked:
                                      last4 && last4.length === 4 ? `•••• ${last4}` : null,
                                    accountKey:
                                      last4 && last4.length === 4 ? `acct:${last4}` : null,
                                  });
                                }}
                              />
                            </label>
                            <label>
                              Store #
                              <input
                                value={t.storeNumber ?? ''}
                                pattern={REVIEW_FIELD_PATTERNS.storeNumber}
                                onChange={(e) =>
                                  patch(t.id, { storeNumber: e.target.value || null })
                                }
                              />
                            </label>
                            <div style={{ gridColumn: '1 / -1' }}>
                              <p className="muted" style={{ margin: '0 0 0.25rem' }}>
                                Labels
                              </p>
                              <LabelPicker
                                value={t.labels}
                                onChange={(labels) => patch(t.id, { labels })}
                              />
                            </div>
                            <div
                              style={{
                                gridColumn: '1 / -1',
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: '0.5rem',
                                alignItems: 'center',
                              }}
                            >
                              <button
                                type="button"
                                className="btn btn-primary"
                                disabled={!canPersist || !t.flow || t.amount <= 0}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setStatus(t.id, 'confirmed');
                                }}
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                className="btn secondary txn-dismiss-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  dismiss(t.id);
                                }}
                              >
                                Dismiss (not using)
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost"
                                style={{ color: 'var(--danger, #9f1239)' }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  remove(t.id);
                                }}
                              >
                                Remove permanently
                              </button>
                              <span className="muted" style={{ fontSize: '0.75rem' }}>
                                keys: {t.documentKey}
                                {t.accountKey ? ` · ${t.accountKey}` : ''}
                                {t.cardLast4 ? ` · card:${t.cardLast4}` : ''}
                              </span>
                            </div>
                          </div>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
