// ВНС+: лише показує на значку кількість дедлайнів. Дані надходять зі сторінки ВНС, яку ви відкрили.
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (m?.type === 'badge') {
    const n = (m.late || 0) + (m.week || 0);
    chrome.action.setBadgeText({ text: n ? String(n) : '' });
    chrome.action.setBadgeBackgroundColor({ color: m.late ? '#C83A2E' : '#2346C7' });
    chrome.action.setTitle({ title: n ? `ВНС+: ${m.late ? `прострочено ${m.late}, ` : ''}на цьому тижні ${m.week}` : 'ВНС+' });
  }
  reply?.({ ok: true });
});
