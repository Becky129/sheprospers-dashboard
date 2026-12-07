import { useMemo, useState } from 'react';
import { text, money } from '../lib/fields';

const MONEY_COL = /amount|total|revenue|price|fee|cost|profit|sales|gross|net|budget|spend/i;

// Shows any Airtable table: every field becomes a column, with search and sort.
export default function DataTable({ records }) {
  const [q, setQ] = useState('');
  const [sort, setSort] = useState({ col: null, dir: 1 });

  const cols = useMemo(() => {
    const seen = [];
    for (const r of records) for (const k of Object.keys(r.fields)) if (!seen.includes(k)) seen.push(k);
    return seen;
  }, [records]);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let out = needle
      ? records.filter((r) => cols.some((c) => text(r.fields[c]).toLowerCase().includes(needle)))
      : records.slice();
    if (sort.col) {
      out.sort((a, b) => {
        const x = a.fields[sort.col], y = b.fields[sort.col];
        if (typeof x === 'number' && typeof y === 'number') return (x - y) * sort.dir;
        return text(x).localeCompare(text(y), 'en', { numeric: true }) * sort.dir;
      });
    }
    return out;
  }, [records, cols, q, sort]);

  if (!records.length) return <p className="empty">No records yet.</p>;

  return (
    <div className="card">
      <div className="tools">
        <input type="search" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        <span className="muted">{rows.length} of {records.length}</span>
      </div>
      <div className="scroll">
        <table className="data">
          <thead>
            <tr>
              {cols.map((c) => (
                <th key={c} aria-sort={sort.col === c ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'}>
                  <button onClick={() => setSort((s) => ({ col: c, dir: s.col === c ? -s.dir : 1 }))}>
                    {c}{sort.col === c ? (sort.dir > 0 ? ' ↑' : ' ↓') : ''}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                {cols.map((c) => (
                  <td key={c} className={typeof r.fields[c] === 'number' ? 'r' : ''}>
                    <Cell v={r.fields[c]} col={c} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Cell({ v, col }) {
  if (typeof v === 'number' && MONEY_COL.test(col)) return money(v);
  if (v === true) return '✓';
  if (v === false || v === undefined || v === null) return '';
  if (Array.isArray(v) && v[0] && v[0].thumbnails) {
    return <img src={v[0].thumbnails.small.url} alt="" height={32} />;
  }
  const s = text(v);
  if (/^https?:\/\//.test(s)) return <a href={s} target="_blank" rel="noreferrer">link</a>;
  return s.length > 140 ? <span title={s}>{s.slice(0, 140)}…</span> : s;
}
