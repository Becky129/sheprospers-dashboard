import Anthropic from '@anthropic-ai/sdk';
import { runCoo } from '../../lib/coo';

export const config = {
  api: { bodyParser: { sizeLimit: '20mb' }, responseLimit: false },
};

// Streams progress to the chat page as one JSON object per line.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });

  const password = process.env.DASHBOARD_PASSWORD;
  if (password && req.headers['x-dashboard-password'] !== password) {
    return res.status(401).json({ error: 'Wrong or missing dashboard password' });
  }

  const { messages } = req.body || {};
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'messages must be a non-empty array' });
  }

  res.writeHead(200, {
    'Content-Type': 'application/x-ndjson; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
  });
  const emit = (event) => res.write(JSON.stringify(event) + '\n');

  try {
    await runCoo(messages, emit);
    // Send back the full history (including worker reports) for the next turn.
    emit({ type: 'done', messages });
  } catch (err) {
    console.error('COO error:', err);
    let text = 'Something went wrong. Nothing was saved; please try again.';
    if (err instanceof Anthropic.AuthenticationError) text = 'ANTHROPIC_API_KEY is missing or invalid.';
    else if (err instanceof Anthropic.RateLimitError) text = 'Rate limited by the Claude API. Wait a minute and try again.';
    else if (err instanceof Anthropic.APIError) text = `Claude API error (${err.status}): ${err.message}`;
    emit({ type: 'error', text });
  }
  res.end();
}
