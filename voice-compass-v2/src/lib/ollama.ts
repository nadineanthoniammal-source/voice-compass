type Message = { role: 'system' | 'user' | 'assistant'; content: string };

const history: Message[] = [];

// Hybrid: use Ollama on this computer when it is there (works offline),
// otherwise use the cloud AI of the deployed website (/api/chat).
async function findLocalModel(): Promise<string | null> {
  try {
    const res = await fetch('/ollama/api/tags', { signal: AbortSignal.timeout(3000) });
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) return null;
    const { models } = await res.json();
    const names: string[] = models.map((m: { name: string }) => m.name).filter((n: string) => !n.includes('embed'));
    return names.find(n => n.startsWith('llama3.2')) ?? names[0] ?? null;
  } catch {
    return null;
  }
}

export async function askOllama(mode: string, question: string): Promise<string> {
  const system = `You are a patient voice tutor for visually impaired learners in India. Current mode: ${mode}. ` +
    'Reply in under 60 words of plain spoken English with no markdown. ' +
    'Do not invent scheme, job or exam dates; ask the user to verify them on official sites.';
  const user: Message = { role: 'user', content: question };
  const messages = [{ role: 'system', content: system }, ...history.slice(-10), user];

  let reply: string;
  const model = await findLocalModel();
  if (model) {
    const res = await fetch('/ollama/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, stream: false, messages }),
    });
    if (!res.ok) throw new Error('Ollama request failed');
    reply = (await res.json()).message.content;
  } else {
    if (!navigator.onLine) throw new Error('Ollama is not running and there is no internet');
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages }),
    });
    if (!res.ok) throw new Error('The AI service is not available. Start Ollama or try again later.');
    reply = (await res.json()).reply;
  }
  history.push(user, { role: 'assistant', content: reply });
  return reply;
}
