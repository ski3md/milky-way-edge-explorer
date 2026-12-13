"""Interface validation panel. Serves the site locally and exercises it in Chromium and WebKit (Safari's engine).
Run: python3 tests/ui.py   (needs: pip playwright; browsers installed; axe-core at AXE path)
Each check prints PASS/FAIL; the exit code is the number of failures."""
import asyncio, os, sys, threading, http.server, socketserver, functools, json
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = None
AXE = os.environ.get('AXE', '/tmp/axe/node_modules/axe-core/axe.min.js')
results = []

def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    h = functools.partial(Quiet, directory=ROOT)
    global PORT
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), h); PORT = srv.server_address[1]; srv.serve_forever()

# The browsers here cannot always reach cdn.jsdelivr.net directly; the shell can. Serve the 3D library and MathJax
# to the page from a local cache filled with curl, so the checks test the site, not this workspace's network.
CDN_CACHE = '/tmp/cdn-cache'
async def _cdn(route):
    import hashlib, subprocess
    url = route.request.url; os.makedirs(CDN_CACHE, exist_ok=True); f = os.path.join(CDN_CACHE, hashlib.sha1(url.encode()).hexdigest())
    if not os.path.exists(f) or os.path.getsize(f) == 0:
        subprocess.run(['curl', '-sfL', '--max-time', '60', '-o', f, url], check=False)
    if os.path.exists(f) and os.path.getsize(f):
        path = url.split('?')[0]
        ct = 'text/javascript' if path.endswith(('.js', '.mjs')) else 'font/woff' if path.endswith('.woff') else 'font/woff2' if path.endswith('.woff2') else 'text/css' if path.endswith('.css') else 'application/octet-stream'
        await route.fulfill(body=open(f, 'rb').read(), content_type=ct, headers={'access-control-allow-origin': '*'})
    else: await route.continue_()
async def newctx(b, **kw):
    c = await b.new_context(**kw); await c.route('https://cdn.jsdelivr.net/**', _cdn); await c.route('https://cdnjs.cloudflare.com/**', _cdn); return c

TRANSLATED_PAGES = [
    ('solar/', {'es': 'Laboratorio del sistema solar', 'ht': 'Laboratwa sistèm solè'}),
    ('medicine/', {'es': 'Solo para aprender. Nada de lo que hay en esta página es consejo médico', 'ht': 'Pou aprann sèlman. Anyen sou paj sa a pa konsèy medikal'}),
    ('math/', {'es': 'La lente de las matemáticas', 'ht': 'Lantiy matematik la'}),
    ('black-hole/', {'es': 'Conoce un agujero negro', 'ht': 'Fè konesans ak yon twou nwa'}),
    ('', {'es': 'Explorador del borde de la Vía Láctea', 'ht': 'Eksploratè rebò Lavwa Lakte'}),
    ('stuff/', {'es': 'Dónde se formaron tus átomos', 'ht': 'Ki kote atòm ou yo te fèt'}),
    ('reflect/', {'es': 'Antes de abrirla', 'ht': 'Anvan ou louvri l'}),
    ('history/', {'es': 'Cómo leer las etiquetas', 'ht': 'Kijan pou li etikèt yo'}),
    ('pale-blue-dot/', {'es': 'Mira de cerca las imágenes reales', 'ht': 'Gade foto reyèl yo de pre'}),
]
def check(engine, name, ok, detail=''):
    results.append((engine, name, bool(ok), detail)); print(f"{'PASS' if ok else 'FAIL'} [{engine}] {name} {detail}")

async def axe(pg, engine, label):
    await pg.add_script_tag(path=AXE)
    r = await pg.evaluate("""async () => { const r = await axe.run(document, {runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
        return r.violations.map(v => ({id:v.id, impact:v.impact, n:v.nodes.length, t:v.nodes[0]?.target?.join(' ')})); }""")
    check(engine, f'axe WCAG 2.2 AA: {label}', not r, json.dumps(r)[:600] if r else 'no violations')

