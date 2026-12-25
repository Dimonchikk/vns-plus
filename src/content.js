/* ВНС+ — зрозумілий інтерфейс для vns.lpnu.ua.
   Розширення лише читає сторінки ВНС і стандартні запити Moodle, які робить сама ВНС.
   Нічого не надсилає стороннім сервісам і нічого не змінює на сервері. */
(() => {
  if (window.__vns2) return; window.__vns2 = true;
  const root = document.documentElement;
  const hasChrome = typeof chrome !== 'undefined' && !!chrome.storage?.sync;
  const DEF = { on: true, theme: 'light', size: 0, dash: true, search: true, group: '' };
  let P = { ...DEF };

  const apply = () => {
    root.classList.toggle('vns2-off', !P.on);
    const dark = P.theme === 'dark';
    root.dataset.vnsTheme = dark ? 'dark' : 'light';
    root.dataset.vnsSize = String(P.size || 0);
  };
  const load = () => new Promise(res => hasChrome ? chrome.storage.sync.get(DEF, v => res({ ...DEF, ...v })) : res({ ...DEF, ...(window.__vns2prefs || {}) }));
  const whenReady = fn => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fn, { once: true }) : fn();
  load().then(p => { P = p; apply(); whenReady(start); });
  if (hasChrome) chrome.storage.sync.get({ gv: 0 }, v => { if (v.gv < 2) chrome.storage.sync.set({ gv: 2, group: '' }); });
  if (hasChrome) chrome.storage.onChanged.addListener(() => load().then(p => { const was = P; P = p; apply(); if (P.on && (!was.on || P.dash !== was.dash || P.search !== was.search)) location.reload(); }));
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', apply);

  /* ---------- утиліти ---------- */
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const COLORS = ['#2346C7', '#0F6B63', '#5B3DC4', '#1F4E8C', '#8A3B5B', '#2F6B3A', '#7A4A12', '#164E73', '#4B3F8C', '#0B5E85'];
  const colorFor = id => COLORS[Math.abs(Number(id) || 0) % COLORS.length];
  const MON = ['січ', 'лют', 'бер', 'кві', 'тра', 'чер', 'лип', 'сер', 'вер', 'жов', 'лис', 'гру'];
  const MONF = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
  const DOW = ['неділя', 'понеділок', 'вівторок', 'середа', 'четвер', 'пʼятниця', 'субота'];
  const pad = n => String(n).padStart(2, '0');
  const fmtDT = d => `${d.getDate()} ${MONF[d.getMonth()]}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  function rel(d) {
    const ms = d - Date.now(), a = Math.abs(ms), m = Math.round(a / 6e4), h = Math.round(a / 36e5), dd = Math.round(a / 864e5);
    const t = m < 60 ? `${m} хв` : h < 36 ? `${h} год` : `${dd} дн.`;
    return ms >= 0 ? `через ${t}` : `${t} тому`;
  }
  /* категорії: однаковий колір для одного типу роботи */
  const CATS = { mat: 'Матеріали', task: 'Завдання', lab: 'Лабораторні', test: 'Тести', exam: 'Іспити', talk: 'Обговорення' };
  const ONE = { mat: 'Матеріал', task: 'Завдання', lab: 'Лабораторна', test: 'Тест', exam: 'Іспит', talk: 'Обговорення' };
  const catOf = (mod, name) => {
    if (!mod || mod === 'label' || mod === 'subsection') return '';
    if (/іспит|екзамен|залік|комісі|білет/i.test(name || '') && ['quiz', 'assign', 'bigbluebuttonbn', 'zoom', 'page', 'label'].includes(mod)) return mod === 'label' ? '' : 'exam';
    if (mod === 'quiz') return 'test';
    if (/лаб(оратор)?/i.test(name || '')) return 'lab';
    if (mod === 'assign' || mod === 'workshop') return 'task';
    if (['forum', 'glossary', 'wiki', 'choice', 'feedback', 'chat', 'data', 'survey', 'questionnaire'].includes(mod)) return 'talk';
    return 'mat';
  };
  /* точніша мітка: тест, у назві якого «іспит/екзамен/залік/комісія», підписуємо так, як його назвав викладач */
  const tagName = (k, name) => { const n = name || ''; if (k === 'exam') return /залік/i.test(n) ? 'Залік' : /комісі/i.test(n) ? 'Комісія' : 'Іспит'; if (k === 'test' && /контрольн|мкр/i.test(n)) return 'Контрольна'; return ONE[k]; };
  const chipsHtml = (counts, sel) => `<button type="button" data-c="" class="vns2-chip${!sel ? ' on' : ''}" aria-pressed="${!sel}">Усе <b>${Object.values(counts).reduce((a, b) => a + b, 0)}</b></button>` +
    Object.keys(CATS).filter(k => counts[k]).map(k => `<button type="button" data-c="${k}" class="vns2-chip k-${k}${sel === k ? ' on' : ''}" aria-pressed="${sel === k}"><i></i>${CATS[k]} <b>${counts[k]}</b></button>`).join('');
  const norm = s => String(s || '').toLowerCase().replace(/[ʼ’'`]/g, "'").replace(/\s+/g, ' ').trim();
  const loggedIn = () => !!$('#usernavigation .usermenu .userbutton, #usernavigation .usertext, .usermenu .avatars');
  const sesskey = () => ($('input[name=sesskey]') || {}).value || ($('a[href*="sesskey="]')?.href.match(/sesskey=([^&]+)/) || [])[1];
  const userKey = () => ($('#usernavigation .usertext')?.textContent || 'u').trim();

  async function ajax(methodname, args) {
    const sk = sesskey(); if (!sk) throw new Error('no sesskey');
    const r = await fetch(`/lib/ajax/service.php?sesskey=${encodeURIComponent(sk)}&info=${methodname}`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify([{ index: 0, methodname, args }]) });
    const j = await r.json();
    if (!Array.isArray(j) || j[0].error) throw new Error(j?.[0]?.exception?.message || 'ajax');
    return j[0].data;
  }
  const cache = {
    get(k, maxAgeMs) { try { const v = JSON.parse(localStorage.getItem('vns2:' + k)); if (v && Date.now() - v.t < maxAgeMs && v.u === userKey()) return v.d; } catch (e) {} return null; },
    set(k, d) { try { localStorage.setItem('vns2:' + k, JSON.stringify({ t: Date.now(), u: userKey(), d })); } catch (e) {} },
  };
  let coursesP = null;
  const getCourses = () => coursesP || (coursesP = (async () => {
    const c = cache.get('courses', 30 * 60e3); if (c) return c;
    const d = await ajax('core_course_get_enrolled_courses_by_timeline_classification', { offset: 0, limit: 0, classification: 'all', sort: 'fullname' });
    const now = Date.now() / 1000;
    const list = (d.courses || []).map(c => ({ id: c.id, name: c.fullnamedisplay || c.fullname, short: c.shortname, cat: c.coursecategory, url: c.viewurl, progress: c.hasprogress ? Math.round(c.progress) : null,
      past: !!(c.enddate && c.enddate < now), hidden: !!c.hiddenbycourse, last: c.timeaccess || 0 }));
    cache.set('courses', list); return list;
  })().catch(e => { coursesP = null; throw e; }));

  /* ---------- академічна група студента (для розкладу) ---------- */
  const GRX = /([А-ЯІЇЄҐA-Z]{1,6}-\d{2,3}[а-яіїєґa-z]{0,4})/;
  const myId = () => ($('#usernavigation a[href*="/user/profile.php?id="], .usermenu a[href*="/user/profile.php?id="], a[href*="/user/profile.php?id="]')?.href.match(/id=(\d+)/) || [])[1];
  let groupP = null;
  const getGroup = () => groupP || (groupP = (async () => {
    if (P.group) return P.group.trim();
    const c = cache.get('group2', 14 * 864e5); if (c) return c;
    const uid = myId(); const cs = (await getCourses()).filter(x => !x.past).sort((a, b) => b.last - a.last).slice(0, 4);
    const votes = {};
    for (const co of cs) {
      try {
        const doc = new DOMParser().parseFromString(await (await fetch(`/user/index.php?id=${co.id}&perpage=5000`, { credentials: 'same-origin' })).text(), 'text/html');
        const mine = uid && [...doc.querySelectorAll('tr')].find(tr => tr.querySelector(`a[href*="user/view.php?id=${uid}&"], a[href$="user/view.php?id=${uid}"], a[href*="profile.php?id=${uid}"]`));
        const cell = mine && [...mine.querySelectorAll('*')].filter(e => !e.children.length).map(e => e.textContent.trim()).map(t => (t.match(new RegExp('^(?:Група\\s+)?' + GRX.source + '$')) || [])[1]).find(Boolean);
        const own = cell || '';
        if (own) { cache.set('group2', own); return own; }
        for (const e of doc.querySelectorAll('td *, td')) { if (e.children.length) continue; const m = e.textContent.trim().match(new RegExp('^Група\\s+' + GRX.source + '$')); if (m) votes[m[1]] = (votes[m[1]] || 0) + 1; }
      } catch (e) {}
    }
    const best = Object.entries(votes).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
    if (best) cache.set('group2', best); return best;
  })().catch(() => ''));
  const scheduleUrl = g => 'https://lpnu.pp.ua/' + (g ? encodeURIComponent(g) : '');
  /* віконце біля «Розклад»: група (визначена сама, можна виправити) і кнопка «Відкрити» */
  function schedPop(anchor) {
    let p = $('.vns2-schedpop');
    if (p) { p.remove(); return; }
    p = document.createElement('div'); p.className = 'vns2-schedpop'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Розклад занять');
    p.innerHTML = `<b>Розклад занять</b><label>Твоя група<input type="text" maxlength="16" placeholder="напр. БД-21сп" autocomplete="off" spellcheck="false"></label>
      <small class="hint">Шукаємо твою групу…</small><button type="button" class="btn btn-primary">Відкрити розклад</button>`;
    document.body.append(p);
    const r = anchor.getBoundingClientRect();
    p.style.top = (r.bottom + 8) + 'px'; p.style.left = Math.max(8, Math.min(r.left, innerWidth - 300)) + 'px';
    const inp = $('input', p), hint = $('.hint', p), go = $('button', p);
    getGroup().then(g => { if (!inp.value) inp.value = g || ''; hint.textContent = g ? (P.group ? 'Збережена група. Можна змінити.' : 'Визначили з ВНС. Якщо не так — виправ.') : 'Не вдалося визначити. Впиши свою групу.'; if (!g) inp.focus(); });
    const open = () => {
      const g = inp.value.trim(); if (!g) { inp.focus(); return; }
      if (g !== (P.group || '')) { P.group = g; cache.set('group2', g); groupP = Promise.resolve(g); if (hasChrome) chrome.storage.sync.set({ group: g }); }
      window.open(scheduleUrl(g), '_blank', 'noopener'); p.remove();
    };
    go.addEventListener('click', open);
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') open(); if (e.key === 'Escape') p.remove(); });
    setTimeout(() => document.addEventListener('click', function off(e) { if (!p.contains(e.target) && e.target !== anchor) { p.remove(); document.removeEventListener('click', off); } }), 0);
  }
  function wireSchedule(a) {
    a.href = scheduleUrl(''); a.target = '_blank'; a.rel = 'noopener';
    getGroup().then(g => { if (g) { a.href = scheduleUrl(g); a.title = 'Розклад групи ' + g; } });
  }

  function start() {
    if (!document.body) return;
    nav();
    coursePage();
    if (!P.on || !loggedIn()) return;
    if (P.search) palette();
    if (P.dash) dash();
    institutes();
    darkFix();
    calMore();
    semesterView();
    quizCard();
    assignCard();
    onlineBlock();
    for (const h of $$('.activity-header')) { const v = [...h.querySelectorAll('*')].some(e => !e.closest('.visually-hidden, .sr-only') && e.children.length === 0 && e.textContent.trim() && e.offsetParent !== null) || h.querySelector('img, button, a'); if (!v) h.hidden = true; }
    deadlinesBadge();
  }

  /* ---------- сторінка тесту: зрозуміла картка «стан / до коли / спроби / час / оцінка» ---------- */
  function parseUaDate(t) {
    const m = (t || '').match(/(\d{1,2})\s+([а-яіїєґʼ']+)\s+(\d{4})(?:[^\d]+(\d{1,2}):(\d{2})\s*(AM|PM)?)?/i); if (!m) return null;
    const mi = MONF.findIndex(x => x === m[2].toLowerCase()); if (mi < 0) return null;
    let h = +(m[4] || 0); if (m[6] && /PM/i.test(m[6]) && h < 12) h += 12; if (m[6] && /AM/i.test(m[6]) && h === 12) h = 0;
    return new Date(+m[3], mi, +m[1], h, +(m[5] || 0));
  }
  function quizCard() {
    if (document.body.id !== 'page-mod-quiz-view' || $('.vns2-quizcard')) return;
    document.body.classList.add('vns2-hascard');
    const main = $('#region-main [role="main"]') || $('#region-main'); if (!main) return;
    const txt = main.innerText;
    const dates = $('.activity-dates, [data-region="activity-dates"]');
    let open = null, close = null;
    if (dates) for (const d of dates.querySelectorAll('div')) { const t = d.textContent; if (/Відкрито|Розпочато|Opens|Opened/i.test(t) && !open) open = parseUaDate(t); if (/Завершення|Закрито|Closes|Closed|Термін/i.test(t)) close = parseUaDate(t); }
    const now = new Date();
    const att = (txt.match(/Кількість дозволених спроб:\s*([^\n]+)/) || [])[1];
    const lim = (txt.match(/Обмеження в часі:\s*([^\n]+)/) || [])[1];
    const grade = (txt.match(/Ваша підсумкова оцінка за цей тест:\s*([^\n]+)/) || [])[1];
    const noMore = /більше немає спроб|No more attempts/i.test(txt), done = $$('.quizattemptsummary, .generaltable.quizattemptsummary').length || /Спроба\s+\d/.test(txt);
    const startBtn = $$('#region-main .quizstartbuttondiv button, #region-main .quizstartbuttondiv input[type=submit], #region-main form button[type=submit]').find(b => /почати|спроб|продовж|attempt/i.test(b.textContent || b.value));
    let st, cls;
    if (close && now > close) { st = 'Тест закрито'; cls = 'off'; }
    else if (open && now < open) { st = 'Ще не відкрито'; cls = 'wait'; }
    else if (noMore) { st = 'Спроби вичерпано'; cls = 'off'; }
    else { st = 'Відкрито'; cls = 'on'; }
    const fmt = d => d ? fmtDT(d) + (d.getFullYear() !== now.getFullYear() ? ' ' + d.getFullYear() : '') : '';
    const box = document.createElement('section'); box.className = 'vns2-quizcard';
    box.innerHTML = `<div class="st ${cls}"><i></i>${st}</div>
      <div class="facts">
        ${close ? `<div><small>${now > close ? 'Закрився' : 'Закриється'}</small><b>${esc(fmt(close))}</b></div>` : ''}
        ${open && now < open ? `<div><small>Відкриється</small><b>${esc(fmt(open))}</b></div>` : ''}
        ${att ? `<div><small>Спроб</small><b>${esc(att.trim())}</b></div>` : ''}
        ${lim ? `<div><small>Час на спробу</small><b>${esc(lim.trim())}</b></div>` : ''}
        ${grade ? `<div class="gr"><small>Твоя оцінка</small><b>${esc(grade.trim())}</b></div>` : (done ? '' : '')}
      </div>`;
    const anchor = $('#region-main .activity-header') || main.firstElementChild;
    (anchor?.parentElement || main).insertBefore(box, anchor || null);
    if (startBtn && cls === 'on') startBtn.classList.add('vns2-start');
  }


  let tnObs = false;
  function tidyNotif() {
    if (!tnObs) { tnObs = true; let t; new MutationObserver(() => { clearTimeout(t); t = setTimeout(() => { tidyNotif(); fmLimits(); footerSupport(); }, 250); }).observe(document.body, { childList: true, subtree: true }); }
    for (const el of $$('.popover-region-content-container .notification-message, .notification-area .subject-container, .notification-area .content-item-body h3, .notification-area .notification-message')) {
      if (el.dataset.v2 || !/\{\$a/.test(el.textContent)) continue; el.dataset.v2 = 1;
      el.textContent = el.textContent.replace(/:?\s*\{\$an?->[^}]*\}/g, '').replace(/\s{2,}/g, ' ').trim() || 'Нагадування про термін';
    }
  }
  /* підтвердження перед видаленням у менеджері файлів (файлів і папок) */
  let delGuard = false;
  function vConfirm(title, text, ok, info) {
    return new Promise(res => {
      const d = document.createElement('div'); d.className = 'vns2-confirm' + (info ? ' info' : '');
      d.innerHTML = `<div class="box" role="alertdialog" aria-modal="true" aria-labelledby="vns2cf-t"><div class="ic">${info ? '💡' : '🗑️'}</div><h3 id="vns2cf-t">${esc(title)}</h3><p>${esc(text)}</p><div class="bt"><button type="button" class="no">Скасувати</button><button type="button" class="yes">${esc(ok)}</button></div></div>`;
      const done = v => { d.remove(); document.removeEventListener('keydown', key, true); res(v); };
      const key = e => { if (e.key === 'Escape') { e.preventDefault(); done(false); } };
      d.addEventListener('click', e => { if (e.target === d || e.target.closest('.no')) done(false); else if (e.target.closest('.yes')) done(true); });
      document.addEventListener('keydown', key, true);
      document.body.append(d); d.querySelector('.no').focus();
    });
  }
  function fmDeleteGuard() {
    if (delGuard) return; delGuard = true;
    document.addEventListener('click', async e => {
      const b = e.target.closest('.fp-btn-delete a, .fp-btn-delete .btn, .fp-file-delete, button.fp-file-delete');
      if (!b || b.dataset.vns2ok) return;
      e.preventDefault(); e.stopImmediatePropagation();
      const many = b.closest('.fp-btn-delete');
      if (many) {
        const fm = b.closest('.filemanager'); const sel = fm ? fm.querySelectorAll('.fp-tableview input[type=checkbox]:checked, .fp-file.selected, tr.selected').length : 0;
        if (!sel) { await vConfirm('Що видалити?', 'Натисни на файл або папку — відкриється вікно з кнопкою «Видалити». Щоб видалити кілька одразу, перейди у вигляд «Список» і познач їх галочками, потім натисни «Видалити».', 'Зрозуміло', true); return; }
      }
      const isDir = !many && /папк|folder/i.test(b.closest('.moodle-dialogue, .fp-select')?.textContent || '') && !!b.closest('.fp-select')?.querySelector('.fp-dlg-dir, [data-type=folder]');
      const ok = await vConfirm(many ? 'Видалити вибрані файли?' : 'Видалити цей файл?', 'Якщо це папка, разом з нею зникне все, що в ній лежить. Остаточно видалиться після «Зберегти зміни».', 'Видалити');
      if (!ok) return;
      b.dataset.vns2ok = 1; b.click(); delete b.dataset.vns2ok;
    }, true);
  }
  function fmLimits() {
    fmDeleteGuard();
    for (const v of $$('.filemanager .fp-viewbar')) if (!v.previousElementSibling?.classList.contains('vns2-vlabel')) { const s = document.createElement('span'); s.className = 'vns2-vlabel'; s.textContent = 'Вигляд:'; v.before(s); }
    for (const b of $$('.filemanager .fp-btn-delete .btn')) if (!b.title) b.title = 'Видалити вибрані';
    for (const r of $$('.filemanager .fp-restrictions')) {
      if (r.querySelector('.vns2-lim')) continue;
      const t = r.textContent, one = t.match(/нових файлів:\s*([^,]+)/i)?.[1]?.trim(), all = t.match(/обмеження:\s*([^,\n]+)/i)?.[1]?.trim(), cnt = t.match(/кількість[^:]*:\s*(\d+)/i)?.[1];
      if (!one && !all) continue;
      const box = document.createElement('div'); box.className = 'vns2-lim';
      box.innerHTML = [one && `<span>📄 Один файл — до ${esc(one)}</span>`, all && `<span>📦 Разом — до ${esc(all)}</span>`, cnt && `<span>🔢 Не більше ${esc(cnt)} файлів</span>`].filter(Boolean).join('');
      [...r.childNodes].forEach(n => { if (n.nodeType === 3 || n.tagName === 'SPAN') n.remove?.(); });
      r.append(box);
    }
    for (const m of $$('.filemanager .dndupload-message')) for (const n of [...m.childNodes]) if (n.nodeType === 3 && /перетягн/i.test(n.textContent)) { const s = document.createElement('div'); s.className = 'vns2-dz'; s.innerHTML = '<b>Перетягніть файли сюди</b><small>або натисніть «Додати файл» угорі</small>'; n.replaceWith(s); }
    if (document.body.id === 'page-user-files' && !$('.vns2-fmintro')) { const f = $('#region-main .filemanager')?.closest('form'); if (f) { const d = document.createElement('div'); d.className = 'vns2-fmintro'; d.innerHTML = '<div class="ic">🗂️</div><div><b>Твоє особисте сховище у ВНС</b><span>Файли звідси видно лише тобі. Їх можна швидко прикріпити до будь-якого завдання через «Вибір файлу» → «Особисті файли». Після змін натисни «Зберегти зміни».</span></div>'; f.before(d); } }
    for (const [s, t] of [['.fp-vb-icons', 'Показати плитками'], ['.fp-vb-details', 'Показати списком'], ['.fp-vb-tree', 'Показати деревом папок'], ['.fp-btn-add .btn', 'Додати файл'], ['.fp-btn-mkdir .btn', 'Створити папку'], ['.fp-btn-download .btn', 'Завантажити всі файли архівом']])
      for (const b of $$(s)) if (!b.title) b.title = t;
  }
  const TG_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.9 4.3 18.7 19.4c-.2 1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.3-5 9.2-8.3c.4-.4-.1-.6-.6-.2L6.1 13.1l-4.9-1.5c-1-.3-1-1 .2-1.5L20.6 2.8c.9-.3 1.6.2 1.3 1.5Z"/></svg>';
  function topSupport() {
    const un = $('#usernavigation'); if (!un || $('.vns2-tg')) return;
    const g = document.createElement('div'); g.className = 'vns2-tg'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'ВНС+ у Telegram');
    g.innerHTML = `<button type="button" class="vns2-tgbtn sup" aria-haspopup="dialog" title="ВНС+ ще в розробці — помилки й ідеї пишіть у підтримку">${TG_SVG}<span class="t">Підтримка</span></button><a class="vns2-tgbtn news" href="https://t.me/vnsplus_news" target="_blank" rel="noopener" title="Що нового й що виправлено у ВНС+"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg><span class="t">Що нового</span></a>`;
    const nv = $('.vns2-nav'); if (nv) { g.classList.add('mid'); nv.after(g); } else { const s = $('.vns2-sbtn', un); s ? s.after(g) : un.prepend(g); }
    $('.sup', g).addEventListener('click', e => supPop(e.currentTarget));
    navFit(); let t; const again = () => { clearTimeout(t); t = setTimeout(navFit, 80); };
    window.addEventListener('resize', again); document.fonts?.ready.then(navFit); window.addEventListener('load', again);
    if (hasChrome) chrome.storage.onChanged.addListener(() => setTimeout(navFit, 200));
  }
  /* меню важливіше за підписи: коли тісно, по черзі ховаємо підписи Telegram-кнопок, пошуку та імені */
  function navFit() {
    const nav = $('.vns2-nav'), g = $('.vns2-tg'), h = document.documentElement; if (!nav || !g) return;
    const steps = ['vns2-f1', 'vns2-f2', 'vns2-f3']; h.classList.remove(...steps);
    const last = $$('a', nav).pop(); if (!last) return;
    const tight = () => nav.scrollWidth > nav.clientWidth + 1 || last.getBoundingClientRect().right > g.getBoundingClientRect().left - 6;
    for (const s of steps) { if (!tight()) break; h.classList.add(s); }
  }
  function editBtnToHello() {
    if (document.body.id !== 'page-my-index') return;
    const hello = $('.vns2-hello'); const f = $('#page-header .singlebutton'); if (!hello || !f || hello.contains(f)) return;
    f.classList.add('vns2-editbtn'); hello.append(f);
  }
  function devBanner() {
    editBtnToHello();
    if (document.body.id !== 'page-my-index' || $('.vns2-devbar')) return;
    try { if (localStorage.getItem('vns2:devbar') === '1') return; } catch {}
    const host = $('.vns2-dash') || $('#region-main'); if (!host) return;
    const b = document.createElement('div'); b.className = 'vns2-devbar'; b.setAttribute('role', 'note');
    b.innerHTML = `<span class="ic">🚧</span><span class="tx"><b>ВНС+ ще в розробці.</b> Помітили помилку чи маєте ідею? Напишіть у підтримку — виправимо.</span><a href="https://t.me/vnsplus_support_bot?start=banner" target="_blank" rel="noopener">${TG_SVG}Написати</a><a class="n" href="https://t.me/vnsplus_news" target="_blank" rel="noopener">Що нового</a><button type="button" aria-label="Сховати">×</button>`;
    b.querySelector('button').addEventListener('click', () => { b.remove(); try { localStorage.setItem('vns2:devbar', '1'); } catch {} });
    host.prepend(b);
  }
  function supPop(anchor) {
    let p = $('.vns2-tgpop'); if (p) { p.remove(); return; }
    p = document.createElement('div'); p.className = 'vns2-schedpop vns2-tgpop'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Підтримка ВНС+');
    const v = hasChrome && chrome.runtime?.getManifest ? chrome.runtime.getManifest().version : '';
    p.innerHTML = `<div class="hd"><span class="ic">🚧</span><div><b>ВНС+ ще в розробці</b><small>${v ? 'версія ' + esc(v) + ' · ' : ''}безкоштовний проєкт студента</small></div></div>
      <p>Щось виглядає криво чи не працює? Маєш ідею, що додати? Напиши в підтримку — бот у Telegram. Можна зі скріншотом, так виправимо швидше.</p>
      <a class="btn btn-primary" href="https://t.me/vnsplus_support_bot?start=nav" target="_blank" rel="noopener">${TG_SVG}Написати в підтримку</a>
      <a class="sec" href="https://t.me/vnsplus_news" target="_blank" rel="noopener">📣 Що нового й що виправлено — канал новин</a>`;
    document.body.append(p);
    const r = anchor.getBoundingClientRect();
    p.style.top = (r.bottom + 8) + 'px'; p.style.left = Math.max(8, Math.min(r.left, innerWidth - 310)) + 'px';
    $$('a', p).forEach(a => a.addEventListener('click', () => setTimeout(() => p.remove(), 50)));
    const key = e => { if (e.key === 'Escape') { p.remove(); document.removeEventListener('keydown', key); } };
    document.addEventListener('keydown', key);
    setTimeout(() => document.addEventListener('click', function off(e) { if (!p.contains(e.target) && !anchor.contains(e.target)) { p.remove(); document.removeEventListener('click', off); } }), 0);
  }
  function footerSupport() {
    topSupport(); devBanner();
    const f = $('#page-footer .footer-dark-inner, #page-footer > .container'); if (!f || $('.vns2-tgsup', f)) return;
    const d = document.createElement('div'); d.className = 'vns2-tgsup';
    d.innerHTML = '<a href="https://t.me/vnsplus_support_bot?start=site" target="_blank" rel="noopener">' + TG_SVG + 'Помилка чи ідея щодо ВНС+? Напиши нам у Telegram</a><a href="https://t.me/vnsplus_news" target="_blank" rel="noopener">📣 Новини ВНС+</a>';
    f.append(d);
  }
  function onlineBlock() {
    footerSupport();
    fmLimits();
    tidyNotif();
    for (const f of $$('.block .footer')) {
      for (const n of [...f.childNodes]) if (n.nodeType === 3 && /^[\s.…]*$/.test(n.textContent)) n.remove();
      for (const a of $$('a', f)) a.textContent = a.textContent.replace(/\s*(\.\.\.|…)\s*$/, '');
    }
    for (const i of $$('.block_online_users .info')) {
      if (i.dataset.v2) continue; const m = i.textContent.match(/(\d+)\D+?(\d+)/); if (!m) continue;
      i.dataset.v2 = 1; i.textContent = `${m[1]} онлайн за останні ${m[2]} хв`;
    }
    for (const li of $$('.block_online_users ul.list li')) {
      if (li.querySelector('a')) continue; const m = li.textContent.match(/(\d+)/); if (m) li.remove();
    }
  }

  /* ---------- сторінка завдання: картка «здано / до коли / залишилось / оцінка» ---------- */
  function assignCard() {
    if (document.body.id !== 'page-mod-assign-view' || $('.vns2-quizcard')) return;
    const table = $('.submissionstatustable table, .submissionsummarytable table, .submissionsummarytable'); if (!table) return;
    const row = rx => { const tr = [...table.querySelectorAll('tr')].find(r => rx.test(r.querySelector('th')?.textContent || '')); const td = tr?.querySelector('td'); return td ? { t: td.innerText.trim(), c: td.className } : null; };
    const sub = row(/Статус роботи|Статус відповіді|Submission status/i), gr = row(/Статус оцін|Grading status/i), left = row(/Залишилося|Time remaining/i);
    const dates = $('.activity-dates, [data-region="activity-dates"]'); let due = null;
    if (dates) for (const d of dates.querySelectorAll('div')) if (/Термін|Due/i.test(d.textContent)) due = parseUaDate(d.textContent);
    const grade = (($('.feedback .generaltable, .feedbacktable') || {}).innerText || '').match(/Оцінка\s*([^\n]+)/)?.[1];
    const submitted = /submitted|graded/.test(sub?.c || '') || /Здано|Submitted/i.test(sub?.t || '');
    const graded = /Оцінено|Graded/i.test(gr?.t || '') && !/Не оцін/i.test(gr?.t || '');
    const late = /overdue|latesubmission/.test(left?.c || '') || /простроч|пізніше/i.test(left?.t || '');
    let st, cls;
    if (graded) { st = 'Оцінено'; cls = 'on'; }
    else if (submitted) { st = late ? 'Здано із запізненням' : 'Здано, чекає оцінки'; cls = late ? 'wait' : 'on'; }
    else if (late || (due && due < new Date())) { st = 'Не здано — термін минув'; cls = 'bad'; }
    else { st = 'Ще не здано'; cls = 'wait'; }
    const now = new Date(), fmt = d => fmtDT(d) + (d.getFullYear() !== now.getFullYear() ? ' ' + d.getFullYear() : '');
    let leftHtml = '';
    if (left?.t && left.t !== '-') {
      let lab = submitted ? 'Здано' : 'Залишилось', v = left.t;
      const m1 = v.match(/здано\s+(.+)/i), m2 = v.match(/прострочено на:?\s*(.+)/i);
      if (m1) { lab = 'Здано'; v = m1[1]; } else if (m2) { lab = 'Прострочено на'; v = m2[1]; }
      leftHtml = `<div><small>${lab}</small><b>${esc(v.charAt(0).toUpperCase() + v.slice(1))}</b></div>`;
    }
    const box = document.createElement('section'); box.className = 'vns2-quizcard';
    box.innerHTML = `<div class="st ${cls}"><i></i>${esc(st)}</div><div class="facts">
      ${due ? `<div><small>Термін здачі</small><b>${esc(fmt(due))}</b></div>` : ''}
      ${leftHtml}
      ${grade ? `<div class="gr"><small>Оцінка</small><b>${esc(grade.trim())}</b></div>` : (gr?.t ? `<div><small>Оцінювання</small><b>${esc(gr.t)}</b></div>` : '')}
    </div>`;
    const anchor = $('#region-main .activity-header') || ($('#region-main [role="main"]') || $('#region-main')).firstElementChild;
    anchor?.parentElement?.insertBefore(box, anchor);
    document.body.classList.add('vns2-hascard');
  }


  /* ---------- календар: вигляд «Семестр» (усі події семестру: міні-місяці + список) ---------- */
  const MON_N = ['Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень', 'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'];
  const WD = ['Нд', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  // 1-й семестр: вересень–січень, 2-й: лютий–червень (липень–серпень — уже наступний 1-й)
  const semOf = d => { const m = d.getMonth(), y = d.getFullYear(); if (m >= 6) return { y, n: 1 }; if (m === 0) return { y: y - 1, n: 1 }; return { y: y - 1, n: 2 }; };
  const semMonths = s => s.n === 1 ? [8, 9, 10, 11, 12].map(m => ({ y: s.y + (m > 11 ? 1 : 0), m: m % 12 })) : [1, 2, 3, 4, 5].map(m => ({ y: s.y + 1, m }));
  const semShift = (s, k) => { let { y, n } = s; n += k; while (n > 2) { n -= 2; y++; } while (n < 1) { n += 2; y--; } return { y, n }; };
  const plEv = n => n % 10 === 1 && n % 100 !== 11 ? 'подія' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'події' : 'подій';
  let semState = null, semFilter = '';
  /* ВНС перемальовує меню видів після кожної зміни, тому пункт «Семестр» повертаємо щоразу */
  function semMenu() {
    const root = $('[data-region="view-selector"]'), sel = $('.dropdown-menu', root || document.createElement('i')); if (!sel) return;
    const on = document.body.classList.contains('vns2-semon');
    if (!$('[data-vns2-sem]', sel)) {
      const li = document.createElement('li');
      li.innerHTML = '<a class="dropdown-item" href="#semester" data-vns2-sem>Семестр</a>';
      sel.append(li);
      li.firstChild.addEventListener('click', e => {
        e.preventDefault(); e.stopPropagation();
        [sel, $('.dropdown-toggle', root)].forEach(x => x?.classList.remove('show')); $('.dropdown-toggle', root)?.setAttribute('aria-expanded', 'false');
        if (location.hash !== '#semester') history.replaceState(null, '', location.pathname + location.search + '#semester');
        semOpen();
      });
      // вихід із семестру через звичайні види — відкриваємо вибраний вид
      sel.addEventListener('click', e => {
        const a = e.target.closest('a[data-view]'); if (!a || !document.body.classList.contains('vns2-semon')) return;
        e.preventDefault(); e.stopPropagation();
        const cid = $('select.cal_courses_flt')?.value; location.href = `/calendar/view.php?view=${a.dataset.view}${cid && cid !== '1' ? '&course=' + cid : ''}`;
      }, true);
    }
    if (on) {
      const lb = $('[data-active-item-text]', root); if (lb && lb.textContent.trim() !== 'Семестр') lb.textContent = 'Семестр';
      for (const x of $$('.dropdown-item', sel)) { const m = x.hasAttribute('data-vns2-sem'); if (x.classList.contains('active') !== m) x.classList.toggle('active', m); }
    }
  }
  function semesterView() {
    if (document.body.id !== 'page-calendar-view') return;
    semMenu();
    if (!semesterView.on) {
      semesterView.on = true;
      new MutationObserver(semMenu).observe($('#region-main') || document.body, { childList: true, subtree: true });
      document.addEventListener('change', e => { if (e.target.matches?.('select.cal_courses_flt') && document.body.classList.contains('vns2-semon')) setTimeout(() => semOpen(), 600); }, true);
    }
    if (location.hash === '#semester' && !$('.vns2-sem')) semOpen();
  }
  async function semFetch(months, course) {
    const req = months.map((x, i) => ({ index: i, methodname: 'core_calendar_get_calendar_monthly_view', args: { year: x.y, month: x.m + 1, courseid: course, categoryid: 0, includenavigation: false, mini: true, day: 1 } }));
    const r = await fetch(`/lib/ajax/service.php?sesskey=${encodeURIComponent(sesskey())}&info=core_calendar_get_calendar_monthly_view`, { method: 'POST', body: JSON.stringify(req) }).then(r => r.json());
    const seen = new Set(), ev = [];
    r.forEach(x => { if (x.error) return; x.data.weeks.forEach(w => w.days.forEach(d => d.events.forEach(e => { if (seen.has(e.id)) return; seen.add(e.id); ev.push(e); }))); });
    return ev.sort((a, b) => a.timestart - b.timestart);
  }
  async function semOpen(s) {
    semState = s || semState || semOf(new Date());
    const cal = $('[data-region="calendar"]') || $('.maincalendar'); if (!cal) return;
    document.body.classList.add('vns2-semon');
    semMenu();
    let box = $('.vns2-sem');
    if (!box) { box = document.createElement('section'); box.className = 'vns2-sem'; cal.parentElement.insertBefore(box, cal.nextSibling); }
    const months = semMonths(semState), course = +($('select.cal_courses_flt')?.value || new URLSearchParams(location.search).get('course') || 1);
    const title = `${semState.n}-й семестр ${semState.y}/${String(semState.y + 1).slice(2)}`;
    const range = `${MON_N[months[0].m].toLowerCase()} – ${MON_N[months.at(-1).m].toLowerCase()} ${months.at(-1).y}`;
    box.innerHTML = `<header class="sh"><div><h2>${title}</h2><small>${range}</small></div><div class="nav"><button type="button" data-k="-1" aria-label="Попередній семестр">‹</button><button type="button" data-k="0">Поточний</button><button type="button" data-k="1" aria-label="Наступний семестр">›</button></div></header><p class="vns2-empty">Збираємо події семестру…</p>`;
    box.querySelector('.nav').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = +b.dataset.k; semOpen(k ? semShift(semState, k) : semOf(new Date())); });
    let ev; try { ev = await semFetch(months, course); } catch { box.querySelector('.vns2-empty').textContent = 'Не вдалося завантажити події. Оновіть сторінку.'; return; }
    const key = e => catOf(e.modulename, e.name) || 'other';
    const draw = () => {
      const list = ev.filter(e => !semFilter || key(e) === semFilter);
      const cnt = {}; ev.forEach(e => { const k = key(e); if (k !== 'other') cnt[k] = (cnt[k] || 0) + 1; });
      const byDay = {}; list.forEach(e => { const d = new Date(e.timestart * 1000); const k = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; (byDay[k] = byDay[k] || []).push(e); });
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const mini = months.map(({ y, m }) => {
        const first = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate(), lead = (first.getDay() + 6) % 7;
        let cells = '<span class="e"></span>'.repeat(lead);
        for (let d = 1; d <= days; d++) {
          const dt = new Date(y, m, d), es = byDay[`${y}-${m}-${d}`] || [], isT = +dt === +today;
          const dots = es.slice(0, 3).map(e => `<i class="k-${key(e)}"></i>`).join('');
          const ts = Math.floor(dt / 1000);
          cells += es.length ? `<a href="/calendar/view.php?view=day&time=${ts}${course !== 1 ? '&course=' + course : ''}" class="d has${isT ? ' t' : ''}${dt < today ? ' past' : ''}" title="${es.length} ${plEv(es.length)}"><b>${d}</b><span>${dots}</span></a>` : `<span class="d${isT ? ' t' : ''}"><b>${d}</b></span>`;
        }
        const n = list.filter(e => { const d = new Date(e.timestart * 1000); return d.getFullYear() === y && d.getMonth() === m; }).length;
        return `<div class="mm"><div class="mh"><b>${MON_N[m]}</b>${n ? `<span>${n}</span>` : ''}</div><div class="wd">${['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'].map(w => `<span>${w}</span>`).join('')}</div><div class="g">${cells}</div></div>`;
      }).join('');
      let rows = '', lastM = -1;
      for (const e of list) {
        const d = new Date(e.timestart * 1000), k = key(e);
        if (d.getMonth() !== lastM) { lastM = d.getMonth(); rows += `<h3>${MON_N[lastM]} ${d.getFullYear()}</h3>`; }
        const past = d < today;
        rows += `<a class="r${past ? ' past' : ''}" href="${esc(e.url || '#')}"><span class="dt"><b>${d.getDate()}</b><small>${WD[d.getDay()]}</small></span><span class="ic">${ICON[e.modulename] || '📌'}</span><span class="tx"><b>${esc(e.name)}</b><small>${esc(e.course?.fullname || 'Особиста подія')} · ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}</small></span>${k !== 'other' ? `<span class="vns2-tag k-${k}">${tagName(k, e.name)}</span>` : ''}</a>`;
      }
      box.innerHTML = `<header class="sh"><div><h2>${title}</h2><small>${range} · ${ev.length} ${plEv(ev.length)}</small></div><div class="nav"><button type="button" data-k="-1" aria-label="Попередній семестр">‹</button><button type="button" data-k="0">Поточний</button><button type="button" data-k="1" aria-label="Наступний семестр">›</button></div></header>
        <div class="vns2-chips" role="group" aria-label="Показати лише">${chipsHtml(cnt, semFilter)}</div>
        <div class="months">${mini}</div>
        <div class="list">${rows || '<p class="vns2-empty">У цьому семестрі подій немає.</p>'}</div>`;
      box.querySelector('.nav').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = +b.dataset.k; semOpen(k ? semShift(semState, k) : semOf(new Date())); });
      box.querySelector('.vns2-chips').addEventListener('click', e => { const b = e.target.closest('.vns2-chip'); if (!b) return; semFilter = semFilter === b.dataset.c ? '' : b.dataset.c; draw(); });
    };
    draw();
  }

  /* ---------- календар місяця: клітинки однакової висоти, а прихованим подіям — значок «+N» ---------- */
  function dayUrl(td) {
    const a = td.querySelector('a.day'); const ts = a?.dataset.timestamp || td.dataset.dayTimestamp;
    if (!ts) return a?.href || '#';
    const cid = a?.dataset.courseid; return `/calendar/view.php?view=day&time=${ts}${cid && cid !== '1' ? '&course=' + cid : ''}`;
  }
  function calMore() {
    const run = () => {
      for (const td of $$('.calendarmonth td[data-region="day"]')) {
        const box = td.querySelector(':scope > div.d-md-block') || td.querySelector(':scope > div');
        const off = $$('.calendar_filters a[data-eventtype-hidden="true"]').map(a => 'eventtype' + a.dataset.eventtype.charAt(0).toUpperCase() + a.dataset.eventtype.slice(1));
        const items = $$('li[data-region="event-item"]', box || td).filter(li => !off.some(k => k in li.dataset));
        const total = items.length;
        let shown = 0;
        if (box) { const lim = box.getBoundingClientRect().bottom + 1; for (const li of items) { const r = li.getBoundingClientRect(); const ok = r.height > 0 && r.bottom <= lim; li.classList.toggle('vns2-cut', r.height > 0 && !ok); if (ok) shown++; } }
        const hidden = total - shown;
        let b = td.querySelector('.vns2-more');
        if (hidden > 0) {
          if (!b) { b = document.createElement('a'); b.className = 'vns2-more'; td.append(b); }
          const h = dayUrl(td), tx = '+' + hidden;
          if (b.getAttribute('href') !== h) b.href = h;
          if (b.textContent !== tx) { b.textContent = tx; b.title = `Ще ${hidden} — відкрити день`; }
        } else if (b) b.remove();
      }
    };
    if (!$('.calendarmonth')) return;
    run();
    /* клік по дню відкриває всі події цього дня (а не форму «Створити подію» — для неї є окрема кнопка) */
    document.addEventListener('click', e => {
      const td = e.target.closest?.('.calendarmonth td[data-region="day"]');
      if (!td || e.target.closest('a[data-action="view-event"], .vns2-more, button')) return;
      e.preventDefault(); e.stopImmediatePropagation(); location.href = dayUrl(td);
    }, true);
    let t; const later = () => { clearTimeout(t); t = setTimeout(run, 250); };
    const mc = $('.maincalendar') || document.body;
    new MutationObserver(ms => { if (ms.some(x => x.type === 'childList' && !x.target.closest?.('.vns2-more') && ![...x.addedNodes, ...x.removedNodes].every(n => n.classList?.contains('vns2-more')))) later(); }).observe(mc, { childList: true, subtree: true });
    addEventListener('resize', later);
    document.addEventListener('click', e => { if (e.target.closest?.('.calendar_filters a')) setTimeout(run, 150); });
  }

  /* ---------- темна тема: світлі фони, вшиті в CSS окремих модулів Moodle ---------- */
  function darkFix() {
    const run = () => {
      if (root.dataset.vnsTheme !== 'dark' || !P.on) { for (const e of $$('[data-vns2c]')) { const o = e.dataset.vns2c; o === '-' ? e.style.removeProperty('color') : e.style.setProperty('color', o); delete e.dataset.vns2c; } return; }
      const scope = $('#page') || document.body;
      for (const e of scope.querySelectorAll('div, section, td, th, li, table, span[style], span.btn, font, mark, p, fieldset, form, label, dl, dd, dt')) {
        if (e.classList.contains('vns2-df') || e.closest('.vns2-nav, .vns2-pal, .vns2-dash, .vns2-csearch, .vns2-inst, .vns2-course') || e.offsetHeight < 12) continue;
        const m = getComputedStyle(e).backgroundColor.match(/rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?/);
        if (m && (m[4] === undefined || +m[4] > .6) && +m[1] + +m[2] + +m[3] > 690) e.classList.add('vns2-df');
      }
      /* текст, який погано видно на темному тлі (вшиті кольори Moodle і викладачів) — світліший відтінок того самого кольору */
      const lum = rgb => { const v = rgb.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
      const bgL = el => { for (; el; el = el.parentElement) { const m = getComputedStyle(el).backgroundColor.match(/[\d.]+/g); if (m && (m[3] === undefined || +m[3] > .5)) return lum(m.slice(0, 3).map(Number)); } return 0; };
      let n = 0;
      for (const e of scope.querySelectorAll('*')) {
        if (++n > 6000) break;
        if (e.dataset.vns2c || !e.firstChild || e.closest('.vns2-nav, .vns2-pal, .vns2-dash, .vns2-inst, .vns2-course, .vns2-csearch, svg, .accesshide, .sr-only, .visually-hidden')) continue;
        if (![...e.childNodes].some(t => t.nodeType === 3 && t.textContent.trim())) continue;
        const m = getComputedStyle(e).color.match(/[\d.]+/g); if (!m) continue;
        const rgb = m.slice(0, 3).map(Number), fl = lum(rgb), bl = bgL(e);
        if ((Math.max(fl, bl) + .05) / (Math.min(fl, bl) + .05) >= 3.2 || bl > .4) continue;
        let [r, g, b] = rgb.map(x => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
        let h = 0, s = 0;
        if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = Math.round(h * 60 + 360) % 360; }
        e.dataset.vns2c = e.style.getPropertyValue('color') || '-';
        e.style.setProperty('color', s < .15 ? 'var(--v-ink2)' : `hsl(${h} ${Math.round(Math.min(s, .85) * 100)}% 72%)`, 'important');
      }
    };
    run();
    let t; new MutationObserver(() => { clearTimeout(t); t = setTimeout(run, 400); }).observe(document.body, { childList: true, subtree: true });
    matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => setTimeout(run, 50));
    if (hasChrome) chrome.storage.onChanged.addListener(() => setTimeout(run, 150));
  }

  /* ---------- блок інститутів: замість широкої таблиці з прокруткою — сітка плиток ---------- */
  function institutes() {
    if (document.body.id !== 'page-my-index') return;
    for (const tbl of $$('.block_html table')) {
      if (tbl.dataset.vns2) continue;
      const items = $$('td', tbl).map(td => {
        const a = td.querySelector('a[href]'), img = td.querySelector('img');
        const name = (td.innerText || '').replace(/\s+/g, ' ').trim();
        return a && name ? { href: a.href, src: img?.src || '', name } : null;
      }).filter(Boolean);
      if (items.length < 3) continue;
      tbl.dataset.vns2 = '1';
      const g = document.createElement('div'); g.className = 'vns2-inst';
      g.innerHTML = items.map(i => `<a href="${esc(i.href)}">${i.src ? `<img src="${esc(i.src)}" alt="" loading="lazy">` : '<span class="ph"></span>'}<span>${esc(i.name)}</span></a>`).join('');
      tbl.after(g); tbl.hidden = true;
      const wrap = tbl.closest('.no-overflow'); if (wrap) wrap.classList.add('vns2-noscroll');
    }
  }

  /* ---------- верхня навігація ---------- */
  function nav() {
    const bar = $('nav.navbar.fixed-top .container-fluid'), brand = bar?.querySelector('.navbar-brand');
    if (!bar || !brand || bar.querySelector('.vns2-nav') || !loggedIn()) return;
    const links = [['/my/', 'Головна', /^\/my\/(index\.php)?$/], ['/my/courses.php', 'Мої курси', /^\/my\/courses\.php|^\/course\/view\.php|^\/mod\//],
      ['/calendar/view.php?view=month', 'Календар', /^\/calendar\//], ['/grade/report/overview/index.php', 'Оцінки', /^\/grade\//],
      ['/message/index.php', 'Повідомлення', /^\/message\//], ['/user/files.php', 'Мої файли', /^\/user\/files/], ['/course/index.php', 'Каталог', /^\/course\/(index|search)\.php/]];
    const n = document.createElement('nav'); n.className = 'vns2-nav'; n.setAttribute('aria-label', 'Розділи ВНС');
    n.innerHTML = links.map(([h, t, rx]) => `<a href="${h}"${rx.test(location.pathname) ? ' class="on" aria-current="page"' : ''}>${t}</a>`).join('');
    const s = document.createElement('a'); s.href = '#'; s.textContent = 'Розклад'; s.className = 'vns2-sched'; s.setAttribute('aria-haspopup', 'dialog');
    s.addEventListener('click', e => { e.preventDefault(); schedPop(s); }); n.append(s);
    brand.after(n);
  }

  /* ---------- сторінка курсу: обкладинка, кольори типів, фільтр і пошук ---------- */
  function coursePage() {
    const m = /^page-course-view-/.test(document.body.id) && document.body.className.match(/\bcourse-(\d+)\b/);
    if (!m) return;
    document.body.classList.add('vns2-coursepage');
    document.body.style.setProperty('--vc', colorFor(m[1]));
    /* декоративні лінії з підкреслень у написах викладача */
    for (const el of $$('li.modtype_label p, li.modtype_label div, li.modtype_label span, li.modtype_label hr')) {
      if (el.tagName === 'HR' || (/^[\s_\-—–=.]{8,}$/.test(el.textContent) && !el.querySelector('img'))) el.classList.add('vns2-rule');
    }
    if (!P.on || document.body.classList.contains('editing')) return;
    const content = $('.course-content'), acts = $$('li.activity', content || document);
    if (!content || !acts.length || $('.vns2-csearch')) return;
    const items = acts.map(li => {
      const mod = (li.className.match(/modtype_(\w+)/) || [])[1] || '';
      const nameEl = li.querySelector('.instancename'), name = (nameEl?.childNodes[0]?.textContent || li.querySelector('.activityname')?.textContent || '').trim();
      const k = catOf(mod, name);
      if (k) {
        li.classList.add('vns2-c-' + k);
        const t = li.querySelector('.activityname'); if (t && !t.querySelector('.vns2-tag')) t.insertAdjacentHTML('beforeend', `<span class="vns2-tag k-${k}">${tagName(k, name)}</span>`);
        /* стан за датами під елементом: «закрито» / «до …» */
        const dd = li.querySelector('.activity-dates, [data-region="activity-dates"]');
        if (dd && t && !t.querySelector('.vns2-state')) {
          let cl = null; for (const d of dd.querySelectorAll('div')) if (/Завершення|Закрито|Термін|Closes|Due/i.test(d.textContent)) cl = parseUaDate(d.textContent);
          if (cl) { const past = cl < new Date(); t.insertAdjacentHTML('beforeend', `<span class="vns2-state ${past ? 'off' : 'on'}">${past ? 'закрито' : 'до ' + fmtDT(cl)}</span>`); li.classList.toggle('vns2-closed', past); }
        }
      }
      return { li, k, text: norm(li.querySelector('.activityname, .instancename, .activity-altcontent')?.textContent || li.textContent) };
    });
    const counts = {}; items.forEach(it => { if (it.k) counts[it.k] = (counts[it.k] || 0) + 1; });
    if (acts.length < 4 && Object.keys(counts).length < 2) return;
    const box = document.createElement('div'); box.className = 'vns2-csearch';
    box.innerHTML = `<div class="vns2-crow"><input type="search" class="form-control" placeholder="Знайти в цьому курсі: лекцію, завдання, тест…" aria-label="Пошук у курсі"><span class="info" aria-live="polite"></span></div>
      <div class="vns2-chips" role="group" aria-label="Показати лише">${chipsHtml(counts, '')}</div>`;
    content.before(box);
    const inp = $('input', box), info = $('.info', box), secs = $$('li.section.course-section', content);
    let sel = '';
    const run = () => {
      const q = norm(inp.value); let n = 0;
      for (const it of items) {
        const ok = (!q || it.text.includes(q)) && (!sel || it.k === sel);
        it.li.classList.toggle('vns2-hide', !ok); if (ok && (q || sel)) n++;
      }
      for (const s of secs) {
        const any = !(q || sel) || $$('li.activity', s).some(li => !li.classList.contains('vns2-hide'));
        s.classList.toggle('vns2-hide', !any);
        if ((q || sel) && any) $$('.collapse', s).forEach(c => c.classList.add('show'));
      }
      info.textContent = q || sel ? (n ? `показано: ${n}` : 'нічого не знайдено') : '';
    };
    inp.addEventListener('input', run);
    box.querySelector('.vns2-chips').addEventListener('click', e => {
      const b = e.target.closest('.vns2-chip'); if (!b) return;
      sel = sel === b.dataset.c ? '' : b.dataset.c;
      box.querySelector('.vns2-chips').innerHTML = chipsHtml(counts, sel); run();
    });
  }

  /* ---------- головна (/my/) ---------- */
  async function dash() {
    if (document.body.id !== 'page-my-index' || document.body.classList.contains('editing')) return;
    const main = $('#region-main'); if (!main || $('.vns2-dash', main)) return;
    const box = document.createElement('section'); box.className = 'vns2-dash'; box.setAttribute('aria-label', 'Огляд');
    const full = ($('#usernavigation .usertext')?.textContent || '').trim(), name = full.split(/\s+/).slice(-1)[0] || '';
    const now = new Date(), hr = now.getHours(), greet = hr < 5 ? 'Доброї ночі' : hr < 12 ? 'Доброго ранку' : hr < 18 ? 'Доброго дня' : 'Доброго вечора';
    box.innerHTML = `<div class="vns2-hello"><div><h2>${greet}${name ? ', ' + esc(name) : ''}</h2><p>${DOW[now.getDay()]}, ${now.getDate()} ${MONF[now.getMonth()]}</p></div></div>
      <div class="vns2-grid"><div class="vns2-card vns2-next" id="vns2Next"><span class="lbl">Найважливіше зараз</span><p class="vns2-empty">Завантажуємо…</p></div>
      <div class="vns2-card"><h3>⏰ Дедлайни <a class="more" href="/calendar/view.php?view=month">Усі в календарі</a></h3><div id="vns2Ev"><p class="vns2-empty">Завантажуємо…</p></div></div></div>
      <div class="vns2-quick"><a href="/grade/report/overview/index.php">⭐ Мої оцінки</a><a href="/calendar/view.php?view=month">📅 Календар місяця</a><a href="#" data-vns2-sched>🕘 Розклад занять</a><a href="/message/index.php">💬 Повідомлення</a><a href="/user/files.php">🗂️ Особисті файли</a>${P.search ? '<a href="#" data-vns2-search>🔎 Пошук по всіх курсах</a>' : ''}</div>
      <div class="vns2-tools"><div class="vns2-sec-title">Мої курси</div><div class="vns2-seg" role="group" aria-label="Які курси показати"><button type="button" data-f="all" class="on">Усі</button><button type="button" data-f="now">Поточні</button><button type="button" data-f="past">Минулі</button></div></div>
      <div class="vns2-courses" id="vns2Courses"><p class="vns2-empty">Завантажуємо…</p></div>`;
    main.prepend(box);
    const sl = $('[data-vns2-sched]', box); if (sl) sl.addEventListener('click', e => { e.preventDefault(); schedPop(sl); });
    $('[data-vns2-search]', box)?.addEventListener('click', e => { e.preventDefault(); openPalette(); });
    const evBox = $('#vns2Ev', box), nextBox = $('#vns2Next', box), cBox = $('#vns2Courses', box);

    try {
      const ev = await upcoming();
      const late = ev.filter(e => e.at < now), soon = ev.filter(e => e.at >= now), list = [...late, ...soon].slice(0, 6);
      evBox.innerHTML = list.map(e => {
        const h = (e.at - now) / 36e5;
        const pill = e.at < now ? '<span class="vns2-pill bad">прострочено</span>' : `<span class="vns2-pill${h < 48 ? ' warn' : ''}">${rel(e.at)}</span>`;
        return `<a class="vns2-ev" href="${esc(e.url)}"><span class="d"><b>${e.at.getDate()}</b><small>${MON[e.at.getMonth()]}</small></span><span class="x"><b>${esc(e.name)}</b><small>${esc(e.course)} · ${pad(e.at.getHours())}:${pad(e.at.getMinutes())}</small></span>${pill}</a>`;
      }).join('') || '<p class="vns2-empty">Найближчим часом нічого здавати не треба 🎉</p>';
      const n = late[0] || soon[0];
      nextBox.innerHTML = n ? `<span class="lbl">${late[0] ? 'Прострочено, варто надолужити' : 'Найважливіше зараз'}</span><a class="t" href="${esc(n.url)}">${esc(n.name)}</a>
        <div class="meta">${esc(n.course)}</div><div class="meta">Термін: ${fmtDT(n.at)} · ${rel(n.at)}</div>
        <a class="btn btn-primary" href="${esc(n.url)}">${esc(n.action || 'Відкрити')}</a>`
        : `<span class="lbl">Найважливіше зараз</span><span class="t">Усе здано вчасно</span><div class="meta">Нових дедлайнів немає. Можна переглянути матеріали курсів.</div>`;
    } catch (e) { evBox.innerHTML = '<p class="vns2-empty">Не вдалося завантажити дедлайни. Оновіть сторінку.</p>'; nextBox.innerHTML = '<span class="lbl">Найважливіше зараз</span><p class="vns2-empty">Дані тимчасово недоступні.</p>'; }

    let cs = [];
    const draw = f => {
      const l = cs.filter(c => f === 'all' ? true : f === 'past' ? c.past : !c.past && !c.hidden).sort((a, b) => (b.last - a.last) || a.name.localeCompare(b.name));
      cBox.innerHTML = l.map(c => `<a class="vns2-course${c.past ? ' past' : ''}" href="${esc(c.url)}"><span class="cv" style="--vc:${colorFor(c.id)}"><span>${esc(c.cat || '')}</span></span>
        <span class="bd"><b>${esc(c.name)}</b><small>${esc(c.short || '')}</small>${c.progress != null ? `<small>Пройдено ${c.progress}%</small><span class="vns2-bar"><i style="width:${c.progress}%"></i></span>` : ''}</span></a>`).join('')
        || `<p class="vns2-empty">${f === 'past' ? 'Минулих курсів немає.' : 'Курсів немає.'}</p>`;
    };
    $$('.vns2-seg button', box).forEach(b => b.addEventListener('click', () => { $$('.vns2-seg button', box).forEach(x => x.classList.toggle('on', x === b)); draw(b.dataset.f); try { localStorage.setItem('vns2:cf', b.dataset.f); } catch (e) {} }));
    let f0 = 'all'; try { f0 = localStorage.getItem('vns2:cf') || 'all'; } catch (e) {}
    $$('.vns2-seg button', box).forEach(x => x.classList.toggle('on', x.dataset.f === f0));
    try { cs = await getCourses(); draw(f0); } catch (e) { cBox.innerHTML = '<p class="vns2-empty">Не вдалося завантажити курси.</p>'; }
  }

  async function upcoming() {
    const d = await ajax('core_calendar_get_action_events_by_timesort', { limitnum: 25, timesortfrom: Math.floor(Date.now() / 1000) - 30 * 86400, limittononsuspendedevents: true });
    return (d.events || []).filter(e => e.action?.actionable !== false).map(e => ({ at: new Date(e.timesort * 1000), name: e.activityname || e.name, course: e.course?.fullnamedisplay || e.course?.fullname || '', url: e.action?.url || e.url, action: e.action?.name, mod: e.modulename }));
  }

  /* лічильник дедлайнів на значку розширення (рахується лише у вашому браузері) */
  async function deadlinesBadge() {
    if (!hasChrome || !chrome.runtime?.id) return;
    try {
      let ev = cache.get('ev', 10 * 60e3);
      if (!ev) { ev = (await upcoming()).map(e => ({ at: +e.at })); cache.set('ev', ev); }
      const now = Date.now(), late = ev.filter(e => e.at < now).length, week = ev.filter(e => e.at >= now && e.at - now < 7 * 864e5).length;
      chrome.runtime.sendMessage({ type: 'badge', late, week }, () => void chrome.runtime.lastError);
    } catch (e) {}
  }

  /* ---------- пошук по всіх курсах (Ctrl+K) ---------- */
  let pal = null, index = null, indexing = null, coursesList = [];
  function palette() {
    const un = $('#usernavigation'); if (!un || $('.vns2-sbtn')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'vns2-sbtn'; b.setAttribute('aria-label', 'Пошук по всіх курсах');
    b.innerHTML = `<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="9" r="6"/><path d="m14 14 4 4"/></svg><span class="t">Пошук</span><kbd>${/Mac/.test(navigator.platform) ? '⌘' : 'Ctrl'} K</kbd>`;
    b.addEventListener('click', openPalette);
    un.prepend(b);
    document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.altKey && e.code === 'KeyK') { e.preventDefault(); openPalette(); } });
  }
  const ICON = { assign: '📝', quiz: '✅', forum: '💬', resource: '📄', folder: '📁', url: '🔗', page: '📃', glossary: '📖', choice: '🗳️', feedback: '📋', wiki: '🧩', lesson: '📘', workshop: '👥', bigbluebuttonbn: '🎥', h5pactivity: '🧪', scorm: '📦', book: '📚', data: '🗃️' };

  async function buildIndex() {
    const cached = cache.get('index2', 6 * 3600e3); if (cached) return cached;
    const cs = await getCourses(), out = [];
    await Promise.all(cs.map(async c => {
      try {
        const html = await (await fetch(`/course/view.php?id=${c.id}`, { credentials: 'same-origin' })).text();
        const doc = new DOMParser().parseFromString(html, 'text/html');
        for (const sec of doc.querySelectorAll('li.section.course-section')) {
          const sname = (sec.querySelector('.sectionname')?.textContent || '').trim();
          for (const li of sec.querySelectorAll('li.activity')) {
            const mod = (li.className.match(/modtype_(\w+)/) || [])[1] || '';
            const a = li.querySelector('.activityname a, a.aalink');
            if (!a || mod === 'label') continue;
            const t = (a.querySelector('.instancename')?.childNodes[0]?.textContent || a.textContent).trim();
            if (t) out.push({ t, u: a.getAttribute('href'), m: mod, c: c.name, s: sname });
          }
        }
      } catch (e) {}
    }));
    cache.set('index2', out); return out;
  }

  function openPalette() {
    if (!pal) {
      pal = document.createElement('div'); pal.className = 'vns2-pal'; pal.hidden = true;
      pal.innerHTML = `<div class="box" role="dialog" aria-modal="true" aria-label="Пошук по ВНС"><input type="search" placeholder="Назва лекції, завдання, тесту або курсу…" aria-label="Що шукаємо" autocomplete="off"><div class="vns2-chips pc" role="group" aria-label="Тип"></div><div class="res" role="listbox"></div>
        <div class="foot"><span>↑ ↓ вибрати</span><span>Enter відкрити</span><span>Esc закрити</span><a href="#" data-r style="margin-left:auto">Оновити список</a></div></div>`;
      document.body.append(pal);
      const inp = $('input', pal), res = $('.res', pal);
      let sel = 0, pcat = '';
      const chips = $('.vns2-chips', pal);
      chips.addEventListener('click', e => { const b = e.target.closest('.vns2-chip'); if (!b) return; pcat = pcat === b.dataset.c ? '' : b.dataset.c; show(); inp.focus(); });
      const mark = () => { const l = $$('a', res); l.forEach((a, i) => a.classList.toggle('sel', i === sel)); l[sel]?.scrollIntoView({ block: 'nearest' }); };
      const show = () => {
        const words = norm(inp.value).split(' ').filter(Boolean);
        const cs = coursesList;
        if (index) { const cnt = {}; index.forEach(x => { const k = catOf(x.m, x.t); if (k) cnt[k] = (cnt[k] || 0) + 1; }); chips.innerHTML = chipsHtml(cnt, pcat); } else chips.innerHTML = '';
        const cm = pcat ? [] : words.length ? cs.filter(c => words.every(w => norm(c.name + ' ' + c.short).includes(w))).slice(0, 5) : cs.slice(0, 8);
        let html = cm.length ? `<div class="h">Курси</div>` + cm.map(c => `<a href="${esc(c.url)}" role="option"><span class="ic">📚</span><span><b>${esc(c.name)}</b><small>${esc(c.short || '')}</small></span></a>`).join('') : '';
        if (words.length || pcat) {
          html += `<div class="h">${pcat ? CATS[pcat] + ' з усіх курсів' : 'Матеріали й завдання'}</div>`;
          if (!index) html += `<p class="vns2-empty" style="padding:.3rem .8rem">Збираємо список із ваших курсів. Це потрібно лише раз і триває кілька секунд…</p>`;
          else {
            const hits = index.filter(x => (!pcat || catOf(x.m, x.t) === pcat) && words.every(w => norm(x.t + ' ' + x.c + ' ' + x.s).includes(w))).slice(0, pcat ? 80 : 30);
            html += hits.map(x => { const k = catOf(x.m, x.t); return `<a href="${esc(x.u)}" role="option"><span class="ic">${ICON[x.m] || '📄'}</span><span class="tx"><b>${esc(x.t)}</b><small>${esc(x.c)}${x.s ? ' · ' + esc(x.s) : ''}</small></span>${k ? `<span class="vns2-tag k-${k}">${tagName(k, x.t)}</span>` : ''}</a>`; }).join('')
              || '<p class="vns2-empty" style="padding:.3rem .8rem">Нічого не знайдено. Спробуйте інше слово.</p>';
          }
        } else if (!cm.length) html = '<p class="vns2-empty" style="padding:.8rem">Почніть вводити назву.</p>';
        res.innerHTML = html; sel = 0; mark();
      };
      inp.addEventListener('input', show);
      inp.addEventListener('keydown', e => {
        const l = $$('a', res);
        if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(l.length - 1, sel + 1); mark(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); mark(); }
        else if (e.key === 'Enter' && l[sel]) { e.preventDefault(); location.href = l[sel].href; }
      });
      const close = () => { pal.hidden = true; };
      pal.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
      pal.addEventListener('click', e => { if (e.target === pal) close(); });
      const loadAll = () => {
        getCourses().then(c => { coursesList = c; show(); }).catch(() => {});
        if (!index && !indexing) indexing = buildIndex().then(i => { index = i; indexing = null; show(); }).catch(() => { indexing = null; });
      };
      $('[data-r]', pal).addEventListener('click', e => { e.preventDefault(); ['index2', 'courses', 'ev'].forEach(k => localStorage.removeItem('vns2:' + k)); index = null; coursesP = null; loadAll(); show(); });
      pal.__load = loadAll; pal.__show = show; pal.__reset = () => { pcat = ''; };
    }
    pal.hidden = false; const inp = $('input', pal); inp.value = ''; pal.__reset?.(); pal.__load(); pal.__show(); setTimeout(() => inp.focus(), 0);
  }
})();
