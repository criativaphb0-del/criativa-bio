// Tests for functions/_middleware.js. Run: node --test tests/middleware.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { onRequest, wantsMarkdown } from '../functions/_middleware.js';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const FILES = { '/index.md': read('index.md'), '/whatsapp-consulta.md': read('whatsapp-consulta.md') };
const PAGES = { '/': '<!DOCTYPE html><h1>Início</h1>', '/whatsapp-consulta': '<!DOCTYPE html><h1>Guia</h1>' };

function ctx(path, accept) {
  const request = new Request(`https://exemplo.pages.dev${path}`, { headers: accept ? { Accept: accept } : {} });
  return {
    request,
    env: { ASSETS: { fetch: async u => {
      const p = new URL(u).pathname;
      return p in FILES ? new Response(FILES[p], { headers: { 'Content-Type': 'text/plain' } }) : new Response('nope', { status: 404 });
    } } },
    next: async () => {
      const p = new URL(request.url).pathname;
      return p in PAGES
        ? new Response(PAGES[p], { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Vary': 'Accept-Encoding' } })
        : new Response('<h1>404</h1>', { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    },
  };
}

test('Accept negotiation picks Markdown only when preferred', () => {
  assert.equal(wantsMarkdown('text/markdown'), true);
  assert.equal(wantsMarkdown('text/markdown, text/html;q=0.8'), true);
  assert.equal(wantsMarkdown('text/html,application/xhtml+xml,*/*;q=0.8'), false);
  assert.equal(wantsMarkdown('text/html, text/markdown;q=0.5'), false);
  assert.equal(wantsMarkdown(''), false);
});

test('homepage with Accept: text/markdown returns Markdown', async () => {
  const res = await onRequest(ctx('/', 'text/markdown'));
  assert.equal(res.status, 200);
  assert.match(res.headers.get('Content-Type'), /^text\/markdown/);
  assert.match(res.headers.get('Vary'), /Accept/);
  const body = await res.text();
  assert.match(body, /^# /);
  assert.ok(body.length > 100);
});

test('homepage with Accept: text/html returns HTML with Vary: Accept', async () => {
  const res = await onRequest(ctx('/', 'text/html'));
  assert.equal(res.status, 200);
  assert.match(res.headers.get('Content-Type'), /^text\/html/);
  assert.match(res.headers.get('Vary'), /\bAccept\b/);
  assert.match(res.headers.get('Vary'), /Accept-Encoding/);
  assert.match(await res.text(), /<h1>/);
});

test('material page has a Markdown version', async () => {
  const res = await onRequest(ctx('/whatsapp-consulta', 'text/markdown'));
  assert.equal(res.status, 200);
  assert.match(await res.text(), /^# Do WhatsApp à consulta/);
});

test('missing page with Accept: text/markdown returns a Markdown 404', async () => {
  const res = await onRequest(ctx('/nao-existe', 'text/markdown'));
  assert.equal(res.status, 404);
  assert.match(res.headers.get('Content-Type'), /^text\/markdown/);
  assert.match(res.headers.get('Vary'), /Accept/);
  const body = await res.text();
  assert.ok(body.length >= 20);
  assert.match(body, /llms\.txt/);
});

test('missing page with Accept: text/html keeps the HTML 404', async () => {
  const res = await onRequest(ctx('/nao-existe', 'text/html'));
  assert.equal(res.status, 404);
  assert.match(res.headers.get('Content-Type'), /^text\/html/);
});
