"""Run against dist with real Chromium WebGL and input, no game hooks."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


def smoke(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("requestfailed", lambda r: errors.append(r.url))
    # Advance only the frame clock so slow GPU runners cannot lose a round
    # between inputs. Keep the real renderer, audio and event handlers.
    page.add_init_script("""
      let queue = []; window.time = 1000;
      performance.now = () => time;
      window.requestAnimationFrame = cb => queue.push(cb);
      window.advance = ms => {
        time += ms;
        queue.splice(0).forEach(cb => cb(time));
      };
    """)
    page.set_default_timeout(120_000)  # Slow software WebGL on hosted runners
    page.goto(url)
    run = page.evaluate

    def tap(name):
        rect = page.locator('#' + name).bounding_box()
        assert rect, (name, errors)
        page.touchscreen.tap(rect['x'] + rect['width']/2, rect['y'] + rect['height']/2)

    run("quality.value='low'; quality.dispatchEvent(new Event('change')); advance(16)")
    assert run("!!world.getContext('webgl2') && !world.getContext('webgl2').isContextLost()")
    tap('rotate')
    tap('primary')
    run("advance(1000); advance(1000)")
    assert run("caption.textContent.startsWith('Beneath') && hud.hidden")
    # Simulate a browser withholding frames near the next narration boundary.
    run("""advance(1000); advance(1000);
        window.hidePage = value => {
          Object.defineProperty(document,'hidden',{configurable:true,value});
          document.dispatchEvent(new Event('visibilitychange'));
        };
        hidePage(true); time += 30000; hidePage(false); advance(16)""")
    assert run("caption.textContent.startsWith('Beneath')")
    tap('skip')
    assert run("!hud.hidden && stats.textContent.includes('03:00')")
    run("window.resized=false; addEventListener('resize',()=>resized=true,{once:true})")
    page.set_viewport_size(dict(width=844, height=390))
    page.wait_for_function("resized && innerWidth === 844", polling=50)
    run("advance(20)")
    assert run("""world.clientWidth === 844 && world.width > world.height &&
        stick.getBoundingClientRect().right < mirror.getBoundingClientRect().left"""), run("[innerWidth,world.clientWidth,world.width,world.height]")
    page.keyboard.down('w')
    run("advance(800); advance(800)")
    page.keyboard.up('w')
    assert run("stats.textContent.includes('02:59') && sun.textContent.includes('Shade')")
    tap('stone')
    run("advance(30)")
    assert run("stone.querySelector('b').textContent === '8s'")
    run("hidePage(true); time += 30000; hidePage(false)")
    assert run("document.body.dataset.mode === 'pause'")
    tap('primary')
    run("advance(30)")
    assert run("!hud.hidden && stats.textContent.includes('02:59')")
    assert not errors, errors
    print('Chromium production smoke passed')


dist = Path(__file__).resolve().parents[1] / 'dist'
assert (dist / 'index.html').exists(), 'Run npm run build first'
with ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=dist)) as server:
    url = f'http://127.0.0.1:{server.server_port}/'
    Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=which('chromium') or which('google-chrome'),
                                     args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
        try:
            smoke(browser.new_page(viewport=dict(width=390, height=844), is_mobile=True, has_touch=True))
        finally:
            browser.close()
            server.shutdown()
