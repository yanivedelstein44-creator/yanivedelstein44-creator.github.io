"""מעגל הבדיקות של Chess of Ages. רץ לפני כל טסט (quick) ולפני כל גרסה (full), ועוצר אותם כשמשהו נשבר.
  python3 qa/gate.py quick | full [--only שם,שם]
מה נבדק: screens (מסכים, עברית ואנגלית, טלפון, שוכב וטאבלט, גלישה), play (קרב, שח, מט, סיכום, חידה, ביטול מהלך), school (18 השיעורים עד הסוף),
deep (מערבולת, חמשת סוגי השחמט, נעילות ופרסים), shop (חבילות, החזרים, מסלול עונתי, קישוטים, בועות, ורצף אקראי של קניות), thieves (גנבי הזמן: איים קפואים, שברים, הסיפון, הצל, החבר), sound (כל הקבצים והמעברים),
billing (כל מוצר ב-Play Console מול חנות מדומה: קנייה, אישור, ביטול, תשלום ממתין, מכשיר חדש, החזר כספי), online (שני שחקנים בחדר אחד: המראה, מהלכים, תיקו, משחק חוזר, ניתוק, זירה),
official (הבנייה הרשמית: נעילות, חבילות מוסתרות בלי מוצר, אי השבוע), islands (כל האיים: שגיאות ומספר ציורים), memory (לא גדל אחרי ביקורים חוזרים).
הלוגיקה רצה על שעון וירטואלי בלי ציור, לכן 18 שיעורים לוקחים שניות. התוצאה נשמרת ב-.git/coa-gate.json לפי טביעת האצבע של הקוד."""
import sys, os, json, time, subprocess, threading, http.server, tempfile, shutil, traceback
H = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.dirname(H); sys.path.insert(0, H); import coa
from playwright.sync_api import sync_playwright
LEVEL = sys.argv[1] if len(sys.argv) > 1 else 'quick'; ONLY = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
LIMIT = {'draws': 230}; fails = []; T0 = time.time()
ARGS = ['--use-angle=d3d11', '--ignore-gpu-blocklist'] if os.name == 'nt' else ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']
def fail(name, msg): fails.append(f'{name}: {msg}'); print(f'  ✘ {name}: {msg}', flush=True)
def ok(name, cond, msg=''):
    if not cond: fail(name, msg or 'נכשל')
    return bool(cond)
def sh(cmd, env=None): return subprocess.run(cmd, cwd=SRC, shell=True, capture_output=True, text=True, encoding='utf-8', env={**os.environ, **(env or {})})
def build(out, env):
    r = sh(f'npx vite build --outDir "{out}" --emptyOutDir', env)
    if r.returncode: print(r.stdout[-800:], r.stderr[-800:]); sys.exit('✘ הבנייה נכשלה')
def serve(root):
    class Q(http.server.SimpleHTTPRequestHandler):
        def __init__(s, *a, **k): super().__init__(*a, directory=root, **k)
        def log_message(s, *a): pass
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Q); threading.Thread(target=s.serve_forever, daemon=True).start(); return s.server_port
class Page:
    """דף משחק אחד. blind=True: שעון וירטואלי בלי ציור, הכול רץ מהר"""
    def __init__(s, b, port, name, w=412, h=860, lang='he', blind=False, js='', q='', ctx=None, **st):
        s.name = name; s.pg = coa.open_page(b, f'http://127.0.0.1:{port}/?fastfx{q}', coa.save_state(lang=lang, **{'current': 1, **st}), w=w, h=h, dpr=1, init_js=open(f'{H}/clock.js', encoding='utf-8').read() + js, ctx=ctx)
        coa.wait_ready(s.pg); coa.skip_intro(s.pg); time.sleep(1.5); s.E = s.pg.evaluate; s.blind = blind
        if blind: s.E("()=>{const r=__chessOfAges.sm.renderer;r.render=()=>{};__vc.freeze()}")
    def run(s, sec, step=0.05): s.E('async([n,d])=>{for(let i=0;i<n;i++)await __vc.step(d)}', [int(sec / step), step])
    def until(s, js, sec=60):
        for _ in range(int(sec / 0.5)):
            if s.E(js): return True
            if s.blind: s.run(0.5)
            else: time.sleep(0.5)
        return False
    def done(s):
        bad = [l for l in s.pg._logs if (l.startswith('[pageerror]') or l.startswith('[error]')) and not any(x in l for x in ('GL Driver', 'favicon', 'net::ERR', 'Failed to load resource', 'Service Worker', 'blocked by CORS'))]
        for l in bad[:4]: fail(s.name, f'שגיאה בקונסול: {l[:220]}')
        s.pg.context.close()
IDLE = "()=>{const a=__chessOfAges;return !a.busy&&!a.traveling&&!a.thinking&&!a.introPlaying&&!a.school.starting&&!a.deep.moving}"
OVER = """()=>{const W=innerWidth,out=[];for(const e of document.querySelectorAll('#app button,#app h2,#app h3,#app .card,#app .btn,.modal button,.modal h2')){if(!e.offsetParent||e.closest('.shop-stage,.subtabs,.cloud-wipe'))continue;const r=e.getBoundingClientRect();if(r.width&&(r.left<-2||r.right>W+2)){let p=e.parentElement,sc=false;while(p){const o=getComputedStyle(p).overflowX;if(o==='auto'||o==='scroll'){sc=true;break}p=p.parentElement}if(!sc)out.push((e.className||e.tagName)+':'+e.textContent.trim().slice(0,24))}}return out.slice(0,5)}"""

def screens(b, P):
    for tag, w, h, lang in [('phone-he', 412, 860, 'he'), ('phone-en', 360, 740, 'en'), ('land-en', 844, 390, 'en'), ('tablet-he', 800, 1280, 'he')]:
        g = Page(b, P['open'], f'screens/{tag}', w, h, lang, conquered=range(1, 21))
        for n, js in [('hub', '()=>0'), ('shop', "()=>__chessOfAges.openShop()"), ('boards', "()=>__chessOfAges.openShop('boards',null,true)"), ('premium', "()=>__chessOfAges.openShop('premium',null,true)"), ('sky', "()=>__chessOfAges.openShop('sky',null,true)"),
                      ('track', "()=>__chessOfAges.track.open()"), ('challenges', "()=>__chessOfAges.challenges.open()"), ('settings', "()=>__chessOfAges.handlers().onSettings()"), ('friend', "()=>__chessOfAges.handlers().onFriend()"), ('album', "()=>__chessOfAges.handlers().onAlbum()"), ('map', "()=>__chessOfAges.openMap(-1)")]:
            try: g.E(js)
            except Exception as e: fail(g.name, f'{n}: {str(e).splitlines()[0][:160]}'); continue
            time.sleep(1.1); o = g.E(OVER)
            if o: fail(g.name, f'{n}: יוצא מהמסך: {o}')
            if n not in ('hub', 'map'): ok(g.name, g.E("()=>__chessOfAges.ui.modals.length"), f'{n}: החלון לא נפתח')
            g.E("()=>__chessOfAges.ui.closeAll()"); time.sleep(0.25)
        g.done()

