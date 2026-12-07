# COO Command Center

A terminal chat where you (the CEO) talk only to a Claude "COO". The COO hands work to three AI workers and reports back with one summary:

| Worker | Model | Job |
|---|---|---|
| Research Scout | OpenAI | Niche research, buyer pain points, keywords |
| Product & Funnel Builder | Claude | Product outlines, POD slogans, funnel copy |
| Revenue Analyst | OpenAI | Margins, pricing tiers, break-even ROAS |

## Setup

```bash
cd coo
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # then add your API keys
python coo_assistant.py
```

Type `exit` to quit. You can change models in `.env` with `COO_MODEL`, `WRITER_MODEL` and `OPENAI_MODEL`.
