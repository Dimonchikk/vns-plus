const DEF = { on: true, theme: 'light', size: 0, dash: true, search: true, group: '' };
const $ = s => document.querySelector(s);
chrome.storage.sync.get(DEF, p => {
  if (p.theme !== 'dark') p.theme = 'light';
  const draw = () => {
    $('#on').checked = p.on; $('#dash').checked = p.dash; $('#search').checked = p.search;
    $('#opts').classList.toggle('off', !p.on);
    document.documentElement.dataset.pt = p.theme;
    document.querySelectorAll('[data-theme]').forEach(b => { b.classList.toggle('on', b.dataset.theme === p.theme); b.setAttribute('aria-checked', b.dataset.theme === p.theme); });
    document.querySelectorAll('[data-size]').forEach(b => { b.classList.toggle('on', +b.dataset.size === +p.size); b.setAttribute('aria-checked', +b.dataset.size === +p.size); });
  };
  const save = () => { chrome.storage.sync.set(p); draw(); };
  ['on', 'dash', 'search'].forEach(k => $('#' + k).addEventListener('change', e => { p[k] = e.target.checked; save(); }));
  document.querySelectorAll('[data-theme]').forEach(b => b.addEventListener('click', () => { p.theme = b.dataset.theme; save(); }));
  document.querySelectorAll('[data-size]').forEach(b => b.addEventListener('click', () => { p.size = +b.dataset.size; save(); }));
  $('#group').value = p.group || '';
  let gt; $('#group').addEventListener('input', e => { clearTimeout(gt); gt = setTimeout(() => { p.group = e.target.value.trim(); chrome.storage.sync.set({ group: p.group }); }, 400); });
  draw();
});