def play(b, P):
    g = Page(b, P['open'], 'play', lang='en', blind=True, conquered=[1])
    g.E("()=>{const a=__chessOfAges;a.mode='local';a.resetBoardState()}")
    for m in ['f2f3', 'e7e5', 'g2g4']: g.E("m=>{__chessOfAges.applyMove({from:m.slice(0,2),to:m.slice(2,4)},{local:true})}", m); g.run(4); g.until(IDLE)
    ok(g.name, g.E("()=>__chessOfAges.game.ply") == 3, 'המהלכים לא נרשמו')
    g.E("()=>{__chessOfAges.applyMove({from:'d8',to:'h4'},{local:true})}"); g.run(12)
    ok(g.name, g.E("()=>__chessOfAges.game.result?.reason") == 'checkmate', 'מט לא זוהה'); ok(g.name, g.until("()=>__chessOfAges.ui.modals.length>0", 30), 'אין סיכום אחרי מט')
    g.E("()=>{__chessOfAges.ui.closeAll();__chessOfAges.challenges.startPuzzle({daily:true})}"); g.run(12)
    ok(g.name, g.until("()=>__chessOfAges.special?.kind==='puzzle'", 30), 'החידה היומית לא נפתחה'); g.done()
    g = Page(b, P['open'], 'play/bot', lang='he', conquered=[1]); g.E("()=>{__chessOfAges.startIslandBattle({quiet:true})}"); g.until(IDLE, 40)
    g.E("()=>{const a=__chessOfAges,m=a.game.chess.moves({verbose:true}).find(x=>x.to==='e4');a.playerMove(m)}"); ok(g.name, g.until("()=>__chessOfAges.game.ply>=2&&!__chessOfAges.busy", 60), 'הבוט לא ענה'); g.done()

def school(b, P):
    g = Page(b, P['open'], 'school', lang='en', blind=True, conquered=[1])
    g.E("()=>{__chessOfAges.travelTo(-1,{overview:true})}"); ok(g.name, g.until("()=>__chessOfAges.school.view==='list'", 120), 'לא הגענו לבית הספר'); total = g.E("()=>__chessOfAges.school.total"); g.E("()=>{__chessOfAges.school.start('rook')}"); g.run(6); last = None; same = 0
    for _ in range(900):
        g.until(IDLE, 30)
        r = g.E("""()=>{const a=__chessOfAges,s=a.school,l=s.lesson;if(!l)return 'nolesson';if(a.ui.modals.length){a.ui.modals.at(-1).el.querySelector('.btn.primary').click();return 'modal'}
          const btn=[...s.acts.querySelectorAll('.btn.primary')].at(-1),tag=l.id+':'+(s.i+1)+':'+(s.left??'')+':';
          if(s.finished){if(l.id==='game')return 'END';btn.click();return tag+'next'}
          if(s.cur.k==='quiz'&&!s.over){s.acts.querySelectorAll('.btn')[s.cur.right].click();return tag+'quiz'}
          if(btn){btn.click();return tag+'>'+s.bubble.textContent.slice(0,20)}
          if(a.special.play){a.game.finish('w','checkmate');s.onGameEnd({winner:'w'});return tag+'game'}
          const m=s.solve();if(!m)return tag+'NOSOLVE';if(s.cur.okType==='p'||m.promotion)setTimeout(()=>{const q=document.querySelectorAll('.modal .promo button,.modal button');const b=[...q].filter(x=>!x.classList.contains('modal-close'));b[{q:0,r:1,b:2,n:3}[m.promotion||'q']]?.click()},900);a.playerMove(m);return tag+m.from+m.to}""")
        if r == 'END': break
        same = same + 1 if r == last else 0; last = r
        if same > 6 or 'NOSOLVE' in r or r == 'nolesson': fail(g.name, f'נתקע ב-{r}'); break
        g.run(1.5)
    else: fail(g.name, 'השיעורים לא נגמרו')
    n = g.E("()=>Object.keys(__chessOfAges.school.st.done||__chessOfAges.school.st.stars||{}).length"); print(f'    שיעורים: {n}/{total}'); ok(g.name, n >= total - 1, f'הושלמו {n} מתוך {total}'); g.done()

def deep(b, P):
    g = Page(b, P['closed'], 'deep/locks', lang='en', blind=True, conquered=[1]); L = g.E("()=>[-11,-12,-13,-14,-15].map(i=>!!__chessOfAges.deep.lock(i))"); ok(g.name, L[:2] == [False, False] and L[2] and L[3], f'נעילות לא נכונות: {L}'); g.done()
    g = Page(b, P['open'], 'deep', lang='en', blind=True, conquered=[1]); g.E("()=>{__chessOfAges.openMap(1)}"); g.run(2); g.E("()=>{__chessOfAges.deep.dive()}"); g.run(6); ok(g.name, g.until("()=>__chessOfAges.deep.map.isOpen", 40), 'המערבולת לא הגיעה למטה')
    rating = g.E("()=>__chessOfAges.store.get('rating')")
    for i in (-11, -12, -13, -14, -15):
        g.E("id=>{const d=__chessOfAges.deep;if(!d.map.isOpen)d.openMap({id});}", i); g.run(1.5); g.E("id=>{__chessOfAges.deep.play(id,0)}", i); g.run(6); g.until(IDLE, 60)
        ok(g.name, g.E("()=>__chessOfAges.special?.id") == i, f'אי {i} לא נפתח')
        for k in range(6):
            if g.E("()=>!!__chessOfAges.game.result"): break
            p = g.E("()=>{const a=__chessOfAges,L=a.game.chess.moves({verbose:true}),m=L.find(x=>x.captured)||L[(L.length*0.6)|0];a.mode='local';a.applyMove({from:m.from,to:m.to,promotion:m.promotion},{local:true});return a.game.ply}"); g.run(2.5); g.until(IDLE, 40)
        ok(g.name, g.E("()=>!!__chessOfAges.game.result||__chessOfAges.game.ply>=6"), f'אי {i}: המשחק נתקע'); g.E("()=>{const a=__chessOfAges;a.mode='ai';if(!a.game.result)a.endGame(a.game.finish('w','resign'))}"); g.run(9); g.until("()=>__chessOfAges.ui.modals.length>0", 30)
        ok(g.name, g.E("()=>__chessOfAges.ui.modals.length>0"), f'אי {i}: אין סיכום'); g.E("()=>__chessOfAges.ui.closeAll()"); g.run(1)
    ok(g.name, g.E("()=>__chessOfAges.store.get('rating')") == rating, 'משחק מיוחד שינה את הדירוג'); ok(g.name, g.E("()=>__chessOfAges.economy.track().pts") > 0, 'ניצחון מתחת לים לא נתן נקודות למסלול')
    g.E("()=>{__chessOfAges.travelTo(1,{battle:false})}"); g.run(20); ok(g.name, g.until("()=>__chessOfAges.homeIsle===null&&!__chessOfAges.game.chess.verdict", 60), 'לא חזרנו לשחמט רגיל'); g.done()

