// Vercel function behind the "Sync NYT" button: starts the "Scrape NYT Hard" workflow.
// The token stays server-side, in the GITHUB_DISPATCH_TOKEN environment variable (a fine-grained
// token for this repo only, with Actions: read and write).
// Anyone who finds the URL can call it, so it won't start a run within COOLDOWN_MS of the last one.

const WORKFLOW = 'https://api.github.com/repos/nimberledge/sidekus-web/actions/workflows/scrape-nyt.yml';
export const COOLDOWN_MS = 5 * 60 * 1000;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const token = process.env.GITHUB_DISPATCH_TOKEN;
  if (!token) return res.status(503).json({ error: 'not configured' });

  const github = (path, init = {}) =>
    fetch(`${WORKFLOW}${path}`, {
      ...init,
      headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'user-agent': 'sync-button' },
      signal: AbortSignal.timeout(8000),
    });

  try {
    const runs = await github('/runs?per_page=1');
    if (!runs.ok) throw new Error(`runs: HTTP ${runs.status}`);
    const last = (await runs.json()).workflow_runs?.[0];
    if (last && Date.now() - Date.parse(last.created_at) < COOLDOWN_MS) return res.status(200).json({ status: 'recent' });

    const started = await github('/dispatches', { method: 'POST', body: JSON.stringify({ ref: 'main' }) });
    if (!started.ok) throw new Error(`dispatch: HTTP ${started.status}`);
    return res.status(202).json({ status: 'started' });
  } catch (err) {
    console.error(err.message);
    return res.status(502).json({ error: 'GitHub request failed' });
  }
}
