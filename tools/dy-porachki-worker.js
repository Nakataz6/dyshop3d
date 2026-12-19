// DY SHOP 3D – препращач на поръчки към ntfy.sh (за Cloudflare Workers, безплатен план)
// От 16.12.2026 ntfy.sh не приема съобщения, пратени направо от браузъра на клиента.
// Сайтът праща поръчката тук, а този малък сървър я препраща към ntfy.sh.
// Приема само заключени поръчки от DY SHOP 3D (започват с "dy1") към теми "dyshop3d-…".
export default {
  async fetch(req) {
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    const topic = new URL(req.url).pathname.slice(1);
    if (req.method === 'GET' && !topic) return new Response('DY SHOP 3D – препращачът работи ✓', { headers: { ...cors, 'Content-Type': 'text/plain; charset=utf-8' } });
    if (req.method !== 'POST' || !/^dyshop3d-[A-Za-z0-9_-]{8,64}$/.test(topic)) return new Response('not found', { status: 404, headers: cors });
    const body = await req.text();
    if (body.length > 4096 || !/^dy1z?\.[A-Za-z0-9_.-]+$/.test(body)) return new Response('bad', { status: 400, headers: cors });
    const r = await fetch('https://ntfy.sh/' + topic, { method: 'POST', body });
    return new Response(await r.text(), { status: r.status, headers: { ...cors, 'Content-Type': 'application/json' } });
  }
};