def shop(b, P):
    g = Page(b, P['web'], 'shop', lang='en', blind=True, conquered=[1])
    r = g.E("""async()=>{const e=__chessOfAges.economy,bad=[],yes=async()=>true,T=(c,m)=>{if(!c)bad.push(m)},buy=(id,consumable)=>e.purchaseBundle({id,consumable},yes);
      const base=JSON.stringify([e.s.skins,e.s.pets,e.s.depths,e.s.fullGame]);let g0=e.gems;await buy('starter_pack');T(e.gems===g0+500&&e.ownsSkin('heraldBanner'),'חבילת פתיחה');g0=e.gems;await buy('starter_pack');T(e.gems===g0,'חבילת פתיחה ניתנה פעמיים');e.takeBundle('starter_pack');T(!e.ownsSkin('heraldBanner'),'החזר חבילת פתיחה');
      await buy('depths_pack');T(e.s.depths&&e.ownsPet('sea_turtle',1)&&e.ownsBubble('gold'),'אוצרות המעמקים');e.takeBundle('depths_pack');T(!e.s.depths&&!e.s.pets.includes('sea_turtle'),'החזר מעמקים');
      await buy('all_in');T(e.ownsFullGame()&&e.s.depths&&e.ownsSkin('galaxy'),'הכול כלול');e.takeBundle('all_in');T(JSON.stringify([e.s.skins,e.s.pets,e.s.depths,e.s.fullGame])===base,'החזר הכול כלול לא החזיר למצב הקודם');
      const t=e.track();T(t.pts===0,'מסלול לא התחיל מאפס');g0=e.gems;e.addTrackPoints(200);T(e.trackLevel()===5&&e.gems===g0+80,'פרסי המסלול בחינם');g0=e.gems;await buy('season_pass',true);T(e.gems===g0+150&&e.track().pass,'המסלול המלא לא נתן פרסים לאחור');e.addTrackPoints(5000);T(e.trackLevel()===20,'תקרת המסלול');T(['winterCourt','springGarden','summerBay','autumnAmber'].some(x=>e.ownsSkin(x)),'לוח העונה');
      e.s.gems=100;T(!e.buyDecor('flowers').ok&&e.gems===100,'קישוט בלי מספיק יהלומים');e.s.gems=5000;T(e.buyDecor('flowers').ok&&e.gems===4750&&!e.buyDecor('flowers').ok,'קניית קישוט');T(e.pickBubble('lava').ok&&e.gems===4250&&e.s.bubble==='lava','בועה');T(!e.pickBubble('gold').ok,'בועת הזהב ניתנה בלי חבילה');
      let s=7;const R=()=>(s=(s*16807)%2147483647)/2147483647,ids=['starter_pack','depths_pack','all_in'],D=['lanterns','banners','statues','fountain'],B=['','pearl','emerald','lava','gold'];
      for(let i=0;i<400;i++){const k=R();if(k<.25)await buy(ids[R()*3|0]);else if(k<.5)e.takeBundle(ids[R()*3|0]);else if(k<.7)e.buyDecor(D[R()*4|0]);else if(k<.85)e.pickBubble(B[R()*5|0]);else e.addGems(R()*200|0);
        if(!(e.gems>=0)||!Number.isInteger(e.gems)){bad.push('יהלומים לא תקינים '+e.gems);break}if(!e.ownsSkin(e.boardSkin)||!e.ownsBubble(e.s.bubble||'')){bad.push('מצויד בפריט שלא שלך');break}if(new Set(e.s.skins).size!==e.s.skins.length||new Set(e.s.pets).size!==e.s.pets.length){bad.push('פריט כפול');break}if(e.s.allIn&&(!e.s.depths||!e.s.fullGame)){bad.push('הכול כלול בלי התוכן שלו');break}}
      return bad}""")
    for m in r: fail(g.name, m)
    g.E("()=>{const a=__chessOfAges;a.museum.syncDecor()}"); ok(g.name, g.E("()=>__chessOfAges.museum.decor.group.children.length") > 0, 'הקישוטים לא עומדים באי'); g.done()

MATE = "()=>{const a=__chessOfAges;a.game.chess.load('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1');a.resyncBoard();a.game.reviews=[];a.applyMove({from:'a1',to:'a8'},{local:true})}"
LOST = "()=>{const a=__chessOfAges;a.endGame(a.game.finish('b','resign'))}"
def thieves(b, P):
    g = Page(b, P['closed'], 'thieves', lang='en', blind=True, conquered=range(1, 13), thieves={'next': 0}); T = '__chessOfAges.progression.thieves'
    def end(what):
        g.run(8); ok(g.name, g.until("()=>__chessOfAges.ui.modals.length>0&&!__chessOfAges.busy", 60), f'{what}: אין סיכום'); g.E("()=>__chessOfAges.ui.closeAll()"); g.run(1)
    def go(js, kind):
        g.E(js); g.run(10); ok(g.name, g.until(IDLE, 90), f'{kind}: לא הגענו'); ok(g.name, g.E("()=>__chessOfAges.opponent?.thief") == kind, f'היריב אינו {kind}')
    g.E("()=>{__chessOfAges.openMap(1)}"); g.run(2); ids = g.E(f"()=>{T}.frozen.map(f=>f.id)"); ok(g.name, len(ids) == 3, f'קפאו {ids} ולא שלושה'); ok(g.name, g.E("()=>__chessOfAges.map.thief.ship.visible"), 'הספינה לא במפה'); ok(g.name, not g.E("()=>__chessOfAges.progression.deckOpen()"), 'הסיפון פתוח בלי שברים')
    g.E("()=>{__chessOfAges.map.select(-21)}"); g.run(1); ok(g.name, 'five shards' in g.E("()=>document.querySelector('.island-card').innerText"), 'כרטיס הספינה חסר'); g.E("()=>__chessOfAges.map.close()")
    gems = g.E("()=>__chessOfAges.economy.gems"); go(f"()=>{{__chessOfAges.travelTo({ids[0]})}}", 'thief'); ok(g.name, g.E("()=>__chessOfAges.sm.frost.k===1&&__chessOfAges.sm.frost.flow===0"), 'האי לא קפוא מבפנים'); w = g.E("()=>__chessOfAges.sm.worldT"); g.run(1); ok(g.name, g.E("()=>__chessOfAges.sm.worldT") == w, 'הזמן זז באי קפוא')
    g.E(MATE); end('שחרור אי'); ok(g.name, g.E(f"()=>{T}.shards===1&&!__chessOfAges.progression.thiefAt({ids[0]})&&__chessOfAges.sm.frost.k===0&&__chessOfAges.sm.frost.flow===1"), 'האי לא שוחרר'); ok(g.name, g.E("()=>__chessOfAges.economy.gems") > gems + 20, 'אין פרס על שחרור')
    g.E("()=>{__chessOfAges.newBattle({confirm:false})}"); g.run(3); ok(g.name, g.E("()=>__chessOfAges.opponent.practice===true"), 'אי משוחרר: לא משחק אימון')
    g.E(f"()=>{{const a=__chessOfAges,p=a.progression;a.store.set({{openings:[['e2e4','g1f3','f1c4'],['e2e4','g1f3','f1b5'],['d2d4','c2c4','b1c3']]}});p.saveThieves({{shards:4,frozen:[{{id:{ids[1]},slot:1,shadow:true}}]}})}}"); go(f"()=>{{__chessOfAges.travelTo({ids[1]})}}", 'shadow'); ok(g.name, g.E("()=>{let n=0;__chessOfAges.avatars.b.body.traverse(o=>{if(o.userData.real)n++});return n}") > 5, 'הצל לא כהה')
    if g.E("()=>!__chessOfAges.game.startFen"): g.E("()=>{const a=__chessOfAges;a.playerMove(a.game.chess.moves({verbose:true}).find(x=>x.lan==='e2e4'))}"); ok(g.name, g.until("()=>__chessOfAges.game.ply>=2", 40), 'הצל לא ענה'); ok(g.name, g.E("()=>__chessOfAges.game.history()[1].lan") == 'e7e5', 'הצל לא שיחק את הפתיחה של השחקן'); g.until(IDLE, 30)
    g.E(MATE); end('הצל'); ok(g.name, g.E("()=>__chessOfAges.progression.deckOpen()"), 'חמישה שברים לא פתחו את הסיפון'); rating = g.E("()=>__chessOfAges.store.get('rating')")
    g.E("()=>{__chessOfAges.openMap(1)}"); g.run(2); g.E("()=>{const a=__chessOfAges;a.map.deselect();document.querySelector('.q-thief').click()}"); g.run(1); ok(g.name, g.E("()=>__chessOfAges.map.selected") == -21, 'אין דרך לסיפון במקלדת'); g.E("()=>__chessOfAges.map.close()")
    go("()=>{__chessOfAges.thieves.play()}", 'king'); ok(g.name, g.E("()=>!!__chessOfAges.thieves.deck&&!__chessOfAges.sm.island.visible"), 'הסיפון לא הוצג'); r0 = g.E("()=>__chessOfAges.opponent.rating"); g.E(LOST); end('הפסד בסיפון'); ok(g.name, g.E(f"()=>{T}.shards") == 5, 'הפסד לקח שברים')
    g.E("()=>{__chessOfAges.rematch()}"); g.run(3); ok(g.name, g.E("()=>__chessOfAges.opponent.rating") < r0, 'המלך לא נחלש אחרי הפסד'); g.E(MATE); end('ניצחון בסיפון'); ok(g.name, g.E(f"()=>{T}.friend&&{T}.shards===0&&{T}.frozen.length===0&&__chessOfAges.economy.ownsItem('staff_hourglass')"), 'הפרס של הסיפון חסר'); ok(g.name, g.E("()=>__chessOfAges.store.get('rating')") == rating, 'הסיפון שינה את הדירוג')
    g.E("()=>{__chessOfAges.travelTo(1)}"); g.run(20); ok(g.name, g.until("()=>__chessOfAges.homeIsle===null&&__chessOfAges.atHub&&!__chessOfAges.busy", 90), 'לא חזרנו מהסיפון'); ok(g.name, g.E("()=>!__chessOfAges.thieves.deck&&__chessOfAges.sm.island.visible&&__chessOfAges.sm.sea.mesh.position.y>-5"), 'הסיפון נשאר אחרי היציאה'); ok(g.name, g.E("()=>__chessOfAges.museum.walkers.some(w=>w.id===-21)"), 'החבר לא באי המרכזי')
    gems = g.E("()=>__chessOfAges.economy.gems"); g.E("()=>{__chessOfAges.hint()}"); g.run(3); g.until(IDLE, 30); ok(g.name, g.E("()=>__chessOfAges.economy.gems") == gems and not g.E("()=>__chessOfAges.thieves.freeHint()"), 'הרמז היומי לא חינם'); g.done()

