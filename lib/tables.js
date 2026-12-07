// The five Airtable tables the dashboard reads. The Airtable table name comes
// from .env so it can be renamed without touching code.
export const TABLES = {
  products: {
    label: 'Products',
    env: 'TABLE_PRODUCTS',
    fallback: 'Products',
    blurb: 'Everything you sell, across both businesses.',
  },
  transactions: {
    label: 'Transactions',
    env: 'TABLE_TRANSACTIONS',
    fallback: 'Transactions',
    blurb: 'Sales, money in and fees.',
  },
  campaigns: {
    label: 'Campaigns',
    env: 'TABLE_CAMPAIGNS',
    fallback: 'Campaigns',
    blurb: 'Launches, promos and content pushes.',
  },
  prompts: {
    label: 'Prompt Library',
    env: 'TABLE_PROMPTS',
    fallback: 'Prompt Library',
    blurb: 'Your saved AI prompts.',
  },
  plr: {
    label: 'PLR Content',
    env: 'TABLE_PLR',
    fallback: 'Content (PLR Products)',
    blurb: 'PLR products you own and what you can do with them.',
  },
};

export const BUSINESSES = ['She Prospers Designs', 'Becky in Midlife'];

export function airtableTableName(key) {
  const t = TABLES[key];
  return (t && process.env[t.env]) || (t && t.fallback);
}
