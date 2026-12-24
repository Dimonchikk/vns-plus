import json, time, sys, os
sys.path.insert(0, os.path.dirname(__file__))
import fixtures as F
from playwright.sync_api import sync_playwright
EXT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'dist'))
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/shots'
os.makedirs(OUT, exist_ok=True)
F.NAV = F.NAV.replace('Бричнік Дмитро', 'Коваль Олена').replace('>Д<', '>О<')
now = int(time.time())
def C(i, n, s, cat, p, end=1e7, acc=0): return {'id': i, 'fullname': n, 'fullnamedisplay': n, 'shortname': s, 'coursecategory': cat, 'viewurl': f'https://vns.lpnu.ua/course/view.php?id={i}', 'hasprogress': p is not None, 'progress': p, 'enddate': now + end, 'timeaccess': now - acc}
COURSES = [C(10518, 'Будівельні конструкції', 'БК 04473', '3 курс', 62), C(21760, 'Інженерні мережі', 'ІМ', '3 курс', 35, acc=100), C(3765, 'Планування та благоустрій міст', 'ПБМ', '3 курс', 80, acc=200),
           C(14268, 'Енергоефективні технології будівництва', 'ЕТБ', '3 курс', 18, acc=300), C(12543, 'Будівельно-конструктивні рішення будівель', 'БКРБ', '3 курс', 47, acc=400), C(6858, 'Теплогазопостачання і вентиляція', 'ТГВ', '2 курс', None, end=-1e6)]
def E(dt, n, c, a='Здати роботу', m='assign'): return {'timesort': now + dt, 'activityname': n, 'course': {'fullnamedisplay': c}, 'url': 'https://vns.lpnu.ua/mod/assign/view.php?id=1', 'action': {'name': a, 'url': 'https://vns.lpnu.ua/mod/assign/view.php?id=1', 'actionable': True}, 'modulename': m}
EVENTS = [E(26 * 3600, 'Практична робота 3. Розрахунок колони', 'Будівельні конструкції'), E(3 * 86400, 'Звіт з лабораторної №4', 'Інженерні мережі'), E(6 * 86400, 'Тест: Модуль 2', 'Енергоефективні технології будівництва', 'Почати тестування', 'quiz'), E(12 * 86400, 'Курсовий проєкт, розділ 2', 'Будівельно-конструктивні рішення будівель'), E(35 * 86400, 'Іспит', 'Планування та благоустрій міст', 'Почати тестування', 'quiz')]
SVG = {'content': '#2B5FD9', 'assessment': '#C47A0A', 'collaboration': '#14845A'}
def act(i, mod, name, purpose='content'):
    return F.act(i, mod, name, purpose).replace('src="/i.svg"', f'src="/ic/{purpose}.svg"')
TOPICS = {'21760': [('Розділ 1. Водопостачання', ['Лекція 1. Системи водопостачання', 'Лабораторна №4. Гідравлічний розрахунок']), ('Розділ 2. Каналізація', ['Лекція 5. Внутрішня каналізація'])],
          '3765': [('Розділ 1. Містобудування', ['Лекція 1. Функціональне зонування', 'Практична: генплан кварталу'])],
          '14268': [('Модуль 1', ['Лекція 1. Теплоізоляційні матеріали', 'Тест: Модуль 2'])],
          '12543': [('Курсовий проєкт', ['Методичні вказівки до курсового', 'Курсовий проєкт, розділ 2'])]}
def course(cid):
    if cid in TOPICS:
        secs = [F.section(k, n, [act(100 * k + j, 'assign' if ('Практична' in t or 'Лабораторна' in t or 'Курсовий' in t) else 'quiz' if 'Тест' in t else 'resource', t, 'assessment' if ('Практична' in t or 'Лабораторна' in t or 'Тест' in t or 'Курсовий' in t) else 'content') for j, t in enumerate(ts)]) for k, (n, ts) in enumerate(TOPICS[cid])]
        return F.page('page-course-view-topics', f'format-topics path-course path-course-view course-{cid}', 'Курс', f'<div class="course-content"><ul class="topics section-list">{"".join(secs)}</ul></div>')
    s = [F.section(0, 'Загальне', [act(1, 'forum', 'Оголошення викладача', 'collaboration'), act(2, 'page', 'Відомості про викладачів'), act(3, 'resource', 'Робоча програма навчальної дисципліни'), act(4, 'glossary', 'Терміни та визначення', 'collaboration')]),
         F.section(1, 'Розділ 1. Металеві конструкції', [act(10, 'resource', 'Лекція 1.1. Навантаження і впливи'), act(11, 'resource', 'Лекція 1.2. Сталі та їх властивості'), act(12, 'assign', 'Практична робота 1. Збір навантажень', 'assessment'), act(13, 'quiz', 'Тест: Модуль 1', 'assessment'), act(14, 'assign', 'Лабораторна робота 1. Випробування сталевої балки', 'assessment')]),
         F.section(2, 'Розділ 2. Залізобетонні конструкції', [act(20, 'resource', 'Лекція 2.1. Згинальні елементи'), act(21, 'folder', 'Нормативні документи (ДБН)'), act(22, 'assign', 'Курсовий проєкт', 'assessment')])]
    main = f'<div class="course-content"><ul class="topics section-list">{"".join(s)}</ul></div>'
    return F.page('page-course-view-topics', f'format-topics path-course path-course-view course-{cid}', 'Будівельні конструкції', main, F.NEWS.replace('Фоменко Андрій', 'Викладач курсу').replace('Регламентні роботи', 'Консультація перенесена на пʼятницю'))