def ads(b, P):
    """הצעת פרסומת רק כשחסרים עד 40 יהלומים אחרי לחיצה על קנייה, עד 3 ביום; בלי שום הצעה בכניסה"""
    c = coa.open_page; coa.open_page = lambda br, url, *a, **k: c(br, url + '&fakeads', *a, **k)
    try: g = Page(b, P['closed'], 'ads', lang='en', blind=True, conquered=[1], gems=530)
    finally: coa.open_page = c
    M = "()=>__chessOfAges.ui.modals.length"; BUY = "(p)=>{[...document.querySelectorAll('.shop-grid .card .buy')].find(x=>x.textContent.trim()===p).click()}"; PRIME = "()=>document.querySelector('.ad-offer-modal .btn.primary,.ad-choice-modal .ad-pick')?.click()"
    g.run(8); ok(g.name, g.E(M) == 0, 'קפצה הודעה בכניסה למשחק')
    g.E("()=>{__chessOfAges.openShop('wardrobe','weapon')}"); g.run(2); ok(g.name, g.E("()=>!document.querySelector('.free-gems').hidden"), 'אין כפתור יהלומים בחינם'); g.E("()=>{const e=__chessOfAges.economy;e.s.items=e.s.items.filter(x=>x!=='sword_excalibur');e.save();e.emit({type:'test'})}"); g.run(0.5)
    g.E(BUY, '750'); g.run(1); ok(g.name, g.E(M) == 1, 'הוצעה פרסומת כשחסר הרבה'); g.E(BUY, '550'); g.run(1); ok(g.name, '20 more gems' in g.E("()=>document.querySelector('.ad-offer-modal')?.innerText||''"), 'לא הוצעה השלמה'); g.E(PRIME); g.run(2); g.E(PRIME); g.run(1.5)
    g.run(7); g.E("()=>document.querySelector('.fa-close').click()"); g.run(3)
    ok(g.name, g.until("()=>__chessOfAges.economy.ownsItemPermanently('sword_excalibur')", 20), 'אחרי הפרסומת הקנייה לא הושלמה'); ok(g.name, g.E("()=>__chessOfAges.economy.gems") == 0, 'יתרת היהלומים לא נכונה')
    r = g.E("()=>{const a=__chessOfAges.rewardAds,s=a.st,o=[];o.push(a.canOfferGap(20));s.lastAt=0;o.push(a.canOfferGap(20),a.canOfferGap(40),a.canOfferGap(41),a.canOfferGap(0));s.gapCount=3;o.push(a.canOfferGap(20));return o}"); ok(g.name, r == [False, True, True, False, False, False], f'כללי ההצעה: {r}'); g.done()

