"""מקליט הטריילר של Chess of Ages: הסצנות ב-scenes.js, על שעון וירטואלי, בלי שינוי בקוד המשחק.
python3 rec.py <תיקיית build> <פלט> [--still 0.5,1.5,2.5] [--only a,b] [--langs he,en] [--fps 30] [--scale 1.5]
פלט: <out>/<lang>/<scene>/00000.jpg + meta.json (במבנה של EDE Trailer Engine)"""
import sys, time, json, os, argparse, threading, http.server
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../qa')); import coa
from playwright.sync_api import sync_playwright
H = os.path.dirname(os.path.abspath(__file__)); a = argparse.ArgumentParser(); a.add_argument('build'); a.add_argument('out'); a.add_argument('--still'); a.add_argument('--only'); a.add_argument('--langs', default='en'); a.add_argument('--fps', type=int, default=30); a.add_argument('--scale', type=float, default=1); a = a.parse_args()
SEC = json.load(open(f'{H}/seconds.json')) if os.path.exists(f'{H}/seconds.json') else {}
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *x, **k): super().__init__(*x, directory=a.build, **k)
    def log_message(s, *x): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Q); threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    for lang in a.langs.split(','):
        b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
        st = coa.save_state(conquered=range(1, 30), visited=range(2, 130), current=1, full=True, lang=lang, extra_pets=['sky_pegasus', 'fire_dragon', 'royal_owl'], equipped={'head': 'crown_gold', 'armor': 'cape_royal_velvet', 'weapon': 'scepter_diamond', 'pet': 'fire_dragon'})
        pg = coa.open_page(b, f'http://127.0.0.1:{srv.server_port}/?fastfx', st, w=1280, h=720, dpr=a.scale, mobile=False, init_js=open(f'{H}/clock.js').read())
        coa.wait_ready(pg); coa.skip_intro(pg); time.sleep(3); pg.evaluate(open(f'{H}/scenes.js').read()); names = pg.evaluate('()=>__scenes'); names = a.only.split(',') if a.only else names
        for n in names:
            t0 = time.time(); d = f'{a.out}/{lang}/{n}'; os.makedirs(d, exist_ok=True)
            try: pg.evaluate('n=>__scene(n)', n)
            except Exception as e: print(n, 'SET FAILED', str(e)[:300], flush=True); continue
            if a.still:
                t = 0
                for s in [float(x) for x in a.still.split(',')]:
                    while t < s - 1e-6: pg.evaluate('()=>__vc.step(1/15)'); t += 1 / 15
                    pg.screenshot(path=f'{d}/s{s}.jpg', type='jpeg', quality=80)
            else:
                N = int(round(SEC[n] * a.fps))
                for i in range(N): pg.evaluate('f=>__vc.step(1/f)', a.fps); pg.screenshot(path=f'{d}/{i:05d}.jpg', type='jpeg', quality=95)
                json.dump({'hook': n, 'lang': lang, 'frames': N, 'fps': a.fps}, open(f'{d}/meta.json', 'w'))
            print(lang, n, f'{time.time()-t0:.1f}s', flush=True)
        print('\n'.join([l for l in pg._logs if ('error' in l.lower()) and 'GL Driver' not in l][:12])); b.close()
