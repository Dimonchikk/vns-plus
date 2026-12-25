import json, time, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from fixtures import MY, course, LOGIN
from playwright.sync_api import sync_playwright
EXT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'dist'))
now = int(time.time())
COURSES = [{'id': 10518, 'fullname': 'Будівельні конструкції [04473]', 'fullnamedisplay': 'Будівельні конструкції [04473]', 'shortname': 'БК', 'coursecategory': '3 курс', 'viewurl': 'https://vns.lpnu.ua/course/view.php?id=10518', 'hasprogress': True, 'progress': 40, 'enddate': now + 1e7, 'timeaccess': now},
           {'id': 6858, 'fullname': 'Теплогазопостачання і вентиляція', 'shortname': 'ТГВ', 'coursecategory': '2 курс', 'viewurl': 'https://vns.lpnu.ua/course/view.php?id=6858', 'hasprogress': False, 'progress': None, 'enddate': now - 1e6, 'timeaccess': now - 9e5}]
EVENTS = [{'timesort': now - 4 * 86400, 'name': 'Строк x', 'activityname': 'Енергоефективні технології: Презентація', 'course': {'fullnamedisplay': 'Виробнича база'}, 'url': 'https://vns.lpnu.ua/mod/assign/view.php?id=1', 'action': {'name': 'Здати роботу', 'url': 'https://vns.lpnu.ua/mod/assign/view.php?id=1', 'actionable': True}, 'modulename': 'assign'},
          {'timesort': now + 30 * 3600, 'activityname': 'Практична робота 1', 'course': {'fullnamedisplay': 'Будівельні конструкції [04473]'}, 'url': 'https://vns.lpnu.ua/mod/assign/view.php?id=12', 'action': {'name': 'Здати роботу', 'url': 'https://vns.lpnu.ua/mod/assign/view.php?id=12', 'actionable': True}, 'modulename': 'assign'},
          {'timesort': now + 35 * 86400, 'activityname': 'Іспит', 'course': {'fullnamedisplay': 'Планування міст'}, 'url': 'https://vns.lpnu.ua/mod/quiz/view.php?id=5', 'action': {'name': 'Почати тестування', 'url': 'https://vns.lpnu.ua/mod/quiz/view.php?id=5', 'actionable': True}, 'modulename': 'quiz'}]
calls = []
def handle(route):
    u = route.request.url
    if u.endswith('/theme/bs.css'): return route.fulfill(status=200, content_type='text/css', body=open('/tmp/package/dist/css/bootstrap.min.css').read())
    if '/lib/ajax/service.php' in u:
        calls.append(u)
        assert 'sesskey=TESTKEY' in u
        body = json.loads(route.request.post_data)[0]
        data = {'courses': COURSES} if body['methodname'].startswith('core_course') else {'events': EVENTS}
        return route.fulfill(status=200, content_type='application/json', body=json.dumps([{'error': False, 'data': data}]))
    if '/course/view.php' in u: return route.fulfill(status=200, content_type='text/html; charset=utf-8', body=course(u.split('id=')[1], 'Будівельні конструкції [04473]'))
    if '/login/' in u: return route.fulfill(status=200, content_type='text/html; charset=utf-8', body=LOGIN)
    if u.endswith(('.png', '.svg')): return route.fulfill(status=200, content_type='image/svg+xml', body='<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><rect width="24" height="24" rx="5" fill="#8aa"/></svg>')
    return route.fulfill(status=200, content_type='text/html; charset=utf-8', body=MY)

ok = fail = 0
def check(name, cond, info=''):
    global ok, fail
    if cond: ok += 1; print('✅', name)
    else: fail += 1; print('❌', name, info)