def sets(b, P):
    """הסטים: קנייה בהנחה, מלבישים את כל העשרה בלי תקלה ובלי זליגת זיכרון, כלים שמוחלפים באמצע משחק, והמציאה מהים"""
    g = Page(b, P['closed'], 'sets', lang='en', blind=True, conquered=range(1, 13), gems=3000)
    g.E("()=>{__chessOfAges.openShop('sets')}"); g.run(3); ok(g.name, g.E("()=>document.querySelectorAll('.set-card').length") == 8, 'סט בכסף מוצג לפני שאפשר לקנות אותו, או שחסר סט')
    g.E("()=>{document.querySelector('.set-card .buy').click()}"); g.run(2); r = g.E("()=>{const a=__chessOfAges,e=a.economy;return [e.gems,e.pet,e.loadout.head,a.board.pieceSet,a.avatars.w.throneId]}"); ok(g.name, r == [1400, 'set_hedgehog', 'forest_hat', 'forest_pieces', 'forest_throne'], f'קניית סט: {r}')
    g.E("()=>{[...document.querySelectorAll('.set-card .buy')].pop().click()}"); g.run(1); ok(g.name, g.E("()=>__chessOfAges.economy.gems") == 1400, 'סט נקנה בלי מספיק יהלומים'); g.E("()=>{__chessOfAges.ui.closeAll()}"); g.run(1)
    EQ = "(id)=>{const a=__chessOfAges,e=a.economy,w=e.constructor;for(const s of ['hat','coat','pieces','throne','fx'])if(!e.s.items.includes(id+'_'+s))e.s.items.push(id+'_'+s);const p={captain:'crab',forest:'hedgehog',chef:'chick',safari:'elephant',honey:'bee',candy:'gummy',toys:'robodog',wizard:'cat',space:'alien',ice:'penguin'}[id];if(!e.s.pets.includes('set_'+p))e.s.pets.push('set_'+p);e.equipSet(id);a.applyLoadout();return a.board.pieceSet}"
    ALL = ['captain', 'forest', 'chef', 'safari', 'honey', 'candy', 'toys', 'wizard', 'space', 'ice']; mem = []
    for lap in range(3):
        for k in ALL: ok(g.name, g.E(EQ, k) == f'{k}_pieces', f'{k}: הכלים לא הוחלפו'); g.run(0.7)
        g.run(1); mem.append(g.E("()=>{const m=__chessOfAges.sm.renderer.info.memory;return m.geometries}"))
    LO = "(x)=>{const a=__chessOfAges,e=a.economy;for(const [k,v] of Object.entries(x)){if(k==='pet'){if(!e.s.pets.includes(v))e.s.pets.push(v)}else if(!e.s.items.includes(v))e.s.items.push(v);e.s.equipped[k]=v}a.applyLoadout();return Object.entries(x).every(([k,v])=>k==='pet'?e.pet===v:e.loadout[k]===v)}"
    for x in [dict(head='top_hat', armor='tuxedo', weapon='lollipop', throne='cloud_throne', pieces='paper_pieces', fx='leaves_fx', petacc='pet_bow', aura='aura_snow', pet='set_frog'), dict(head='laurel_wreath', weapon='umbrella', throne='crystal_throne', pieces='porcelain_pieces', fx='hearts_fx', petacc='pet_glasses', aura='aura_butterflies', pet='set_panda'), dict(weapon='guitar', throne='book_throne', pieces='clockwork_pieces', fx='petals_fx', petacc='pet_crown', aura='aura_planets', pet='set_koala'), dict(weapon='hour_staff', throne='season_summer', pieces='lava_pieces', fx='bubbles_fx', petacc='party_hat', aura='season_spring', pet='set_octopus'), dict(armor='season_autumn', weapon='sea_fish', pieces='royal_pieces', fx='coins_fx', petacc='season_winter', pet='set_dino'), dict(fx='gears_fx', petacc='sea_pirate'), dict(fx='time_fx', petacc='medal_time')]:
        ok(g.name, g.E(LO, x), f'פריט לא הולבש: {x}'); g.run(0.6); ok(g.name, g.E("()=>{const a=__chessOfAges;return a.setFx.burst([0,1,0],true)&&a.setFx.bits.length>0}"), f"אפקט {x['fx']} לא פעל"); g.run(0.5)
    g.E("()=>{const a=__chessOfAges;a.economy.equipSet('wizard');a.applyLoadout()}"); g.run(3)
    ok(g.name, mem[2] - mem[1] <= 6, f'הזיכרון גדל בכל החלפה: {mem}')
    ok(g.name, g.E("()=>__chessOfAges.board.pieces.size") == 32, 'חסרים כלים אחרי ההחלפות'); g.E("()=>{const a=__chessOfAges;a.game.chess.load('4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1');a.resyncBoard();a.playerMove(a.game.chess.moves({verbose:true}).find(m=>m.to==='d5'))}"); g.run(0.5); ok(g.name, g.until("()=>__chessOfAges.setFx.im?.visible", 8), 'אפקט ההכאה לא הופיע'); g.until(IDLE, 40)
    g.E("()=>{const a=__chessOfAges,e=a.economy;e.s.equipped.pieces='pieces_board';e.s.equipped.throne='throne_royal';a.applyLoadout()}"); g.run(0.5); ok(g.name, g.E("()=>__chessOfAges.board.pieceSet===''&&!__chessOfAges.avatars.w.seat"), 'אי אפשר לחזור לכלים הרגילים')
    g.E("()=>{__chessOfAges.travelTo(1,{battle:false})}"); g.run(12); g.until("()=>__chessOfAges.atHub&&!__chessOfAges.busy", 60); ok(g.name, g.E("()=>!!__chessOfAges.museum.sea?.g"), 'המציאה מהים לא באי'); g0 = g.E("()=>__chessOfAges.economy.gems"); g.E("()=>{__chessOfAges.openSeaFind()}"); g.run(3); d = g.E("()=>__chessOfAges.economy.gems") - g0; ok(g.name, 5 <= d <= 15, f'המציאה נתנה {d}'); g.E("()=>{__chessOfAges.openSeaFind()}"); g.run(3); ok(g.name, g.E("()=>!__chessOfAges.museum.sea.g&&__chessOfAges.economy.seaStatus().left===0"), 'יותר משתי מציאות ביום'); g.done()

# המוצרים הפעילים ב-Play Console (נבדק 2.1.2027). מוצר חדש בקוד: קודם יוצרים אותו בקונסול, ואז מוסיפים כאן
CONSOLE = 'premium_islands gem_boost_week starter_pack season_pass depths_pack all_in set_space set_ice skin_obsidian_gold skin_crystal_prism skin_royal_jade skin_neon_grid skin_ruby_gold skin_galaxy skin_molten_lava skin_frost_diamond skin_rose_pearl skin_pharaoh_lapis pet_thunder_dragon pet_crystal_griffin pet_sky_whale'.split()
USE_UP = ['gem_boost_week', 'season_pass']
BILLING = """;(()=>{const L=%s,A=%s;let n=Object.keys(A).length;const M=window.__coaBillingMock={acct:A,next:'',asked:null,open:0,saved:{},config:null,
 async configure(c){M.config=c},async isBillingSupported(){return{isBillingSupported:true}},async getProducts({productIdentifiers:ids}){M.asked=ids;return{products:ids.filter(i=>L.includes(i)).map(i=>({identifier:i,priceString:'TEST '+i}))}},
 async purchaseProduct({productIdentifier:id,autoAcknowledgePurchases:auto}){M.open++;const k=M.next;M.next='';if(k&&k!=='PENDING')throw Object.assign(new Error(k),{code:k});if(A[id])throw Object.assign(new Error('owned'),{code:'ITEM_ALREADY_OWNED'});const t='tok'+(++n);A[id]={productIdentifier:id,purchaseState:k?'2':'1',purchaseToken:t,orderId:'GPA.'+t,isAcknowledged:!!auto};if(k)throw Object.assign(new Error('pending'),{code:k});return{...A[id]}},
 async acknowledgePurchase({purchaseToken:t}){const p=Object.values(A).find(x=>x.purchaseToken===t);M.saved[p.productIdentifier]=!!JSON.parse(localStorage.getItem('chess_ages_economy')).storeGranted[p.productIdentifier];p.isAcknowledged=true},
 async consumePurchase({purchaseToken:t}){const p=Object.values(A).find(x=>x.purchaseToken===t);M.saved[p.productIdentifier]=JSON.parse(localStorage.getItem('chess_ages_economy')).purchases.some(x=>x.tx===p.orderId);delete A[p.productIdentifier]},
 async getPurchases(){return{purchases:Object.values(A).map(x=>({...x}))}}}})();"""
