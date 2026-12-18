// Cloud AI for the deployed website. The key stays here on the server, never in the browser.
// Set GROQ_API_KEY in Vercel -> Project -> Settings -> Environment Variables.
const MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });
  if (!process.env.GROQ_API_KEY) return res.status(500).json({ error: 'GROQ_API_KEY is not set' });

  const incoming = Array.isArray(req.body?.messages) ? req.body.messages : [];
  const messages = incoming
    .filter(m => ['system', 'user', 'assistant'].includes(m?.role) && typeof m.content === 'string')
    .slice(-12)
    .map(m => ({ role: m.role, content: m.content.slice(0, 4000) }));
  if (!messages.length) return res.status(400).json({ error: 'No messages' });

  try {
    const upstream = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({ model: MODEL, messages, max_tokens: 400, temperature: 0.5 }),
    });
    if (!upstream.ok) return res.status(502).json({ error: `Cloud AI error ${upstream.status}` });
    const data = await upstream.json();
    return res.status(200).json({ reply: data.choices?.[0]?.message?.content ?? '' });
  } catch {
    return res.status(502).json({ error: 'Cloud AI could not be reached' });
  }
}
