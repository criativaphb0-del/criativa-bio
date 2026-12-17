// Cloudflare Pages middleware: Markdown content negotiation.
// Accept: text/markdown -> Markdown body, Content-Type: text/markdown, Vary: Accept.
// Anything else -> the static HTML as before, with Vary: Accept added.

const MD_TYPE = 'text/markdown; charset=utf-8';

// Page path -> Markdown file served for it.
const MD_FOR = {
  '/': '/index.md',
  '/index': '/index.md',
  '/index.html': '/index.md',
  '/checklist': '/checklist.md',
  '/checklist.html': '/checklist.md',
  '/roteiro': '/roteiro.md',
  '/roteiro.html': '/roteiro.md',
  '/prompts': '/prompts.md',
  '/prompts.html': '/prompts.md',
  '/respostas-preco': '/respostas-preco.md',
  '/respostas-preco.html': '/respostas-preco.md',
  '/whatsapp-consulta': '/whatsapp-consulta.md',
  '/whatsapp-consulta.html': '/whatsapp-consulta.md',
};

export function notFoundMarkdown(origin) {
  return `# Página não encontrada (404)

O endereço pedido não existe neste site.

- [Página inicial em Markdown](${origin}/index.md)
- [Guia para agentes (llms.txt)](${origin}/llms.txt)
- [Mapa do site](${origin}/sitemap.xml)
`;
}

// q-value of a media type in an Accept header (0 if absent).
function quality(accept, type) {
  let best = 0;
  for (const part of accept.split(',')) {
    const [range, ...params] = part.trim().toLowerCase().split(';').map(s => s.trim());
    const q = params.find(p => p.startsWith('q='));
    const value = q ? parseFloat(q.slice(2)) : 1;
    const [t, s] = range.split('/');
    const [wt, ws] = type.split('/');
    const exact = range === type;
    if (exact) return Number.isNaN(value) ? 0 : value;
    if ((t === wt && s === '*') || range === '*/*') best = Math.max(best, Number.isNaN(value) ? 0 : value * 0.5);
  }
  return best;
}

export function wantsMarkdown(accept) {
  if (!accept) return false;
  const md = quality(accept, 'text/markdown');
  return md > 0 && md >= quality(accept, 'text/html');
}

function withVary(res) {
  const out = new Response(res.body, res);
  const vary = out.headers.get('Vary');
  if (!vary || !/\baccept\b/i.test(vary.split(',').map(v => v.trim()).join(' '))) {
    out.headers.set('Vary', vary ? `${vary}, Accept` : 'Accept');
  }
  return out;
}

function markdown(body, status) {
  return new Response(body, {
    status,
    headers: { 'Content-Type': MD_TYPE, 'Vary': 'Accept', 'Cache-Control': 'public, max-age=300' },
  });
}

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  const accept = request.headers.get('Accept') || '';

  if (request.method === 'GET' || request.method === 'HEAD') {
    if (wantsMarkdown(accept)) {
      const path = url.pathname.replace(/\/+$/, '') || '/';
      const mdPath = MD_FOR[path] || (path.endsWith('.md') ? path : null);
      if (mdPath) {
        const asset = await env.ASSETS.fetch(new URL(mdPath, url));
        if (asset.ok) return markdown(await asset.text(), 200);
      }
      const res = await next();
      if (res.status === 404) return markdown(notFoundMarkdown(url.origin), 404);
      return withVary(res);
    }
  }
  return withVary(await next());
}
