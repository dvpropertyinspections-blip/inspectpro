/* DV Property Inspections: online booking.
   Services, prices, open times and the agreement come straight from the home server,
   and the finished booking goes straight back to it. Nothing passes through another service. */
(() => {
  'use strict';
  const API = 'https://dvfacility.tail6db2a3.ts.net:8443/book/';
  const STEPS = [['home', 'Home'], ['services', 'Services'], ['date', 'Date'], ['you', 'You'], ['sign', 'Sign']];
  const $ = id => document.getElementById(id), f = $('f');
  const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = n => (n < 0 ? '−' : '') + '$' + Math.abs(n).toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const cents = n => Math.floor(n * 100 + 0.5) / 100;
  const parse = d => { const [y, m, x] = d.split('-').map(Number); return new Date(y, m - 1, x); };
  const longDay = d => parse(d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const clock = t => { const h = +t.slice(0, 2); return `${(h + 11) % 12 + 1}:${t.slice(3)}\u00a0${h < 12 ? 'AM' : 'PM'}`; }; /* never split over two lines */
  const wait = ms => new Promise(r => setTimeout(r, ms));

  let I = null, at = 0, reached = 0, code = null, view = null, busy = false, sent = false;
  const pick = { services: {}, date: '', time: '' }, KEY = 'dv-booking'; let said = [];
  const newId = () => [...crypto.getRandomValues(new Uint8Array(16))].map(x => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join('');
  let bid = newId();

  /* ---------- talking to the server ---------- */
  async function ask(what, body, ms = 20000, c = new AbortController()) {
    const t = setTimeout(() => c.abort(), ms);
    try {
      const r = await fetch(API + what, body === undefined ? { signal: c.signal, cache: 'no-store' } : { method: 'POST', body: JSON.stringify(body), signal: c.signal, headers: { 'Content-Type': 'text/plain' } });
      const j = await r.json().catch(() => ({}));
      return { ok: r.ok, status: r.status, j };
    } catch { return { ok: false, status: 0, j: {} }; } finally { clearTimeout(t); }
  }
  async function open() {
    $('down').hidden = true; $('wait').hidden = false; $('book').hidden = true;
    const info = await firstInfo(); if (info) return start(info);
    $('wait').hidden = true; $('down').hidden = false;
  }
  /* a first connection sometimes hangs: ask again after 1, 3, 6 and 11 seconds without giving up on the earlier ones, and take the first good answer */
  function firstInfo() {
    return new Promise(done => {
      const times = [0, 1000, 3000, 6000, 11000], all = [], timers = []; let failed = 0;
      const end = info => { timers.forEach(clearTimeout); all.forEach(c => c.abort()); done(info); };
      times.forEach(t => timers.push(setTimeout(async () => {
        const c = new AbortController(); all.push(c); const r = await ask('info', undefined, 20000 - t, c);
        if (r.ok && r.j.services && r.j.services.length) end(r.j); else if (++failed >= 3 && failed === all.length || failed === times.length) end(null); /* the server is off: say so soon */
      }, t)));
    });
  }

  /* ---------- start ---------- */
  /* no price yet: it is shown with a button to call us and cannot be booked online, so nobody signs an agreement for $0 */
  const byPhone = s => !(s.base > 0) && !s.modifiers.some(m => m.fee > 0);
  function take(info) {
    const names = info.services.filter(byPhone).map(s => s.name);
    I = { ...info, services: info.services.map(s => ({ ...s, addons: s.addons.filter(a => a.fee || !names.includes(a.name)) })) };
    Object.keys(pick.services).forEach(id => { if (!I.services.some(s => s.id === id && !byPhone(s))) delete pick.services[id]; });
  }
  function start(info) {
    take(info);
    I.referral.forEach(x => $('referral').append(new Option(x, x)));
    if (I.company.phone) { const digits = I.company.phone.replace(/[^\d+]/g, ''); $('call').href = 'tel:' + digits; $('call').querySelector('span').textContent = I.company.phone.replace(/^\+?1[ -]?(?=\d{3}[ -])/, ''); }
    restore();
    const q = new URLSearchParams(location.search), s = I.services.find(x => x.name === q.get('service') && !byPhone(x));
    if (s && !Object.keys(pick.services).length) pick.services[s.id] = [];
    if (/^\d{3,6}$/.test(q.get('sqft') || '') && !f.sqft.value) f.sqft.value = q.get('sqft');
    if (I.days[q.get('date')] && !pick.date) { pick.date = q.get('date'); if (I.days[pick.date].open.length === 1) pick.time = I.days[pick.date].open[0]; }
    if (!Object.keys(pick.services).length && I.services.length === 1 && !byPhone(I.services[0])) pick.services[I.services[0].id] = [];
    fixDate(); drawSteps(); drawServices(); drawCalendar(); summary();
    $('wait').hidden = true; $('book').hidden = false; show(0, true);
    if (f.discount.value) applyCode();
  }
  function fixDate() { if (pick.date && !(I.days[pick.date] || { open: [] }).open.includes(pick.time)) pick.time = ''; if (pick.date && !I.days[pick.date]) pick.date = ''; }

  /* what was typed survives a reload of this tab (not the signature) */
  const FIELDS = ['address', 'unit', 'city', 'province', 'postal', 'sqft', 'yearBuilt', 'foundation', 'discount', 'first', 'last', 'email', 'phone', 'clientAddress', 'agentName', 'agentContact', 'referral', 'notes'];
  function remember() { if (sent) return; try { sessionStorage.setItem(KEY, JSON.stringify({ bid, pick, sms: f.smsOk.checked, v: Object.fromEntries(FIELDS.map(k => [k, f[k].value])) })); } catch { } }
  function restore() {
    try {
      const o = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (!o) return;
      bid = o.bid; FIELDS.forEach(k => { if (o.v[k]) f[k].value = o.v[k]; }); f.smsOk.checked = !!o.sms; pick.date = o.pick.date; pick.time = o.pick.time;
      Object.entries(o.pick.services).forEach(([id, a]) => { const s = I.services.find(x => x.id === id && !byPhone(x)); if (s) pick.services[id] = a.filter(x => s.addons.some(y => y.id === x)); });
    } catch { }
  }

  /* the office has the details of the agents on the list, so nobody has to type them (and they are never sent to this public page) */
  const knownAgent = () => { const n = val('agentName').toLowerCase(); $('agent-known').textContent = n && (window.DV_AGENTS || []).some(a => a.toLowerCase() === n) ? 'We know this agent. You can leave this empty.' : ''; };

  /* ---------- agent search: suggests names from agents.js; any other name can still be typed ---------- */
  function agentSearch() {
    const box = $('agentName'), list = $('agents'), plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); let hits = [], on = -1;
    const close = () => { list.hidden = true; on = -1; box.setAttribute('aria-expanded', 'false'); box.removeAttribute('aria-activedescendant'); };
    const light = n => { on = n; [...list.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === n))); if (n < 0) return box.removeAttribute('aria-activedescendant'); box.setAttribute('aria-activedescendant', 'agent-' + n); list.children[n].scrollIntoView({ block: 'nearest' }); };
    const choose = n => { box.value = hits[n]; close(); knownAgent(); remember(); };
    const look = () => {
      const q = plain(box.value).split(/\s+/).filter(Boolean); close(); if (q.join('').length < 2) return;
      hits = (window.DV_AGENTS || []).filter(a => { const w = plain(a).split(/[\s-]+/); return q.every(x => w.some(y => y.startsWith(x))); }).slice(0, 6);
      if (!hits.length || (hits.length === 1 && plain(hits[0]) === plain(box.value))) return;
      list.replaceChildren(...hits.map((a, n) => { const li = el('li', '', a); li.id = 'agent-' + n; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', 'false'); li.addEventListener('pointerdown', e => e.preventDefault()); li.addEventListener('click', () => choose(n)); return li; }));
      list.hidden = false; box.setAttribute('aria-expanded', 'true');
    };
    box.addEventListener('input', look); box.addEventListener('input', knownAgent); box.addEventListener('focus', look); box.addEventListener('blur', close);
    box.addEventListener('keydown', e => {
      if (list.hidden) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); light((on + (e.key === 'ArrowDown' ? 1 : on < 0 ? 0 : -1) + hits.length) % hits.length); }
      else if (e.key === 'Enter' && on >= 0) { e.preventDefault(); e.stopPropagation(); choose(on); }
      else if (e.key === 'Escape') { e.preventDefault(); close(); }
    });
  }
  agentSearch();

  /* ---------- inside our own website (booking.html?on=website): the page there gives us our full height and does the scrolling ---------- */
  const inside = /[?&]on=website\b/.test(location.search), tell = m => { if (inside && parent !== window) parent.postMessage({ dvBooking: m }, '*'); };
  const see = (e, gap = 20) => tell({ y: Math.round(e.getBoundingClientRect().top + scrollY - gap) });
  if (inside) { document.documentElement.classList.add('in'); new ResizeObserver(() => tell({ height: Math.ceil(document.body.getBoundingClientRect().height) })).observe(document.body); }

  /* ---------- steps ---------- */
  function drawSteps() {
    $('steps').replaceChildren(...STEPS.map(([id, name], n) => {
      const b = el('button', n < at ? 'ok' : '', el('i', '', n < at ? '✓' : String(n + 1)), name); b.type = 'button'; b.disabled = n > reached || busy; if (n === at) b.setAttribute('aria-current', 'step');
      b.addEventListener('click', () => { if (n < at) show(n); else go(n); }); return el('li', '', b);
    }));
  }
  function show(n, first) {
    at = n; reached = Math.max(reached, n); oops('');
    document.querySelectorAll('.step').forEach(s => { s.hidden = s.dataset.step !== STEPS[n][0]; });
    if (STEPS[n][0] === 'sign') drawAgreement(); if (STEPS[n][0] === 'you') knownAgent();
    $('back').hidden = n === 0; $('next').textContent = n === STEPS.length - 1 ? 'Book inspection' : 'Next'; drawSteps();
    if (!first) { $('h-' + STEPS[n][0]).focus({ preventScroll: true }); if (inside) return see($('steps')); const y = $('steps').getBoundingClientRect().top + scrollY - 14; if (scrollY > y || y - scrollY > innerHeight / 2) scrollTo({ top: y }); }
  }
  function go(n) { for (let k = at; k < n; k++) if (!check(k)) { if (k !== at) show(k); check(k); return false; } show(n); remember(); return true; }

  /* ---------- checking ---------- */
  function mark(id, text) {
    const input = $(id), box = input && (input.closest('.fld') || input.parentElement); if (!box) return; box.classList.toggle('bad', !!text);
    let e = box.querySelector('.err'); if (!text) { if (e) e.remove(); input.removeAttribute('aria-invalid'); return; }
    if (!e) { e = el('p', 'err'); e.id = id + '-e'; box.append(e); } e.textContent = text; input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', e.id);
  }
  const val = k => f[k].value.trim();
  const RULES = {
    home: { address: () => val('address').length < 4 && 'Please enter the street address.', city: () => val('city').length < 2 && 'Please enter the city.', province: () => val('province').length < 2 && 'Please enter the province.',
      postal: () => !/^[A-Z]\d[A-Z] ?\d[A-Z]\d$/i.test(val('postal')) && 'For example T9H 1A1.', sqft: () => !(num('sqft') >= 100 && num('sqft') <= 100000) && 'Please enter the size, for example 1800.',
      yearBuilt: () => !(/^\d{4}$/.test(val('yearBuilt')) && num('yearBuilt') >= 1800 && num('yearBuilt') <= new Date().getFullYear() + 1) && 'Please enter a year, for example 1995.' },
    you: { first: () => val('first').length < 2 && 'Please enter your first name.', last: () => val('last').length < 2 && 'Please enter your last name.', email: () => !/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(val('email')) && 'Please check your e-mail address.',
      phone: () => { const n = val('phone').replace(/\D/g, '').length; return !(n >= 10 && n <= 15) && 'Please enter the number with the area code.'; } },
    sign: { choices: () => paper() && asks().length && said.some(x => x === null) && 'Please answer Yes or No to every question.', initials: () => paper() && initials() && !/^\p{L}[^\d_]{0,7}$/u.test(val('initials')) && 'Please enter your initials.', agree: () => paper() && !f.agree.checked && 'Please tick this box after reading the agreement.', signName: () => paper() && val('signName').length < 3 && 'Please type your full name.', signature: () => paper() && !inked() && (lines.length ? 'Please sign with your full signature.' : 'Please sign in the box.') }
  };
  const num = k => Number(val(k).replace(/[ ,]/g, ''));
  function check(n) {
    const id = STEPS[n][0];
    if (id === 'services') { if (Object.keys(pick.services).length) return true; oops('Please choose at least one service.'); return false; }
    if (id === 'date') { if (pick.date && pick.time) return true; oops(pick.date ? 'Please choose a start time.' : 'Please choose a day and a start time.'); return false; }
    let first = null; for (const [k, rule] of Object.entries(RULES[id])) { const t = rule() || ''; mark(k, t); if (t && !first) first = k; }
    if (first) { const x = $(first); if (inside) see(x, 90); else x.scrollIntoView({ block: 'center' }); if (first === 'choices') { const q = said.findIndex(v => v === null); $(`q${q}-Yes`).focus({ preventScroll: true }); } else if (first !== 'signature') x.focus({ preventScroll: true }); return false; } return true;
  }
  function oops(t) { $('oops').hidden = !t; $('oops').textContent = t; if (t) { if (inside) see($('oops'), 300); else $('oops').scrollIntoView({ block: 'nearest' }); } }

  /* ---------- services and price ---------- */
  const range = s => { const q = num('sqft') || 0; return q && s.modifiers.find(m => q >= m.min && q < m.max); };
  function drawServices() {
    const keep = document.activeElement && document.activeElement.id;
    const homes = I.services.filter(s => s.home), one = homes.length > 1, group = (title, text, list) => { const g = el('div', 'grp', el('h3', '', title), el('p', 'hint', text), ...list.map(row)); g.setAttribute('role', 'group'); g.setAttribute('aria-label', title); return g; };
    const row = s => {
      if (byPhone(s)) {
        const tel = $('call').querySelector('span').textContent, a = el('a', 'btn plain', 'Call ' + tel); a.href = $('call').href; a.setAttribute('aria-label', `Call ${tel} for a price for ${s.name}`);
        const d = el('div', 'svc tocall', el('b', '', s.name), el('span', 'pr', 'Call for pricing')); if (s.description) d.append(el('span', 'de', s.description)); d.append(a); return d;
      }
      const on = !!pick.services[s.id], box = el('input'), only = one && s.home; box.type = only ? 'radio' : 'checkbox'; if (only) box.name = 'home-type'; box.id = 's-' + s.id; box.checked = on;
      const set = yes => { if (yes && only) homes.forEach(x => { if (x.id !== s.id) delete pick.services[x.id]; }); if (yes) pick.services[s.id] = pick.services[s.id] || []; else delete pick.services[s.id]; oops(''); drawServices(); summary(); remember(); };
      if (only) box.addEventListener('click', () => set(!on)); else box.addEventListener('change', () => set(box.checked)); /* a second click takes a home type away again */
      const m = range(s), price = s.base + (m ? m.fee : 0), more = !m && s.modifiers.some(x => x.fee);
      const pr = el('span', 'pr'); if (more) pr.append(el('small', '', 'from ')); pr.append(price ? money(price) : 'Call for pricing');
      const lab = el('label', '', box, el('b', '', s.name), pr); if (s.description) lab.append(el('span', 'de', s.description));
      const d = el('div', 'svc' + (on ? ' on' : ''), lab);
      if (on && s.addons.length) d.append(el('div', 'adds', el('p', '', 'Add to this service'), ...s.addons.map(a => {
        const c = el('input'); c.type = 'checkbox'; c.id = `a-${s.id}-${a.id}`; c.checked = pick.services[s.id].includes(a.id);
        c.addEventListener('change', () => { const l = pick.services[s.id]; if (c.checked) l.push(a.id); else l.splice(l.indexOf(a.id), 1); summary(); remember(); });
        return el('label', 'add', c, el('span', '', a.name), el('span', '', a.fee ? '+ ' + money(a.fee) : 'Price on request'));
      })));
      return d;
    };
    $('svcs').replaceChildren(...(one ? [group('Home inspection: choose your type of home', 'These are the same inspection for different homes, so you only need one. Click it again to take it away.', homes), ...(homes.length < I.services.length ? [group('Other services', 'Choose any you need, with or without a home inspection.', I.services.filter(s => !s.home))] : [])] : I.services.map(row)));
    if (keep && $(keep)) $(keep).focus({ preventScroll: true });
  }
  function price(only) {
    const out = []; let sub = 0;
    I.services.forEach(s => {
      const add = pick.services[s.id]; if (!add || (only && !only.includes(s.id))) return; out.push([s.name, s.base]); sub += s.base;
      const m = range(s); if (m && m.fee) { out.push([`Size ${m.min.toLocaleString('en-CA')} to ${m.max.toLocaleString('en-CA')} sq ft`, m.fee]); sub += m.fee; }
      add.forEach(id => { const a = s.addons.find(x => x.id === id); if (a) { out.push(['+ ' + a.name, a.fee]); sub += a.fee; } });
    });
    const disc = code ? (code.type === 'pct' ? sub * code.value / 100 : Math.min(sub, code.value)) : 0, tax = (sub - disc) * I.tax.rate / 100;
    return { lines: out, sub: cents(sub), disc: cents(disc), tax: cents(tax), total: cents(sub - disc + tax) };
  }
  function summary() {
    const p = price(), facts = [];
    if (val('address')) facts.push(['Home', [val('address'), val('unit') && 'unit ' + val('unit'), val('city')].filter(Boolean).join(', ')]);
    if (pick.date) facts.push(['When', longDay(pick.date) + (pick.time ? ' at ' + clock(pick.time) : '')]);
    $('facts').replaceChildren(...facts.flatMap(([k, v]) => [el('dt', '', k), el('dd', '', v)]));
    const row = (k, v, c) => el('tr', c || '', el('td', '', k), el('td', '', v)); $('empty').hidden = p.lines.length > 0;
    $('price').replaceChildren(...(p.lines.length ? [...p.lines.map(([k, v]) => row(k, v ? money(v) : 'Call for pricing')), ...(p.disc ? [row(`Discount (${code.code})`, money(-p.disc))] : []), ...(p.sub ? [row(`${I.tax.name} ${I.tax.rate}%`, money(p.tax)), row('Total', money(p.total), 'tot')] : [row('Total', 'Call for pricing', 'tot')])] : []));
  }
  async function applyCode() {
    const c = val('discount').toUpperCase(), say = (t, k) => { $('code-say').textContent = t; $('code-say').className = 'hint ' + (k || ''); };
    if (!c) { code = null; say(''); summary(); return true; }
    if (code && code.code === c) return true;
    say('Checking…'); const r = await ask('code', { code: c });
    if (r.ok) { code = r.j; say('The discount is applied.', 'good'); if (STEPS[at][0] === 'services') oops(''); } else { code = null; say(r.j.error || 'The code could not be checked. Please try again.', 'no'); }
    summary(); return r.ok;
  }

  /* ---------- calendar ---------- */
  function drawCalendar() {
    const all = Object.keys(I.days).sort(), box = el('div', 'cal'); $('times').replaceChildren();
    if (!all.length) { $('cal').replaceChildren(el('p', '', 'There are no open times online right now. Please call us and we will find one.')); return; }
    const now = parse(I.today), first = new Date(now.getFullYear(), now.getMonth(), 1), end = parse(all[all.length - 1]), last = new Date(end.getFullYear(), end.getMonth(), 1);
    if (!view) { const d = parse(pick.date || all[0]); view = new Date(d.getFullYear(), d.getMonth(), 1); }
    const y = view.getFullYear(), m = view.getMonth(), move = (n, sign, label, off) => { const b = el('button', '', sign); b.type = 'button'; b.id = n; b.setAttribute('aria-label', label); b.disabled = off; b.addEventListener('click', () => { view = new Date(y, m + (n === 'pv' ? -1 : 1), 1); drawCalendar(); const x = $(n); if (x && !x.disabled) x.focus(); }); return b; };
    const title = el('strong', '', view.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })); title.setAttribute('aria-live', 'polite');
    const grid = el('div', 'days'); ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].forEach(w => grid.append(el('span', 'wd', w)));
    for (let k = 0; k < view.getDay(); k++) grid.append(el('span'));
    for (let d = 1; d <= new Date(y, m + 1, 0).getDate(); d++) {
      const key = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`, o = I.days[key]; if (!o) { grid.append(el('span', '', String(d))); continue; }
      const b = el('button', '', String(d)); b.type = 'button'; b.id = 'd-' + key; b.setAttribute('aria-pressed', String(pick.date === key)); b.setAttribute('aria-label', `${longDay(key)}, open at ${o.open.map(clock).join(' and ')}`);
      b.addEventListener('click', () => { pick.date = key; pick.time = o.open.length === 1 ? o.open[0] : o.open.includes(pick.time) ? pick.time : ''; oops(''); drawCalendar(); summary(); remember(); $('d-' + key).focus({ preventScroll: true }); $('times').scrollIntoView({ block: 'nearest' }); }); grid.append(b);
    }
    const more = el('p', 'hint', `You can book online until ${longDay(I.until || all[all.length - 1])}. For a later date, or if no time suits you, please `), call = el('a', '', 'call us'); call.href = $('call').href; more.append(call, '.');
    box.append(el('div', 'cal-h', move('pv', '‹', 'Previous month', view <= first), title, move('nx', '›', 'Next month', view >= last)), grid, more); $('cal').replaceChildren(box);
    if (pick.date) $('times').replaceChildren(el('p', '', `Start time on ${longDay(pick.date)}`), el('div', '', ...I.days[pick.date].open.map(t => { const b = el('button', '', clock(t)); b.type = 'button'; b.setAttribute('aria-pressed', String(pick.time === t)); b.addEventListener('click', () => { pick.time = t; oops(''); drawCalendar(); summary(); remember(); }); return b; })));
  }

  /* ---------- agreement: filled in with what was typed ---------- */
  /* every contract the chosen services need: the ones made for a service, otherwise the general one */
  function papers() { const A = I.agreements, general = A.find(a => !a.services.length) || A[0], need = I.services.filter(s => pick.services[s.id]).flatMap(s => { const own = A.filter(a => a.services.includes(s.id)); return own.length ? own : general ? [general] : []; }); return A.filter(a => need.includes(a)); }
  const paper = () => papers().length > 0;
  const ALIAS = { current_date: 'today', inspection_date: 'date', inspection_time: 'time', client_full_name: 'client_name', client_first_name: 'client_first', property_address: 'address', inspector_name: 'inspector', company_name: 'company', price: 'total', total_price: 'total', fee: 'total', services_list: 'services' };
  /* what the services of one contract cost before tax, after the discount */
  function fee(a, p) { const part = a.services.length ? price(a.services).sub : p.sub; return p.sub ? cents(part * (p.sub - p.disc) / p.sub) : 0; }
  const fullName = () => `${val('first')} ${val('last')}`.trim(), postal = () => { const p = val('postal').toUpperCase().replace(/\s/g, ''); return p.length === 6 ? p.slice(0, 3) + ' ' + p.slice(3) : p; };
  const place = () => [val('address'), val('city'), val('province'), postal()].filter(Boolean).join(', ');
  const asks = () => papers().flatMap(a => a.ask || []), initials = () => papers().some(a => a.initials);
  function drawQuestions() {
    const Q = asks(), key = Q.map(q => q[1]).join('|'); if (said.key !== key) { said = Q.map(() => null); said.key = key; }
    $('asks').hidden = !Q.length; $('ini').hidden = !initials();
    $('choices').replaceChildren(...Q.map(([n, q], k) => { const name = 'q' + k, g = el('fieldset', 'ask', el('legend', '', q, n ? el('small', '', ` Clause ${n}`) : '')), opts = el('div', 'yn');
      [[true, 'Yes'], [false, 'No']].forEach(([v, t]) => { const r = el('input'); r.type = 'radio'; r.name = name; r.id = `${name}-${t}`; r.checked = said[k] === v; r.addEventListener('change', () => { said[k] = v; if (said.every(x => x !== null)) mark('choices', ''); drawText(); }); opts.append(el('label', '', r, el('span', '', t))); }); g.append(opts); return g; }));
  }
  function drawAgreement() {
    const L = papers(), p = price(), c = I.company; $('paper').hidden = $('ag-lead').hidden = !L.length; $('ag-lead').textContent = L.length > 1 ? `Please read the ${L.length} agreements for your services, then sign once for all of them.` : 'Please read the agreement, then sign below.';
    const rows = [['Home', place() + (val('unit') ? ` (unit ${val('unit')})` : ''), 0], ['Services', Object.keys(pick.services).map(id => { const s = I.services.find(x => x.id === id); return [s.name, ...pick.services[id].map(x => s.addons.find(y => y.id === x).name)].join(' + '); }).join(', '), 1], ['When', `${longDay(pick.date)} at ${clock(pick.time)}`, 2], ['Name', `${fullName()}, ${val('phone')}, ${val('email')}`, 3], ['Total', p.sub ? `${money(p.total)} with ${I.tax.name}` : 'Call for pricing', 1]];
    $('review').replaceChildren(...rows.map(([k, v, n]) => { const b = el('button', 'link', 'Change'); b.type = 'button'; b.setAttribute('aria-label', 'Change ' + k.toLowerCase()); b.addEventListener('click', () => show(n)); return el('div', '', el('span', '', k), el('b', '', v), b); }));
    if (!L.length) return;
    const v = { company: c.name, company_phone: c.phone, company_email: c.email, inspector: c.inspector, address: place(), date: longDay(pick.date), time: clock(pick.time), client_name: fullName(), client_first: val('first'), client_address: val('clientAddress'), client_email: val('email'), client_phone: val('phone'), total: money(p.total), due: money(p.total), subtotal: money(cents(p.sub - p.disc)), tax: money(p.tax), tax_name: I.tax.name, today: longDay(I.today), inspector_licence: c.license, company_licence: c.licence2, report_due: 'within 24 hours of the inspection', payment_terms: c.terms, services: I.services.filter(s => pick.services[s.id]).map(s => s.name).join(', ') };
    $('ag-name').textContent = L.map(a => a.name).join(' and '); drawQuestions(); drawText = () => { const y = $('ag').scrollTop; let k = 0; const ini = val('initials').toUpperCase();
    $('ag').innerHTML = L.map(a => a.html.replace(/ style="text-align:center"/g, ' class="mid"').replace(/(\$?)\{\{(\w+)\}\}/g, (m, s, k) => { k = k.toLowerCase(); const t = String((/^service_\d+$/.test(k) ? money(fee(a, p)) : v[ALIAS[k] || k]) || ''); return (s && t[0] === '$' ? '' : s) + esc(t); })).join('<hr>').replace(/☐\s*Yes(\s*)☐\s*No/g, (m, gap) => { const a = said[k++]; return a == null ? m : `${a ? '☑' : '☐'} Yes${gap}${a ? '☐' : '☑'} No`; }).replace(/(Client(?:’|'|&#x27;)s Initials:\s*)_{3,}/gi, (m, t) => ini ? `${t}<b>${esc(ini)}</b>` : m); $('ag').scrollTop = y; }; drawText(); /* the server only sends plain formatting, and every value is escaped */
    if (!f.signName.value) f.signName.value = fullName(); requestAnimationFrame(fit);
  }

  let drawText = () => { }; f.initials.addEventListener('input', () => drawText());

  /* ---------- signature ---------- */
  const cv = $('signature'), cx = cv.getContext('2d'); let lines = [], now = null, W = 0, H = 0;
  function fit() {
    const r = cv.getBoundingClientRect(); if (!r.width) return; const k = W ? r.width / W : 1; if (W && Math.abs(k - 1) > .001) lines = lines.map(l => l.map(([x, y]) => [x * k, y * k]));
    W = r.width; H = r.height; const d = Math.min(3, devicePixelRatio || 1); cv.width = Math.round(W * d); cv.height = Math.round(H * d); cx.setTransform(d, 0, 0, d, 0, 0); cx.lineWidth = 2.6; cx.lineCap = cx.lineJoin = 'round'; cx.strokeStyle = cx.fillStyle = '#10213d'; lines.forEach(draw);
  }
  function draw(l) { cx.beginPath(); cx.arc(l[0][0], l[0][1], 1.3, 0, 7); cx.fill(); cx.beginPath(); cx.moveTo(...l[0]); for (let k = 1; k < l.length - 1; k++) cx.quadraticCurveTo(...l[k], (l[k][0] + l[k + 1][0]) / 2, (l[k][1] + l[k + 1][1]) / 2); if (l.length > 1) cx.lineTo(...l[l.length - 1]); cx.stroke(); }
  const spot = e => { const r = cv.getBoundingClientRect(); return [Math.max(0, Math.min(W, e.clientX - r.left)), Math.max(0, Math.min(H, e.clientY - r.top))]; };
  const inked = () => { let n = 0, len = 0; lines.forEach(l => { n += l.length; for (let k = 1; k < l.length; k++) len += Math.hypot(l[k][0] - l[k - 1][0], l[k][1] - l[k - 1][1]); }); return n >= 8 && len >= 80; };
  const say = (t, c) => { $('sig-say').textContent = t; $('sig-say').className = 'hint ' + (c || ''); };
  cv.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); if (!W) fit(); cv.setPointerCapture(e.pointerId); now = [spot(e)]; lines.push(now); draw(now); });
  cv.addEventListener('pointermove', e => { if (!now) return; for (const p of (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e])) { const q = spot(p), l = now[now.length - 1]; if (Math.hypot(q[0] - l[0], q[1] - l[1]) >= 2) { now.push(q); cx.beginPath(); cx.moveTo(...l); cx.lineTo(...q); cx.stroke(); } } });
  const up = () => { if (!now) return; now = null; if (inked()) { say('Signed.', 'good'); mark('signature', ''); } else say('Please keep going and write your full signature.'); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); addEventListener('resize', () => { if (at === 4) fit(); });
  const wipe = () => { lines = []; now = null; cx.clearRect(0, 0, W, H); say('Draw with your finger or mouse.'); };
  $('clear').addEventListener('click', wipe);
  $('ag-big').addEventListener('click', () => { const b = $('ag').classList.toggle('big'); $('ag-big').textContent = b ? 'Make it smaller' : 'Make it bigger'; });

  /* ---------- sending ---------- */
  const contents = () => ({ bid, ...Object.fromEntries(FIELDS.map(k => [k, val(k)])), sqft: String(num('sqft') || ''), smsOk: f.smsOk.checked, website: f.website.value, services: Object.entries(pick.services).map(([serviceId, addons]) => ({ serviceId, addons })), date: pick.date, time: pick.time });
  function working(on) { busy = on; $('next').disabled = $('back').disabled = on; $('next').replaceChildren(...(on ? [el('span', 'spin'), 'Sending…'] : ['Book inspection'])); drawSteps(); }
  async function send() {
    const L = papers(); clearTimeout(draftT);
    const body = { ...contents(), ...(L.length ? { agree: f.agree.checked, agreement: L.map(a => a.id).join(), agreementV: L.map(a => a.v).join(), choices: asks().map(([n, q], k) => ({ q, yes: said[k] })), initials: val('initials').toUpperCase(), sign: { name: val('signName'), w: Math.round(W), h: Math.round(H), lines: lines.map(l => l.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10])) } } : {}) };
    working(true); let r = await ask('submit', body, 30000); if (!r.status) { await wait(1500); r = await ask('submit', body, 30000); } /* the same booking number: it can never be booked twice */
    working(false);
    if (r.ok && r.j.ok) return finish(r.j);
    const j = r.j; if (j.info) { take(j.info); fixDate(); view = null; drawServices(); drawCalendar(); summary(); }
    if (j.error) {
      const to = j.taken ? 2 : STEPS.findIndex(([id]) => (RULES[id] && j.field in RULES[id]) || (id === 'services' && ['services', 'discount'].includes(j.field)) || (id === 'sign' && j.field === 'agreement'));
      if (j.field === 'agreement') { f.agree.checked = false; said = []; wipe(); } if (to >= 0) { show(to); if (RULES[STEPS[to][0]] && $(j.field)) mark(j.field, j.error); } oops(j.error); return;
    }
    oops(`Your booking could not be sent. Please check your internet and press the button again, or call us at ${I.company.phone || '780-880-2142'}.`);
  }
  function finish(j) {
    sent = true; try { sessionStorage.removeItem(KEY); } catch { }
    const mark_ = el('div', 'mark'); mark_.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.5l5 5L19.5 7"/></svg>';
    const cal = el('button', 'btn plain', 'Add to my calendar'); cal.type = 'button'; cal.addEventListener('click', calendar);
    const save = el('button', 'btn', 'Save my signed agreement (PDF)'), saveSay = el('span', 'hint'); save.type = 'button'; saveSay.setAttribute('role', 'status'); save.addEventListener('click', () => copy(save, saveSay));
    const h = el('h2', '', 'Your inspection is booked'); h.tabIndex = -1; const p = j.first ? `Thank you, ${j.first}. ` : 'Thank you. ';
    $('done').replaceChildren(mark_, h, el('p', 'lead', p + 'We have your booking' + (j.signed ? ' and your signed agreement' : '') + '.'), el('div', 'nextup', el('h3', '', 'What happens now'), el('ul', '', el('li', '', 'We will call or e-mail you to confirm the time.'), ...(j.signed ? [el('li', '', 'Please save your copy of the signed agreement with the button below. It is not sent by e-mail automatically.')] : []), el('li', '', `Need to change something? Call us at ${$('call').querySelector('span').textContent}.`))), ...(j.signed ? [el('p', 'row', save, saveSay)] : []),
      el('div', 'review', ...[['When', (j.when || `${longDay(pick.date)} at ${clock(pick.time)}`).replace(/ (?=[AP]M\b)/, '\u00a0')], ['Home', j.address || place()], ['Services', (j.services || []).join(', ')], ['Total', j.total ? `${money(j.total)} with ${I.tax.name}` : ''], ['Agreement', j.signed ? `Signed by ${j.signed}` : ''], ['Booking number', j.order || '']].filter(x => x[1]).map(([k, v]) => el('div', '', el('span', '', k), el('b', '', v)))),
      el('p', 'row', cal, Object.assign(el('a', 'btn plain', 'Call us'), { href: $('call').href })));
    $('book').hidden = true; $('done').hidden = false; if (inside) see($('done')); else scrollTo({ top: 0 }); h.focus({ preventScroll: true });
  }
  async function copy(b, say_) {
    b.disabled = true; say_.textContent = 'Making your copy…'; const r = await ask('copy', { bid }, 30000); b.disabled = false;
    if (!r.ok || !r.j.pdf) { say_.textContent = r.j.error || 'That did not work. Please try again, or ask us for your copy.'; return; }
    say_.textContent = 'Saved with your downloads.'; const a = el('a'); a.href = URL.createObjectURL(new Blob([Uint8Array.from(atob(r.j.pdf), c => c.charCodeAt(0))], { type: 'application/pdf' })); a.download = r.j.name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 20000);
  }
  function calendar() {
    const s = pick.date.replace(/-/g, '') + 'T' + pick.time.replace(':', '') + '00', hours = Math.max(1, I.services.filter(x => pick.services[x.id]).reduce((n, x) => n + (x.hours || 0), 0)), e = new Date(parse(pick.date).getTime() + (Number(pick.time.slice(0, 2)) + Number(pick.time.slice(3)) / 60 + hours) * 36e5);
    const two = n => String(n).padStart(2, '0'), end = `${e.getFullYear()}${two(e.getMonth() + 1)}${two(e.getDate())}T${two(e.getHours())}${two(e.getMinutes())}00`, safe = t => t.replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
    const text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//DV Property Inspections//Booking//EN', 'BEGIN:VEVENT', `UID:${bid}@dvpropertyinspections`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, `DTSTART:${s}`, `DTEND:${end}`, `SUMMARY:Home inspection`, `LOCATION:${safe(place())}`, `DESCRIPTION:${safe(I.company.name + ', ' + I.company.phone)}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = el('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar' })); a.download = 'home-inspection.ics'; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  /* if somebody stops half way, the office can offer help (the page says so next to the phone number) */
  let draftT = 0, draftLast = '';
  function draft(leaving) {
    if (sent || busy || !I) return; if (val('phone').replace(/\D/g, '').length < 10 && !/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(val('email'))) return;
    const b = JSON.stringify(contents()); if (b === draftLast) return; draftLast = b;
    try { fetch(API + 'draft', { method: 'POST', body: b, keepalive: leaving && b.length < 60000, headers: { 'Content-Type': 'text/plain' } }).catch(() => { }); } catch { }
  }
  addEventListener('pagehide', () => draft(true)); document.addEventListener('visibilitychange', () => { if (document.hidden) draft(true); });

  /* ---------- a phone alert for the office when somebody starts filling in the form: once per visit, and never with anything they typed ---------- */
  let startT = 0;
  async function startAlert() {
    const K = 'dv-booking-started'; if (sent || f.website.value) return;
    try { if (sessionStorage.getItem(K)) return; sessionStorage.setItem(K, '1'); } catch { }
    try {
      const c = await (await fetch('/reports/notify.json', { cache: 'no-store' })).json(); if (!c.topic) return;
      const q = new URLSearchParams({ title: 'Someone is booking now', tags: 'house', priority: '4' });
      await fetch(`https://ntfy.sh/${encodeURIComponent(c.topic)}?${q}`, { method: 'POST', body: 'A visitor just started filling in your online booking form.' });
    } catch { } /* an alert that fails must never get in the way of the booking */
  }
  f.addEventListener('input', () => { startT ||= setTimeout(startAlert, 3000); });

  f.addEventListener('input', e => {
    const id = e.target.id; if (id && e.target.closest('.bad')) { const step = STEPS[at][0]; if (RULES[step] && RULES[step][id]) mark(id, RULES[step][id]() || ''); }
    if (['sqft', 'address', 'unit', 'city'].includes(id)) { if (id === 'sqft') drawServices(); summary(); }
    if (id === 'discount' && code && val('discount').toUpperCase() !== code.code) { code = null; $('code-say').textContent = ''; summary(); }
    clearTimeout(draftT); draftT = setTimeout(() => { remember(); draft(false); }, 5000);
  });
  f.postal.addEventListener('blur', () => { if (/^[a-z]\d[a-z] ?\d[a-z]\d$/i.test(val('postal'))) f.postal.value = postal(); });
  $('apply').addEventListener('click', applyCode); f.discount.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); applyCode(); } });
  $('back').addEventListener('click', () => show(at - 1)); $('again').addEventListener('click', open);
  f.addEventListener('submit', async e => {
    e.preventDefault(); if (busy) return;
    if (STEPS[at][0] === 'services' && val('discount') && !(await applyCode())) { oops('Please check the discount code, or leave it empty.'); return; }
    if (at < STEPS.length - 1) return go(at + 1);
    for (let k = 0; k < STEPS.length; k++) if (!check(k)) { if (k !== at) { show(k); check(k); } return; }
    send();
  });
  open();
})();
