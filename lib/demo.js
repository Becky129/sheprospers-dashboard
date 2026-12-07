// SAMPLE DATA ONLY. Shown when Airtable keys are not set, so the dashboard can
// be previewed. None of these numbers are real sales.

function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

const SPD = 'She Prospers Designs';
const BIM = 'Becky in Midlife';

const products = [
  ['Grandma Est. Year Personalized Mug', SPD, 'Print on demand', 'Etsy', 18.99, 'Listed'],
  ['Retirement Countdown Planner', SPD, 'Digital download', 'Etsy', 6.5, 'Listed'],
  ['Teacher Thank-You Printable Bundle', SPD, 'Digital download', 'Etsy', 8.99, 'Listed'],
  ['Mom Birthday Milestone Sign', SPD, 'Digital download', 'Etsy', 5.25, 'Ready to upload'],
  ['Craft Room Rules Shirt', SPD, 'Print on demand', 'Etsy', 24.99, 'Making'],
  ['Faith Over Fear Journal Pages', SPD, 'Digital download', 'Etsy', 7.0, 'Idea'],
  ['Midlife Reset Cooling Towel', BIM, 'Affiliate', 'TikTok Shop', 14.99, 'Listed'],
  ['Hot Flash Desk Fan', BIM, 'Affiliate', 'TikTok Shop', 19.99, 'Listed'],
  ['New Chapter Notebook', BIM, 'Affiliate', 'TikTok Shop', 12.0, 'Making'],
];

function transactions() {
  const r = rng(42);
  const out = [];
  const today = new Date();
  for (let i = 0; i < 180; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - Math.floor(r() * 180));
    const p = products.filter((x) => x[5] === 'Listed')[Math.floor(r() * 5)];
    const qty = r() < 0.2 ? 2 : 1;
    const amount = +(p[4] * qty).toFixed(2);
    out.push({
      Date: d.toISOString().slice(0, 10),
      Product: p[0],
      Business: p[1],
      Channel: p[3],
      Amount: amount,
      Fees: +(amount * (p[1] === SPD ? 0.095 : 0.08)).toFixed(2),
    });
  }
  return out.sort((a, b) => (a.Date < b.Date ? 1 : -1));
}

const DATA = {
  products: () =>
    products.map(([Name, Business, Type, Platform, Price, Status]) => ({
      Name, Business, Type, Platform, Price, Status,
    })),
  transactions,
  campaigns: () => [
    { Name: 'Valentine grandma gifts', Business: SPD, Channel: 'Etsy', Start: '2027-01-05', Status: 'Planned' },
    { Name: 'Teacher Appreciation bundle', Business: SPD, Channel: 'Etsy', Start: '2027-03-15', Status: 'Planned' },
    { Name: 'Holiday last-minute digital', Business: SPD, Channel: 'Etsy', Start: '2026-12-01', Status: 'Active' },
    { Name: 'New Year new chapter series', Business: BIM, Channel: 'TikTok', Start: '2026-12-26', Status: 'Planned' },
    { Name: 'Menopause must-haves live', Business: BIM, Channel: 'TikTok Shop', Start: '2026-11-20', Status: 'Active' },
  ],
  prompts: () => [
    { Name: 'TikTok caption + hashtags', Category: 'TikTok', Prompt: 'Write on-screen text, caption and hashtags for this b-roll...' },
    { Name: 'Etsy listing draft', Category: 'Etsy', Prompt: 'Write a 140-character Etsy title with the buyer phrase first...' },
    { Name: 'Gift idea brainstorm', Category: 'Research', Prompt: 'List gift ideas for this recipient and occasion...' },
  ],
  plr: () => [
    { Name: 'Gratitude Journal PLR Pack', Type: 'Journal', License: 'Resell with edits', Status: 'Owned' },
    { Name: 'Holiday Planner PLR', Type: 'Planner', License: 'Personal use', Status: 'Owned' },
  ],
};

export function demoRecords(key) {
  const rows = DATA[key] ? DATA[key]() : [];
  return rows.map((fields, i) => ({ id: `demo-${key}-${i}`, createdTime: '', fields }));
}
