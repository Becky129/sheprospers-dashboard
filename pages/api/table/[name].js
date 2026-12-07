import { TABLES } from '../../../lib/tables';
import { getRecords } from '../../../lib/airtable';

export default async function handler(req, res) {
  const { name } = req.query;
  if (!TABLES[name]) return res.status(404).json({ error: `Unknown table "${name}"` });
  try {
    const { records, demo } = await getRecords(name);
    res.status(200).json({ records, demo });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
}