async def run(p, engine):
    proxy = os.environ.get('HTTPS_PROXY'); kw = dict(proxy={'server': proxy, 'bypass': '127.0.0.1,localhost'} if proxy else None)
    b = await (p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], **kw) if engine == 'chromium' else p.webkit.launch(**kw))
    ctx = await newctx(b, viewport={'width': 1400, 'height': 900}); pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    U = f'http://127.0.0.1:{PORT}/learn/'
    await pg.goto(U + '#/'); await pg.wait_for_function('window.__hub'); await pg.wait_for_timeout(800)
    check(engine, 'hub home renders core tiles', await pg.locator('.tile').count() == 7)
    await axe(pg, engine, 'home')

    # Tooltip: hover, hoverable, Escape-dismissible, focus
    await pg.goto(U + '#/c/gravity?depth=4'); await pg.wait_for_timeout(1500)
    term = pg.locator('#main .kdef .kterm').first; await term.hover(); await pg.wait_for_timeout(150)
    tip = pg.locator('#ktip')
    check(engine, 'tooltip appears on hover', await tip.is_visible())
    check(engine, 'tooltip linked by aria-describedby', await term.get_attribute('aria-describedby') == 'ktip')
    bb = await tip.bounding_box(); await pg.mouse.move(bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2, steps=5); await pg.wait_for_timeout(700)
    check(engine, 'tooltip stays open while pointer is on it (WCAG 1.4.13 hoverable)', await tip.is_visible())
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(100)
    check(engine, 'Escape dismisses tooltip without moving pointer (WCAG 1.4.13 dismissible)', not await tip.is_visible())
    await pg.mouse.move(5, 5); await term.focus(); await pg.wait_for_timeout(100)
    check(engine, 'tooltip appears on keyboard focus', await tip.is_visible())
    h1 = await pg.locator('#main h1').inner_text()
    await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)
    insp = await pg.locator('#insp h3').inner_text() if await pg.locator('#insp h3').count() else ''
    check(engine, 'Enter opens the concept in the inspector', bool(insp), insp)
    check(engine, 'inspecting keeps the main page (state preserved)', await pg.locator('#main h1').inner_text() == h1 and await pg.locator('#main [data-sim] svg').count() == 1)

    # Equation widget: worked example and slider
    w = pg.locator('#main [data-eqw="newton-gravitation"]')
    await w.locator('[data-ex]').click(); out = await w.locator('[id$="-out"]').inner_text()
    check(engine, 'worked example reproduces 687 N', '687' in out, out)
    dim = await w.locator('.kdim').inner_text(); check(engine, 'dimensional check shown and consistent', '✓' in dim, dim)
    sl = w.locator('input[type=range]').first; await sl.focus(); await pg.keyboard.press('End'); out2 = await w.locator('[id$="-out"]').inner_text()
    check(engine, 'moving a variable recomputes the output', out2 != out, out2)

    # Investigation
    inv = pg.locator('#main [data-inv]')
    await inv.locator('[data-q="pred-gravity"][data-i="1"]').click(); fb = await inv.locator('#pred-gravity-fb').inner_text()
    check(engine, 'prediction gives explanatory feedback', fb.startswith('Correct') and '1/4' in fb, fb)
    await inv.locator('[data-ans]').fill('687'); await inv.locator('[data-chk]').click()
    check(engine, 'calculation answer is checked', (await inv.locator('#calc-gravity-fb').inner_text()).startswith('Correct'))
    await inv.locator('[data-rec]').click(); check(engine, 'measurement recorded from live simulation', await inv.locator('[data-tab] tr').count() == 1)

    # Simulation state ↔ URL
    await pg.goto(U + '#/c/orbit?depth=4&M=2&r=9000&v=0.9'); await pg.wait_for_timeout(1200)
    check(engine, 'deep link restores simulation state', await pg.locator('#o-M').input_value() == '2' and await pg.locator('#o-r').input_value() == '9000')
    await pg.locator('#o-v').fill('1.2'); await pg.locator('#o-v').dispatch_event('input'); await pg.wait_for_timeout(100)
    check(engine, 'changing the simulation updates the URL', 'v=1.2' in await pg.evaluate('location.hash'))

    # Navigation: map link, back, forward, bookmarks, history
    await pg.goto(U + '#/c/gravity'); await pg.wait_for_timeout(600)
    await pg.locator('#main .kcard svg a[data-c="mass"]').first.click(); await pg.wait_for_timeout(500)
    check(engine, 'concept-map node navigates', (await pg.evaluate('location.hash')).startswith('#/c/mass'))
    await pg.locator('#main [data-back]').click(); await pg.wait_for_timeout(500)
    check(engine, 'Back returns to previous concept', (await pg.evaluate('location.hash')).startswith('#/c/gravity'))
    await pg.locator('#main [data-fwd]').click(); await pg.wait_for_timeout(500)
    check(engine, 'Forward goes forward again', (await pg.evaluate('location.hash')).startswith('#/c/mass'))
    await pg.locator('#main [data-bm="mass"]').click(); await pg.wait_for_timeout(200)
    check(engine, 'bookmark appears in navigation', await pg.locator('#bms a[href="#/c/mass"]').count() == 1)
    check(engine, 'exploration history lists visited concepts', await pg.locator('#recent a[href="#/c/gravity"]').count() == 1)

    # Search combobox
    await pg.locator('#q').fill('sed rate'); await pg.wait_for_timeout(100); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(400)
    check(engine, 'search by alias and Enter opens the concept', (await pg.evaluate('location.hash')) == '#/c/sedimentation')

    # Master map and discipline map
    await pg.goto(U + '#/map/master'); await pg.wait_for_timeout(500)
    n = await pg.locator('#main svg a[data-c]').count(); check(engine, 'master map shows every concept', n == len(json.load(open(os.path.join(ROOT, 'concepts/registry.json')))['concepts']), str(n))
    await axe(pg, engine, 'master map')
    await pg.goto(U + '#/c/time-dilation?depth=4'); await pg.wait_for_timeout(1500)
    await axe(pg, engine, 'masterclass page (time dilation)')

    # Language
    await pg.select_option('#lang', 'es'); await pg.goto(U + '#/c/gravity'); await pg.wait_for_timeout(500)
    check(engine, 'Spanish terminology loads', (await pg.locator('#main h1').inner_text()).strip() == 'Gravedad')
    await pg.select_option('#lang', 'ht'); await pg.goto(U + '#/c/gravity'); await pg.wait_for_timeout(500)
    check(engine, 'Haitian Creole: concept title translated and AI-translation notice shown, saying no native speaker reviewed it', await pg.locator('#main h1').inner_text() == 'Gravite' and await pg.locator('#tdraft').is_visible() and 'dezyèm IA endepandan' in (nt := await pg.locator('#tdraft').inner_text()) and 'natifnatal pa revize' in nt)
    await axe(pg, engine, 'hub in Haitian Creole')
    await pg.goto(U + '#/c/gravity?depth=4'); await pg.wait_for_timeout(1500)
    tx = await pg.locator('#main').inner_text()
    check(engine, 'Haitian Creole: demonstration-path lesson and investigation shown in Kreyòl, no English-only note', 'Tout bagay ki gen mas rale tout lòt bagay' in tx and 'Si satelit la te de fwa pi lwen' in tx and 'Tèks an angle' not in tx)
    await pg.goto(U + '#/c/molecule'); await pg.wait_for_timeout(1200)
    links = await pg.locator('#main .kterm').evaluate_all('els => els.map(e => e.dataset.c)')
    check(engine, 'Haitian Creole: "lye" (to bind) on the molecule page is not linked to the Tides concept', 'Atòm yo lye ansanm' in await pg.locator('#main').inner_text() and 'tides' not in links)
    await pg.goto(U + '#/c/gravity?depth=4'); await pg.wait_for_timeout(1500)
    await pg.evaluate("document.querySelectorAll('#main details').forEach(d => d.open = true)")
    tx = await pg.locator('#main').inner_text()
    check(engine, 'Haitian Creole: equation panel symbol names and derivation translated', 'konstant gravitasyonèl' in tx and 'Twazyèm lwa Kepler pou òbit sikilè yo' in tx)
    check(engine, 'Haitian Creole: history entry translated', 'Newton te pibliye lwa gravitasyon inivèsèl la' in tx)
    check(engine, 'Haitian Creole: simulation link label translated', 'Satelit ozalantou Latè' in tx)
    check(engine, 'Haitian Creole: no unmarked English in the equation panel and history', 'gravitational constant' not in tx and 'Newton published' not in tx and 'Bodies are spheres' not in tx)
    await pg.select_option('#lang', 'es'); await pg.wait_for_timeout(1200)
    tx = await pg.locator('#main').inner_text()
    check(engine, 'Spanish: demonstration-path lesson and investigation shown in Spanish', 'Todo lo que tiene masa atrae' in tx and 'al doble de distancia' in tx and 'Texto en inglés' not in tx)
    inv = pg.locator('#main [data-inv]'); await inv.locator('[data-ans]').fill('686,6'); await inv.locator('[data-chk]').click(); await pg.wait_for_timeout(200)
    await pg.goto(U + '#/c/orbit?depth=4'); await pg.wait_for_timeout(1500)
    rd = await pg.evaluate("[document.querySelector('#o-r-v')?.textContent, document.querySelector('#o-v-v')?.textContent, document.querySelector('[data-scale]')?.textContent]")
    check(engine, 'Spanish: simulation numbers use a space for thousands and a decimal comma; scale label is filled in', rd[0] and '\u202f' in rd[0] and ',' not in rd[0] and rd[1] and '.' not in rd[1] and rd[2] and 'Escala' in rd[2], str(rd))
    await pg.goto(U + '#/c/signal-averaging?depth=4'); await pg.wait_for_timeout(1500)
    tx = await pg.locator('#main').inner_text()
    marks = await pg.evaluate("[...document.querySelectorAll('#main .klist a')].filter(a => /medicine|dark-matter/.test(a.href)).map(a => [a.href.includes('medicine'), a.textContent.includes('página en inglés')])")
    check(engine, 'Spanish: lab links on concept cards (Clinic, Dark Matter) carry no "page in English" note, now that every lab is translated', any(m for m, _ in marks) and not any(e for _, e in marks), str(marks))
    check(engine, 'Spanish: Clinic topic (signal averaging) lesson and investigation shown in Spanish', 'como un susurro' in tx and '¿cuántos barridos dejan 0,2 µV?' in tx and 'Texto en inglés' not in tx)
    await pg.goto(U + '#/c/gps?depth=4'); await pg.wait_for_timeout(1200)
    tx = await pg.locator('#main').inner_text()
    check(engine, 'Spanish: relativity topic (GPS) lesson and investigation shown in Spanish', 'Cada satélite GPS lleva relojes atómicos' in tx and 'su reloj adelanta o atrasa' in tx and 'Texto en inglés' not in tx)
    await pg.goto(U + '#/c/galaxy-rotation?depth=4'); await pg.wait_for_timeout(1200)
    tx = await pg.locator('#main').inner_text()
    check(engine, 'Spanish: galaxy topic (galaxy rotation) lesson and investigation shown in Spanish', 'La velocidad orbital mide la atracción' in tx and 'Pesa la galaxia dentro de la órbita del Sol' in tx and 'Texto en inglés' not in tx)
    inv = pg.locator('#main [data-inv]'); await inv.locator('[data-ans]').fill('9,8 × 10¹⁰'); await inv.locator('[data-chk]').click(); await pg.wait_for_timeout(300)
    check(engine, 'Spanish: galaxy-weighing answer typed with a decimal comma and a superscript exponent is accepted', await pg.evaluate("JSON.parse(localStorage.getItem('ule.progress')||'{}')['galaxy-rotation']?.calc === true"))
    await pg.goto(U + '#/c/gps?depth=4'); await pg.wait_for_timeout(1500)
    links = await pg.locator('#main .kterm').evaluate_all('els => els.map(e => [e.dataset.c, e.textContent])')
    tx = await pg.locator('#main').inner_text()
    check(engine, 'Spanish: "Estación Espacial Internacional" is not linked to the Seasons concept', not any(c == 'seasons' and 'staci' in w.lower() for c, w in links))
    await pg.evaluate("document.querySelectorAll('#main details').forEach(d => d.open = true)")
    tx = await pg.locator('#main').inner_text()
    check(engine, 'Spanish: equation panels show units and the dimension check in Spanish (µs/día, adimensional)', 'µs/día' in tx and 'adimensional' in tx and 'dimensionless' not in tx and 'µs/day' not in tx)
    await pg.goto(U + '#/c/sedimentation'); await pg.wait_for_timeout(1200)
    links = await pg.locator('#main .kterm').evaluate_all('els => els.map(e => e.dataset.c)')
    check(engine, 'Spanish: "velocidad de sedimentación" (a settling rate) is not linked to the Velocity concept', 'velocidad de sedimentación' in await pg.locator('#main').inner_text() and 'velocity' not in links)
    await pg.goto(U + '#/c/mass-energy?depth=4'); await pg.wait_for_timeout(1200)
    tx = await pg.locator('#main').inner_text()
    check(engine, 'Spanish: matter topic (mass and energy) lesson and investigation shown in Spanish', 'la masa es una forma muy concentrada de energía' in tx and 'qué fracción de su masa se convierte en energía' in tx and 'Texto en inglés' not in tx)
    await pg.goto(U + '#/c/gravity?depth=4'); await pg.wait_for_timeout(1200)
    inv = pg.locator('#main [data-inv]'); await inv.locator('[data-ans]').fill('686,6'); await inv.locator('[data-chk]').click(); await pg.wait_for_timeout(200)
    check(engine, 'Spanish: an answer typed with a decimal comma is accepted', await pg.evaluate("JSON.parse(localStorage.getItem('ule.progress')||'{}').gravity?.calc === true"))
    await pg.select_option('#lang', 'en')
    check(engine, 'no uncaught script errors', not errs, '; '.join(errs)[:300])
    await ctx.close()

    # Touch: first tap shows definition, second tap opens inspector drawer (narrow screen)
    tctx = await newctx(b, viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=engine == 'chromium')
    tp = await tctx.new_page(); await tp.goto(U + '#/c/gravity'); await tp.wait_for_timeout(1200)
    t1 = tp.locator('#main .kdef .kterm').first; await t1.tap(); await tp.wait_for_timeout(200)
    check(engine, 'touch: first tap shows definition', await tp.locator('#ktip').is_visible())
    check(engine, 'touch: first tap does not navigate away', not await tp.evaluate("document.getElementById('insp').classList.contains('open')"))
    await t1.tap(); await tp.wait_for_timeout(400)
    check(engine, 'touch: second tap opens the concept panel', await tp.evaluate("document.getElementById('insp').classList.contains('open')"))
    await axe(tp, engine, 'mobile concept page')
    await tctx.close()

    # Phase 1 hub: galaxy weighing investigation and cultural-knowledge labelling
    ctx = await newctx(b, viewport={'width': 1400, 'height': 900}); pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto(U + '#/c/galaxy-rotation?depth=4'); await pg.wait_for_timeout(1800)
    inv = pg.locator('#main [data-inv]')
    await inv.locator('[data-ans]').fill('5e10'); await inv.locator('[data-chk]').click()
    wrong = await inv.locator('#calc-galaxy-rotation-fb').inner_text()
    await inv.locator('[data-ans]').fill('9.8e10'); await inv.locator('[data-chk]').click()
    right = await inv.locator('#calc-galaxy-rotation-fb').inner_text()
    check(engine, 'weigh the galaxy: 9.8e10 Suns accepted, 5e10 rejected', right.startswith('Correct') and not wrong.startswith('Correct'), f'{wrong[:30]} | {right[:30]}')
    await pg.goto(U + '#/c/gps?depth=4'); await pg.wait_for_timeout(1800)
    inv = pg.locator('#main [data-inv]')
    await inv.locator('[data-ans]').fill('38.5'); await inv.locator('[data-chk]').click()
    okg = await inv.locator('#calc-gps-fb').inner_text()
    await inv.locator('[data-rec]').click(); rows = await inv.locator('[data-tab] tr').count()
    check(engine, 'GPS investigation: 38.5 µs/day accepted and a simulation reading recorded', okg.startswith('Correct') and rows >= 1, f'{okg[:30]} rows={rows}')
    await pg.goto(U + '#/c/mass-energy?depth=4'); await pg.wait_for_timeout(1800)
    inv = pg.locator('#main [data-inv]')
    await inv.locator('[data-ans]').fill('6.4e14'); await inv.locator('[data-chk]').click()
    check(engine, 'E = mc² investigation: 6.4e14 J accepted', (await inv.locator('#calc-mass-energy-fb').inner_text()).startswith('Correct'))
    await pg.goto(U + '#/c/kepler-laws?depth=4'); await pg.wait_for_timeout(1800)
    inv = pg.locator('#main [data-inv]')
    await inv.locator('[data-ans]').fill('5.94e7'); await inv.locator('[data-chk]').click()
    check(engine, 'Kepler investigation: Mars year 5.94e7 s accepted', (await inv.locator('#calc-kepler-laws-fb').inner_text()).startswith('Correct'))
    await pg.goto(U + '#/c/signal-averaging?depth=4'); await pg.wait_for_timeout(1800)
    inv = pg.locator('#main [data-inv]')
    await inv.locator('[data-ans]').fill('2.46'); await inv.locator('[data-chk]').click()
    check(engine, 'Averaging investigation: SNR 2.46 accepted', (await inv.locator('#calc-signal-averaging-fb').inner_text()).startswith('Correct'))
    await pg.goto(U + '#/c/logarithm?depth=4'); await pg.wait_for_timeout(1800)
    inv = pg.locator('#main [data-inv]')
    await inv.locator('[data-ans]').fill('30'); await inv.locator('[data-chk]').click()
    check(engine, 'Logarithm investigation: 30 dB accepted', (await inv.locator('#calc-logarithm-fb').inner_text()).startswith('Correct'))
    # Phase 9: progress saving, teacher view
    prog = await pg.evaluate("JSON.parse(localStorage.getItem('ule.progress') || '{}')")
    check(engine, 'progress: a correct calculation is saved in this browser', prog.get('logarithm', {}).get('calc') is True, json.dumps(prog.get('logarithm')))
    await pg.goto(U + '#/'); await pg.wait_for_timeout(600)
    exp = await pg.evaluate("(async () => { const m = await import('../shared/kn.js'); return m.Progress.exportText(); })()")
    check(engine, 'progress: export file carries the saved answers', json.loads(exp)['progress']['logarithm']['calc'] is True)
    await pg.locator('[data-pclr]').click(); await pg.wait_for_timeout(200)
    check(engine, 'progress: clear empties it and says so', await pg.evaluate("localStorage.getItem('ule.progress') === '{}'") and 'cleared' in (await pg.locator('[data-pmsg]').inner_text()).lower())
    await pg.locator('[data-pimp]').set_input_files(files=[{'name': 'p.json', 'mimeType': 'application/json', 'buffer': exp.encode()}]); await pg.wait_for_timeout(400)
    check(engine, 'progress: loading the exported file restores it', await pg.evaluate("JSON.parse(localStorage.getItem('ule.progress')).logarithm.calc === true"))
    await pg.locator('[data-pimp]').set_input_files(files=[{'name': 'bad.json', 'mimeType': 'application/json', 'buffer': b'{"progress":{"x":{"calc":"<img>"}}}'}]); await pg.wait_for_timeout(300)
    check(engine, 'progress: a foreign file is refused and nothing is overwritten', 'not a progress file' in await pg.locator('[data-pmsg]').inner_text() and await pg.evaluate("JSON.parse(localStorage.getItem('ule.progress')).logarithm.calc === true"))
    await pg.goto(U + '#/teach'); await pg.wait_for_timeout(800)
    n_inv = await pg.evaluate("window.__hub.kn.reg.concepts.filter(c => c.investigation).length")
    check(engine, 'teacher view: every investigation listed, all answers hidden until asked', await pg.locator('.tinv').count() == n_inv and await pg.evaluate("[...document.querySelectorAll('.ans')].every(a => !a.offsetParent)"), f'{n_inv} investigations')
    kt = await pg.evaluate("document.getElementById('t-time-dilation').parentElement.textContent")
    check(engine, 'teacher view: answer key shows the true tolerance (time dilation ±0.5%)', '±0.5%' in kt, kt[-160:])
    await pg.locator('[data-tans]').click(); await pg.wait_for_timeout(200)
    check(engine, 'teacher view: show answers reveals the key', await pg.locator('.ans').first.is_visible())
    await axe(pg, engine, 'teacher view with answers')
    await pg.goto(U + '#/c/gravity'); await pg.wait_for_timeout(300)
    check(engine, 'teacher view: leaving it removes its answer-hiding style from the hub', not await pg.evaluate("document.body.classList.contains('hide-ans')"))
    await pg.goto(U + '#/c/dark-constellations?depth=3'); await pg.wait_for_timeout(1200)
    check(engine, 'dark constellations: entries labelled as cultural knowledge', await pg.locator('#main .kev.culture').count() >= 2)
    await axe(pg, engine, 'dark constellations page')
    await pg.goto(U + '#/c/seasons?depth=3'); await pg.wait_for_timeout(1200)
    check(engine, 'concept page labels archaeology and cultural knowledge separately', await pg.locator('#main .kev.archaeology').count() >= 2 and await pg.locator('#main .kev.culture').count() >= 1)
    # Offline: after one visit, pages open without a connection
    if engine == 'chromium':
        B = U.replace('learn/', '')
        await pg.goto(B + 'math/'); await pg.evaluate("navigator.serviceWorker.ready.then(() => true)"); await pg.wait_for_timeout(2500)
        await pg.goto(B + 'history/'); await pg.wait_for_timeout(1500)
        await ctx.set_offline(True)
        try:
            await pg.goto(B + 'math/'); await pg.wait_for_timeout(1500); okm = (await pg.locator('h1').first.inner_text()) == 'The maths lens'
            await pg.goto(U + '#/c/gravity'); await pg.wait_for_timeout(1500); okh = 'Gravity' in await pg.locator('#main h1').inner_text()
        except Exception as e: okm = okh = False
        await ctx.set_offline(False)
        check(engine, 'offline: the Maths page and the concept hub open with no connection after one visit', okm and okh, f'{okm} {okh}')
    await ctx.close()

    # Reduced motion: simulations start paused
    rctx = await newctx(b, reduced_motion='reduce'); rp = await rctx.new_page(); await rp.goto(U + '#/c/orbit?depth=4'); await rp.wait_for_timeout(1200)
    check(engine, 'reduced motion: simulation starts paused', (await rp.locator('[data-play]').inner_text()) == 'Play')
    await rctx.close(); await b.close()