def billing(b, P):
    """הקוד האמיתי של הרכישות מול חנות מדומה. שום דבר לא נקנה באמת"""
    keep = [x for x in CONSOLE if x not in USE_UP]
    def page(acct='{}', **st): g = Page(b, P['closed'], 'billing', lang='en', blind=True, js=BILLING % (json.dumps(CONSOLE), acct), conquered=[1, 2, 3], **st); g.until("()=>!!window.__coaBillingDebug", 20); g.run(1); return g
    def own(g, ids): return g.E("(ids)=>ids.filter(i=>!__chessOfAges.economy.ownsStoreProduct(i))", ids)
    BUY = "async(id)=>{const r=await __chessOfAges.economy.purchaseItem(id);return {ok:!!r.ok,already:!!r.already,cancelled:!!r.cancelled,pending:!!r.pending,restored:!!r.restored,reason:r.reason||''}}"
    REST = "()=>__coaBillingDebug.restore({silent:true})"; HOUR = "()=>{const r=Date.now.bind(Date),o=window.__ho=(window.__ho||0)+2*3600e3;if(!window.__rn)window.__rn=r;Date.now=()=>window.__rn()+o}"
    g = page(); asked = g.E("()=>__coaBillingMock.asked"); ok(g.name, sorted(asked) == sorted(CONSOLE), f'הקוד והקונסול לא תואמים: {set(asked) ^ set(CONSOLE)}'); ok(g.name, g.E("()=>__coaBillingMock.config?.autoFinishTransactions===false"), 'רכישה מאושרת לפני שהפריט ניתן')
    # החנות כמו ששחקן רואה אותה: שני הסטים, המחיר מהחנות, אזהרת ההורים, והפריטים נכנסים
    for sid, pid, head, pet in (('space', 'set_space', 'space_hat', 'set_alien'), ('ice', 'set_ice', 'ice_hat', 'set_penguin')):
        g.E("()=>{__chessOfAges.openShop('sets')}"); g.run(2); ok(g.name, g.E("()=>document.querySelectorAll('.set-card').length") == 10, 'הסטים בכסף לא מוצגים'); CARD = "[...document.querySelectorAll('.set-card .btn,.set-card button')].find(x=>x.innerText.includes('TEST %s'))" % pid
        if not ok(g.name, g.E(f"()=>!!{CARD}"), f'{pid}: אין כפתור עם המחיר מהחנות'): continue
        n0 = g.E("()=>__coaBillingMock.open"); g.E(f"()=>{{{CARD}.click()}}"); g.run(1); ok(g.name, g.E("()=>!!document.querySelector('.paid-notice')") and g.E("()=>__coaBillingMock.open") == n0, f'{pid}: אין אזהרת הורים לפני התשלום')
        g.E("()=>{[...document.querySelectorAll('.paid-notice button')].pop().click()}"); g.run(3); ok(g.name, not own(g, [pid]) and g.E(f"()=>__coaBillingMock.acct.{pid}?.isAcknowledged===true&&__coaBillingMock.saved.{pid}===true"), f'{pid}: נקנה ולא ניתן, לא נשמר או לא אושר')
        ok(g.name, g.E("()=>__chessOfAges.economy.receipts().length") > 0, f'{pid}: אין קבלה'); g.E("(i)=>{const a=__chessOfAges;a.economy.equipSet(i);a.applyLoadout()}", sid); g.run(1); ok(g.name, g.E("()=>{const e=__chessOfAges.economy;return [e.loadout.head,e.pet]}") == [head, pet], f'{pid}: הסט לא נלבש'); g.E("()=>{__chessOfAges.ui.closeAll()}"); g.run(1)
    # ביטול, תקלות ותשלום ממתין: לא ניתן כלום עד שהתשלום עבר
    for k in ('USER_CANCELED', 'NETWORK_ERROR', 'BILLING_UNAVAILABLE', 'ITEM_UNAVAILABLE', 'DEVELOPER_ERROR', 'WHATEVER'):
        r = g.E("async(k)=>{__coaBillingMock.next=k;return (%s)('depths_pack')}" % BUY, k); ok(g.name, not r['ok'] and own(g, ['depths_pack']) and (r['cancelled'] if k == 'USER_CANCELED' else r['reason']), f'{k}: {r}')
    r = g.E("async()=>{__coaBillingMock.next='PENDING';return (%s)('depths_pack')}" % BUY); g.E(REST); ok(g.name, r['pending'] and own(g, ['depths_pack']), 'תשלום ממתין נתן את הפריט'); g.E("()=>{__coaBillingMock.acct.depths_pack.purchaseState='1'}"); g.E(REST); ok(g.name, not own(g, ['depths_pack']) and g.E("()=>__coaBillingMock.acct.depths_pack.isAcknowledged"), 'תשלום שהושלם לא נתן את הפריט')
    # כל שאר המוצרים
    for x in CONSOLE:
        if x in ('set_space', 'set_ice', 'depths_pack', 'all_in'): continue
        r = g.E(BUY, x); ok(g.name, r['ok'] and not r['already'], f'{x}: {r}'); g.run(0.2); ok(g.name, g.E("(x)=>__coaBillingMock.saved[x]===true", x), f'{x}: אושר לפני שנשמר, או לא אושר'); ok(g.name, x in USE_UP or not own(g, [x]), f'{x}: לא ניתן')
    ok(g.name, g.E("()=>{const e=__chessOfAges.economy;return e.boostActive()&&e.track().pass&&!__coaBillingMock.acct.gem_boost_week&&!__coaBillingMock.acct.season_pass}"), 'הבוסט או המסלול לא ניתנו או לא נצרכו')
    r = g.E(BUY, 'all_in'); ok(g.name, r['ok'] and not own(g, ['all_in']), f'all_in: {r}'); n0 = g.E("()=>__coaBillingMock.open"); g.E(BUY, 'set_space'); ok(g.name, g.E("()=>__coaBillingMock.open") == n0, 'חיוב שני על סט שכבר שלך'); gems = g.E("()=>__chessOfAges.economy.gems"); g.E(REST); g.E(REST); ok(g.name, g.E("()=>__chessOfAges.economy.gems") == gems, 'שחזור נתן יהלומים שוב')
    acct = g.E("()=>JSON.stringify(__coaBillingMock.acct)"); g.done()
    # מכשיר חדש: הכול חוזר. והחזר כספי: יורד רק אחרי שתי בדיקות ושעה, ורק מה שהוחזר
    g = page(acct); miss = own(g, keep); ok(g.name, not miss, f'מכשיר חדש: לא שוחזרו {miss}')
    g.E("()=>{const a=__chessOfAges;a.economy.equipSet('space');a.applyLoadout();delete __coaBillingMock.acct.set_space;delete __coaBillingMock.acct.all_in}"); g.E(REST); g.E(REST); ok(g.name, not own(g, ['set_space']), 'הוסר מוקדם מדי'); g.E(HOUR); g.E(REST); g.E(REST); g.run(1)
    ok(g.name, sorted(own(g, keep)) == ['all_in', 'set_space'], f'אחרי החזר חסרים: {own(g, keep)}'); ok(g.name, g.E("()=>{const e=__chessOfAges.economy;return e.loadout.head!=='space_hat'&&e.loadout.pieces!=='space_pieces'&&e.pet!=='set_alien'}"), 'פריט שהוחזר נשאר לבוש'); g.done()
    # "הכול כלול" לבד נותן את שני הסטים, והחזר מוריד אותם. והקריסה: שולם ולא אושר, נשלם בפתיחה הבאה
    g = page(json.dumps({'all_in': dict(productIdentifier='all_in', purchaseState='1', purchaseToken='c1', orderId='GPA.c1', isAcknowledged=False)})); ok(g.name, not own(g, ['all_in', 'set_space', 'set_ice', 'depths_pack', 'premium_islands']) and g.E("()=>__coaBillingMock.acct.all_in.isAcknowledged"), 'הכול כלול אחרי קריסה: לא ניתן או לא אושר')
    g.E("()=>{delete __coaBillingMock.acct.all_in}"); g.E(REST); g.E(HOUR); g.E(REST); ok(g.name, own(g, ['all_in', 'set_space', 'set_ice', 'depths_pack', 'premium_islands']) == ['all_in', 'set_space', 'set_ice', 'depths_pack', 'premium_islands'], 'החזר של הכול כלול השאיר פריטים'); g.done()

