// Connects a page to streamlit_app.py, which shows it in a frame and answers /api/ask.
{
  const post = (type, data) => parent.postMessage({ isStreamlitMessage: true, type, ...data }, '*');
  const waiting = new Map();
  let state, started;
  const first = new Promise(r => started = r);
  addEventListener('message', e => {
    if (e.source !== parent || e.data?.type !== 'streamlit:render') return;
    state = e.data.args;
    started();
    const r = state.reply;
    if (r && waiting.has(r.id)) { waiting.get(r.id)(r); waiting.delete(r.id); }
  });
  const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });
  const real = window.fetch;
  window.fetch = async (url, options) => {
    if (url !== '/api/ask') return real(url, options);
    await first;
    if (!options) return json({ ready: state.ready });
    const id = crypto.randomUUID?.() ?? String(Date.now() + Math.random());
    const reply = new Promise((ok, fail) => { waiting.set(id, ok); setTimeout(fail, 90_000, new Error('timeout')); });
    post('streamlit:setComponentValue', { dataType: 'json', value: { id, question: JSON.parse(options.body).question } });
    const { data, status } = await reply;
    return json(data, status);
  };
  post('streamlit:componentReady', { apiVersion: 1 });
  post('streamlit:setFrameHeight', { height: 800 });
}