async def run_audit(p, engine):
    """Fixes from the independent benchmark: landmarks and skip links, concept-to-lab links at every level, tap targets, keyboard scroll areas, reduced motion."""
    proxy = os.environ.get('HTTPS_PROXY'); kw = dict(proxy={'server': proxy, 'bypass': '127.0.0.1,localhost'} if proxy else None)
    b = await (p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], **kw) if engine == 'chromium' else p.webkit.launch(**kw))
    U = f'http://127.0.0.1:{PORT}/'
    PAGES = ['', 'learn/', 'dark-matter/', 'black-hole/', 'stuff/', 'solar/', 'medicine/', 'math/', 'history/', 'reflect/', 'pale-blue-dot/']
    ctx = await newctx(b, viewport={'width': 1400, 'height': 900}); pg = await ctx.new_page(); bad = []
    for path in PAGES:
        await pg.goto(U + path); await pg.wait_for_timeout(1800)
        r = await pg.evaluate("""() => { const m = document.querySelectorAll('main'), s = document.querySelector('a.skip'); const tgt = s && document.querySelector(s.getAttribute('href'));
            return { mains: m.length, skipFirst: !!s && document.body.querySelector('a, button, input, select') === s, target: !!tgt }; }""")
        if r['mains'] != 1 or not r['skipFirst'] or not r['target']: bad.append([path, r])
    check(engine, f'every page ({len(PAGES)} of {len(PAGES)}) has one main landmark and a working skip link as its first control', not bad, json.dumps(bad)[:300])
    await pg.add_script_tag(path=AXE); reg = []
    for path in PAGES:
        await pg.goto(U + path); await pg.wait_for_timeout(1800); await pg.add_script_tag(path=AXE)
        n = await pg.evaluate("async () => (await axe.run(document, {runOnly: {type: 'rule', values: ['region', 'landmark-one-main', 'bypass']}})).violations.reduce((a, v) => a + v.nodes.length, 0)")
        if n: reg.append([path, n])
    check(engine, 'axe landmark rules (region, one main, bypass): 0 problems on every page', not reg, json.dumps(reg))
    await pg.goto(U + 'learn/#/c/gravity'); await pg.wait_for_timeout(1500)
    links = await pg.evaluate("[...document.querySelectorAll('.kcard h4')].some(h => h.textContent === 'Try it') && [...document.querySelectorAll('.kcard a')].some(a => /\\/solar\\/|black-hole/.test(a.href))")
    check(engine, 'concept card at the default level shows "Try it" links to the labs that use it (gravity)', links)
    await ctx.close()
    ctx = await newctx(b, viewport={'width': 390, 'height': 844}); pg = await ctx.new_page()
    await pg.goto(U + 'history/'); await pg.wait_for_timeout(1500)
    small = await pg.evaluate("[...document.querySelectorAll('#tl .dot')].map(a => a.getBoundingClientRect()).filter(r => r.width < 24 || r.height < 24).length")
    total = await pg.evaluate("document.querySelectorAll('#tl .dot').length")
    ovl = await pg.evaluate("""(() => { const c = [...document.querySelectorAll('#tl .dot circle[fill=transparent]')].map(e => [+e.getAttribute('cx'), +e.getAttribute('cy'), +e.getAttribute('r')]); let n = 0;
        for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) if (Math.hypot(c[i][0] - c[j][0], c[i][1] - c[j][1]) < c[i][2] + c[j][2]) n++; return n; })()""")
    check(engine, f'history at 390 px: timeline targets at least 24 × 24 px ({total - small} of {total}) and no two targets overlap ({ovl} overlapping pairs)', total and not small and not ovl)
    await pg.goto(U + 'math/'); await pg.wait_for_timeout(1200)
    lw = await pg.evaluate("(() => { const w = document.querySelector('.logwrap'); return w.tabIndex === 0 && !!w.getAttribute('aria-label') && w.scrollWidth > w.clientWidth; })()")
    check(engine, 'maths at 390 px: the sideways-scrolling chart can be reached and scrolled with the keyboard', lw)
    await ctx.close()
    ctx = await newctx(b, viewport={'width': 1400, 'height': 900}, reduced_motion='reduce'); pg = await ctx.new_page()
    await pg.goto(U); await pg.wait_for_function('window.__gxReady', timeout=60000); t1 = await pg.evaluate('window.__gx.S.tF'); await pg.wait_for_timeout(1500); t2 = await pg.evaluate('window.__gx.S.tF')
    await pg.goto(U + 'black-hole/'); await pg.wait_for_function('window.__bhReady', timeout=60000); bh = await pg.locator('#bhPause').inner_text()
    check(engine, 'reduced motion: the Milky Way and Black Hole simulations start paused (Play button shown)', t1 == t2 and bh.strip() == 'Play', f'{t1} {t2} {bh!r}')
    await pg.goto(U + 'dark-matter/'); await pg.wait_for_timeout(2500)
    snap = "(() => { const c = document.querySelector('#cTank'); const g = document.createElement('canvas'); g.width = c.width; g.height = c.height; g.getContext('2d').drawImage(c, 0, 0); return g.toDataURL(); })()"
    a1 = await pg.evaluate(snap); await pg.wait_for_timeout(1500); a2 = await pg.evaluate(snap)
    check(engine, 'reduced motion: the Dark Matter ripple tank holds still', a1 == a2)
    await ctx.close()
    ctx = await newctx(b, viewport={'width': 390, 'height': 844}, reduced_motion='reduce'); pg = await ctx.new_page()
    await pg.goto(U + 'black-hole/'); await pg.wait_for_function('window.__bhReady', timeout=60000)
    vis = await pg.evaluate("(() => { const b = document.getElementById('bhPause'); return !!b.offsetParent && b.textContent.trim() === 'Play'; })()")
    await pg.evaluate("document.getElementById('bhPause').click()"); await pg.wait_for_timeout(200)
    check(engine, 'reduced motion at 390 px: the Black Hole Play button is visible and starts the motion', vis and (await pg.locator('#bhPause').inner_text()).strip() == 'Pause')
    # Dark Matter parameter space: the design limits and the coherence bend change the verdict as the maths says.
    ctx2 = await newctx(b, viewport={'width': 1300, 'height': 900}); pg = await ctx2.new_page()
    await pg.goto(U + 'dark-matter/'); await pg.wait_for_timeout(2500)
    async def setv(sel, v): await pg.evaluate(f"(() => {{ const e = document.querySelector('{sel}'); e.value = '{v}'; e.dispatchEvent(new Event('input', {{bubbles: true}})); }})()")
    v0 = await pg.locator('#spSteps li').last.inner_text()
    await setv('#spT', '6'); v1 = await pg.locator('#spSteps li').last.inner_text()          # 12-day run: a 48-day wobble is too slow
    await setv('#spT', '7.5'); await setv('#spDt', '4.9'); await setv('#spT', '3.6'); v2 = await pg.locator('#spSteps li').last.inner_text()
    await setv('#spT', '8.5'); await setv('#spDt', '0'); await pg.evaluate("document.getElementById('spPair').value = 'th'; document.getElementById('spPair').dispatchEvent(new Event('change'))")
    steps = await pg.evaluate("document.getElementById('spSteps').textContent")  # equations are hidden until switched on
    check(engine, 'Dark Matter parameter space: verdict follows the design (detectable by default; too slow for a 12-day run; too few readings; thorium uses the measured ΔK 5900)',
          v0.startswith('Verdict: detectable') and 'longer than your whole run' in v1 and 'too few readings' in v2 and '5900' in steps, f'{v0[:40]!r} {v1[:40]!r} {v2[:40]!r}')
    await pg.select_option('#lang', 'es'); await pg.wait_for_timeout(400)
    es = await pg.locator('#space').inner_text()
    check(engine, 'Dark Matter parameter space in Spanish: no English left, decimal commas', not any(w in es for w in ['Verdict', 'wobble', 'Clock pair', 'Run lasts', 'Why quantum']) and '0,40' in es)
    await ctx2.close()
    await b.close()

