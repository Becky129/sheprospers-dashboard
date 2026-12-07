# She Prospers Dashboard

One page to see both businesses (She Prospers Designs and Becky in Midlife), pulled from Airtable.

- **Overview**: revenue, orders, average order and money after fees for the last 30 days (vs the 30 before), revenue by month, top products, product pipeline and campaigns. Switch between both businesses or one.
- **Products, Transactions, Campaigns, Prompt Library, PLR Content**: every table with search, sorting and a business filter.

Until Airtable keys are added it shows clearly labeled **sample data**.

## Run it

```bash
npm install
cp .env.example .env.local   # then fill in your token and base ID
npm run dev                  # open http://localhost:3000
```

## Airtable setup

- `AIRTABLE_TOKEN`: a personal access token with `data.records:read` on your base (airtable.com/create/tokens).
- `AIRTABLE_BASE_ID`: starts with `app…`, from the base's URL.
- `TABLE_*`: the exact names of your tables (defaults are in `.env.example`).

The dashboard looks for common field names, so it works without renaming anything:

| Used for | Field names it recognizes |
|---|---|
| Business filter | Business, Brand, Shop, Account (values: `She Prospers Designs`, `Becky in Midlife`) |
| Money | Amount, Total, Revenue, Sale Amount, Sales, Gross |
| Fees | Fees, Fee, Costs, Cost |
| Date | Date, Sale Date, Order Date, Created, Start |
| Product | Product, Item, Product Name, Listing |
| Status | Status, Stage |

The token stays on the server; the browser never sees it. Data is cached for 60 seconds.