with sync_playwright() as p:
    ctx = p.chromium.launch_persistent_context('/tmp/vnsprof', channel='chromium', headless=True, args=[f'--disable-extensions-except={EXT}', f'--load-extension={EXT}'], viewport={'width': 1440, 'height': 900})
    ctx.route('https://vns.lpnu.ua/**', handle)
    sw = ctx.service_workers[0] if ctx.service_workers else ctx.wait_for_event('serviceworker', timeout=10000)
    ext_id = sw.url.split('/')[2]
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('https://vns.lpnu.ua/my/'); pg.wait_for_timeout(1200)
    check('тема застосована (шрифт Onest)', 'Onest' in pg.evaluate("getComputedStyle(document.body).fontFamily"))
    check('шрифт завантажено з розширення', pg.evaluate("document.fonts.check('600 16px Onest')") or pg.wait_for_timeout(800) or pg.evaluate("[...document.fonts].some(f=>f.family.includes('Onest')&&f.status==='loaded')"))
    check('навігація: 8 пунктів з «Розклад», «Головна» активна', pg.locator('.vns2-nav a').count() == 8 and pg.locator('.vns2-nav a.on').inner_text() == 'Головна' and pg.locator('.vns2-nav a.vns2-sched').count() == 1)
    pg.click('.vns2-nav a.vns2-sched'); pg.wait_for_timeout(600); check('розклад: віконце з полем групи', pg.locator('.vns2-schedpop input').count() == 1); pg.keyboard.press('Escape') if pg.locator('.vns2-schedpop input').is_visible() and pg.focus('.vns2-schedpop input') is None else None; pg.wait_for_timeout(200)
    check('привітання з імʼям', 'Дмитро' in pg.inner_text('.vns2-hello'))
    check('найважливіше: прострочене завдання', 'Прострочено' in pg.inner_text('#vns2Next') and 'Енергоефективні' in pg.inner_text('#vns2Next'))
    check('дедлайни: 3, позначки прострочено / скоро', pg.locator('#vns2Ev .vns2-ev').count() == 3 and pg.locator('#vns2Ev .vns2-pill.bad').count() == 1 and pg.locator('#vns2Ev .vns2-pill.warn').count() == 1)
    check('курси: за замовчуванням усі', pg.locator('#vns2Courses .vns2-course').count() == 2)
    check('прогрес курсу', '40%' in pg.inner_text('#vns2Courses'))
    pg.click('.vns2-seg [data-f=now]'); check('курси: поточні', pg.locator('#vns2Courses .vns2-course').count() == 1 and 'Будівельні' in pg.inner_text('#vns2Courses'))
    pg.click('.vns2-seg [data-f=past]'); check('курси: минулі', pg.locator('#vns2Courses .vns2-course').count() == 1 and 'Теплогаз' in pg.inner_text('#vns2Courses'))
    check('колонки: блоки збоку, без порожньої правої', pg.evaluate("document.querySelector('.columnright').offsetWidth") == 0 and pg.evaluate("document.querySelector('.columnleft').getBoundingClientRect().top < document.querySelector('#region-main').getBoundingClientRect().bottom"))
    pg.screenshot(path='/tmp/ext_my.png', full_page=True)
    # пошук Ctrl+K
    pg.keyboard.press('Control+k'); check('Ctrl+K відкриває пошук', pg.is_visible('.vns2-pal .box'))
    pg.keyboard.type('курсовий'); check('пошук: знаходить завдання в курсі', pg.locator('.vns2-pal .res a').filter(has_text='Курсовий проєкт').count() >= 1 if (pg.wait_for_timeout(1500) or True) else False, pg.inner_text('.vns2-pal .res'))
    pg.screenshot(path='/tmp/ext_pal.png')
    pg.keyboard.press('Escape'); check('Esc закриває пошук', not pg.is_visible('.vns2-pal .box'))
    # сторінка курсу
    pg.goto('https://vns.lpnu.ua/course/view.php?id=10518'); pg.wait_for_timeout(800)
    check('курс: обкладинка-креслення', pg.evaluate("document.body.classList.contains('vns2-coursepage')") and pg.evaluate("getComputedStyle(document.querySelector('#page-header .card')).backgroundImage").startswith('linear-gradient'))
    check('курс: «Мої курси» активні в меню', pg.locator('.vns2-nav a.on').inner_text() == 'Мої курси')
    pg.fill('.vns2-csearch input', 'лекція 2'); 
    check('пошук у курсі: фільтрує', pg.locator('li.activity:not(.vns2-hide)').count() == 1 and 'показано: 1' in pg.inner_text('.vns2-csearch'))
    check('пошук у курсі: ховає порожні розділи', pg.locator('li.section.course-section:not(.vns2-hide)').count() == 1)
    pg.fill('.vns2-csearch input', ''); check('пошук у курсі: скидання', pg.locator('li.activity.vns2-hide').count() == 0)
    check('кольори: тест/лаб/завдання/матеріал', pg.locator('li.vns2-c-test').count()==1 and pg.locator('li.vns2-c-lab').count()==1 and pg.locator('li.vns2-c-task').count()==2 and pg.locator('li.vns2-c-mat').count()>=5)
    check('кольори: мітка типу', pg.locator('li.vns2-c-lab .vns2-tag').inner_text()=='Лабораторна')
    pg.click('.vns2-chip.k-test'); check('фільтр Тести', pg.locator('li.activity:not(.vns2-hide)').count()==1 and pg.locator('li.vns2-c-test:not(.vns2-hide)').count()==1)
    pg.click('.vns2-chip.k-test'); check('фільтр знято повторним кліком', pg.locator('li.activity.vns2-hide').count()==0)
    pg.click('.vns2-chip.k-task'); n=pg.locator('li.activity:not(.vns2-hide)').count(); pg.click('.vns2-chip[data-c=""]'); check('фільтр Завдання і «Усе»', n==2 and pg.locator('li.activity.vns2-hide').count()==0)
    pg.screenshot(path='/tmp/ext_course.png', full_page=True)
    # значок
    pg.wait_for_timeout(400)
    badge = sw.evaluate("chrome.action.getBadgeText({})")
    check('значок: кількість дедлайнів', badge == '2', badge)
    # popup: вимкнути
    pp = ctx.new_page(); pp.goto(f'chrome-extension://{ext_id}/popup/popup.html')
    check('popup відкривається', pp.is_visible('#on') and pp.is_checked('#on'))
    pp.click('[data-theme=dark]'); pg.wait_for_timeout(400)
    check('popup: темна тема на сторінці', pg.evaluate("document.documentElement.dataset.vnsTheme") == 'dark')
    pg.screenshot(path='/tmp/ext_course_dark.png')
    pp.click('[data-size="2"]'); pg.wait_for_timeout(300)
    check('popup: великий текст', pg.evaluate("getComputedStyle(document.documentElement).fontSize") == '19px')
    pp.click('label.row.big'); pg.wait_for_timeout(400)
    check('popup: вимкнення повертає звичайний вигляд', pg.evaluate("document.documentElement.classList.contains('vns2-off')") and 'Onest' not in pg.evaluate("getComputedStyle(document.body).fontFamily"))
    pp.screenshot(path='/tmp/ext_popup.png')
    pp.click('label.row.big'); pp.click('[data-theme=light]'); pp.click('[data-size="0"]'); pg.wait_for_timeout(300)
    # вхід
    pg.goto('https://vns.lpnu.ua/login/index.php'); pg.wait_for_timeout(500)
    check('сторінка входу: без меню й пошуку', pg.locator('.vns2-nav').count() == 0 and pg.locator('.vns2-sbtn').count() == 0)
    # мобільний
    pg.set_viewport_size({'width': 390, 'height': 844}); pg.goto('https://vns.lpnu.ua/my/'); pg.wait_for_timeout(900)
    check('мобільний: без горизонтальної прокрутки', pg.evaluate("document.documentElement.scrollWidth") <= 392, pg.evaluate("document.documentElement.scrollWidth"))
    pg.screenshot(path='/tmp/ext_my_mobile.png', full_page=True)
    check('без помилок JS', not errs, errs)
    check('лише запити до vns.lpnu.ua', all(c.startswith('https://vns.lpnu.ua/') for c in calls))
    ctx.close()
print(f'\n{ok}/{ok+fail} пройдено')
