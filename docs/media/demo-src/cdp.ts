// Tiny Chrome DevTools client for the demo recorder: connect to the app's page, evaluate code, take screenshots.
export async function connect(port: number) {
  let page: any;
  for (let i = 0; i < 60 && !page; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    try { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((p: any) => p.type === 'page'); } catch {}
  }
  if (!page) throw new Error('app did not start');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pending = new Map<number, (v: any) => void>();
  ws.onmessage = (e) => { const m = JSON.parse(String(e.data)); if (m.id && pending.has(m.id)) { pending.get(m.id)!(m); pending.delete(m.id); } };
  const send = (method: string, params: any = {}) => new Promise<any>((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const run = async (expr: string) => {
    const r = (await send('Runtime.evaluate', { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true })).result;
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  const shot = async () => Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64');
  return { send, run, shot, close: () => ws.close() };
}
