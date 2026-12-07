import Layout from '../components/Layout';
import DataTable from '../components/DataTable';
import BusinessFilter from '../components/BusinessFilter';
import { TABLES } from '../lib/tables';
import { getRecords } from '../lib/airtable';
import { pick, text, F } from '../lib/fields';

export default function TablePage({ table, records, demo, error, b, hasBusiness }) {
  const t = TABLES[table];
  const shown = b ? records.filter((r) => text(pick(r.fields, F.business)) === b) : records;
  return (
    <Layout title={t.label} demo={demo} error={error}>
      <header className="head">
        <div>
          <h1>{t.label}</h1>
          <p className="muted">{t.blurb}</p>
        </div>
        {hasBusiness && <BusinessFilter value={b} />}
      </header>
      <DataTable records={shown} />
    </Layout>
  );
}

export async function getServerSideProps({ params, query }) {
  const table = params.table;
  if (!TABLES[table]) return { notFound: true };
  try {
    const { records, demo } = await getRecords(table);
    const hasBusiness = records.some((r) => pick(r.fields, F.business) !== undefined);
    return { props: { table, records, demo, error: null, b: query.b || '', hasBusiness } };
  } catch (e) {
    return { props: { table, records: [], demo: false, error: e.message, b: '', hasBusiness: false } };
  }
}
