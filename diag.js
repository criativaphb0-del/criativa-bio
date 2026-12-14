/* Diagnóstico gratuito: formulário em 4 etapas. Depende de app.js (SCRIPT_URL, store, maskWhats). */
{
  const form = document.getElementById('wizard');
  if (form) {
    const steps = [...form.querySelectorAll('.step')];
    const back = document.getElementById('w-back');
    const next = document.getElementById('w-next');
    const send = document.getElementById('w-send');
    const note = document.getElementById('w-note');
    const count = document.getElementById('w-count');
    const fill = document.getElementById('w-fill');
    const QUALIFICA = ['R$ 1.000 a R$ 2.000', 'R$ 2.000 a R$ 5.000', 'Acima de R$ 5.000'];
    let cur = 0;

    maskWhats(form.querySelector('[name=whatsapp]'));

    const outra = form.querySelector('[name=dor_outra]');
    form.querySelectorAll('[name=dor]').forEach(r => r.addEventListener('change', () => {
      const on = form.querySelector('[name=dor]:checked')?.value === 'Outra';
      outra.hidden = !on;
      if (on) outra.focus();
    }));

    const show = i => {
      cur = i;
      steps.forEach((s, j) => s.classList.toggle('on', j === i));
      back.hidden = i === 0;
      next.hidden = i === steps.length - 1;
      send.hidden = i !== steps.length - 1;
      count.textContent = `Etapa ${i + 1} de ${steps.length}`;
      fill.style.width = ((i + 1) / steps.length * 100) + '%';
      note.textContent = '';
      note.classList.remove('err');
    };

    const valid = () => {
      const step = steps[cur];
      for (const el of step.querySelectorAll('[data-req]')) {
        if (el.dataset.req === 'radio') {
          if (!step.querySelector(`[name=${el.dataset.name}]:checked`)) return 'Escolha uma opção em cada pergunta.';
        } else if (el.dataset.req === 'whats') {
          if (el.value.replace(/\D/g, '').length < 10) { el.focus(); return 'Confira o WhatsApp com DDD.'; }
        } else if (!el.value.trim()) { el.focus(); return 'Preencha todos os campos.'; }
      }
      if (step.contains(outra) && !outra.hidden && !outra.value.trim()) { outra.focus(); return 'Conte qual é a dor.'; }
      return '';
    };

    const go = d => {
      if (d > 0) {
        const msg = valid();
        if (msg) { note.textContent = msg; note.classList.add('err'); return; }
      }
      show(cur + d);
      form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };
    next.addEventListener('click', () => go(1));
    back.addEventListener('click', () => go(-1));

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const msg = valid();
      if (msg) { note.textContent = msg; note.classList.add('err'); return; }
      if (form.querySelector('[name=site]').value) return;
      const data = new FormData(form);
      data.set('whatsapp', data.get('whatsapp').replace(/\D/g, ''));
      data.set('tipo', 'diagnostico');
      if (data.get('dor') !== 'Outra') data.set('dor_outra', '');
      send.disabled = true;
      note.classList.remove('err');
      note.textContent = 'Enviando…';
      let ok = false;
      if (SCRIPT_URL) {
        try {
          await fetch(SCRIPT_URL, { method: 'POST', mode: 'no-cors', body: new URLSearchParams(data) });
          ok = true;
        } catch (err) {}
      }
      send.disabled = false;
      if (!ok) { note.textContent = 'Não consegui enviar agora. Tente de novo em instantes.'; note.classList.add('err'); return; }
      const qualificado = QUALIFICA.includes(data.get('investimento'));
      if (!qualificado) store.set();
      form.hidden = true;
      const done = document.getElementById(qualificado ? 'w-ok' : 'w-base');
      done.hidden = false;
      done.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    show(0);
  }
}