MY = F.page('page-my-index', 'format-site path-my pagelayout-mydashboard course-1', 'Особистий кабінет', '<section class="block_html block card"><div class="card-body"><h3 class="card-title">Навчально-наукові інститути</h3><p>Каталог курсів за інститутами.</p></div></section>', F.NEWS)
BS = open('/tmp/package/dist/css/bootstrap.min.css').read()
def handle(route):
    u = route.request.url
    if u.endswith('/theme/bs.css'): return route.fulfill(status=200, content_type='text/css', body=BS + '.activity-grid{display:flex;align-items:center;gap:14px}')
    if '/ic/' in u:
        c = SVG.get(u.split('/ic/')[1].split('.')[0], '#2B5FD9')
        return route.fulfill(status=200, content_type='image/svg+xml', body=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="{c}" stroke-width="2" stroke-linejoin="round"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/></svg>')
    if '/lib/ajax/service.php' in u:
        b = json.loads(route.request.post_data)[0]
        d = {'courses': COURSES} if b['methodname'].startswith('core_course') else {'events': EVENTS}
        return route.fulfill(status=200, content_type='application/json', body=json.dumps([{'error': False, 'data': d}]))
    if '/course/view.php' in u: return route.fulfill(status=200, content_type='text/html; charset=utf-8', body=course(u.split('id=')[1]))
    if u.endswith('.png'): return route.fulfill(status=200, content_type='image/png', body=open(os.path.join(EXT, 'icons/icon48.png'), 'rb').read())
    return route.fulfill(status=200, content_type='text/html; charset=utf-8', body=MY)
with sync_playwright() as p:
    import shutil; shutil.rmtree('/tmp/vnsshot', ignore_errors=True)
    ctx = p.chromium.launch_persistent_context('/tmp/vnsshot', channel='chromium', headless=True, args=[f'--disable-extensions-except={EXT}', f'--load-extension={EXT}'], viewport={'width': 1280, 'height': 800}, device_scale_factor=2)
    ctx.route('https://vns.lpnu.ua/**', handle)
    sw = ctx.service_workers[0] if ctx.service_workers else ctx.wait_for_event('serviceworker')
    eid = sw.url.split('/')[2]
    pg = ctx.new_page()
    pg.goto('https://vns.lpnu.ua/my/'); pg.wait_for_timeout(1500); pg.screenshot(path=f'{OUT}/dashboard.png')
    pg.locator('.vns2-grid').screenshot(path=f'{OUT}/crop-deadlines.png')
    pg.evaluate("scrollTo(0, document.querySelector('.vns2-tools').getBoundingClientRect().top + scrollY - 100)"); pg.wait_for_timeout(200)
    b=pg.evaluate("(()=>{const a=document.querySelector('.vns2-tools').getBoundingClientRect(),c=document.querySelector('.vns2-courses').getBoundingClientRect();return {x:c.x-16,y:a.y-16,width:c.width+32,height:c.bottom-a.y+32}})()")
    pg.screenshot(path=f'{OUT}/crop-courses.png', clip=b)
    pg.keyboard.press('Control+k'); pg.wait_for_timeout(300); pg.keyboard.type('лекція'); pg.wait_for_timeout(1500); pg.screenshot(path=f'{OUT}/search.png')
    pg.locator('.vns2-pal .box').screenshot(path=f'{OUT}/crop-search.png')
    pg.fill('.vns2-pal input', ''); pg.click('.vns2-pal .vns2-chip.k-test'); pg.wait_for_timeout(400)
    pg.locator('.vns2-pal .box').screenshot(path=f'{OUT}/crop-tests.png')
    pg.keyboard.press('Escape')
    pg.goto('https://vns.lpnu.ua/course/view.php?id=10518'); pg.wait_for_timeout(1000); pg.screenshot(path=f'{OUT}/course.png')
    pg.wait_for_timeout(200)
    b=pg.evaluate("(()=>{const a=document.querySelector('.vns2-csearch').getBoundingClientRect();const l=document.querySelectorAll('li.section.course-section')[1].getBoundingClientRect();return {x:a.x-16,y:a.y-16,width:a.width+32,height:l.bottom-a.y+32}})()")
    pg.screenshot(path=f'{OUT}/crop-course.png', clip=b)
    pg.click('.vns2-chip.k-test'); pg.wait_for_timeout(300)
    b=pg.evaluate("(()=>{const a=document.querySelector('.vns2-csearch').getBoundingClientRect();const l=[...document.querySelectorAll('li.section.course-section:not(.vns2-hide)')].pop().getBoundingClientRect();return {x:a.x-16,y:a.y-16,width:a.width+32,height:l.bottom-a.y+32}})()")
    pg.screenshot(path=f'{OUT}/crop-course-tests.png', clip=b); pg.click('.vns2-chip[data-c=""]')
    pp = ctx.new_page(); pp.set_viewport_size({'width': 362, 'height': 600}); pp.goto(f'chrome-extension://{eid}/popup/popup.html'); pp.wait_for_timeout(300)
    pp.click('[data-theme=dark]'); pg.wait_for_timeout(500); pg.bring_to_front(); pg.screenshot(path=f'{OUT}/course-dark.png')
    pg.goto('https://vns.lpnu.ua/my/'); pg.wait_for_timeout(1500); pg.locator('.vns2-grid').screenshot(path=f'{OUT}/crop-dark.png')
    pp.click('[data-theme=light]'); pp.wait_for_timeout(200); pp.screenshot(path=f'{OUT}/popup.png', full_page=True)
    m = ctx.new_page(); m.set_viewport_size({'width': 390, 'height': 844}); m.goto('https://vns.lpnu.ua/my/'); m.wait_for_timeout(1500); m.screenshot(path=f'{OUT}/mobile.png')
    ctx.close()
print('ok')
