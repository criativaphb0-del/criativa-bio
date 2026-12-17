// Checks for the static site. Run: node --test tests/site.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const BASE = 'https://criativaphb0-del.github.io/materiais';
const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const text = html => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const jsonld = html => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);

test('homepage has one H1 and readable text in raw HTML', () => {
  const html = read('index.html');
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
  assert.ok(text(html).length >= 500);
});

test('homepage headings do not skip levels', () => {
  const levels = [...read('index.html').matchAll(/<h([1-6])[\s>]/g)].map(m => +m[1]);
  levels.reduce((prev, cur) => { assert.ok(cur <= prev + 1, `h${prev} -> h${cur}`); return cur; });
});

test('homepage JSON-LD names the business and its main service', () => {
  const graph = jsonld(read('index.html'))['@graph'];
  const svc = graph.find(g => g['@type'] === 'ProfessionalService');
  assert.equal(svc.name, 'Criativa Mídia e Tráfego');
  assert.ok(svc.url && svc.serviceType && svc.knowsAbout.length);
  const page = text(read('index.html')).toLowerCase();
  assert.ok(page.includes(svc.serviceType.toLowerCase()), 'serviceType appears on the page');
  assert.ok(graph.some(g => g['@type'] === 'FAQPage'));
});

test('material pages keep title, summary and JSON-LD in raw HTML', () => {
  for (const f of ['checklist.html', 'roteiro.html', 'prompts.html', 'respostas-preco.html', 'whatsapp-consulta.html']) {
    const html = read(f);
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, f);
    assert.ok(text(html).length >= 500, f);
    assert.equal(jsonld(html)['@graph'][0]['@type'], 'Article', f);
  }
});

test('llms.txt follows the llmstxt.org layout', () => {
  const t = read('llms.txt');
  assert.match(t, /^# .+\n\n> .+/);
  assert.ok(t.includes(`${BASE}/index.md`));
});

test('Markdown homepage and 404 page exist and link agents onward', () => {
  const md = read('index.md');
  assert.match(md, /^# /);
  assert.ok(md.length > 500);
  const nf = read('404.html');
  assert.ok(nf.includes(`${BASE}/llms.txt`) && nf.includes(`${BASE}/sitemap.xml`));
  assert.ok(existsSync(new URL('../sitemap.xml', import.meta.url)));
});