async def run_find(p, engine):
    """Milky Way explorer: the Sun, the solar system and the neighbour galaxies can be found (audit finding C1)."""
    proxy = os.environ.get('HTTPS_PROXY'); kw = dict(proxy={'server': proxy, 'bypass': '127.0.0.1,localhost'} if proxy else None)
    b = await (p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], **kw) if engine == 'chromium' else p.webkit.launch(**kw))
    U = f'http://127.0.0.1:{PORT}/'
    for vw, vh in ((1400, 900), (390, 844)):
        ctx = await newctx(b, viewport={'width': vw, 'height': vh}); pg = await ctx.new_page()
        await pg.goto(U); await pg.wait_for_function('window.__gxReady', timeout=60000); await pg.wait_for_timeout(800)
        r = await pg.evaluate("""() => { const g = window.__gx, V = g.camera.position.constructor, a = Math.PI * 0.25, v = new V(26 * Math.cos(a), 0.4, 26 * Math.sin(a)).project(g.camera);
            const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight, e = document.elementFromPoint(x, y);
            return { canvas: !!e && e.tagName === 'CANVAS', lg: g.LG.grp.visible, sw: document.getElementById('ly-lg').checked }; }""")
        check(engine, f'Milky Way {vw}px: on load the Sun is in open view (not under a panel), and the galaxy switch matches what is drawn', r['canvas'] and r['lg'] == r['sw'], json.dumps(r))
        await ctx.close()
    ctx = await newctx(b, viewport={'width': 1400, 'height': 900}); pg = await ctx.new_page()
    await pg.goto(U); await pg.wait_for_function('window.__gxReady', timeout=60000)
    await pg.focus('#labels .lab.sun'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(600)
    focus_ok = await pg.evaluate("document.activeElement && document.activeElement.id === 'hScale'")
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
    esc_ok = await pg.evaluate("document.getElementById('scaleNote').hidden && document.activeElement && document.activeElement.tagName === 'BUTTON'")
    check(engine, 'Milky Way: the Sun label works from the keyboard; focus moves into the note; Escape closes it and returns focus to a button', focus_ok and esc_ok, f'{focus_ok} {esc_ok}')
    await pg.click('[data-v=sun]'); await pg.wait_for_timeout(600)
    note = await pg.evaluate("(() => { const n = document.getElementById('scaleNote'); return !n.hidden && !!n.querySelector('a[href=\"solar/\"]') && !!n.querySelector('a[href=\"pale-blue-dot/\"]'); })()")
    check(engine, 'Milky Way: clicking the Sun explains why the solar system is too small to draw and links to the Solar system lab and Pale Blue Dot', note)
    await ctx.close()
    ctx = await newctx(b, viewport={'width': 1400, 'height': 900}); pg = await ctx.new_page()
    await pg.goto(U + '?z=1'); await pg.wait_for_function('window.__gxReady', timeout=60000); await pg.wait_for_timeout(800)
    D = "window.__gx.camera.position.distanceTo(window.__gx.controls.target)"
    d0 = await pg.evaluate(D); await pg.click('#zIn'); await pg.click('#zIn'); await pg.wait_for_timeout(900); d1 = await pg.evaluate(D)
    check(engine, 'Milky Way zoom: two clicks on + bring the camera to about half the distance', 0.35 < d1 / d0 < 0.65, f'{d0:.0f} -> {d1:.0f}')
    await pg.mouse.move(1050, 280)
    for _ in range(6): await pg.mouse.wheel(0, -200); await pg.wait_for_timeout(80)
    await pg.wait_for_timeout(600); tg = await pg.evaluate("window.__gx.controls.target.length()")
    check(engine, 'Milky Way zoom: scrolling zooms toward the pointer, not only toward the galaxy centre', tg > 1, f'target moved {tg:.1f}')
    await pg.select_option('#focus', 'm31'); await pg.wait_for_timeout(5000)
    labs = await pg.evaluate("[...document.querySelectorAll('#labels .lab')].filter(e => e.style.display === 'block').map(e => e.textContent)")
    check(engine, '"Focus on" Andromeda glides there and its label is shown', any('Andromeda' in l for l in labs), json.dumps(labs[:6]))
    await ctx.close()
    LABS = """[...document.querySelectorAll('#labels .lab')].filter(e => e.style.display === 'block').map(e => { const r = e.getBoundingClientRect(); return [e.textContent, r.left, r.top, r.right, r.bottom]; })"""
    for vw, vh in ((1400, 900), (390, 844)):
        ctx = await newctx(b, viewport={'width': vw, 'height': vh}); pg = await ctx.new_page()
        await pg.goto(U); await pg.wait_for_function('window.__gxReady', timeout=60000); await pg.wait_for_timeout(1500)
        await pg.evaluate("document.querySelector('#views [data-v=local]').click()")
        try: await pg.wait_for_function(f"(({LABS}).filter(l => /Milky Way|Andromeda|Triangulum/.test(l[0])).length >= 3)", timeout=45000)
        except Exception: pass
        await pg.wait_for_timeout(500); labs = await pg.evaluate(LABS)
        ov = [(a[0], c[0]) for i, a in enumerate(labs) for c in labs[i + 1:] if a[1] < c[3] and a[3] > c[1] and a[2] < c[4] and a[4] > c[2]]
        offs = [a[0] for a in labs if a[1] < 0 or a[3] > vw or a[2] < 0 or a[4] > vh]
        check(engine, f'Milky Way {vw}px: the "Neighbour galaxies" view names our galaxy and at least 4 neighbours, with no overlapping or cut-off labels', len(labs) >= 5 and any('Milky Way' in a[0] for a in labs) and not ov and not offs, json.dumps([a[0] for a in labs]) + f' overlaps={ov} offscreen={offs}')
        await ctx.close()
    await b.close()

async def run_ladder(p, engine):
    """Milky Way Explorer scale ladder: Milky Way → Sun's neighbourhood → Solar system → one planet; Hide panels toggle."""
    proxy = os.environ.get('HTTPS_PROXY'); kw = dict(proxy={'server': proxy, 'bypass': '127.0.0.1,localhost'} if proxy else None)
    b = await (p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], **kw) if engine == 'chromium' else p.webkit.launch(**kw))
    U = f'http://127.0.0.1:{PORT}/'
    VIS = "[...document.querySelectorAll('#labels .lab')].filter(e => e.style.display === 'block').map(e => e.textContent)"
    ctx = await newctx(b, viewport={'width': 1400, 'height': 900}); pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto(U + '?lad=1'); await pg.wait_for_function('window.__gxReady', timeout=60000); await pg.wait_for_timeout(800)
    await pg.select_option('#focus', 'sun'); await pg.wait_for_timeout(2500)
    for _ in range(14): await pg.click('#zIn'); await pg.wait_for_timeout(40)
    await pg.wait_for_timeout(2500); lv = await pg.evaluate('window.__gx.LV'); labs = await pg.evaluate(VIS)
    check(engine, 'Scale ladder: zooming past the closest view of the Sun steps into the Sun\'s neighbourhood, which names nearby stars (Alpha Centauri, Sirius)', lv == 'near' and any('Alpha Centauri' in l for l in labs) and any('Sirius' in l for l in labs), f'{lv} {labs[:5]}')
    await axe(pg, engine, "Milky Way Explorer: Sun's neighbourhood")
    for _ in range(30): await pg.click('#zIn'); await pg.wait_for_timeout(30)
    await pg.wait_for_timeout(2500); lv = await pg.evaluate('window.__gx.LV'); labs = await pg.evaluate(VIS)
    eight = ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune']
    check(engine, 'Scale ladder: zooming further steps into the solar system, which labels all eight planets', lv == 'solar' and all(n in labs for n in eight), f'{lv} {labs}')
    pos = await pg.evaluate("(() => { const p = window.__gx.LAD.pos; return Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v.length()])); })()")
    check(engine, 'Solar system: planets sit at their real distances from the Sun (Earth about 1 au, Jupiter about 5, Neptune about 30)', 0.98 < pos['earth'] < 1.02 and 4.9 < pos['jupiter'] < 5.5 and 29.7 < pos['neptune'] < 30.4, json.dumps({k: round(v, 2) for k, v in pos.items()}))
    await axe(pg, engine, 'Milky Way Explorer: solar system')
    await pg.click('#solList [data-p=saturn]'); await pg.wait_for_timeout(1500)
    t = await pg.locator('#lvCard').inner_text()
    check(engine, 'Planet view: Saturn opens with NASA fact-sheet values (120,536 km; 274 known moons) and focus moves to its heading', 'Saturn' in t and '120,536 km' in t and '274' in t and await pg.evaluate("document.activeElement.id === 'lvTitle'"), t[:200])
    await axe(pg, engine, 'Milky Way Explorer: planet view')
    await pg.click('#lvOut'); await pg.wait_for_timeout(1500)
    for _ in range(30): await pg.click('#zOut'); await pg.wait_for_timeout(30)
    await pg.wait_for_timeout(2500); lv1 = await pg.evaluate('window.__gx.LV')
    await pg.click('#ladder [data-lv=galaxy]'); await pg.wait_for_timeout(1200); lv2 = await pg.evaluate('window.__gx.LV')
    check(engine, 'Scale ladder: zooming out past the farthest view steps back up, and the top bar returns to the Milky Way', lv1 == 'near' and lv2 == 'galaxy', f'{lv1} {lv2}')
    await pg.click('#cleanBtn'); await pg.wait_for_timeout(200)
    hid = await pg.evaluate("['panel', 'hud', 'views', 'ladder'].every(i => getComputedStyle(document.getElementById(i)).display === 'none') && getComputedStyle(document.getElementById('cleanBtn')).display !== 'none'")
    await pg.keyboard.press('h'); await pg.wait_for_timeout(200)
    back = await pg.evaluate("getComputedStyle(document.getElementById('panel')).display !== 'none' && document.getElementById('cleanBtn').getAttribute('aria-pressed') === 'false'")
    check(engine, '"Hide panels" hides every floating panel, leaves one button to bring them back, and the H key toggles it', hid and back, f'{hid} {back}')
    check(engine, 'Scale ladder: no script errors', not errs, str(errs[:3]))
    await ctx.close()
    for lang in ('es', 'ht'):
        ctx = await newctx(b, viewport={'width': 1400, 'height': 900}); pg = await ctx.new_page()
        await pg.add_init_script(f"localStorage.setItem('ule.lang', '{lang}')")
        await pg.goto(U + f'?ladl={lang}'); await pg.wait_for_function('window.__gxReady', timeout=60000); await pg.wait_for_timeout(800)
        for lv in ('near', 'solar'):
            await pg.evaluate(f"window.__gx.setLevel('{lv}')"); await pg.wait_for_timeout(900)
        for pid in ('mercury', 'earth', 'saturn', 'uranus', 'pluto', 'eris'):
            await pg.evaluate(f"window.__gx.setLevel('planet', {{ planet: '{pid}' }})"); await pg.wait_for_timeout(500)
        miss = await pg.evaluate('[...(window.__i18nMissing || [])]')
        check(engine, f'Scale ladder in {lang}: every new label, card and button is translated', not miss, str(miss[:5]))
        await ctx.close()
    await b.close()