def online(b, P):
    """שני שחקנים אמיתיים באותו חדר (שרת מדומה עם אותם כללים). כל אחד עם סט אחר"""
    def wear(g, x): g.E("(x)=>{const a=__chessOfAges,e=a.economy;for(const [k,v] of Object.entries(x)){if(k==='pet'){if(!e.s.pets.includes(v))e.s.pets.push(v)}else if(!e.s.items.includes(v))e.s.items.push(v);e.s.equipped[k]=v}a.applyLoadout()}", x)
    X = dict(head='space_hat', armor='space_coat', weapon='hour_staff', throne='space_throne', pieces='space_pieces', fx='hearts_fx', petacc='pet_glasses', aura='aura_planets', pet='set_dino'); Y = dict(head='ice_hat', armor='ice_coat', weapon='guitar', throne='crystal_throne', pieces='ice_pieces', fx='ice_fx', petacc='party_hat', aura='aura_butterflies', pet='set_penguin')
    A = Page(b, P['web'], 'online/א', lang='en', blind=True, q='&fakenet', conquered=range(1, 6)); B = Page(b, P['web'], 'online/ב', lang='en', blind=True, q='&fakenet', ctx=A.pg.context, conquered=range(1, 6)); wear(A, X); wear(B, Y)
    def both(sec=3):
        for _ in range(int(sec / 0.25)): A.run(0.25); B.run(0.25)
    def until(g, js, sec=40):
        for _ in range(int(sec / 0.5)):
            if g.E(js): return True
            both(0.5)
        return False
    def bg(g, js, arg=None): g.E("([f,x])=>{window.__p={};Promise.resolve((0,eval)('('+f+')')(x)).then(v=>{__p.v=v;__p.d=1},e=>{__p.e=String(e.code||e);__p.d=1})}", [js, arg]); ok('online', until(g, "()=>__p.d"), f'לא הסתיים: {js[:60]}'); e = g.E("()=>__p.e"); ok('online', not e, f'{js[:60]}: {e}')
    FREE = "()=>{const a=__chessOfAges;return !a.busy&&!a.traveling&&!a.introPlaying}"; FEN = "()=>__chessOfAges.game.fen"
    def settle(): until(A, FREE); until(B, FREE); both(1)
    def move(g, u): ok('online', until(g, FREE), f'{u}: הלוח תקוע'); g.E("(u)=>{const a=__chessOfAges,m=a.game.chess.moves({verbose:true}).find(x=>x.lan===u);a.playerMove(m)}", u); o = B if g is A else A; ok('online', until(o, f"()=>__chessOfAges.game.uci().at(-1)==='{u}'", 30), f'{u} לא הגיע לצד השני')
    def same(w): settle(); ok('online', A.E(FEN) == B.E(FEN), f'{w}: הלוחות שונים')
    def looks(w):
        for g, x in ((A, Y), (B, X)):
            r = g.E("()=>{const a=__chessOfAges,c=a.myColor==='w'?'b':'w',o=a.online.room.player(c).look;return {...o.loadout,pet:o.pet,throneId:a.avatars[c].throneId,mine:a.board.pieceSet}}"); ok('online', all(r[k] == x[k] for k in ('head', 'armor', 'weapon', 'aura', 'throne', 'petacc', 'pet')) and r['throneId'] == x['throne'], f'{w}: המראה של היריב לא נכון: {r}'); ok('online', r['mine'] == (X if g is A else Y)['pieces'], f"{w}: הכלים שלי הוחלפו: {r['mine']}")
    bg(A, "()=>__chessOfAges.online.host('w')"); code = A.E("()=>__chessOfAges.online.room.code"); bg(B, "(c)=>__chessOfAges.online.join(c)", code); settle(); looks('חדר'); ok('online', A.E("()=>__chessOfAges.myColor") + B.E("()=>__chessOfAges.myColor") == 'wb', 'הצבעים')
    for g, u in ((A, 'e2e4'), (B, 'd7d5'), (A, 'e4d5'), (B, 'd8d5'), (A, 'b1c3'), (B, 'd5a5')): move(g, u)
    same('אחרי הכאות'); ok('online', A.E("()=>__chessOfAges.board.pieces.size") == 30 == B.E("()=>__chessOfAges.board.pieces.size"), 'כמות הכלים על הלוח')
    B.E("()=>{const a=__chessOfAges;a.playerMove(a.game.chess.moves({verbose:true})[0])}"); both(2); same('מהלך שלא בתור'); ok('online', A.E("()=>__chessOfAges.game.ply") == 6, 'אפשר לשחק שלא בתור')
    A.E("()=>{window.__em=[];__chessOfAges.online.room.on('emote',(u,e)=>__em.push(e))}"); bg(B, "()=>__chessOfAges.online.sendEmote('gg')"); ok('online', until(A, "()=>__em.includes('gg')", 6), 'האימוג׳י לא הגיע')
    bg(A, "()=>__chessOfAges.online.offerDraw()"); ok('online', until(B, "()=>!!__chessOfAges.online.drawModal", 8), 'הצעת התיקו לא הגיעה'); bg(B, "()=>__chessOfAges.online.room.answerDraw(false)"); both(2); ok('online', not A.E("()=>!!__chessOfAges.game.result") and not B.E("()=>!!__chessOfAges.online.drawModal"), 'סירוב לתיקו')
    # הסיום: כניעה, ואז משחק חוזר בצבעים הפוכים עד מט
    bg(B, "()=>__chessOfAges.online.room.resign()")
    for g in (A, B): ok('online', until(g, "()=>__chessOfAges.game.result?.winner==='w'"), 'הכניעה לא הגיעה'); until(g, "()=>__chessOfAges.ui.modals.length>0", 20)
    bg(A, "()=>__chessOfAges.online.requestRematch()"); bg(B, "()=>__chessOfAges.online.requestRematch()")
    for g in (A, B): ok('online', until(g, "()=>!__chessOfAges.game.result&&__chessOfAges.game.ply===0&&__chessOfAges.online.gameNo===2"), 'המשחק החוזר לא התחיל')
    settle(); ok('online', A.E("()=>__chessOfAges.myColor") + B.E("()=>__chessOfAges.myColor") == 'bw', 'הצבעים לא התחלפו'); looks('משחק חוזר')
    for g, u in ((B, 'f2f3'), (A, 'e7e5'), (B, 'g2g4'), (A, 'd8h4')): move(g, u)
    for g in (A, B): ok('online', until(g, "()=>__chessOfAges.game.result?.winner==='b'&&__chessOfAges.online.room.result?.reason==='checkmate'"), 'המט לא נרשם אצל שניהם')
    for g in (B, A): g.E("()=>{__chessOfAges.ui.closeAll()}"); bg(g, "async()=>{const a=__chessOfAges;await a.online.detach({remove:a.online.room?.role==='host'});await a.exitOnline()}")
    settle(); ok('online', A.E("()=>Object.keys(localStorage).filter(k=>k.startsWith('fakenet:room:')).length") == 0, 'החדר נשאר בשרת'); ok('online', A.E("()=>__chessOfAges.board.pieceSet") == 'space_pieces', 'הכלים שלי לא חזרו אחרי האונליין')
    # הזירה: חדר ציבורי, היריב מוצא אותו לבד, אותו אי לשניהם
    bg(A, "()=>__chessOfAges.online.arenaHost()"); bg(B, "()=>__chessOfAges.online.arenaQuick()"); settle(); r = [g.E("()=>{const r=__chessOfAges.online.room;return [r?.code,r?.island,r?.hasGuest]}") for g in (A, B)]; ok('online', r[0] == r[1] and r[0][1] and r[0][2], f'הזירה לא חיברה: {r}'); looks('זירה')
    w, k = (A, B) if A.E("()=>__chessOfAges.myColor") == 'w' else (B, A); move(w, 'e2e4'); move(k, 'e7e5'); same('זירה')
    ok('online', len(A.E("()=>JSON.stringify(__chessOfAges.online.room.data.hl)")) < 400, 'המראה ארוך מדי לשרת')
    bads = [l for g in (A, B) for l in g.pg._logs if l.startswith('[pageerror]')]; [fail('online', x[:200]) for x in bads[:4]]; B.pg.close(); A.done()

