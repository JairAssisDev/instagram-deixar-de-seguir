/*
 * Deixar de seguir quem não te segue de volta — Instagram (web) — v5
 * Como usar: abra https://www.instagram.com logado na sua conta,
 * aperte F12 > Console, cole este arquivo inteiro e aperte Enter.
 * 1) Clique em "Verificar": ele baixa quem você segue e quem te segue.
 *    Ele monta sozinho a lista de quem não te segue de volta.
 * 2) Desmarque quem você quer continuar seguindo.
 * 3) Clique em "Ensinar", deixe de seguir 1 pessoa pelo Instagram, e depois em "Iniciar".
 */
(() => {
  // Calculado no "Verificar": quem você segue e NÃO te segue de volta
  let USERS = [];
  const names = new Map(); // username -> nome

  // ---- Ritmo (conservador para evitar bloqueio de ação) ----
  const CFG = {
    minDelay: 25,        // segundos entre cada unfollow (mínimo)
    maxDelay: 50,        // segundos entre cada unfollow (máximo)
    batchSize: 15,       // a cada N unfollows...
    batchPause: 10 * 60, // ...pausa de 10 minutos
    dailyLimit: 100,     // máximo por dia (24h corridas)
  };

  // Presets escolhíveis no painel (o Instagram não publica limites oficiais; são estimativas)
  const PRESETS = {
    seguro: { minDelay: 25, maxDelay: 50, batchSize: 15, batchPause: 10 * 60, dailyLimit: 100 },
    rapido: { minDelay: 12, maxDelay: 25, batchSize: 20, batchPause: 5 * 60, dailyLimit: 150 },
  };

  localStorage.removeItem('unfollowBatch_v1'); // progresso da versão antiga estava errado
  const KEY = 'unfollowBatch_v2';
  const APP_ID = '936619743392459';
  const state = Object.assign({ done: {}, history: [] }, JSON.parse(localStorage.getItem(KEY) || '{}'));
  const save = () => localStorage.setItem(KEY, JSON.stringify(state));

  // Preenchido pelo "Verificar"
  let following = null; // Map username -> id (quem você segue)
  let followers = null; // Set username (quem te segue)

  if (window.__unfollowPanel) window.__unfollowPanel.remove();
  const panel = document.createElement('div');
  window.__unfollowPanel = panel;
  panel.style.cssText =
    'position:fixed;bottom:16px;right:16px;z-index:999999;width:380px;background:#111;color:#eee;' +
    'font:13px/1.4 system-ui,sans-serif;border-radius:10px;box-shadow:0 4px 20px #0008;padding:12px';
  const btn = 'flex:1;padding:6px;color:#fff;border:0;border-radius:6px;cursor:pointer';
  panel.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
      <b>Deixar de seguir</b>
      <span id="uf-close" style="cursor:pointer;opacity:.6">✕</span>
    </div>
    <div id="uf-stats" style="margin-bottom:8px"></div>
    <div id="uf-listbox" style="display:none">
      <div style="opacity:.7;font-size:12px;margin-bottom:4px">Marcado = deixar de seguir · Desmarque quem quer manter</div>
      <div style="display:flex;gap:6px;margin-bottom:6px">
        <input id="uf-search" placeholder="Buscar..." style="flex:1;min-width:0;padding:4px 6px;background:#222;color:#eee;border:1px solid #333;border-radius:6px">
        <button id="uf-all" style="padding:4px 8px;color:#fff;background:#333;border:0;border-radius:6px;cursor:pointer">Todos</button>
        <button id="uf-none" style="padding:4px 8px;color:#fff;background:#333;border:0;border-radius:6px;cursor:pointer">Nenhum</button>
      </div>
      <div id="uf-list" style="max-height:180px;overflow:auto;background:#1a1a1a;border-radius:6px;padding:4px;margin-bottom:8px"></div>
    </div>
    <label style="display:flex;gap:6px;align-items:center;margin-bottom:8px">Ritmo:
      <select id="uf-pace" style="flex:1;padding:4px;background:#222;color:#eee;border:1px solid #333;border-radius:6px">
        <option value="seguro">Seguro — ~25-50s, pausa a cada 15, até 100/dia</option>
        <option value="rapido">Rápido — ~12-25s, pausa a cada 20, até 150/dia (mais risco)</option>
      </select>
    </label>
    <div style="height:6px;background:#333;border-radius:3px;margin-bottom:8px">
      <div id="uf-bar" style="height:100%;width:0;background:#0095f6;border-radius:3px"></div>
    </div>
    <div style="display:flex;gap:6px;margin-bottom:8px">
      <button id="uf-check" style="${btn};background:#2a7">1. Verificar</button>
      <button id="uf-learn" style="${btn};background:#a5a" disabled>2. Ensinar</button>
      <button id="uf-start" style="${btn};background:#0095f6" disabled>3. Iniciar</button>
      <button id="uf-stop" style="${btn};background:#444">Pausar</button>
    </div>
    <div id="uf-log" style="height:170px;overflow:auto;background:#000;border-radius:6px;padding:6px;font:11px/1.4 monospace"></div>`;
  document.body.appendChild(panel);
  const $ = (id) => panel.querySelector('#' + id);

  const log = (msg, color = '#ccc') => {
    const line = document.createElement('div');
    line.style.color = color;
    line.textContent = `${new Date().toLocaleTimeString()} ${msg}`;
    $('uf-log').prepend(line);
    console.log('[unfollow]', msg);
  };

  state.keep = state.keep || {};
  const pending = () => (following ? USERS.filter((u) => following.has(u) && !state.done[u] && !state.keep[u]) : []);

  function renderList() {
    $('uf-listbox').style.display = following ? 'block' : 'none';
    if (!following) return;
    const q = $('uf-search').value.trim().toLowerCase();
    const box = $('uf-list');
    box.innerHTML = '';
    for (const u of USERS) {
      const name = names.get(u) || '';
      if (q && !u.includes(q) && !name.toLowerCase().includes(q)) continue;
      const done = !!state.done[u];
      const row = document.createElement('label');
      row.style.cssText = 'display:flex;gap:6px;align-items:center;padding:2px 4px;cursor:pointer;' + (done ? 'opacity:.4;text-decoration:line-through' : '');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !state.keep[u];
      cb.disabled = done || running;
      cb.onchange = () => { if (cb.checked) delete state.keep[u]; else state.keep[u] = 1; save(); render(); };
      const txt = document.createElement('span');
      txt.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
      txt.textContent = '@' + u + (name ? ' — ' + name : '');
      row.append(cb, txt);
      box.appendChild(row);
    }
  }
  const last24h = () => state.history.filter((t) => Date.now() - t < 864e5).length;

  const render = () => {
    if (!following) {
      $('uf-stats').innerHTML = 'Clique em <b>1. Verificar</b>: vou descobrir sozinho quem você segue e não te segue de volta.';
      return;
    }
    const p = pending().length;
    const kept = USERS.filter((u) => state.keep[u] && !state.done[u]).length;
    $('uf-stats').innerHTML =
      `Você segue <b>${following.size}</b> · Te seguem <b>${followers.size}</b><br>` +
      `Não te seguem de volta: <b>${USERS.length}</b> (mantendo ${kept})<br>` +
      `A deixar de seguir agora: <b>${p}</b> · Feitos: <b>${Object.keys(state.done).length}</b> · Hoje: <b>${last24h()}</b>/${CFG.dailyLimit}`;
    const total = Object.keys(state.done).length + p;
    $('uf-bar').style.width = total ? (100 * Object.keys(state.done).length) / total + '%' : '100%';
  };
  $('uf-search').oninput = renderList;
  $('uf-pace').value = state.pace || 'seguro';
  Object.assign(CFG, PRESETS[$('uf-pace').value]);
  $('uf-pace').onchange = () => {
    state.pace = $('uf-pace').value;
    Object.assign(CFG, PRESETS[state.pace]);
    save(); render();
    log(`Ritmo: ${state.pace}. Vale a partir do próximo unfollow.`, '#6cf');
  };
  const setAll = (keep) => { if (running) return; for (const u of USERS) { if (keep) state.keep[u] = 1; else delete state.keep[u]; } save(); renderList(); render(); };
  $('uf-all').onclick = () => setAll(false);
  $('uf-none').onclick = () => setAll(true);

  let running = false;
  let wakeUp = null;
  const sleep = (sec, label) =>
    new Promise((res) => {
      const end = Date.now() + sec * 1000;
      const tick = setInterval(() => {
        const left = Math.ceil((end - Date.now()) / 1000);
        if (label) $('uf-start').textContent = running ? `${label} ${left}s` : '3. Iniciar';
        if (left <= 0 || !running) { clearInterval(tick); res(); }
      }, 300);
      wakeUp = () => { clearInterval(tick); res(); };
    });
  const rand = (a, b) => a + Math.random() * (b - a);

  const cookie = (name) => (document.cookie.match(new RegExp(name + '=([^;]+)')) || [])[1];
  const headers = () => ({
    'X-CSRFToken': cookie('csrftoken'),
    'X-IG-App-ID': APP_ID,
    'X-Requested-With': 'XMLHttpRequest',
  });

  class RateLimit extends Error {}

  // Baixa toda a lista de "seguindo" ou "seguidores" da sua conta
  async function fetchAll(kind) {
    const myId = cookie('ds_user_id');
    const result = new Map();
    let maxId = '';
    let page = 0;
    do {
      const qs = new URLSearchParams({ count: '100' });
      if (maxId) qs.set('max_id', maxId);
      if (kind === 'followers') qs.set('search_surface', 'follow_list_page');
      const r = await fetch(`/api/v1/friendships/${myId}/${kind}/?${qs}`, {
        headers: headers(),
        credentials: 'include',
      });
      if (r.status === 429) throw new RateLimit('Instagram limitou as consultas (429)');
      if (!r.ok) throw new Error(`HTTP ${r.status} ao listar ${kind}`);
      const j = await r.json();
      for (const u of j.users || []) {
        result.set(u.username.toLowerCase(), String(u.pk || u.pk_id || u.id));
        names.set(u.username.toLowerCase(), u.full_name || '');
      }
      maxId = j.next_max_id || '';
      page++;
      log(`${kind === 'following' ? 'Seguindo' : 'Seguidores'}: ${result.size} carregados...`, '#999');
      await new Promise((res) => setTimeout(res, rand(1200, 2500)));
    } while (maxId && page < 200);
    return result;
  }

  async function verify() {
    if (!cookie('ds_user_id')) { log('Não achei o login. Abra instagram.com logado.', '#f66'); return; }
    $('uf-check').disabled = true;
    $('uf-start').disabled = true;
    try {
      log('Baixando quem você segue...', '#6cf');
      following = await fetchAll('following');
      log('Baixando quem te segue...', '#6cf');
      followers = new Set((await fetchAll('followers')).keys());
      log(`Pronto: você segue ${following.size}, tem ${followers.size} seguidores.`, '#6f6');
      USERS = [...following.keys()].filter((u) => !followers.has(u)).sort();
      log(`${USERS.length} perfis não te seguem de volta. Desmarque na lista quem quiser manter.`, '#6f6');
      renderList();
      $('uf-learn').disabled = false;
      $('uf-start').disabled = !learned;
    } catch (e) {
      log(`✖ ${e.message}`, '#f66');
    }
    $('uf-check').disabled = false;
    render();
  }

  class Fatal extends Error {}

  // ---- Modo Ensinar: grava a chamada real que o Instagram faz ao deixar de seguir ----
  let learned = null; // { url, headers, body, id }
  let learning = false;

  const bodyToString = (b) => {
    if (b == null) return '';
    if (typeof b === 'string') return b;
    if (b instanceof URLSearchParams) return b.toString();
    if (b instanceof FormData) {
      const p = new URLSearchParams();
      for (const [k, v] of b) if (typeof v === 'string') p.append(k, v);
      return p.toString();
    }
    return null;
  };
  const headersToObj = (h) => {
    if (!h) return {};
    if (h instanceof Headers) return Object.fromEntries(h.entries());
    if (Array.isArray(h)) return Object.fromEntries(h);
    return { ...h };
  };

  function inspect(method, url, hdrs, body) {
    if (!learning || !following || String(method).toUpperCase() !== 'POST') return;
    const bodyStr = bodyToString(body);
    if (bodyStr == null) return;
    url = String(url);
    let decoded = url + ' ' + bodyStr;
    try { decoded = decodeURIComponent(decoded.replace(/\+/g, ' ')); } catch {}
    const friendly =
      (Object.entries(hdrs).find(([k]) => k.toLowerCase() === 'x-fb-friendly-name') || [])[1] ||
      (decoded.match(/fb_api_req_friendly_name=([^&\s]+)/) || [])[1] || '';
    const byId = new Map([...following].map(([u, id]) => [id, u]));
    const found = (decoded.match(/\d{5,}/g) || []).find((n) => byId.has(n));
    log(`POST visto: ${url.split('?')[0]} ${friendly ? '(' + friendly + ')' : ''}${found ? ' · id de @' + byId.get(found) : ''}`, '#999');
    if (!found || !/unfollow|destroy/i.test(url + ' ' + friendly)) return;

    learned = { url, headers: hdrs, body: bodyStr, id: found };
    learning = false;
    const u = byId.get(found);
    state.done[u] = Date.now();
    state.history.push(Date.now());
    following.delete(u);
    save();
    log(`✔ Aprendido a partir de @${u}! Agora clique em Iniciar.`, '#6f6');
    $('uf-learn').textContent = 'Aprendido ✔';
    $('uf-start').disabled = false;
    render(); renderList();
  }

  // Intercepta fetch e XMLHttpRequest (instala uma vez só, mesmo colando de novo)
  window.__unfollowInspect = inspect;
  if (!window.__unfollowHooked) {
    window.__unfollowHooked = true;
    const origFetch = window.fetch;
    window.fetch = function (input, init = {}) {
      try {
        const url = typeof input === 'string' ? input : input && input.url;
        const method = (init && init.method) || (input && input.method) || 'GET';
        window.__unfollowInspect(method, url, headersToObj(init && init.headers), init && init.body);
      } catch {}
      return origFetch.apply(this, arguments);
    };
    const P = XMLHttpRequest.prototype;
    const open = P.open, send = P.send, setH = P.setRequestHeader;
    P.open = function (m, u) { this.__uf = { m, u: String(u), h: {} }; return open.apply(this, arguments); };
    P.setRequestHeader = function (k, v) { if (this.__uf) this.__uf.h[k] = v; return setH.apply(this, arguments); };
    P.send = function (b) {
      try { const x = this.__uf; if (x) window.__unfollowInspect(x.m, x.u, x.h, b); } catch {}
      return send.apply(this, arguments);
    };
  }

  // Repete a chamada aprendida trocando só o id do perfil
  async function unfollow(id) {
    if (!learned) throw new Fatal('Ainda não aprendi. Clique em Ensinar primeiro');
    const sub = (s) => s.split(learned.id).join(id);
    const h = { ...learned.headers };
    for (const k of Object.keys(h)) if (k.toLowerCase() === 'x-csrftoken') h[k] = cookie('csrftoken');
    if (!Object.keys(h).some((k) => k.toLowerCase() === 'content-type') && learned.body)
      h['Content-Type'] = 'application/x-www-form-urlencoded';
    const r = await fetch(sub(learned.url), { method: 'POST', credentials: 'include', headers: h, body: sub(learned.body) || undefined });
    const text = await r.text();
    if (r.status === 429 || /feedback_required|Please wait|spam/i.test(text))
      throw new RateLimit('Instagram limitou as ações (' + r.status + ')');
    const clean = text.replace(/^for \(;;\);/, '');
    let j = null;
    try { j = JSON.parse(clean); } catch {}
    if (!r.ok || !j || j.errors || j.status === 'fail') {
      log(`HTTP ${r.status}: ${clean.slice(0, 160).replace(/\s+/g, ' ')}`, '#f99');
      throw new Fatal('A chamada aprendida não funcionou');
    }
  }

  async function run() {
    running = true;
    $('uf-start').disabled = true;
    $('uf-check').disabled = true;
    renderList();
    log('Iniciado.', '#6cf');
    let sinceBatch = 0;
    const failed = {};

    while (running) {
      const queue = pending().filter((u) => (failed[u] || 0) < 3);
      if (!queue.length) { log('Lista concluída! 🎉', '#6f6'); break; }
      if (last24h() >= CFG.dailyLimit) {
        log(`Limite diário (${CFG.dailyLimit}) atingido. Continue amanhã colando o script de novo.`, '#fc6');
        break;
      }
      if (sinceBatch >= CFG.batchSize) {
        log(`Pausa de ${CFG.batchPause / 60} min para não chamar atenção.`, '#fc6');
        await sleep(CFG.batchPause, 'Pausa');
        sinceBatch = 0;
        if (!running) break;
      }

      const username = queue[0];
      try {
        await unfollow(following.get(username));
        state.done[username] = Date.now();
        state.history.push(Date.now());
        following.delete(username);
        sinceBatch++;
        log(`✔ Deixou de seguir @${username}`, '#6f6');
        save(); render(); renderList();
        await sleep(rand(CFG.minDelay, CFG.maxDelay), 'Aguardando');
      } catch (e) {
        if (e instanceof RateLimit) {
          log(`⚠ ${e.message}. Parando. Espere algumas horas antes de continuar.`, '#f66');
          break;
        }
        if (e instanceof Fatal) {
          log(`✖ ${e.message}. Parando — me mande um print deste log.`, '#f66');
          break;
        }
        failed[username] = (failed[username] || 0) + 1;
        log(`✖ @${username}: ${e.message}${failed[username] >= 3 ? ' (pulando)' : ''}`, '#f66');
        await sleep(60, 'Erro, aguardando');
      }
    }
    running = false;
    $('uf-start').disabled = false;
    $('uf-check').disabled = false;
    $('uf-start').textContent = '3. Iniciar';
    render(); renderList();
  }

  $('uf-check').onclick = verify;
  $('uf-learn').onclick = () => {
    learning = true;
    $('uf-learn').textContent = 'Esperando...';
    log('Agora deixe de seguir UMA pessoa da lista pelo próprio Instagram, SEM recarregar a página ' +
        '(nada de F5 ou digitar endereço). Ex.: clique no seu perfil > "Seguindo" > botão "Seguindo" ao lado de ' +
        '@' + (pending()[0] || '') + ' > "Deixar de seguir". (Pode ser qualquer pessoa marcada na lista.)', '#6cf');
  };
  $('uf-start').onclick = () => { if (!running && following) run(); };
  $('uf-stop').onclick = () => {
    if (running) { running = false; wakeUp && wakeUp(); log('Pausado.', '#fc6'); }
  };
  $('uf-close').onclick = () => { running = false; wakeUp && wakeUp(); panel.remove(); };

  render();
  log('Passo 1: clique em Verificar.');
})();
