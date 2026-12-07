# She Prospers Dashboard

Next.js dashboard for She Prospers Designs, with Airtable product data and a COO chat.

## COO Command Center (`/coo`)

You (the CEO) chat only with a Claude "COO". It hands work to three Claude workers, running at the same time, and reports back with one summary:

- **Research Scout**: niches, buyer pain points, keywords
- **Product & Funnel Builder**: product outlines, POD slogans, funnel copy
- **Revenue Analyst**: margins, pricing tiers, break-even ROAS

You see each worker start and finish in the chat. The conversation is saved in your browser; **New chat** clears it.

## Setup

```bash
npm install
cp .env.example .env.local   # add ANTHROPIC_API_KEY (and Airtable keys for the product list)
npm run dev                  # open http://localhost:3000/coo
```

Set `DASHBOARD_PASSWORD` before deploying anywhere public, so strangers can't spend your Claude credits.
Every agent uses `claude-opus-5-5` by default; change it with `COO_MODEL` / `WORKER_MODEL`
(e.g. `WORKER_MODEL=claude-sonnet-5-5` makes the workers cheaper).
