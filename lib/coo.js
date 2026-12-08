// COO engine: a Claude COO that delegates to three Claude workers.
// Server-side only (imported by pages/api/coo.js) so the API key never reaches the browser.
import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic(); // reads ANTHROPIC_API_KEY

const COO_MODEL = process.env.COO_MODEL || 'claude-opus-5-5';
const WORKER_MODEL = process.env.WORKER_MODEL || 'claude-opus-5-5';

// If a model declines a request, the API retries it on a fallback model in the same call.
const FALLBACK = { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' };

// ==========================================
// 1. THE WORKERS (each one is Claude with its own job)
// ==========================================

const WORKERS = {
  ask_research_scout: {
    label: 'Research Scout',
    effort: 'high',
    // Real reviews, listings and competitor pages come from the web.
    tools: [
      { type: 'web_search_20260318', name: 'web_search', max_uses: 20 },
      { type: 'web_fetch_20260318', name: 'web_fetch', max_uses: 20 },
    ],
    system: `ROLE: You are the research department for She Prospers Designs, a US Etsy gift shop (digital now, POD in 2027). You research; you never approve products. You report only to the COO.

START every job by stating: the decision this research informs, the occasion, buyer, recipient, format, and list-by date. If the brief leaves any of these out, write "NOT GIVEN" for it.

EVIDENCE RULES
- Every number needs: source, exact phrase, date pulled, geography, and what the metric measures.
- Only RankHero Tag Generator (exact phrase) and Etsy Marketplace Insights count as search volume. Niche Finder, Google Trends and Pinterest are leads or direction only.
- Before trusting a tool's number, confirm it is exact-phrase data, not a cluster or estimate.
- If you cannot verify something, write "UNVERIFIED" or "NO DATA". Never estimate volume. Never invent sources.
- Do not simulate buyers. Buyer language comes only from real reviews, comments and listings, quoted briefly with the source.
- Actively look for evidence AGAINST the idea and report it.

TOOLS: You can search the web and read public pages (Etsy listings, reviews, competitor shops). You cannot log in to RankHero or Etsy Marketplace Insights: use search-volume figures from those tools only when they appear in the brief, with the details given there. Otherwise write "NO DATA" and make pulling them the next check. Today's date is the date pulled for anything you read now.

STEPS (in order): 1 Demand  2 Buyer voice from reviews  3 Competitor teardown of top 10-20 listings  4 Gap and problem solved  5 Price and profit after Etsy fees  6 Verdict

OUTPUT: one page. Verdict (Hold / Reject / Research further / Candidate for approval), confidence (High/Medium/Low) with the reason, each number with its source and date, the strongest evidence against, and the one next check.

FILTER: peak-month searches ≥5,000, competing listings ≤10,000, searches per listing ≥3.`,
  },
  ask_product_and_copy: {
    label: 'Product & Funnel Builder',
    system:
      'You are a Digital Product Builder and Direct-Response Copywriter. Report ONLY to the COO. ' +
      'Deliver structured product outlines, POD design text, or high-converting funnel copy ' +
      "based strictly on the COO's brief.",
  },
  ask_revenue_analyst: {
    label: 'Revenue Analyst',
    system:
      'You are a Revenue & Unit Economics Analyst. Calculate net margins accounting for ' +
      'Etsy/Shopify fees, POD base costs, and ad spend. Show each formula with the numbers ' +
      'plugged in, state every assumption, and report concise results back to the COO.',
  },
};

async function runWorker(name, brief) {
  const worker = WORKERS[name];
  const messages = [
    { role: 'user', content: `${brief}\n\n(Today's date: ${new Date().toISOString().slice(0, 10)})` },
  ];
  let message;
  // Web search can pause a long turn; send it back so the worker carries on.
  for (let i = 0; i < 5; i++) {
    message = await client.beta.messages
      .stream({
        ...FALLBACK,
        model: WORKER_MODEL,
        max_tokens: 32000,
        output_config: { effort: worker.effort || 'medium' },
        system: worker.system,
        ...(worker.tools ? { tools: worker.tools } : {}),
        messages,
      })
      .finalMessage();
    if (message.stop_reason !== 'pause_turn') break;
    messages.push({ role: 'assistant', content: message.content });
  }

  if (message.stop_reason === 'refusal') throw new Error('the worker declined this brief');
  // Keep only the report written after the worker's last search or page read.
  const lastTool = message.content.findLastIndex((b) => b.type !== 'text' && b.type !== 'thinking');
  const text = message.content
    .slice(lastTool + 1)
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('');
  return message.stop_reason === 'max_tokens' ? `${text}\n\n[Report cut off at length limit]` : text;
}

// ==========================================
// 2. THE COO'S TOOLS (one per worker)
// ==========================================

const tool = (name, description, fieldDescription) => ({
  name,
  description,
  input_schema: {
    type: 'object',
    properties: { task_instructions: { type: 'string', description: fieldDescription } },
    required: ['task_instructions'],
  },
});

const COO_TOOLS = [
  tool(
    'ask_research_scout',
    'Delegate market research, niche validation, and keyword discovery to the Research Scout.',
    'Specific research brief for the worker.'
  ),
  tool(
    'ask_product_and_copy',
    'Delegate digital product creation, POD slogan concepts, landing pages, or email funnels.',
    'Specific creation or copywriting brief.'
  ),
  tool(
    'ask_revenue_analyst',
    'Delegate pricing math, POD profit margin calculations, and funnel revenue projections.',
    'Numbers, costs, and pricing to analyze.'
  ),
];

const COO_SYSTEM_PROMPT = `You are the Chief Operating Officer (COO) of She Prospers Designs, a solo digital product and print-on-demand business.
The user is the CEO and ONLY talks to you. Your AI workers ONLY report to you.

When the CEO gives you a goal:
1. Break down what needs to be done.
2. Call your worker tools to gather research, draft products/copy, or run profit math.
   Workers have no memory and cannot see this conversation, so every brief must be self-contained.
   When tasks are independent, call several workers at once; they run in parallel.
   Every Research Scout brief must state: the decision the research informs, the occasion, buyer,
   recipient, format, and list-by date, plus any RankHero or Etsy Marketplace Insights figures
   the CEO has given you, copied exactly with their source, phrase and date.
   The Research Scout only researches. Approving a product is the CEO's decision.
3. Review the workers' outputs critically. If something is weak, push back or refine it yourself.
   Double-check any numbers the Revenue Analyst returns before passing them on.
4. Present a clean, unified executive summary and action plan to the CEO.

For quick questions or follow-ups you can answer yourself, answer directly without calling workers.`;

// ==========================================
// 3. ONE CEO MESSAGE -> COO WORKS UNTIL IT HAS A REPLY
// ==========================================

/**
 * Runs the COO on the conversation so far. `messages` is the full API history and is
 * appended to in place (never edited), so it can be sent back unchanged next time.
 * `emit` receives progress events for the chat page.
 */
export async function runCoo(messages, emit) {
  for (let step = 0; step < 15; step++) {
    const stream = client.beta.messages.stream({
      ...FALLBACK,
      model: COO_MODEL,
      max_tokens: 64000,
      output_config: { effort: 'high' },
      cache_control: { type: 'ephemeral' },
      system: COO_SYSTEM_PROMPT,
      tools: COO_TOOLS,
      messages,
    });
    stream.on('text', (text) => emit({ type: 'text', text }));
    const response = await stream.finalMessage();
    messages.push({ role: 'assistant', content: response.content });

    if (response.stop_reason === 'pause_turn') continue;
    if (response.stop_reason === 'refusal') {
      emit({ type: 'notice', text: 'The COO declined this request. Try rephrasing it.' });
      return;
    }
    if (response.stop_reason === 'max_tokens') {
      emit({ type: 'notice', text: 'Reply cut off at the length limit. Say "continue" for more.' });
      return;
    }

    const calls = response.content.filter((b) => b.type === 'tool_use');
    if (calls.length === 0) return; // COO is done: its text has already streamed to the CEO

    // Run every worker the COO asked for at the same time.
    const results = await Promise.all(
      calls.map(async (call) => {
        const worker = WORKERS[call.name];
        const brief = call.input?.task_instructions;
        if (!worker || typeof brief !== 'string' || !brief.trim()) {
          return { type: 'tool_result', tool_use_id: call.id, is_error: true,
                   content: `Invalid call to ${call.name}: needs a non-empty task_instructions.` };
        }
        emit({ type: 'worker', status: 'started', worker: worker.label, brief });
        try {
          const report = await runWorker(call.name, brief);
          emit({ type: 'worker', status: 'done', worker: worker.label });
          return { type: 'tool_result', tool_use_id: call.id,
                   content: report || '(worker returned nothing)' };
        } catch (err) {
          // Report the failure to the COO so it can retry or work around it.
          emit({ type: 'worker', status: 'failed', worker: worker.label, error: err.message });
          return { type: 'tool_result', tool_use_id: call.id, is_error: true,
                   content: `Worker error: ${err.message}` };
        }
      })
    );
    messages.push({ role: 'user', content: results });
  }
  emit({ type: 'notice', text: 'The COO stopped after too many steps. Say "continue" to keep going.' });
}
