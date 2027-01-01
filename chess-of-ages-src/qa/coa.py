"""Helpers for driving Chess of Ages from Playwright (no change in the game code is needed: the game itself exposes window.__chessOfAges)."""
import json, os, time

SHOTS = '/home/claude/visual-audit/shots'

def save_state(conquered=(), current=1, full=False, gems=5000, quality='high', extra_pets=(), skins=(), visited=(), equipped=None, pirates_cleared=True, lang='he', stars=None):
    now = int(time.time() * 1000)
    isl = {'conquered': list(conquered), 'current': current, 'visited': list(visited),
           'pirates': {str(i): {'cleared': now if pirates_cleared else 0, 'crew': 0} for i in conquered},
           'stars': stars or {str(i): (i % 3) + 1 for i in conquered}}
    prog = {'eraProgress': [0]*10, 'lastBuiltEra': 1, 'selectedEra': None, 'wins': len(isl['conquered']), 'losses': 2, 'draws': 1, 'rating': 1200,
            'difficulty': 'easy', 'timeControl': 10, 'profile': {'name': '', 'avatar': 'crown'},
            'settings': {'sfx': False, 'ambience': False, 'quality': quality, 'qualityAsked': True, 'reducedMotion': False, 'lang': lang},
            'savedGame': None, 'achievements': {}, 'createdAt': now, 'islands': isl, 'seenTutorial': True, 'seenCinemaHint': True, 'seenZoomHint': True,
            'mapFogLifted': 999, 'pendingDocks': []}
    eco = {'gems': gems, 'items': ['crown_starter', 'tunic_starter', 'staff_wood', 'aura_none', 'crown_gold', 'cape_royal_velvet', 'scepter_diamond', 'armor_paladin', 'sword_excalibur'],
           'pets': ['wolf_cub', *extra_pets], 'residents': [], 'petColors': [], 'eras': [], 'fullGame': full, 'skins': list(skins), 'boostUntil': 0,
           'expansionGranted': full, 'equipped': {'head': 'crown_starter', 'armor': 'tunic_starter', 'weapon': 'staff_wood', 'aura': 'aura_none', 'pet': 'wolf_cub', 'boardSkin': '', **(equipped or {})},
           'trials': {}, 'purchases': [], 'receipts': [], 'storeGranted': {}, 'welcomed': True, 'petXp': {}, 'petXpBase': 60}
    login = {'lastClaimDay': time.strftime('%Y-%m-%d'), 'streak': 2}
    return {'chess_ages_progress': json.dumps(prog), 'chess_ages_economy': json.dumps(eco), 'chess_ages_last_login': json.dumps(login)}

def open_page(browser, url, state=None, w=412, h=860, dpr=1, mobile=True, init_js=None):
    ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dpr, locale='he-IL', is_mobile=mobile, has_touch=mobile, service_workers='block')
    page = ctx.new_page()
    logs = []
    page.on('console', lambda m: logs.append(f'[{m.type}] {m.text}'[:600]))
    page.on('pageerror', lambda e: logs.append(f'[pageerror] {e}'[:900]))
    if init_js:
        page.add_init_script(init_js)
    if state is not None:
        page.add_init_script("(()=>{ if (sessionStorage.getItem('__seeded')) return; sessionStorage.setItem('__seeded','1'); const s=%s; for (const k in s) localStorage.setItem(k, s[k]); })()" % json.dumps(state))
    page.goto(url, wait_until='domcontentloaded')
    page._logs = logs
    return page

def wait_ready(page, timeout=120):
    t0 = time.time()
    while time.time() - t0 < timeout:
        try:
            if page.evaluate("() => !!window.__chessOfAges"):
                return time.time() - t0
        except Exception:
            pass
        time.sleep(0.4)
    raise TimeoutError('game not ready')

def skip_intro(page, timeout=60):
    t0 = time.time()
    while time.time() - t0 < timeout:
        st = page.evaluate("() => { const a = window.__chessOfAges; if (a.introPlaying) a.sm.skipIntro(); return { intro: !!a.introPlaying, cam: a.sm.animatingCamera, splash: !!document.getElementById('splash') }; }")
        if not st['intro'] and not st['cam'] and not st['splash']:
            return
        time.sleep(0.3)

def shot(page, name, **kw):
    path = f'{SHOTS}/{name}.png'
    page.screenshot(path=path, timeout=120000, animations='allow', **kw)
    return path
