"""צילומי המסך לחנות, 1080x1920, מהמשחק עצמו עם הממשק. python3 shots.py <תיקיית build> [--only a,b] [--langs he,en]"""
import sys, time, os, argparse, threading, http.server
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '../../qa')); import coa
from playwright.sync_api import sync_playwright
a = argparse.ArgumentParser(); a.add_argument('build'); a.add_argument('--only'); a.add_argument('--langs', default='en,he'); a = a.parse_args()
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *x, **k): super().__init__(*x, directory=a.build, **k)
    def log_message(s, *x): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Q); threading.Thread(target=srv.serve_forever, daemon=True).start()
ISLE = '''async([id,moves,pet])=>{const A=__chessOfAges;A.ui.closeAll();A.deep.closeMap();A.map.close?.();A.school.closeLesson();A.economy.s.equipped.pet=pet;A.progression.setCurrent(id);A.homeIsle=null;A.showIsland(id);A.setupOpponentForMode();A.applyLoadout();A.special=null;A.resetBoardState();for(const m of moves)A.game.move({from:m.slice(0,2),to:m.slice(2,4),promotion:'q'});A.board.setPosition(A.game.board);await new Promise(r=>setTimeout(r,2500));await A.sm.toGameplay?.()}'''
S = {
 '1-battle': lambda p: p.evaluate(ISLE, [62, ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6', 'd2d3', 'f8c5'], 'wolf_cub']),
 '5-isle': lambda p: p.evaluate(ISLE, [116, ['d2d4', 'd7d5', 'c2c4', 'e7e6', 'b1c3', 'g8f6'], 'wolf_cub']),
 '2-map': lambda p: p.evaluate("async()=>{const A=__chessOfAges;A.ui.closeAll();A.map.flight=null;A.economy.s.equipped.pet='fire_dragon';A.applyLoadout();A.openMap(24)}"),
 '3-school': lambda p: p.evaluate("async()=>{const A=__chessOfAges,s=A.school;A.map.close?.();A.ui.closeAll();A.economy.s.equipped.pet='wolf_cub';A.applyLoadout();A.homeIsle=-1;A.showIsland(-1);s.arrive();await new Promise(r=>setTimeout(r,1000));await s.start('rook');await new Promise(r=>setTimeout(r,2500));s.step(1)}"),
 '4-deep': lambda p: p.evaluate("async()=>{const A=__chessOfAges;A.school.closeLesson();A.school.leave();A.ui.closeAll();A.map.close?.();A.deep.openMap({id:-11});await new Promise(r=>setTimeout(r,2500));A.deep.box.hidden=true;A.deep.map.inset=0}"),
}
with sync_playwright() as p:
    for lang in a.langs.split(','):
        b = p.chromium.launch(args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
        st = coa.save_state(conquered=range(1, 24), visited=range(2, 130), current=24, full=True, lang=lang, extra_pets=['fire_dragon'], equipped={'head': 'crown_gold', 'armor': 'cape_royal_velvet', 'weapon': 'scepter_diamond', 'pet': 'wolf_cub'})
        pg = coa.open_page(b, f'http://127.0.0.1:{srv.server_port}/?fastfx', st, w=360, h=640, dpr=3); coa.wait_ready(pg); coa.skip_intro(pg); time.sleep(3)
        os.makedirs(f'{H}/{lang}', exist_ok=True)
        for n in (a.only.split(',') if a.only else S):
            try: r = S[n](pg); print(r)
            except Exception as e: print(lang, n, 'FAILED', str(e)[:300], flush=True); continue
            time.sleep(9); pg.screenshot(path=f'{H}/{lang}/{n}.png', timeout=120000, animations='allow'); print(lang, n, flush=True)
        b.close()
