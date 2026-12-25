const DEF = { on: true, theme: 'light', size: 0, dash: true, search: true, group: '' };
const $ = s => document.querySelector(s);
$('#ver').textContent = 'v' + chrome.runtime.getManifest().version;
chrome.storage.sync.get(DEF, p => {
  if (p.theme !== 'dark') p.theme = 'light';
  const draw = () => {
    $('#on').checked = p.on; $('#dash').checked = p.dash; $('#search').checked = p.search;
    $('#opts').classList.toggle('off', !p.on);
    $('#onhint').textContent = p.on ? 'Увімкнено на vns.lpnu.ua' : 'Вимкнено — ВНС виглядає як звичайно';
    document.documentElement.dataset.pt = p.theme;
    document.querySelectorAll('[data-theme]').forEach(b => { b.classList.toggle('on', b.dataset.theme === p.theme); b.setAttribute('aria-checked', b.dataset.theme === p.theme); });
    document.querySelectorAll('[data-size]').forEach(b => { b.classList.toggle('on', +b.dataset.size === +p.size); b.setAttribute('aria-checked', +b.dataset.size === +p.size); });
  };
  const save = () => { chrome.storage.sync.set(p); draw(); };
  ['on', 'dash', 'search'].forEach(k => $('#' + k).addEventListener('change', e => { p[k] = e.target.checked; save(); }));
  document.querySelectorAll('[data-theme]').forEach(b => b.addEventListener('click', () => { p.theme = b.dataset.theme; save(); }));
  document.querySelectorAll('[data-size]').forEach(b => b.addEventListener('click', () => { p.size = +b.dataset.size; save(); }));
  draw();
});
