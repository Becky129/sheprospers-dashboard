import { airtableTableName } from './tables';
import { demoRecords } from './demo';

const cache = new Map();
const TTL_MS = 60 * 1000;

export function isConfigured() {
  return Boolean(process.env.AIRTABLE_TOKEN && process.env.AIRTABLE_BASE_ID);
}

// Fetch every record of a table, following Airtable's pagination.
// Without Airtable keys, returns clearly-labeled demo data instead.
export async function getRecords(key) {
  if (!isConfigured()) return { records: demoRecords(key), demo: true };

  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return { records: hit.records, demo: false };

  const base = process.env.AIRTABLE_BASE_ID;
  const table = encodeURIComponent(airtableTableName(key));
  const records = [];
  let offset;
  do {
    const url = new URL(`https://api.airtable.com/v0/${base}/${table}`);
    url.searchParams.set('pageSize', '100');
    if (offset) url.searchParams.set('offset', offset);
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${process.env.AIRTABLE_TOKEN}` },
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      const msg = body?.error?.message || body?.error?.type || res.statusText;
      throw new Error(`Airtable ${res.status} on "${airtableTableName(key)}": ${msg}`);
    }
    const data = await res.json();
    records.push(...data.records);
    offset = data.offset;
  } while (offset);

  cache.set(key, { at: Date.now(), records });
  return { records, demo: false };
}
