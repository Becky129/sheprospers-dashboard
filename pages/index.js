import Link from 'next/link';
import Layout from '../components/Layout';
import BarChart from '../components/BarChart';
import BusinessFilter from '../components/BusinessFilter';
import { getRecords } from '../lib/airtable';
import { pick, num, text, money, F } from '../lib/fields';

const PIPELINE = ['Idea', 'Checking keywords', 'Making', 'Ready to upload', 'Listed', 'Skip'];
const DAY = 86400000;

export default function Home({ b, demo, errors, kpi, months, topProducts, pipeline, campaigns }) {
  return (
    <Layout title="Overview" demo={demo} error={errors.join(' ') || null}>
      <header className="head">
        <div>
          <h1>Overview</h1>
          <p className="muted">Last 30 days compared with the 30 days before.</p>
        </div>
        <BusinessFilter value={b} />
      </header>

      <section className="tiles">
        <Tile label="Revenue" value={money(kpi.rev)} delta={kpi.revPrev ? kpi.rev / kpi.revPrev - 1 : null} />
        <Tile label="Orders" value={kpi.orders} delta={kpi.ordersPrev ? kpi.orders / kpi.ordersPrev - 1 : null} />
        <Tile label="Average order" value={kpi.orders ? money(kpi.rev / kpi.orders) : '—'} />
        <Tile label="After fees" value={money(kpi.rev - kpi.fees)} sub={`${money(kpi.fees)} in fees`} />
      </section>

      <section className="grid2">
        <div className="card">
          <h2>Revenue by month</h2>
          <BarChart data={months} format={(v) => money(v)} tickFormat={(v) => '$' + v.toLocaleString('en-US')} label="Revenue by month, last 6 months" />
        </div>
        <div className="card">
          <h2>Top products <span className="muted">· last 90 days</span></h2>
          {topProducts.length ? (
            <ol className="rank">
              {topProducts.map((p) => (
                <li key={p.name}>
                  <span>{p.name}</span>
                  <span className="r"><strong>{money(p.rev)}</strong> <span className="muted">· {p.n} sold</span></span>
                </li>
              ))}
            </ol>
          ) : <p className="empty">No sales in the last 90 days.</p>}
        </div>
      </section>

      <section className="grid2">
        <div className="card">
          <h2>Product pipeline</h2>
          {pipeline.length ? (
            <ul className="pipe">
              {pipeline.map((s) => (
                <li key={s.status}><span>{s.status}</span><strong>{s.n}</strong></li>
              ))}
            </ul>
          ) : <p className="empty">No products yet.</p>}
          <Link href={{ pathname: '/products', query: b ? { b } : {} }} className="more">All products →</Link>
        </div>
        <div className="card">
          <h2>Campaigns</h2>
          {campaigns.length ? (
            <ul className="camps">
              {campaigns.map((c) => (
                <li key={c.id}>
                  <div><strong>{c.name}</strong><span className="muted">{[c.channel, c.start].filter(Boolean).join(' · ')}</span></div>
                  {c.status && <span className={`pill ${c.status.toLowerCase().replace(/\s+/g, '-')}`}>{c.status}</span>}
                </li>
              ))}
            </ul>
          ) : <p className="empty">No active or planned campaigns.</p>}
          <Link href={{ pathname: '/campaigns', query: b ? { b } : {} }} className="more">All campaigns →</Link>
        </div>
      </section>
    </Layout>
  );
}

function Tile({ label, value, delta, sub }) {
  return (
    <div className="tile">
      <div className="muted">{label}</div>
      <div className="big">{value}</div>
      {delta != null && Number.isFinite(delta) && (
        <div className={delta >= 0 ? 'up' : 'down'}>
          {delta >= 0 ? '▲' : '▼'} {Math.abs(delta * 100).toFixed(0)}% vs prior 30 days
        </div>
      )}
      {sub && <div className="muted small">{sub}</div>}
    </div>
  );
}

export async function getServerSideProps({ query }) {
  const b = query.b || '';
  const errors = [];
  let demo = false;
  const load = async (key) => {
    try {
      const r = await getRecords(key);
      demo = demo || r.demo;
      return r.records;
    } catch (e) {
      errors.push(e.message);
      return [];
    }
  };
  const [tx, products, camps] = await Promise.all([load('transactions'), load('products'), load('campaigns')]);
  const inBiz = (r) => !b || text(pick(r.fields, F.business)) === b;

  const now = Date.now();
  const sales = tx.filter(inBiz).map((r) => {
    const d = new Date(text(pick(r.fields, F.date)) || r.createdTime);
    return {
      t: d.getTime(),
      month: isNaN(d) ? null : d.toISOString().slice(0, 7),
      amount: num(pick(r.fields, F.amount)),
      fees: num(pick(r.fields, F.fees)),
      product: text(pick(r.fields, F.product)) || '(no product)',
    };
  });

  const within = (from, to) => sales.filter((s) => s.t >= now - from * DAY && s.t < now - to * DAY);
  const cur = within(30, 0), prev = within(60, 30);
  const sum = (a, k) => a.reduce((x, s) => x + s[k], 0);
  const kpi = {
    rev: sum(cur, 'amount'), revPrev: sum(prev, 'amount'),
    orders: cur.length, ordersPrev: prev.length,
    fees: sum(cur, 'fees'),
  };

  const months = [];
  const base = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() - i, 1));
    const key = d.toISOString().slice(0, 7);
    const rows = sales.filter((s) => s.month === key);
    months.push({
      label: d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }),
      full: d.toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }) + (i === 0 ? ' (so far)' : ''),
      value: +sum(rows, 'amount').toFixed(2),
      sub: `${rows.length} orders${i === 0 ? ' · month to date' : ''}`,
    });
  }

  const byProduct = {};
  for (const s of within(90, 0)) {
    const p = (byProduct[s.product] ||= { name: s.product, rev: 0, n: 0 });
    p.rev += s.amount;
    p.n += 1;
  }
  const topProducts = Object.values(byProduct).sort((a, b) => b.rev - a.rev).slice(0, 5);

  const counts = {};
  for (const r of products.filter(inBiz)) {
    const s = text(pick(r.fields, F.status)) || 'No status';
    counts[s] = (counts[s] || 0) + 1;
  }
  const pipeline = [
    ...PIPELINE.filter((s) => counts[s]).map((s) => ({ status: s, n: counts[s] })),
    ...Object.keys(counts).filter((s) => !PIPELINE.includes(s)).map((s) => ({ status: s, n: counts[s] })),
  ];

  const campaigns = camps
    .filter(inBiz)
    .map((r) => ({
      id: r.id,
      name: text(pick(r.fields, F.name)) || 'Untitled',
      status: text(pick(r.fields, F.status)),
      channel: text(pick(r.fields, F.channel)),
      start: text(pick(r.fields, ['Start', 'Start Date', 'Date', 'Launch'])),
    }))
    .filter((c) => !/^(done|complete|completed|ended|archived)$/i.test(c.status))
    .sort((a, b) => (a.start || '9').localeCompare(b.start || '9'))
    .slice(0, 6);

  return { props: { b, demo, errors, kpi, months, topProducts, pipeline, campaigns } };
}