def sound(b, P):
    g = Page(b, P['open'], 'sound', lang='en'); g.pg.mouse.click(5, 5); g.E("()=>{const s=__chessOfAges.sound;s.setSfx(true);s.setAmbience(true);s.unlock()}"); ok(g.name, g.until("()=>Object.keys(__chessOfAges.sound.score?.buf||{}).length>=20", 30), 'הצלילים לא נטענו')
    for era, want in [(1, 'wild'), (3, 'court'), (5, 'stars'), (6, 'east'), (7, 'sands'), (9, 'deep')]:
        g.E("e=>{const s=__chessOfAges.sound;s.setEra(e);s.setPlace('')}", era); ok(g.name, g.until("()=>{const s=__chessOfAges.sound.score;return !!s.cur&&s.cur.src.length===2}", 20), f'אין מוזיקה לעולם {era}'); ok(g.name, g.E("()=>__chessOfAges.sound.score.want") == want, f'נושא לא נכון לעולם {era}')
    bad = g.E("()=>{const s=__chessOfAges.sound,o=[];for(const k of ['move','capture','heavyHit','blast','whirl','bubble','victory','defeat','level','lessonDone','coin','check','checkmate','draw','castle'])try{s[k]()}catch(e){o.push(k)}return o}"); ok(g.name, not bad, f'צליל שנכשל: {bad}'); g.done()

def official(b, P):
    g = Page(b, P['closed'], 'official', lang='en', blind=True, conquered=[1, 2, 3])
    r = g.E("""()=>{const a=__chessOfAges,e=a.economy,p=a.progression,bad=[],T=(c,m)=>{if(!c)bad.push(m)};T(!e.sandbox,'קנייה בלי תשלום פתוחה');T(!e.canBuyReal({id:'starter_pack'}),'אפשר לקנות בלי חנות');const w=p.tasteIsland();T(w>=100&&w<=129&&!p.needsFullGame(w),'אי השבוע נעול');T(p.needsFullGame(w===101?102:101),'אי פרימיום פתוח');T(!p.isUnlocked(40),'אי 40 פתוח מדי מוקדם');T(!e.ownsFullGame(),'המשחק המלא פתוח');
      a.openShop('premium',null,true);const t=[...document.querySelectorAll('.shop-grid .card')].map(x=>x.innerText).join('|');T(!/Starter pack|All in/.test(t),'חבילה מוצגת בלי מוצר בחנות');T(!/Buy \\(test\\)/.test(t),'כפתור בדיקה בגרסה הרשמית');T(/Season track/.test(t),'המסלול העונתי חסר');a.ui.closeAll();return bad}""")
    for m in r: fail(g.name, m)
    g.done()

ISL = "(id)=>{const a=__chessOfAges;a.progression.setCurrent(id);a.ui.setDock(id===1);a.showIsland(id);a.setupOpponentForMode();a.applyLoadout();a.refreshHud();a.sm.endFreeLook();a.sm.overviewOn=false;a.sm.resize();a.sm.fitGameplay('w');a.sm.camera.position.copy(a.sm.view.position);a.sm.controls.target.copy(a.sm.view.target);a.sm.controls.update()}"
FR = "n=>new Promise(r=>{let i=0;const f=()=>++i>=n?r():requestAnimationFrame(f);requestAnimationFrame(f)})"
def islands(b, P, ids=None):
    g = Page(b, P['open'], 'islands', 240, 500, 'en', full=True, visited=range(2, 130), conquered=range(1, 21)); ids = ids or range(1, 130); worst = (0, 0)
    for i in ids:
        g.E(ISL, i); g.E(FR, 3); d = g.E("()=>__chessOfAges.sm.renderer.info.render.calls"); worst = max(worst, (d, i))
        ok(g.name, 10 < d, f'אי {i} ריק'); ok(g.name, d <= LIMIT['draws'] or i == 1, f'אי {i}: {d} ציורים (מותר {LIMIT["draws"]})')
    print(f'    הכי כבד: אי {worst[1]}, {worst[0]} ציורים'); g.done()
def memory(b, P):
    g = Page(b, P['open'], 'memory', 240, 500, 'en', full=True, visited=range(2, 130), conquered=range(1, 21)); M = []
    for c in range(4):
        for i in (1, 12, 55, 62, 104, 116): g.E(ISL, i); g.E(FR, 2)
        g.E("()=>{__chessOfAges.openMap(1)}"); time.sleep(0.6); g.E("()=>{__chessOfAges.map.close();__chessOfAges.deep.openMap({id:-11})}"); time.sleep(0.6); g.E("()=>{__chessOfAges.deep.closeMap()}"); g.E(FR, 2)
        g.E("()=>{const a=__chessOfAges;a.homeIsle=-21;a.showIsland(-21)}"); g.E(FR, 3); d = g.E("()=>__chessOfAges.sm.renderer.info.render.calls"); ok(g.name, 10 < d <= LIMIT['draws'], f'הסיפון: {d} ציורים'); g.E("()=>{const a=__chessOfAges;a.homeIsle=null;a.showIsland(1)}"); g.E(FR, 2)
        M.append(g.E("()=>{const m=__chessOfAges.sm.renderer.info.memory;return [m.geometries,m.textures]}"))
    print('    זיכרון (גאומטריות, טקסטורות) בכל סיבוב:', M)
    for k, n in ((0, 'גאומטריות'), (1, 'טקסטורות')): ok(g.name, M[3][k] <= M[1][k] * 1.06 + 4, f'{n} ממשיכות לגדול: {[x[k] for x in M]}')
    g.done()

def main():
    tree = sh('git rev-parse "HEAD:./"').stdout.strip(); dirty = sh('git status --porcelain -- .').stdout.strip()
    for t in ('test:engine', 'test:ads', 'test:school', 'test:variants', 'test:thieves', 'test:economy'):
        if ONLY: break
        r = sh(f'npm run -s {t}'); print(('✔ ' if not r.returncode else '✘ ') + t, flush=True)
        if r.returncode: fail(t, (r.stdout + r.stderr)[-300:])
    tmp = tempfile.mkdtemp(); P = {}
    try:
        for k, env in (('web', {}), ('open', {'VITE_OPEN_TEST': '1', 'TEST_NUMBER': '0'}), ('closed', {'VITE_STORE': 'play', 'VITE_UPDATE_BASE': 'http://127.0.0.1/none/', 'VITE_APK_URL': ''})): build(f'{tmp}/{k}', env); P[k] = serve(f'{tmp}/{k}')
        L = [official, shop, play, thieves, ads, sets, billing, online, sound, deep, school, screens] + ([islands, memory] if LEVEL == 'full' else [lambda b, P: islands(b, P, (1, 5, 17, 34, 45, 55, 62, 78, 89, 95, 104, 116, 129))])
        with sync_playwright() as p:
            for f in L:
                n = f.__name__.replace('<lambda>', 'islands')
                if ONLY and n not in ONLY: continue
                t = time.time(); k = len(fails); b = p.chromium.launch(args=ARGS + ['--autoplay-policy=no-user-gesture-required'])
                try: f(b, P)
                except Exception as e: fail(n, f'{str(e).splitlines()[0][:240]}'); traceback.print_exc(limit=3)
                finally: b.close()
                print(f"{'✔' if len(fails) == k else '✘'} {n} ({time.time() - t:.0f} שניות)", flush=True)
    finally: shutil.rmtree(tmp, ignore_errors=True)
    good = not fails; git = sh('git rev-parse --git-common-dir').stdout.strip()
    if not ONLY and not dirty: json.dump({'tree': tree, 'level': LEVEL, 'ok': good, 'at': int(time.time()), 'fails': fails[:20]}, open(os.path.join(SRC, git, 'coa-gate.json') if not os.path.isabs(git) else os.path.join(git, 'coa-gate.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    print(f"\n{'✔ הכול עבר' if good else f'✘ {len(fails)} בעיות'} · {LEVEL} · {(time.time() - T0) / 60:.1f} דקות"); [print(' -', x) for x in fails]; sys.exit(0 if good else 1)
if __name__ == '__main__':
    if os.name == 'nt': sys.stdout.reconfigure(encoding='utf-8')
    main()
