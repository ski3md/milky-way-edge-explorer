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
    ctx = await b.new_context(viewport={'width': 1400, 'height': 900}); pg = await ctx.new_page(); errs = []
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
    await pg.select_option('#lang', 'en')
    check(engine, 'no uncaught script errors', not errs, '; '.join(errs)[:300])
    await ctx.close()

    # Touch: first tap shows definition, second tap opens inspector drawer (narrow screen)
    tctx = await b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=engine == 'chromium')
    tp = await tctx.new_page(); await tp.goto(U + '#/c/gravity'); await tp.wait_for_timeout(1200)
    t1 = tp.locator('#main .kdef .kterm').first; await t1.tap(); await tp.wait_for_timeout(200)
    check(engine, 'touch: first tap shows definition', await tp.locator('#ktip').is_visible())
    check(engine, 'touch: first tap does not navigate away', not await tp.evaluate("document.getElementById('insp').classList.contains('open')"))
    await t1.tap(); await tp.wait_for_timeout(400)
    check(engine, 'touch: second tap opens the concept panel', await tp.evaluate("document.getElementById('insp').classList.contains('open')"))
    await axe(tp, engine, 'mobile concept page')
    await tctx.close()

    # Phase 1 hub: galaxy weighing investigation and cultural-knowledge labelling
    ctx = await b.new_context(viewport={'width': 1400, 'height': 900}); pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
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
    await pg.goto(U + '#/c/dark-constellations?depth=3'); await pg.wait_for_timeout(1200)
    check(engine, 'dark constellations: entries labelled as cultural knowledge', await pg.locator('#main .kev.culture').count() >= 2)
    await axe(pg, engine, 'dark constellations page')
    await ctx.close()

    # Reduced motion: simulations start paused
    rctx = await b.new_context(reduced_motion='reduce'); rp = await rctx.new_page(); await rp.goto(U + '#/c/orbit?depth=4'); await rp.wait_for_timeout(1200)
    check(engine, 'reduced motion: simulation starts paused', (await rp.locator('[data-play]').inner_text()) == 'Play')
    await rctx.close(); await b.close()


async def run_apps(p, engine):
    proxy = os.environ.get('HTTPS_PROXY'); kw = dict(proxy={'server': proxy, 'bypass': '127.0.0.1,localhost'} if proxy else None)
    b = await (p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], **kw) if engine == 'chromium' else p.webkit.launch(**kw))
    ctx = await b.new_context(viewport={'width': 1400, 'height': 900}); pg = await ctx.new_page(); errs = []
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
    await pg.goto(B + '#view=local'); await pg.wait_for_timeout(3500)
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
    await pg.goto(B + 'black-hole/#lesson=8'); await pg.wait_for_timeout(1500)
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
    await b.close()

async def main():
    threading.Thread(target=serve, daemon=True).start()
    while PORT is None: await asyncio.sleep(0.05)
    async with async_playwright() as p:
        for engine in (sys.argv[1:] or ['chromium', 'webkit']):
            await run(p, engine); await run_apps(p, engine)
    fails = [r for r in results if not r[2]]
    print(f"\n{len(results) - len(fails)} of {len(results)} checks passed")
    sys.exit(len(fails))
asyncio.run(main())
