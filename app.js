/* Cadastro da página da bio Criativa Mídia e Tráfego.
   SCRIPT_URL: cole aqui o endereço do App da Web do Apps Script (termina em /exec). */
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzd3t05DBbPvATYKRdAVs6MGFyHstu3Rl_kg4qhyIvLW_WONRq8z40-NiJ0UtqfznQT/exec';

const CAD_KEY = 'criativa_cadastro';
const store = {
  get() { try { return localStorage.getItem(CAD_KEY) === '1'; } catch (e) { return false; } },
  set() { try { localStorage.setItem(CAD_KEY, '1'); } catch (e) {} }
};

function maskWhats(input) {
  input.addEventListener('input', () => {
    const d = input.value.replace(/\D/g, '').slice(0, 11);
    let v = d;
    if (d.length > 2) v = `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length > 7) v = `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
    input.value = v;
  });
}

async function sendLead(nome, whatsapp, material) {
  if (!SCRIPT_URL) return 'off';
  try {
    await fetch(SCRIPT_URL, {
      method: 'POST',
      mode: 'no-cors',
      body: new URLSearchParams({ nome, whatsapp, material, site: '' })
    });
    return 'ok';
  } catch (e) {
    return 'fail';
  }
}

/* Liga um formulário de cadastro. onDone recebe o resultado do envio. */
function bindForm(form, material, onDone) {
  const nomeEl = form.querySelector('[name=nome]');
  const whatsEl = form.querySelector('[name=whatsapp]');
  const trap = form.querySelector('[name=site]');
  const note = form.querySelector('.note');
  const btn = form.querySelector('button[type=submit]');
  maskWhats(whatsEl);
  form.addEventListener('submit', async e => {
    e.preventDefault();
    note.classList.remove('err');
    const nome = nomeEl.value.trim();
    const num = whatsEl.value.replace(/\D/g, '');
    if (!nome) { note.textContent = 'Escreva seu nome.'; note.classList.add('err'); nomeEl.focus(); return; }
    if (num.length < 10) { note.textContent = 'Confira o WhatsApp com DDD.'; note.classList.add('err'); whatsEl.focus(); return; }
    if (trap && trap.value) return;
    btn.disabled = true;
    note.textContent = 'Enviando…';
    const res = await sendLead(nome, num, material);
    btn.disabled = false;
    store.set();
    onDone(res, note);
  });
}

/* Copia o texto. Tenta o método antigo primeiro (funciona nos navegadores de dentro de apps)
   e precisa rodar direto no toque; depois tenta a API nova. */
async function copyText(text) {
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
  document.body.appendChild(area);
  area.focus({ preventScroll: true });
  area.select();
  area.setSelectionRange(0, text.length);
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (e) {}
  area.remove();
  if (ok) return true;
  try { await navigator.clipboard.writeText(text); return true; } catch (e) { return false; }
}