async def run_pbd(p, engine):
    """Pale Blue Dot module: real NASA pictures load with credits; depth levels; keyboard-only use; calm view; sound clean-up; touch targets; AAA contrast."""
    proxy = os.environ.get('HTTPS_PROXY'); kw = dict(proxy={'server': proxy, 'bypass': '127.0.0.1,localhost'} if proxy else None)
    b = await (p.chromium.launch(executable_path='/usr/bin/google-chrome', **kw) if engine == 'chromium' else p.webkit.launch(**kw))
    ctx = await newctx(b, viewport={'width': 1280, 'height': 900}); pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    U = f'http://127.0.0.1:{PORT}/pale-blue-dot/'
    await pg.goto(U); await pg.wait_for_function('window.__pbdReady'); await pg.evaluate("document.getElementById('showAll').click(); document.querySelector('[data-stage=\"2\"]').click()"); await pg.locator('#s2 figure img').scroll_into_view_if_needed(); await pg.wait_for_timeout(1500)
    imgs = await pg.evaluate("[...document.images].map(i => ({ok: i.complete && i.naturalWidth > 0, alt: i.alt}))")
    check(engine, 'Pale Blue Dot: all 4 NASA pictures load; each description names its PIA catalogue number and NASA/JPL-Caltech', len(imgs) == 4 and all(i['ok'] and 'PIA' in i['alt'] and 'NASA/JPL-Caltech' in i['alt'] for i in imgs), json.dumps(imgs)[:300])
    t = {}
    for d in ('explorer', 'standard', 'deep'):
        await pg.click(f'[data-depth={d}]'); t[d] = await pg.locator('#c1').inner_text()
    check(engine, 'Pale Blue Dot: the three depth levels change the explanation (Explorer game, Deep dive numbers)', 'Tap where you think it is' in t['explorer'] and '9.3 microradians' in t['deep'] and len({*t.values()}) == 3)
    await pg.goto(U + '?k=1#step-1'); await pg.wait_for_function('window.__pbdReady'); await pg.wait_for_timeout(300)
    await pg.focus('#viewer'); await pg.keyboard.press('e'); await pg.wait_for_timeout(200)
    kb1 = 'Centred on Earth' in await pg.locator('#live').inner_text()
    await pg.focus('#next'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(100)
    kb2 = await pg.locator('#stepTxt').inner_text() == 'Step 2 of 4' and await pg.evaluate("document.activeElement && document.activeElement.id === 'h2s'")
    await pg.focus('[data-stage="3"]'); await pg.keyboard.press('Space'); await pg.focus('[data-f="0"]'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(100)
    kb3 = 'violet and blue' in await pg.locator('#rgbOut').inner_text()
    check(engine, 'Pale Blue Dot: keyboard only — E centres the magnifier on Earth and announces it; Enter moves to step 2; Space and Enter work the filter buttons', kb1 and kb2 and kb3, f'{kb1} {kb2} {kb3}')
    await pg.goto(U + '?c=1#step-1'); await pg.wait_for_function('window.__pbdReady'); await pg.click('#calm'); await pg.locator('#viewer').scroll_into_view_if_needed(); bb = await pg.locator('#viewer').bounding_box()
    await pg.mouse.move(bb['x'] + 100, bb['y'] + 100); await pg.mouse.move(bb['x'] + 200, bb['y'] + 150); await pg.wait_for_timeout(100)
    calm_still = await pg.evaluate("getComputedStyle(document.getElementById('loupe')).display === 'none'")
    await pg.mouse.click(bb['x'] + 200, bb['y'] + 150); await pg.wait_for_timeout(100)
    calm_pin = await pg.evaluate("getComputedStyle(document.getElementById('loupe')).display === 'block'")
    await pg.click('#calm')
    check(engine, 'Pale Blue Dot: calm view — hovering does not move the magnifier; a click places it', calm_still and calm_pin, f'{calm_still} {calm_pin}')
    await pg.click('#sonify'); await pg.wait_for_timeout(300); await pg.keyboard.press('ArrowRight'); await pg.keyboard.press('e'); await pg.wait_for_timeout(300)
    on_state = await pg.evaluate('window.__pbdAudio && window.__pbdAudio.state'); await pg.click('#sonify'); await pg.wait_for_timeout(300)
    off_state = await pg.evaluate('window.__pbdAudio && window.__pbdAudio.state')
    check(engine, 'Pale Blue Dot: sound starts only when asked and its audio engine is closed when switched off', off_state == 'closed' and on_state in ('running', 'suspended') and not errs, f'{on_state} → {off_state} {errs[:2]}')
    await pg.goto(U + '?g=1#step-1'); await pg.wait_for_function('window.__pbdReady'); await pg.click('[data-depth=explorer]')
    await pg.focus('#viewer'); await pg.keyboard.press('Enter'); await pg.keyboard.press('e'); await pg.wait_for_timeout(150)
    nowin = 'Not there' in await pg.locator('#hunt').inner_text() and await pg.locator('#toEarth').is_hidden()
    await pg.click('[data-depth=standard]'); await pg.evaluate("document.getElementById('showAll').click()"); await pg.click('[data-body=earth]')
    tele = await pg.locator('#tele').inner_text()
    check(engine, 'Pale Blue Dot: the Explorer game cannot be won without searching; Earth shows NASA exposure times 0.72 / 0.48 / 0.72 s', nowin and '0.48 s (green)' in tele, f'{nowin} {tele[:120]!r}')
    await ctx.close()
    m = await newctx(b, viewport={'width': 375, 'height': 800}); mp = await m.new_page(); await mp.goto(U); await mp.wait_for_function('window.__pbdReady')
    await mp.evaluate("document.getElementById('showAll').click(); document.querySelector('[data-depth=explorer]').click()"); await mp.wait_for_timeout(300)
    small = await mp.evaluate("""[...document.querySelectorAll('#bar button, main button, main input, main summary, .links a')].filter(e => e.offsetParent).map(e => [e.id || e.textContent.trim().slice(0, 20), Math.round(e.getBoundingClientRect().width), Math.round(e.getBoundingClientRect().height)]).filter(([, w, h]) => w < 48 || h < 48)""")
    over = await mp.evaluate('document.documentElement.scrollWidth > innerWidth + 1')
    check(engine, 'Pale Blue Dot at 375 px: every control is at least 48 × 48 px and nothing overflows sideways', not small and not over, json.dumps(small)[:300])
    await mp.add_script_tag(path=AXE)
    aaa = await mp.evaluate("""async () => { const r = await axe.run(document, {runOnly: {type: 'rule', values: ['color-contrast-enhanced']}}); return r.violations.flatMap(v => v.nodes.map(n => n.target.join(' '))); }""")
    check(engine, 'Pale Blue Dot: all text reaches 7:1 contrast (WCAG AAA)', not aaa, json.dumps(aaa)[:300])
    await axe(mp, engine, 'Pale Blue Dot at 375 px')
    await b.close()

async def run_apps(p, engine):
    proxy = os.environ.get('HTTPS_PROXY'); kw = dict(proxy={'server': proxy, 'bypass': '127.0.0.1,localhost'} if proxy else None)
    b = await (p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], **kw) if engine == 'chromium' else p.webkit.launch(**kw))
    ctx = await newctx(b, viewport={'width': 1400, 'height': 900}); pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    B = f'http://127.0.0.1:{PORT}/'
    # Galaxy
    await pg.goto(B + '#tour=6'); await pg.wait_for_function('window.__shell', timeout=30000); await pg.wait_for_timeout(1500)
    check(engine, 'galaxy: deep link opens tour step 7', await pg.evaluate('window.__gx.tourI') == 6)
    term = pg.locator('#tourBody .kterm').first
    check(engine, 'galaxy: tour text is hyperlinked from the registry', await pg.locator('#tourBody .kterm').count() >= 1)
    t0 = await pg.evaluate('window.__gx.S.sim'); await term.click(); await pg.wait_for_timeout(1200)
    check(engine, 'galaxy: term opens inspector drawer', await pg.evaluate("document.getElementById('kdrawer').classList.contains('open')"))
    check(engine, 'galaxy: simulation keeps running while inspecting', await pg.evaluate('window.__gx.S.sim') > t0 and await pg.evaluate('window.__gx.tourI') == 6)
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
    check(engine, 'galaxy: Escape closes drawer', not await pg.evaluate("document.getElementById('kdrawer').classList.contains('open')"))
    await pg.locator('[data-shell=concepts]').click(); await pg.locator('#kq').fill('orbit'); await pg.wait_for_timeout(200)
    check(engine, 'galaxy: concept search in the shell', await pg.locator('#kres .kterm[data-c=orbit]').count() == 1)
    await pg.keyboard.press('Escape'); await axe(pg, engine, 'Milky Way app')
    # Phase 1: dust, molecular clouds, Local Group, sky from Earth
    st = await pg.evaluate("""() => { const g = window.__gx; return { dust: !!g.G.dust && g.G.dust.visible, gmc: !!g.G.gmc && g.G.gmc.visible, n: g.LG.list.length,
        d: Object.fromEntries(g.LG.list.map(x => [x.id, Math.hypot(x.pos.x - g.SUN0.x, x.pos.y, x.pos.z - g.SUN0.z)])) }; }""")
    check(engine, 'galaxy: dust lanes and molecular clouds drawn', st['dust'] and st['gmc'])
    check(engine, 'galaxy: five Local Group galaxies at catalogue distance from the Sun', st['n'] == 5 and abs(st['d']['m31'] - 2500) < 1e-3 and abs(st['d']['lmc'] - 161.7) < 1e-3 and abs(st['d']['m33'] - 2640) < 1e-3, json.dumps(st['d']))
    await pg.goto(B + '#view=local')
    try: await pg.wait_for_function('window.__gx.camera.position.length() > 1500', timeout=15000)
    except Exception: pass
    dist = await pg.evaluate('window.__gx.camera.position.length()')
    check(engine, 'galaxy: Local Group view flies out to the neighbours', dist > 1500, f'{dist:.0f}')
    await pg.goto(B + '#sky=1'); await pg.wait_for_function('window.__shell', timeout=30000); await pg.wait_for_timeout(1500)
    check(engine, 'galaxy: sky chart opens from a deep link', await pg.evaluate("document.getElementById('sky').open"))
    lst = await pg.locator('#skyList').text_content()
    check(engine, 'sky: text list names figures, cultures and sources', all(k in lst for k in ['Emu in the Sky', 'Kamilaroi', 'Yacana', 'Quechua', 'Fuller', 'Urton']), lst[:120])
    px = await pg.evaluate("""() => { const c = document.getElementById('skyCv'), g = c.getContext('2d'); const sum = () => { const d = g.getImageData(0,0,c.width,c.height).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i+1]; return s; };
        const a = sum(); document.querySelectorAll('#sky [data-dc]').forEach(i => { i.checked = false; i.dispatchEvent(new Event('change')); }); const b = sum();
        document.querySelectorAll('#sky [data-dc]').forEach(i => { i.checked = true; i.dispatchEvent(new Event('change')); }); return [a, b]; }""")
    flip = await pg.evaluate("(() => { const x = window.__sky.lx; return [x(315.73), x(300.13)]; })()")
    check(engine, 'sky: chart is not mirrored (α Centauri left of Acrux, as on the sky)', flip[0] < flip[1], str(flip))
    check(engine, 'sky: Yacana does not include the Coalsack (that is Yutu)', await pg.evaluate("!window.__sky.DC.find(d => d.id === 'yacana').path.some(p => p.id === 'coalsack')"))
    check(engine, 'sky: figure outlines can be switched off and on', px[0] > px[1], str(px))
    await axe(pg, engine, 'sky chart dialog')
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
    check(engine, 'sky: Escape closes the chart and clears the link', not await pg.evaluate("document.getElementById('sky').open") and 'sky=1' not in pg.url)
    # Star stuff (Phase 3)
    await pg.goto(B + 'stuff/#zoom=-5'); await pg.wait_for_function('window.__shell', timeout=30000); await pg.wait_for_timeout(800)
    check(engine, 'star stuff: zoom deep link shows a red blood cell', 'Red blood cell' in (await pg.locator('#scaleCv').get_attribute('aria-label')))
    check(engine, 'star stuff: 92 element buttons', await pg.locator('#ptable button').count() == 92)
    await pg.locator('#ptable button[data-z="26"]').click(); fe = await pg.locator('#elInfo').inner_text()
    check(engine, 'star stuff: iron shows its origins and its role in haemoglobin', 'white dwarf' in fe and 'haemoglobin' in fe, fe[:80])
    await pg.locator('#ptable button[data-z="43"]').click(); tc = await pg.locator('#elInfo').inner_text()
    check(engine, 'star stuff: technetium shows the 1952 red-giant discovery', '1952' in tc and 'traces' in tc, tc[:80])
    await pg.locator('#molList button[data-m="h2o"]').click(); await pg.wait_for_timeout(200)
    check(engine, 'star stuff: water has exactly 2 bonds (no false H–H bond)', await pg.locator('#molSvg line').count() == 2)
    asp = await pg.evaluate("(() => { const c = document.getElementById('scaleCv'); return [c.width / c.height, c.clientWidth / c.clientHeight]; })()")
    check(engine, 'star stuff: zoom canvas drawn at its displayed shape (circles stay round)', abs(asp[0] - asp[1]) < 0.02, str(asp))
    await pg.locator('#ptable button[data-z="26"]').focus(); await pg.keyboard.press('ArrowRight')
    check(engine, 'star stuff: arrow keys move through the table (Fe → Co)', await pg.evaluate("document.activeElement.dataset.z") == '27')
    await pg.locator('#molList button[data-m="ch4"]').click(); await pg.wait_for_timeout(200)
    nb = await pg.locator('#molSvg line').count(); tag = await pg.locator('#molFacts .tag').inner_text()
    check(engine, 'star stuff: methane has 4 bonds and is labelled organic', nb == 4 and tag == 'Organic', f'{nb} {tag}')
    await pg.locator('#molList button[data-m="nacl"]').click(); await pg.wait_for_timeout(200)
    check(engine, 'star stuff: salt crystal draws the 54 lattice edges of a 3×3×3 block', await pg.locator('#molSvg line').count() == 54)
    check(engine, 'star stuff: page text hyperlinked to concepts', await pg.locator('#intro .kterm').count() >= 1)
    await axe(pg, engine, 'Star stuff')
    # Solar system (Phase 4)
    await pg.goto(B + 'solar/'); await pg.wait_for_function('window.__shell', timeout=30000); await pg.wait_for_timeout(500)
    lap = await pg.evaluate("(() => { const s = window.__solar; s.S.paused = true; s.advance(1.3); const e = s.bodies.find(b => b.p.id === 'earth'); return e.lapMeasured * 365.256; })()")
    check(engine, 'solar: Earth lap measured in the model ≈ 365 days', abs(lap - 365.256) < 1, f'{lap:.2f}')
    areas = await pg.evaluate("(() => { const s = window.__solar, b = s.bodies.find(b => b.p.id === 'earth'); document.getElementById('follow').value = 'mercury'; document.getElementById('follow').onchange({ target: document.getElementById('follow') }); s.advance(0.2); const m = s.bodies.find(b => b.p.id === 'mercury'); return m.slices.filter(x => x && x.length > 3).slice(0, -1).map(sl => s.area([[0, 0], ...sl, [0, 0]])); })()")
    spread = (max(areas) - min(areas)) / max(areas) if len(areas) >= 3 else 1
    check(engine, 'solar: Mercury sweeps equal areas in equal times (spread < 0.5%)', len(areas) >= 3 and spread < 0.005, f'{len(areas)} slices, spread {spread:.4f}')
    await pg.goto(B + 'solar/#lat=36.2&day=355'); await pg.wait_for_timeout(500)
    day = await pg.locator('#sDay').inner_text(); alt = await pg.locator('#sAlt').inner_text()
    check(engine, 'solar: Nashville at the December solstice: 9 h 32 min of daylight, Sun 30.4° at noon', day.startswith('9 h 32') and alt.startswith('30.4°'), f'{day} | {alt}')
    await pg.goto(B + 'solar/#moon=0'); await pg.wait_for_timeout(300)
    check(engine, 'solar: new Moon gives a spring tide', 'Spring tide' in await pg.locator('#tideTxt').inner_text())
    await pg.goto(B + 'stuff/#el=Hg'); await pg.wait_for_timeout(1200)
    check(engine, 'star stuff: the element mercury is not linked to the planet', await pg.evaluate("![...document.querySelectorAll('#elInfo .kterm')].some(e => /mercury/i.test(e.textContent))"))
    await axe(pg, engine, 'Solar system')
    # Physics in the clinic (Phase 5)
    await pg.goto(B + 'medicine/'); await pg.wait_for_function('window.__shell', timeout=30000); await pg.wait_for_timeout(500)
    r = await pg.evaluate("(() => { const m = window.__med; for (let i = 0; i < 4000; i++) m.sweep(); m.drawAvg(); return [parseFloat(document.getElementById('aRes').textContent), parseFloat(document.getElementById('aExp').textContent)]; })()")
    check(engine, 'clinic: averaging 4000 sweeps leaves noise ≈ σ/√N (within 15%)', abs(r[0] / r[1] - 1) < 0.15, str(r))
    await pg.locator('#lodRun').click(); fp = await pg.locator('#lFP').inner_text(); tp = await pg.locator('#lTP').inner_text()
    check(engine, 'clinic: at the limit of detection, few blanks pass and most low samples pass', int(fp.split()[0]) <= 10 and int(tp.split()[0]) >= 48, f'{fp} | {tp}')
    c = await pg.evaluate("(() => { const m = window.__med; for (let i = 0; i < 6000; i++) m.petEvent(); m.drawPet(); return parseFloat(document.getElementById('pC').textContent); })()")
    check(engine, 'clinic: PET back-projection shows the hot spot (contrast > 1.5)', c > 1.5, str(c))
    await pg.locator('[data-w="t2"]').click(); t2 = await pg.locator('#mriTxt').inner_text(); await pg.locator('[data-w="t1"]').click(); t1 = await pg.locator('#mriTxt').inner_text()
    check(engine, 'clinic: T2 weighting makes fluid brightest, T1 makes fat brightest', 'fluid (csf)' in t2 and 'brightest tissue is fat' in t1, f'{t2[:60]} | {t1[:60]}')
    check(engine, 'clinic: 1.5 T scanner shows 63.9 MHz', '63.9 MHz' in await pg.locator('#mriF').inner_text())
    await pg.locator('#mriTR').fill('6000'); await pg.locator('#mriTE').fill('15'); await pg.locator('#mriTE').dispatch_event('input')
    check(engine, 'clinic: long TR with short TE is called proton-density, not T2', 'proton-density' in await pg.locator('#mriTxt').inner_text())
    await pg.goto(B + 'medicine/#pet'); await pg.wait_for_timeout(600)
    check(engine, 'clinic: #pet deep link scrolls to the PET section', await pg.evaluate("Math.abs(document.getElementById('pet').getBoundingClientRect().top) < 80"))
    await axe(pg, engine, 'Physics in the clinic')
    # Maths lens (Phase 6)
    await pg.goto(B + 'math/'); await pg.wait_for_function('window.__shell', timeout=30000); await pg.wait_for_timeout(500)
    await pg.locator('#pvN').fill('7200'); await pg.locator('#pvN').dispatch_event('input')
    pv = await pg.locator('#pvOut').inner_text()
    check(engine, 'maths: 7200 is 18|0|0 in base 20 and 2,0,0 in base 60, with a Maya zero shell', '18 | 0 | 0' in pv and '2,0,0' in pv and await pg.locator('#maya ellipse').count() == 2, pv.replace('\n', ' ')[:120])
    errs3 = await pg.evaluate('window.__steps.map(r => r.maxErr)')
    check(engine, 'maths: at 40 steps per orbit, Verlet energy error < 0.1% while plain Euler > 10%', errs3[2] < 1e-3 and errs3[0] > 0.1 and errs3[1] < errs3[0], str(errs3))
    await pg.locator('#sN').fill('16'); await pg.locator('#sN').dispatch_event('input'); await pg.locator('#sRun').click()
    sd = await pg.evaluate("(() => { const m = window.__math.means, a = m.reduce((x, y) => x + y, 0) / m.length; return Math.sqrt(m.reduce((x, y) => x + (y - a) ** 2, 0) / (m.length - 1)); })()")
    check(engine, 'maths: averages of 16 scatter ≈ 1/√16 = 0.25 (within 10%)', abs(sd / 0.25 - 1) < 0.1, f'{sd:.3f}')
    await pg.locator('#mN').fill('5'); await pg.locator('#mN').dispatch_event('input')
    check(engine, "maths: Mādhava's series with 5 terms is accurate at a right angle", '3.5 × 10⁻⁶' in await pg.locator('#mOut').inner_text(), await pg.locator('#mOut').inner_text())
    check(engine, 'maths: decibel readout, ×1000 is 30 dB', '30 decibels' in await pg.locator('#dbOut').inner_text())
    await axe(pg, engine, 'Maths lens')
    # Many hands (Phase 7)
    await pg.goto(B + 'history/'); await pg.wait_for_function('window.__shell', timeout=30000); await pg.wait_for_timeout(500)
    n = await pg.evaluate('[window.__hist.items.length, document.querySelectorAll("#cards .hc").length, document.querySelectorAll("#tl a.dot").length]')
    check(engine, 'many hands: every entry has a card and a timeline dot', n[0] >= 30 and n[0] == n[1] == n[2], str(n))
    srcs = await pg.evaluate('[...document.querySelectorAll("#cards .hc")].every(c => c.querySelector(".src") && c.querySelector(".lab"))')
    check(engine, 'many hands: every card shows an evidence label and a source', srcs)
    await pg.goto(B + 'history/#region=africa'); await pg.wait_for_timeout(300)
    af = await pg.evaluate('[...document.querySelectorAll("#cards .hc .meta:first-child")].map(m => m.textContent.includes("Africa"))')
    check(engine, 'many hands: region filter from the address shows only Africa', len(af) >= 4 and all(af), str(len(af)))
    await pg.locator('#kindF [data-k="culture"]').click(); await pg.wait_for_timeout(200)
    cu = await pg.evaluate('[...document.querySelectorAll("#cards .hc .lab")].map(l => l.textContent)')
    check(engine, 'many hands: kind filter shows only cultural knowledge', len(cu) >= 1 and all(c == 'Cultural knowledge' for c in cu), str(cu))
    await pg.locator('#regF [data-r="all"]').click(); await pg.locator('#kindF [data-k="all"]').click(); await pg.locator('#tl a.dot').first.focus(); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(900)
    check(engine, 'many hands: a timeline dot opens its card from the keyboard', await pg.evaluate("document.activeElement.classList.contains('hc')"))
    await pg.goto(B + 'history/#region=__proto__&kind=constructor'); await pg.reload(); await pg.wait_for_timeout(600)
    check(engine, 'many hands: invalid filter values in the address fall back to all entries', await pg.evaluate('window.__hist.shown().length === window.__hist.items.length'))
    await axe(pg, engine, 'Many hands')
    # Reflection (Phase 8): optional and opt-in
    await pg.goto(B + 'reflect/'); await pg.evaluate("localStorage.removeItem('reflect-open')"); await pg.reload(); await pg.wait_for_timeout(400)
    check(engine, 'reflection: closed by default, nothing shown until opted in', await pg.locator('#body').is_hidden() and await pg.locator('.ps').count() == 0)
    await axe(pg, engine, 'Reflection gate')
    await pg.locator('#open').click(); await pg.wait_for_timeout(400)
    ps = await pg.locator('.ps').count(); labs = await pg.evaluate('[...document.querySelectorAll(".ps .lab")].map(l => l.textContent)')
    check(engine, 'reflection: opening shows labelled passages in three movements', ps >= 9 and await pg.locator('.mv').count() == 3 and all(l in ('Faith tradition', 'Philosophy') for l in labs), f'{ps} passages')
    check(engine, 'reflection: focus moves to the first heading; the science concept layer is never loaded here', await pg.evaluate("document.activeElement.id === 'h-wonder' && !performance.getEntriesByType('resource').some(r => /shared\\/(kn|shell)\\.js|registry\\.json/.test(r.name))"))
    check(engine, 'reflection: scripture passages carry no links to science pages', await pg.evaluate("[...document.querySelectorAll('.ps')].filter(a => a.querySelector('.lab.theology')).every(a => ![...a.querySelectorAll('.pause a')].length)"))
    await axe(pg, engine, 'Reflection open')
    await pg.locator('#close').click(); await pg.wait_for_timeout(200)
    check(engine, 'reflection: can be closed again and the choice is remembered as closed', await pg.locator('#body').is_hidden() and await pg.evaluate("localStorage.getItem('reflect-open') === null"))
    # Black hole
    await pg.goto(B + 'black-hole/#mode=hover&r=3'); await pg.wait_for_function('window.__shell', timeout=30000); await pg.wait_for_timeout(1500)
    st = await pg.evaluate('({h: window.__bh.hover, x: window.__bh.x})')
    check(engine, 'black hole: deep link hover at 3 M', st['h'] and abs(st['x'] - 3) < 1e-6, str(st))
    rate = await pg.locator('#hRate').inner_text(); check(engine, 'black hole: clock rate at 3 M is 58% (√(1−2/3))', rate.strip() == '58%', rate)
    await pg.goto(B + 'black-hole/#lesson=0'); await pg.wait_for_timeout(1500)
    lt = pg.locator('#lessonBody .kterm').first; check(engine, 'black hole: lesson text hyperlinked', await lt.count() == 1)
    t0 = await pg.evaluate('window.__bh.t'); await lt.click(); await pg.wait_for_timeout(1000)
    check(engine, 'black hole: inspector opens and flight keeps running', await pg.evaluate("document.getElementById('kdrawer').classList.contains('open')") and await pg.evaluate('window.__bh.t') > t0)
    await pg.keyboard.press('Escape'); await axe(pg, engine, 'Black Hole Lab')
    # Phase 2: instruments, clock split, arrows, energy, redshift
    await pg.goto(B + 'black-hole/#mode=hover&r=3'); await pg.wait_for_timeout(1200)
    sp = await pg.evaluate("[...['iGravV','iSpdV','iTotV']].map(i => document.getElementById(i).textContent)")
    check(engine, 'instruments: hovering at 3 M, gravity 58%, speed 100%, both 58%', sp == ['58%', '100%', '58%'], str(sp))
    await pg.goto(B + 'black-hole/#lesson=3'); await pg.wait_for_timeout(600)
    await pg.locator('#lc2').click(); await pg.wait_for_timeout(1500)
    vals = await pg.evaluate("(() => { const S = window.__bh, r = Math.hypot(S.x, S.z), v = Math.hypot(S.vx, S.vz); return { r, v, g: Math.sqrt(1 - 2 / r), s: Math.sqrt(1 - v * v), tot: parseFloat(document.getElementById('iTotV').textContent), lesson: document.querySelector('#lessonBody h3').textContent, inLesson: !!document.querySelector('#lessonCtl #inst') }; })()")
    check(engine, 'instruments: orbit split shown inside the "Two reasons" lesson and multiplies', vals['inLesson'] and vals['lesson'] == 'Two reasons clocks slow' and abs(vals['tot'] - 100 * vals['g'] * vals['s']) < 1.5, json.dumps(vals))
    await pg.locator('#panel .tabs button[data-p=fly]').click(); await pg.wait_for_timeout(400)
    check(engine, 'instruments: return to Free flight after a lesson and stay visible', await pg.evaluate("document.getElementById('instHome').contains(document.getElementById('inst')) && !!document.getElementById('inst').offsetParent"))
    await pg.goto(B + 'black-hole/#mode=hover&r=3'); await pg.wait_for_timeout(1000)
    feel = await pg.locator('#iFeel').inner_text()
    check(engine, 'instruments: hovering at 3 M of 10 Suns you feel 1.2×10¹¹ g (static-observer formula)', feel.startswith('1.2×10¹¹ g'), feel)
    await pg.goto('about:blank'); await pg.goto(B + 'black-hole/#mode=hover&r=1.9&spin=0.9'); await pg.wait_for_timeout(1200)
    check(engine, 'spin: hovering inside the ergosphere is refused', not await pg.evaluate('window.__bh.hover'))
    await pg.goto(B + 'black-hole/#lesson=5'); await pg.wait_for_timeout(2500)
    arr = await pg.evaluate("(() => { const a = window.__bhx.ARW; return { g: a.grav.visible, m: a.mom.visible, t: a.thr.visible }; })()")
    gdir = await pg.evaluate("(() => { const a = window.__bhx.ARW.grav, S = window.__bh; const y = a.children[0] ? null : null; const up = {x:0,y:1,z:0}; const q = a.quaternion; const dx = 2*(q.x*q.y - q.w*q.z), dy = 1 - 2*(q.x*q.x + q.z*q.z), dz = 2*(q.y*q.z + q.w*q.x); const r = Math.hypot(S.x, S.z); return (dx * -S.x + dz * -S.z) / r; })()")
    check(engine, 'arrows: gravity and momentum shown, gravity points at the hole', arr['g'] and arr['m'] and not arr['t'] and gdir > 0.99, f'{arr} cos={gdir:.3f}')
    e1 = await pg.locator('#iEtxt').inner_text()
    await pg.keyboard.down('w'); await pg.wait_for_timeout(1500); await pg.keyboard.up('w'); await pg.wait_for_timeout(300)
    e2 = await pg.locator('#iEtxt').inner_text(); thr = await pg.evaluate('window.__bh.Ethr')
    check(engine, 'energy: coasting adds nothing; speeding up with the thruster adds energy', 'added 0.0%' in e1 and thr > 0 and 'added' in e2 and 'added 0.0%' not in e2, f'{e1} | {e2}')
    await axe(pg, engine, 'black hole energy lesson')
    await pg.goto(B + 'black-hole/#lesson=8')
    try: await pg.wait_for_function("document.getElementById('iNm').textContent.trim() === '649 nm'", timeout=10000)
    except Exception: pass
    nm = await pg.locator('#iNm').inner_text(); z = await pg.evaluate('window.__bhx.disk.material.uniforms.uZ.value')
    check(engine, 'redshift: hovering at 6 M a 530 nm beacon arrives at 649 nm; disk coloured by redshift', nm.strip() == '649 nm' and z == 1, f'{nm} z={z}')
    await pg.locator('#lc1').click(); await pg.wait_for_timeout(600); nm3 = await pg.locator('#iNm').inner_text()
    check(engine, 'redshift: at 3 M it is stretched into the infrared (918 nm)', nm3.startswith('918 nm') and 'infrared' in nm3, nm3)
    await axe(pg, engine, 'black hole redshift lesson')
    # Dark matter
    await pg.goto(B + 'dark-matter/'); await pg.wait_for_function('window.__shell', timeout=30000); await pg.wait_for_timeout(1500)
    k = pg.locator('.kids .kterm').first; check(engine, 'dark matter: explanations hyperlinked', await k.count() >= 1)
    await k.click(); await pg.wait_for_timeout(500)
    check(engine, 'dark matter: inspector opens', await pg.evaluate("document.getElementById('kdrawer').classList.contains('open')"))
    await pg.keyboard.press('Escape'); await axe(pg, engine, 'Dark Matter Clock Lab')
    check(engine, 'apps: no uncaught script errors', not errs, '; '.join(errs)[:300])
    # Translated lab pages: in Spanish and Haitian Creole every text unit is translated (window.__i18nMissing empty after use),
    # the AI-translation notice shows, the page language is set, and switching back to English restores English.
    for page, probe in TRANSLATED_PAGES:
        for lang in ('es', 'ht'):
            await pg.evaluate(f"localStorage.setItem('ule.lang', '{lang}')"); await pg.goto(B + page); await pg.wait_for_timeout(2500)
            for btn in (await pg.locator('main button:visible, .card button:visible, section button:visible').all())[:40]:
                try: await btn.click(timeout=400); await pg.wait_for_timeout(40)
                except Exception: pass
            for r in await pg.locator('input[type=range]').all():
                try: await r.evaluate('e=>{for(const f of [0,.5,1]){e.value=+e.min+(e.max-e.min)*f;e.dispatchEvent(new Event("input",{bubbles:true}));}}')
                except Exception: pass
            await pg.wait_for_timeout(800)
            miss = await pg.evaluate('[...(window.__i18nMissing || [])]')
            ok = await pg.evaluate(f"document.documentElement.lang === '{lang}' && !!document.querySelector('#tdraft') && document.body.innerText.includes({json.dumps(probe[lang])})")
            check(engine, f'{page} in {lang}: every text translated, notice shown, sample phrase present', ok and not miss, '; '.join(miss)[:300])
        await axe(pg, engine, f'{page} in Haitian Creole')
    # History: entries come translated from the registry, citations stay in their own language and are marked as English.
    await pg.evaluate("localStorage.setItem('ule.lang', 'ht')"); await pg.goto(B + 'history/'); await pg.wait_for_timeout(1500)
    check(engine, 'history in Kreyòl: entries translated from the registry; citations marked as English',
          await pg.evaluate("document.querySelector('#cards').innerText.includes('Onezim pote konesans inokilasyon an Boston') && document.querySelectorAll('#cards .src span[lang=en]').length > 30 && !document.querySelector('#cards').innerText.includes('Onesimus brings')"))
    # Reflection: quotations are our translation, with the cited English text kept and marked as English.
    await pg.evaluate("localStorage.setItem('ule.lang', 'es')"); await pg.goto(B + 'reflect/'); await pg.wait_for_timeout(800)
    await pg.locator('#open').click(); await pg.wait_for_timeout(600)
    check(engine, 'reflection in Spanish: passages translated; each quotation says it is our translation and keeps the English it translates, marked as English',
          await pg.evaluate("document.querySelectorAll('blockquote[lang=en]').length === 6 && document.body.innerText.includes('traducción nuestra del texto inglés de la versión JPS de 1917') && document.body.innerText.includes('Corán 3:190 (con nuestras palabras)')") and not await pg.evaluate('[...window.__i18nMissing]'))
    await pg.locator('#close').click()
    # The browser's own locale must not change how numbers read (a Spanish locale formats 60,189 as 60.189).
    # Each page language is checked under each foreign browser locale, English included.
    WANT = {'es': ('1\u202f234\u202f567', '60\u202f189 días'), 'ht': ('1\u202f234\u202f567', '60\u202f189 jou'), 'en': ('1,234,567', '60,189 days')}
    for loc in ('es-ES', 'fr-HT'):
        lctx = await newctx(b, locale=loc); lp = await lctx.new_page()
        for lang, (w1, w2) in WANT.items():
            await lp.goto(B + 'math/'); await lp.evaluate(f"localStorage.setItem('ule.lang', '{lang}')"); await lp.reload(); await lp.wait_for_timeout(1200)
            await lp.fill('#pvN', '1234567'); await lp.dispatch_event('#pvN', 'input'); await lp.wait_for_timeout(300)
            t1 = await lp.locator('#pvOut').inner_text()
            await lp.goto(B + 'solar/'); await lp.wait_for_timeout(1500); await lp.select_option('#follow', 'neptune'); await lp.wait_for_timeout(500)
            t2 = await lp.locator('#rT').inner_text()
            check(engine, f'browser locale {loc}, page in {lang}: numbers read {w1} and {w2}', w1 in t1 and t2 == w2, f'{t1[:80]!r} {t2!r}')
        await lctx.close()
    # If the 3D library cannot load, the Milky Way page is still translated, including its "did not load" message.
    fctx = await b.new_context(); await fctx.route('https://cdn.jsdelivr.net/**', lambda r: r.abort()); fp = await fctx.new_page()
    await fp.add_init_script("localStorage.setItem('ule.lang', 'es')"); await fp.goto(B); await fp.wait_for_timeout(16000)
    msg = await fp.locator('#loadmsg').inner_text(); miss = await fp.evaluate('[...(window.__i18nMissing || [])]')
    check(engine, 'Milky Way page with the 3D library blocked: page and load-failure message in Spanish', msg.startswith('El motor 3D no se cargó') and not miss, f'{msg[:80]!r} {miss[:3]}')
    await fctx.close()
    await pg.evaluate("localStorage.setItem('ule.lang', 'en')"); await pg.goto(B + TRANSLATED_PAGES[0][0]); await pg.wait_for_timeout(1500)
    check(engine, 'translated pages: English is restored when English is chosen', await pg.evaluate("document.documentElement.lang === 'en' && !document.querySelector('#tdraft')"))
    await b.close()

async def main():
    threading.Thread(target=serve, daemon=True).start()
    while PORT is None: await asyncio.sleep(0.05)
    async with async_playwright() as p:
        for engine in (sys.argv[1:] or ['chromium', 'webkit']):
            await run(p, engine); await run_apps(p, engine); await run_pbd(p, engine); await run_find(p, engine); await run_ladder(p, engine); await run_audit(p, engine)
    fails = [r for r in results if not r[2]]
    print(f"\n{len(results) - len(fails)} of {len(results)} checks passed")
    sys.exit(len(fails))
asyncio.run(main())
