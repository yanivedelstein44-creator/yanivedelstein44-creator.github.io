/**
 * החנות (באי המרכזי): במת תצוגה תלת-ממדית חזיתית עם סיבוב איטי (Idle Orbit) ומיקוד מצלמה לפי הפריט,
 * ורשת כרטיסים (2 בשורה) עם תמונת תלת-ממד לכל פריט, שם קצר וכפתור רכישה ביהלומים.
 * יהלומים מרוויחים בקרבות. בכסף אמיתי (לשונית פרימיום, לוחות ומעופפות): איי הפרימיום, בוסט יהלומים כפולים לשבוע, סקינים ללוח
 * ושלוש החיות המעופפות האגדיות של קן השמיים.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { h, withIcon } from './UI.js';
import { t, tn, shortName, islandName } from './i18n.js';
import { icon } from './icons.js';
import { SETS, SET_DISCOUNT, setOf, setParts } from '../config/Sets.js';
import { ACHIEVEMENTS } from '../core/Achievements.js';
import { createPiece } from '../scene/PieceFactory.js';
import { boardMaterials } from '../scene/SetPieces.js';
import { SetFx } from '../scene/SetFx.js';
import { WEARABLES, findWearable, RARITY, formatGems, BOARD_SKINS, FULL_GAME, GEM_BOOST } from '../config/EconomyConfig.js';
import { PaymentProvider, SEA_NOTES } from '../core/Economy.js';
import { eraMaterials } from '../scene/Materials.js';
import { skinPreview } from '../scene/PieceSprites.js';
import { PETS, PET_IDS, SKY_PET_IDS, CLASSIC_FLYER_IDS, isFlyer } from '../config/Pets.js';
import { PlayerAvatar3D } from '../scene/PlayerAvatar3D.js';
import { PetCompanion3D } from '../scene/PetCompanion3D.js';
import { FX } from '../scene/Particles.js';
import { OPEN_TEST } from '../config/OpenTest.js';
import { HUB_ID, allIslands, islandDef, residentPrice, petColorPrice } from '../config/Islands.js';
import { STARTER_PACK, ALL_IN, SEASON_PASS, DEPTHS_PACK, HOME_DECOR, BUBBLES, SEASONS, seasonAt } from '../config/Offers.js';
import { SCHOOL_ID } from '../config/HomeIsles.js';
import { openLegalPage } from './LegalPages.js';
import { realPrice, realPurchase, productInfo } from './PurchaseUI.js';
import { watchShopCards } from './A11yCards.js';

const AURA_ICON = { fx_classic: 'sparkle', petacc_none: 'noAura', aura_none: 'noAura', aura_golden_sparks: 'sparkle', aura_fire_ring: 'fireRing', aura_cosmic_lightning: 'boltPurple' };
const SLOT_ICON = { head: 'crown', armor: 'shirt', weapon: 'swords', aura: 'sparkle', throne: 'castle', petacc: 'paw', pieces: 'knight', fx: 'burst' };
/** הלשוניות הקטנות של המלתחה. הכלים והאפקטים בלשונית הלוחות, והאביזרים בלשונית החיות */
const WEAR_TABS = ['head', 'armor', 'weapon', 'throne', 'aura'];
const SLOT_SHORT = { head: ['כובעים', 'Hats'], armor: ['גלימות', 'Armor'], weapon: ['ביד', 'In hand'], aura: ['הילות', 'Auras'], throne: ['כסאות', 'Thrones'] };
// חנויות הלבוש שסביב הלוח באי המרכזי: כל מבנה פותח חנות של קטגוריה אחת
const SINGLE_TITLE = { head: ['בית הכתרים', 'Crown House'], armor: ['אוהל הגלימות', 'Robe Pavilion'], weapon: ['נפחיית הנשקים', 'Weapon Forge'], aura: ['מקדש ההילות', 'Aura Sanctum'], boards: ['בית הלוחות', 'Board House'], pets: ['בית החיות', 'Pet House'], sky: ['קן השמיים', 'Sky Nest'], premium: ['פרימיום', 'Premium'] };
const SINGLE_ICON = { ...SLOT_ICON, boards: 'checker', pets: 'paw', sky: 'wing', premium: 'crown' };
const SINGLE_TABS = ['boards', 'pets', 'sky', 'premium'];

// תמונות תצוגה של סקינים — נבנות בהדרגה (כדי לא לתקוע את הממשק) ונשמרות לכל ההפעלה
const SKIN_PREVIEWS = new Map();
let previewChain = Promise.resolve();
function skinThumb(key, done) {
  if (SKIN_PREVIEWS.has(key)) { done(SKIN_PREVIEWS.get(key)); return; }
  previewChain = previewChain.then(() => new Promise((res) => setTimeout(() => {
    try { if (!SKIN_PREVIEWS.has(key)) SKIN_PREVIEWS.set(key, skinPreview(eraMaterials(key))); done(SKIN_PREVIEWS.get(key)); } catch { /* נשארים עם הצבעים */ }
    res();
  }, 16)));
}

/** במת התצוגה: מצלמה חזיתית, נדנוד עדין, גרירה מסובבת וחוזרת לחזית, מיקוד לפי הקטגוריה */
class MiniStage {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    this.scene.add(new THREE.HemisphereLight(0xffeedd, 0x2a1a3a, 1.1));
    const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(2.5, 4.5, 5); this.scene.add(key);
    const rim = new THREE.DirectionalLight(0xb08aff, 1.8); rim.position.set(-4, 3, -4); this.scene.add(rim);
    this.world = new THREE.Group();
    this.scene.add(this.world);
    const plat = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.9, 0.2, 48), new THREE.MeshStandardMaterial({ color: 0x2a1f40, metalness: 0.6, roughness: 0.3 }));
    plat.position.y = -0.1;
    this.world.add(plat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.72, 0.045, 8, 64), new THREE.MeshStandardMaterial({ color: 0xf2c94c, metalness: 1, roughness: 0.2, emissive: 0x6a4a10, emissiveIntensity: 0.5 }));
    ring.rotation.x = Math.PI / 2;
    this.world.add(ring);
    this.updaters = new Set();
    this.drag = 0; this.dragVel = 0; this.time = 0;
    this.focus = { target: new THREE.Vector3(0.15, 1.0, 0), dist: 5.4, height: 0.55 };
    this.camTarget = this.focus.target.clone();
    this.camDist = this.focus.dist;
    let dragging = false, lastX = 0;
    canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => { if (!dragging) return; const dx = e.clientX - lastX; lastX = e.clientX; this.drag += dx * 0.012; this.dragVel = dx * 0.4; });
    const up = () => { dragging = false; };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    this.dragging = () => dragging;
    this.loop = this.loop.bind(this);
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame(this.loop);
  }
  onUpdate(fn) { this.updaters.add(fn); return () => this.updaters.delete(fn); }
  addShake() {}
  setFocus(target, dist, height = 0.45) { this.focus = { target: new THREE.Vector3(...target), dist, height }; }
  loop(now) {
    if (!this.running) return;
    requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.time += dt;
    const w = this.canvas.clientWidth, hh = this.canvas.clientHeight;
    if (w && hh && (this.canvas.width !== Math.floor(w * this.renderer.getPixelRatio()))) { this.renderer.setSize(w, hh, false); this.camera.aspect = w / hh; this.camera.updateProjectionMatrix(); }
    // גרירה עם אינרציה, ואז חזרה רכה לחזית + נדנוד איטי שמזמין לגרור
    if (!this.dragging()) { this.drag += this.dragVel * dt * 0.02; this.dragVel *= 0.9; this.drag *= Math.pow(0.35, dt); }
    this.world.rotation.y = this.drag + Math.sin(this.time * 0.45) * 0.26;
    const f = this.focus;
    const k = 1 - Math.exp(-dt * 5);
    this.camTarget.lerp(f.target, k);
    this.camDist += (f.dist - this.camDist) * k;
    this.camera.position.set(this.camTarget.x, this.camTarget.y + f.height * (this.camDist / 4), this.camTarget.z + this.camDist);
    this.camera.lookAt(this.camTarget);
    this.updaters.forEach((fn) => fn(dt, this.time));
    this.renderer.render(this.scene, this.camera);
  }
  dispose() { this.running = false; this.renderer.dispose(); try { this.renderer.forceContextLoss(); } catch { /* ok */ } }
}

// נקודות מיקוד (במרחב הבמה): האווטאר משמאל, החיה מימין
const AV = [-0.75, 0, 0.25];
const FOCUS = {
  all: [[0.1, 1.0, 0], 5.4, 0.55],
  head: [[AV[0] + 0.05, 1.5, AV[2]], 2.2, 0.15],
  armor: [[AV[0] + 0.05, 1.05, AV[2]], 2.9, 0.25],
  weapon: [[AV[0] + 0.25, 1.0, AV[2] + 0.2], 3.1, 0.25],
  aura: [[AV[0] + 0.1, 0.95, AV[2]], 4.0, 0.4],
  sets: [[0.12, 0.78, 0.5], 6.3, 0.75],
  throne: [[AV[0] + 0.05, 0.95, AV[2]], 4.0, 0.4],
  pieces: [[0.2, 0.34, 1.6], 2.9, 1.0],
  fx: [[0.2, 1.0, 0.6], 4.2, 0.4],
  petacc: [[1.15, 1.35, -0.1], 2.6, 0.3],
  pets: [[1.15, 1.0, -0.1], 3.0, 0.3],
  sky: [[1.1, 1.6, -0.1], 3.9, 0.3], // החיות המעופפות מרחפות גבוה מעל הכן
};

/**
 * החנות. single — חנות של קטגוריה אחת בלבד (בלי לשוניות), כשנכנסים מאחד המבנים שבאי המרכזי:
 * קטגוריית לבוש לפי slot, או לשונית אחת: 'boards' / 'pets' / 'sky' (קן השמיים) / 'premium'
 */
export function openKingdomShop(app, { tab = 'wardrobe', slot: wantSlot = null, single: solo = false } = {}) {
  const { economy, ui, sound } = app;
  const maxEra = app.progression.maxEraReached();
  let preview = { ...economy.loadout };
  let previewPet = economy.pet;
  const single = !solo ? null : SINGLE_TABS.includes(tab) ? tab : WEARABLES[wantSlot] ? wantSlot : null;
  let curTab = SINGLE_TABS.includes(single) ? single : single ? 'wardrobe' : tab === 'sky' ? 'pets' : ['sets', 'pets', 'bots', 'boards', 'premium'].includes(tab) ? tab : 'wardrobe';
  // בקן השמיים מציגים חיה מעופפת על הבמה: המולבשת אם היא מעופפת, אחרת זו שחגה מעל העיר
  if (curTab === 'sky' && !isFlyer(previewPet)) previewPet = app.museum?.sky?.id || SKY_PET_IDS[0];
  let previewBot = null;
  let slot = WEARABLES[wantSlot] ? wantSlot : 'head';
  const title = single ? tn(...SINGLE_TITLE[single]) : t('shopTitle');

  const canvas = h('canvas', { role: 'img', 'aria-label': t('previewLabel') });
  const stageBox = h('div', { class: 'shop-stage' }, canvas, h('div', { class: 'stage-hint', 'aria-hidden': 'true' }, icon('chevron', { size: 12, cls: 'flip' }), t('dragRotate'), icon('chevron', { size: 12 })));
  const gemsEl = h('b', {}, formatGems(economy.gems));
  const giftBadge = h('span', { class: 'badge-dot', hidden: !economy.hasDailyBadge() }, '!');
  const head = h('div', { class: 'shop-head' },
    h('h2', {}, icon(single ? SINGLE_ICON[single] : 'chest', { size: 26 }), h('span', {}, title)),
    h('div', { class: 'head-right' },
      h('button', { class: 'icon-btn round tap gift', 'aria-label': t('dailyGift'), onclick: () => app.openDaily() }, icon('gift', { size: 24 }), giftBadge),
      h('div', { class: 'gems-pill', 'aria-label': t('gems') }, icon('gem', { size: 20 }), gemsEl)));
  const tabs = h('div', { class: 'tabs', role: 'tablist' });
  const sub = h('div', { class: 'subtabs' });
  const grid = h('div', { class: 'shop-grid', role: 'tabpanel' });
  watchShopCards(grid, () => t('a11yPreview')); // [a11y] no nested buttons; Enter on Buy/Equip buys/equips
  // בלי הודעה בכניסה למשחק: מי שמחפש יהלומים בחינם מוצא אותם כאן. מוסתר כשאין פרסומת זמינה
  const freeBtn = h('button', { class: 'free-gems tap', hidden: true, onclick: () => app.rewardAds.fromShop() }, ...withIcon('video', tn('יהלומים בחינם', 'Free gems'), 15));
  const body = h('div', { class: 'shop' }, stageBox, tabs, sub, grid, h('div', { class: 'earn-row' }, h('p', { class: 'earn-note' }, ...withIcon('swords', tn('מרוויחים יהלומים מניצחונות ומשחרור איים קפואים.', 'Beat bots and free frozen islands to earn gems.'), 14)), freeBtn));
  // הסצנה הראשית מוסתרת מאחורי החנות — משהים אותה כדי שהבמה תרוץ חלק
  const wasPaused = app.sm.paused;
  app.sm.paused = true;
  const m = ui.modal({ title: head, label: title, body, full: true, className: single ? `shop-modal shop-${single}` : 'shop-modal', onClose: () => { stage.dispose(); unsub(); app.sm.paused = wasPaused; app.applyLoadout(); } });

  // במת תצוגה
  const stage = new MiniStage(canvas);
  const miniFx = new FX(stage);
  const avatar = new PlayerAvatar3D(stage, miniFx);
  avatar.place(AV[0], AV[2], 0.28);
  avatar.setEraMaterials(app.currentEraMaterials());
  const pet = new PetCompanion3D(stage, miniFx, sound, { canFly: false });
  pet.place(1.15, -0.1, -0.35);
  pet.setEraMaterials(app.currentEraMaterials());
  const shopFx = new SetFx(stage); shopFx.sound = sound;
  // שלושה כלים לפני הכס: מופיעים כשמסתכלים על כלי שחמט או על סט
  const stand = new THREE.Group(); stand.position.set(0.15, 0, 1.5); stage.world.add(stand); let standId = null;
  const showPieces = (id) => {
    const want = curTab === 'sets' || curTab === 'boards' ? id || '' : null; if (want === standId) return; standId = want; stand.clear(); if (want == null) return;
    const m = boardMaterials(app.board.matKey, want); for (const [ty, c, x, z] of [['k', 'w', -1.05, 0], ['r', 'b', -0.62, 0.3], ['n', 'w', -0.1, 0.42], ['p', 'b', 0.36, 0.42], ['b', 'w', 0.78, 0.25], ['q', 'b', 1.2, 0]]) { const p = createPiece(ty, c, c === 'w' ? m.white : m.black, want); p.position.set(x, 0, z); p.scale.setScalar(0.56); stand.add(p); }
  };
  let previewHue = previewPet === economy.pet ? economy.petHue : 0;
  const refreshPreview = () => {
    showPieces(preview.pieces); shopFx.set(preview.fx);
    if (previewBot) { const b = islandDef(previewBot).bot; avatar.setLoadout(b.loadout); avatar.setLook(b.look); pet.setPet(b.pet, { hue: b.petHue }); return; }
    avatar.setLoadout(preview); avatar.setLook({}); pet.setPet(previewPet, { hue: previewHue, stage: economy.ownsPet(previewPet, maxEra) ? economy.petStage(previewPet) : 2, acc: preview.petacc });
  };
  refreshPreview();
  avatar.lookAt(new THREE.Vector3(0, 1.3, 6));
  pet.lookAt(new THREE.Vector3(0, 1.0, 6));
  const focus = (k) => { const [tg, d, hgt] = FOCUS[k] || FOCUS.all; stage.setFocus(tg, d, hgt); };

  const syncFree = () => { freeBtn.hidden = app.rewardAds?.status().state !== 'ready'; };
  const unsub = economy.onChange(() => { syncFree(); gemsEl.textContent = formatGems(economy.gems); giftBadge.hidden = !economy.hasDailyBadge(); render(); });

  let again = null; // הקנייה האחרונה שנלחצה: אחרי פרסומת שהשלימה את החסר היא ממשיכה לבד
  const result = (res) => {
    if (res.ok) { sound.coin(); ui.toast(t('purchased'), { kind: 'good', icon: 'check' }); return; }
    if (res.needGems && again && app.rewardAds?.canOfferGap(res.needGems)) { const go = again; app.rewardAds.offerGap(res.needGems).then((ok) => { if (ok) go(); }); return; }
    ui.toast(res.needGems ? tn(`חסרים ${formatGems(res.needGems)} יהלומים — נצח עוד קרבות!`, `${formatGems(res.needGems)} more gems needed — win more battles!`) : res.reason, { kind: 'bad', icon: 'gem' });
  };

  const tabFocus = (id) => (id === 'pets' || id === 'sky' ? id : id === 'boards' ? 'pieces' : id === 'bots' || id === 'premium' ? 'all' : id === 'sets' ? 'sets' : slot);
  function setTab(id) {
    curTab = id;
    if (id !== 'bots' && previewBot) previewBot = null;
    // מעבר בין החיות למעופפות: על הבמה עומדת חיה מהלשונית הנוכחית
    if (id === 'sky' && !isFlyer(previewPet)) { previewPet = app.museum?.sky?.id || SKY_PET_IDS[0]; previewHue = 0; }
    else if (id === 'pets' && PETS[previewPet]?.sky) { previewPet = economy.pet; previewHue = economy.petHue; }
    refreshPreview();
    focus(tabFocus(id));
    render();
  }
  function render() {
    tabs.classList.add('six');
    tabs.hidden = !!single;
    tabs.replaceChildren(...[['sets', 'gift', tn('סטים', 'Sets')], ['wardrobe', 'shirt', t('tabWardrobe')], ['pets', 'paw', t('tabPets')], ['bots', 'users', t('tabBots')], ['boards', 'checker', t('tabBoards')], ['premium', 'crown', t('tabPremium')]].map(([id, ic, label]) => h('button', { class: 'tap', role: 'tab', 'aria-selected': String(curTab === id), onclick: () => setTab(id) }, icon(ic, { size: 20 }), h('span', {}, label))));
    sub.hidden = !!single || curTab !== 'wardrobe';
    if (curTab === 'wardrobe') sub.replaceChildren(...WEAR_TABS.map((s) => h('button', { class: 'tap', 'aria-pressed': String(slot === s), onclick: () => { slot = s; focus(s); render(); } }, icon(SLOT_ICON[s], { size: 18 }), h('span', {}, tn(...SLOT_SHORT[s])))));
    const won = (OPEN_TEST ? allIslands().map((d) => d.id) : app.progression.conqueredList()).filter((id) => id !== HUB_ID || app.progression.isConquered(HUB_ID)).sort((a, b) => a - b);
    if (curTab === 'wardrobe') grid.replaceChildren(...items(slot));
    else if (curTab === 'sets') grid.replaceChildren(h('p', { class: 'shop-note' }, ...withIcon('gift', tn('חמישה פריטים באותו סגנון. סט שלם עולה 20% פחות, ומשלמים רק על מה שחסר לך.', 'Five matching items. A full set costs 20% less, and you only pay for what you are missing.'), 14)), ...SETS.filter((s) => !s.product || live(s.product) || economy.ownsStoreProduct(s.product)).map(setCard), ...payNote());
    else if (curTab === 'pets') grid.replaceChildren(h('p', { class: 'shop-note' }, ...withIcon('paw', t('petGrowNote'), 14)), ...PET_IDS.filter((id) => !PETS[id].paid || economy.ownsPet(id, maxEra) || live(PETS[id].paid)).map((id) => petCard(id)), ...sec('petacc', 'paw', 'אביזרים לחיה', 'Pet accessories'), ...(single ? [] : skySection()), ...won.filter((id) => islandDef(id).bot.petHue).map(petColorCard));
    else if (curTab === 'sky') grid.replaceChildren(...skyList(), ...payNote());
    else if (curTab === 'boards') grid.replaceChildren(...sec('pieces', 'knight', 'כלי שחמט', 'Chess pieces'), ...sec('fx', 'burst', 'אפקטים להכאה ולמט', 'Capture and checkmate effects'), h('h3', { class: 'shop-sec' }, ...withIcon('checker', tn('לוחות', 'Boards'), 18)), h('p', { class: 'shop-note' }, ...withIcon('gift', t('boardsNote'), 14)), ...BOARD_SKINS.filter((x) => !x.pack || economy.ownsSkin(x.id) || live(x.pack)).map(skinCard),
      h('h3', { class: 'shop-sec' }, ...withIcon('home', tn('לאי שלך', 'For your island'), 18)), ...HOME_DECOR.map(decorCard),
      h('h3', { class: 'shop-sec' }, ...withIcon('sparkle', tn('הבועה שלך במערבולת', 'Your whirlpool bubble'), 18)), ...BUBBLES.filter((b) => !b.pack || economy.ownsBubble(b.id) || live(b.pack)).map(bubbleCard), ...payNote());
    else if (curTab === 'premium') grid.replaceChildren(...premiumCards(), ...payNote());
    else grid.replaceChildren(...won.map(botCard), h('div', { class: 'card hint-card' }, icon('flag', { size: 34 }), h('small', {}, won.length ? t('moreBotsHint') : t('noBotsHint'))));
  }

  const skyList = () => [h('p', { class: 'shop-note' }, ...withIcon('gift', t('skyNote'), 14)), ...SKY_PET_IDS.filter((id) => !PETS[id].pack || economy.ownsPet(id, maxEra) || live(PETS[id].pack)).map(skyCard), ...(single ? CLASSIC_FLYER_IDS.map((id) => petCard(id, 'sky')) : [])];
  const skySection = () => [h('h3', { class: 'shop-sec' }, ...withIcon('wing', t('shopSky'), 18)), ...skyList()];
  /** הפריטים של חריץ: מה שבכסף אמיתי מופיע רק כשאפשר לקנות אותו, או כשהוא כבר שלך */
  const items = (sl) => WEARABLES[sl].filter((x) => !x.paid || economy.ownsItem(x.id) || live(setOf(x.id).product)).map(itemCard);
  const sec = (sl, ic, he, en) => [h('h3', { class: 'shop-sec' }, ...withIcon(ic, tn(he, en), 18)), ...items(sl)];

  /** סט: חמש תמונות, מה כבר שלך, והמחיר של מה שחסר. נגיעה מלבישה את כולו על הבמה */
  function setCard(s) {
    const name = tn(`סט ${s.he}`, `${s.en} set`), parts = setParts(s), { missing, full, price } = economy.setOffer(s), all = !missing.length;
    const show = () => { previewBot = null; preview = { ...preview, throne: 'throne_royal', fx: 'fx_classic', weapon: 'staff_wood', ...Object.fromEntries(s.items.map((id) => [findWearable(id).slot, id])) }; previewPet = s.pet; previewHue = 0; refreshPreview(); focus('sets'); if (preview.fx !== 'fx_classic') shopFx.burst([0.15, 1.5, 1.2]); };
    const wear = () => { economy.equipSet(s.id); preview = { ...economy.loadout }; previewPet = economy.pet; previewHue = 0; refreshPreview(); app.applyLoadout(); sound.pop?.(); render(); };
    const on = all && s.items.every((id) => economy.loadout[findWearable(id).slot] === id) && economy.pet === s.pet, sel = previewPet === s.pet && s.items.every((id) => preview[findWearable(id).slot] === id);
    const foot = on ? h('span', { class: 'state on' }, icon('check', { size: 16 }), t('equipped')) : all ? h('button', { class: 'equip tap', onclick: (e) => { e.stopPropagation(); wear(); } }, icon('shirt', { size: 15 }), tn('ללבוש הכול', 'Wear it all'))
      : s.product ? realBtn({ id: s.product, price: s.price }, () => realBuy((c) => economy.purchaseItem(s.product, c), wear, productInfo(s.product)), name) : buyBtn(price, () => { show(); const res = economy.buySet(s.id); result(res); if (res.ok) { app.achievements.unlock('dresser'); wear(); } }, name);
    return h('div', { class: `card set-card rar-${s.product ? 'legendary' : 'epic'} ${sel ? 'sel' : ''}`, role: 'button', tabindex: '0', 'aria-label': name, onclick: () => { show(); sound.ui(); render(); }, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } } },
      h('div', { class: 'set-top' }, h('h3', {}, name), s.product ? h('span', { class: 'set-tag' }, t('premiumTag')) : !all && missing.length > 1 ? h('span', { class: 'set-tag' }, h('bdi', { dir: 'ltr' }, `-${SET_DISCOUNT * 100}%`)) : null),
      h('div', { class: 'set-row' }, ...parts.map((id) => h('div', { class: economy.ownsPart(id) ? 'own' : '' }, thumb(PETS[id] ? 'pet' : 'item', id), h('small', {}, shortName(id))))),
      h('div', { class: 'card-foot' }, h('span', { class: 'p-note' }, all ? tn('כל הסט שלך', 'The whole set is yours') : s.product ? tn('קנייה אחת, לתמיד', 'One purchase, forever') : missing.length < parts.length ? tn(`חסרים לך ${missing.length} מתוך 5`, `${missing.length} of 5 missing`) : h('s', {}, formatGems(full))), foot));
  }
  /** פריט שלא נקנה: איך מקבלים אותו */
  function prizeFoot(it) {
    if (it.paid) return packBtn(setOf(it.id).product, null, () => setTab('sets')); if (it.season != null) return packBtn(null, SEASONS[it.season]);
    const st = (ic, text) => h('span', { class: 'earn' }, icon(ic, { size: 14 }), text); if (it.ach) return st('trophy', tn(`הישג: ${ACHIEVEMENTS.find((a) => a.id === it.ach).he}`, `Award: ${ACHIEVEMENTS.find((a) => a.id === it.ach).en}`));
    if (it.sea) { const sea = economy.seaStatus(); return st('gift', sea.next === it.id ? tn(`פתקים מהים: ${sea.notes} מתוך ${SEA_NOTES}`, `Sea notes: ${sea.notes} of ${SEA_NOTES}`) : tn('פתקים מהים', 'Sea notes')); } return h('span', { class: 'state prize' }, icon('hourglass', { size: 14 }), tn('פרס מהסיפון', 'Deck prize'));
  }

  /** [legal] גילוי לפני קנייה בכסף אמיתי (מה מקבלים, איפה רואים מחיר) + קישור לתנאים ולהחזרים. מערך — ריק כשאין מכירה */
  function payNote() {
    if (!economy.sandbox && !economy.canBuyReal()) return []; // Play לפני חיבור Billing: הכפתורים מציגים "בקרוב"
    const restoreBtn = typeof PaymentProvider.restore === 'function' && !economy.sandbox
      ? [' · ', h('button', { class: 'link-btn tap', type: 'button', onclick: (e) => { e.stopPropagation(); restoreNow(); } }, t('restorePurchases'))] : [];
    return [h('p', { class: 'shop-note pay-note' }, ...withIcon('info', t(economy.sandbox ? 'lgBuyNoteTest' : 'lgBuyNote'), 14), ' ',
      h('button', { class: 'link-btn tap', type: 'button', onclick: (e) => { e.stopPropagation(); openLegalPage(app, 'terms', 'pay'); } }, t('lgTermsLink')), ...restoreBtn)];
  }

  /** "שחזור רכישות": בודק מול Google Play ומחזיר את מה שנקנה בחשבון הזה */
  let restoring = false;
  async function restoreNow() {
    if (restoring) return;
    restoring = true;
    ui.toast(t('restoring'), { icon: 'info' });
    try {
      const r = await PaymentProvider.restore();
      ui.toast(r?.reason || t('restoreFail'), { kind: r?.ok ? (r.granted ? 'good' : '') : 'bad', icon: r?.ok ? 'check' : 'info', duration: 3600 });
      if (r?.granted) { app.applyLoadout?.(); render(); }
    } finally { restoring = false; }
  }

  /**
   * קנייה בכסף אמיתי (ui/PurchaseUI.js): הודעת "רכישה בכסף אמיתי" → חלון התשלום של Google (או מצב בדיקה, מיידי וללא חיוב)
   * → רישום ב"הרכישות שלי" וכרטיס "הרכישה הושלמה". item = productInfo(מזהה המוצר) — מה נקנה, לכרטיס ולרשימה.
   */
  const realBuy = (fn, onDone, item = null) => realPurchase(app, item, fn, {
    onDone: () => { onDone?.(); render(); },
    onRestored: () => { app.applyLoadout?.(); render(); },
  });
  const realBtn = (product, onClick, label) => {
    const price = realPrice(product);
    // גרסת Google Play לפני חיבור Play Billing (או מוצר שלא הופעל בחנות): "בקרוב" במקום קנייה (בלי קופה מדומה)
    if (!economy.canBuyReal(product)) return h('button', { class: 'buy real soon tap', 'aria-disabled': 'true', 'aria-label': `${t('playSoonAria')} ${label}`, onclick: (e) => { e.stopPropagation(); ui.toast(t('playSoonBody'), { icon: 'info' }); } }, h('b', {}, t('playSoon')));
    const vis = economy.sandbox ? `${t('buyReal')} (${tn('בדיקה', 'test')})` : (price || t('buyReal'));
    // [a11y] WCAG 2.5.3: השם הנגיש מתחיל בטקסט הנראה (המחיר), ואחריו מה קונים
    const aria = vis === t('buyReal') ? `${t('buyReal')} ${label}` : `${vis} · ${t('buyReal')} ${label}`;
    return h('button', { class: 'buy real tap', 'aria-label': aria, onclick: (e) => { e.stopPropagation(); onClick(); } }, h('b', {}, vis));
  };

  /** חבילה מוצגת רק כשאפשר באמת לקנות אותה (או בגרסת הבדיקה) */
  const live = (id) => economy.canBuyReal({ id });
  /** פריט שמגיע עם חבילה או עם המסלול העונתי: מובילים לשם */
  function packBtn(id, season, go = null) {
    const now = seasonAt();
    if (season && season.skin !== now.skin) return h('span', { class: 'earn' }, icon('hourglass', { size: 14 }), tn(`בעונת ${season.he}`, `In ${season.en}`));
    return h('button', { class: 'equip tap', onclick: (e) => { e.stopPropagation(); if (season) { m.close(); app.track.open(); } else if (go) go(); else setTab('premium'); } }, icon(season ? season.icon : 'crown', { size: 15 }), season ? tn('במסלול', 'In the track') : productInfo(id).title);
  }
  function decorCard(d) {
    const name = tn(d.he, d.en), owned = economy.s.decor.includes(d.id);
    const box = h('div', { class: 'thumb' }, icon(d.icon, { size: 40, cls: 'ph' })); app.thumbs.decor(d.id, 220).then((url) => { if (url) box.replaceChildren(h('img', { src: url, alt: '' })); });
    return h('div', { class: `card rar-rare`, role: 'group', 'aria-label': name }, box, h('b', { class: 'nm' }, name), h('div', { class: 'card-foot' },
      owned ? h('span', { class: 'state on' }, icon('check', { size: 16 }), tn('באי שלך', 'On your island')) : buyBtn(d.price, () => { const res = economy.buyDecor(d.id); result(res); if (res.ok) app.museum.syncDecor(); }, name)));
  }
  function bubbleCard(b) {
    const name = tn(b.he, b.en), on = (economy.s.bubble || '') === b.id, owned = economy.ownsBubble(b.id), hex = `#${b.color.toString(16).padStart(6, '0')}`;
    const pick = () => { const res = economy.pickBubble(b.id); if (res.ok) { sound.pop?.(); render(); } else result(res); };
    return h('div', { class: `card ${on ? 'sel' : ''}`, role: 'group', 'aria-label': name }, h('div', { class: 'thumb' }, h('i', { class: 'bub', style: `--b:${hex}` })), h('b', { class: 'nm' }, name), h('div', { class: 'card-foot' },
      on ? h('span', { class: 'state on' }, icon('check', { size: 16 }), t('equipped')) : owned ? h('button', { class: 'equip tap', onclick: pick }, t('equip')) : b.pack ? packBtn(b.pack) : buyBtn(b.price, pick, name)));
  }

  /** סקין ללוח: לוח האי / חינמי (כל 20 איים) / בכסף אמיתי */
  function skinCard(sk) {
    const owned = economy.ownsSkin(sk.id);
    const equipped = economy.boardSkin === sk.id;
    const name = sk.id ? tn(sk.he, sk.en) : t('islandBoard');
    const key = sk.id || app.board.islandBoardKey || app.board.eraKey || 'stone';
    const [c1, c2] = sk.colors;
    const hex = (c) => `#${c.toString(16).padStart(6, '0')}`;
    const box = h('div', { class: 'thumb', style: { background: `repeating-conic-gradient(${hex(c1)} 0 25%, ${hex(c2)} 0 50%) 0 0 / 50% 50%` } }, icon(sk.icon || 'checker', { size: 40, cls: 'ph' }));
    skinThumb(key, (url) => box.replaceChildren(h('img', { src: url, alt: '' })));
    let foot;
    if (equipped) foot = h('span', { class: 'state on' }, icon('check', { size: 16 }), t('equipped'));
    else if (owned) foot = h('button', { class: 'equip tap', onclick: (e) => { e.stopPropagation(); economy.equipSkin(sk.id); sound.pop?.(); } }, t('equip'));
    else if (sk.earn) foot = h('span', { class: 'earn' }, icon('lock', { size: 14 }), `${t('earnSkinAt').replace('{n}', sk.earn)} (${Math.min(sk.earn, app.progression.conqueredCount())}/${sk.earn})`);
    else if (sk.pack) foot = packBtn(sk.pack, SEASONS.find((x) => x.skin === sk.id));
    else foot = realBtn({ id: sk.product, price: sk.price }, () => realBuy((c) => economy.purchaseSkin(sk.id, c), () => economy.equipSkin(sk.id), productInfo(sk.product)), name);
    return h('div', { class: `card skin rar-${sk.product || sk.pack ? 'legendary' : sk.earn ? 'epic' : 'common'} ${equipped ? 'sel' : ''}`, role: 'group', 'aria-label': name },
      box, sk.product || sk.pack ? h('span', { class: 'region-tag' }, t('premiumTag')) : sk.earn ? h('span', { class: 'region-tag' }, `${sk.earn}`) : null,
      h('b', { class: 'nm' }, name), h('div', { class: 'card-foot' }, foot));
  }

  /** כרטיסי פרימיום: איי הפרימיום (חד-פעמי) ובוסט יהלומים כפולים לשבוע */
  function premiumCards() {
    const ownsIslands = economy.ownsFullGame();
    const islands = h('div', { class: 'card premium', role: 'group', 'aria-label': t('fullTitle') },
      h('div', { class: 'p-head' }, icon('castle', { size: 40 }), h('h3', {}, t('fullTitle'))),
      h('ul', {}, h('li', {}, t('premiumPoint1')), h('li', {}, t('premiumPoint2')), h('li', {}, t('premiumPoint3')), h('li', { class: 'bonus' }, t('dragonBonus'))),
      h('div', { class: 'p-foot' }, h('span', { class: 'p-note' }, t(app.rewardAds?.available ? 'gemsNoteAds' : 'gemsNote')),
        ownsIslands ? h('span', { class: 'state on' }, icon('check', { size: 16 }), t('owned'))
          : realBtn(FULL_GAME, () => realBuy((c) => economy.purchaseFullGame(c), () => app.onPremiumUnlocked?.(), productInfo(FULL_GAME.id)), t('fullTitle'))));
    const left = economy.boostLeftMs();
    const days = Math.floor(left / 86400000), hrs = Math.floor((left % 86400000) / 3600000);
    const boost = h('div', { class: 'card premium', role: 'group', 'aria-label': t('boostTitle') },
      h('div', { class: 'p-head' }, icon('gem', { size: 40 }), h('h3', {}, t('boostTitle'))),
      h('p', { style: { margin: 0, fontSize: '13px' } }, t('boostBody')),
      left > 0 ? h('div', { class: 'state on' }, icon('hourglass', { size: 15 }), `${t('boostActive')} · ${t('boostLeft').replace('{t}', `${days}${t('daysShort')} ${hrs}${t('hShort')}`)}`) : null,
      h('div', { class: 'p-foot' }, h('span', { class: 'p-note' }, t('gemsX2')), realBtn(GEM_BOOST, () => realBuy((c) => economy.purchaseBoost(c), () => app.ui.setBoost?.(economy.boostLeftMs()), productInfo(GEM_BOOST.id)), t('boostTitle'))));
    // בית הספר: כיתות 1–4 חינם. האקדמיה מוצגת כ"בקרוב", בלי מחיר ובלי קנייה, עד שיהיו לה שיעורים
    const academy = h('div', { class: 'card premium academy', role: 'group', 'aria-label': tn('האקדמיה לשחמט', 'Chess Academy') },
      h('div', { class: 'p-head' }, icon('cap', { size: 40 }), h('h3', {}, tn('האקדמיה לשחמט', 'Chess Academy'))),
      h('ul', {}, h('li', {}, tn('כיתות 5 עד 9: טקטיקה, תוכניות, סיומים וחישוב, עד רמה תחרותית', 'Classes 5 to 9: tactics, plans, endgames and calculation, up to tournament level')), h('li', {}, tn('ניתוח של המשחקים שלך', 'A look at your own games')), h('li', { class: 'bonus' }, tn('כיתות 1 עד 4 חינם לכולם', 'Classes 1 to 4 are free for everyone'))),
      h('div', { class: 'p-foot' }, h('span', { class: 'soon' }, tn('בקרוב', 'Coming soon')), h('button', { class: 'btn small tap', onclick: () => { app.ui.closeAll(); app.travelTo(SCHOOL_ID, { overview: true }); } }, ...withIcon('cap', tn('לבית הספר', 'Go to school'), 16))));
    const pack = (p, ic, points, onDone) => {
      const info = productInfo(p.id), owned = economy.ownsStoreProduct(p.id);
      return h('div', { class: `card premium pack-${p.id}`, role: 'group', 'aria-label': info.title }, h('div', { class: 'p-head' }, icon(ic, { size: 40 }), h('h3', {}, info.title)), h('ul', {}, ...points.map((x) => h('li', {}, x))),
        h('div', { class: 'p-foot' }, h('span', { class: 'p-note' }, tn('קנייה אחת, לתמיד', 'One purchase, forever')), owned ? h('span', { class: 'state on' }, icon('check', { size: 16 }), t('owned')) : realBtn(p, () => realBuy((c) => economy.purchaseBundle(p, c), () => { app.applyLoadout?.(); app.museum?.syncDecor(); onDone?.(); }, info), info.title)));
    };
    const s = seasonAt(), st = economy.track();
    const season = h('div', { class: 'card premium', role: 'group', 'aria-label': tn(s.he, s.en) }, h('div', { class: 'p-head' }, icon(s.icon, { size: 40 }), h('h3', {}, tn(`המסלול העונתי: ${s.he}`, `Season track: ${s.en}`))),
      h('p', { style: { margin: 0, fontSize: '13px' } }, tn('20 רמות של פרסים על ניצחונות, שיעורים וחידות. המסלול הבסיסי בחינם.', '20 levels of rewards for wins, lessons and puzzles. The basic track is free.')),
      h('div', { class: 'p-foot' }, h('span', { class: 'p-note' }, tn(`רמה ${app.track.level()} מתוך 20 · נשארו ${s.daysLeft} ימים`, `Level ${app.track.level()} of 20 · ${s.daysLeft} days left`)), h('button', { class: 'btn small tap', onclick: () => { m.close(); app.track.open(); } }, st.pass ? tn('למסלול המלא שלך', 'Your full track') : tn('למסלול', 'See the track'))));
    const out = [];
    if (live(STARTER_PACK.id) && !economy.ownsStoreProduct(STARTER_PACK.id)) out.push(pack(STARTER_PACK, 'chest', [tn(`${STARTER_PACK.gems} יהלומים`, `${STARTER_PACK.gems} gems`), tn('הלוח "סמל המלך"', "The King's Crest board"), tn('הילת ניצוצות זהב', 'The Golden Sparks aura')]));
    if (live(ALL_IN.id)) out.push(pack(ALL_IN, 'crown', [t('premiumPoint1'), tn('אוצרות המעמקים', 'Treasures of the Deep'), tn('כל הלוחות, החיות והסטים בתשלום', 'Every paid board, pet and set')], () => app.onPremiumUnlocked?.()));
    out.push(season, islands);
    if (live(DEPTHS_PACK.id)) out.push(pack(DEPTHS_PACK, 'gem', [tn('התהום פתוחה בלי הגבלה', 'The Abyss without limits'), tn('הלוח "אלמוג ופנינה"', 'The Coral & Pearl board'), tn('צב המעמקים ובועת זהב', 'The Deep Turtle and a gold bubble')]));
    return [...out, boost, academy];
  }

  /** תמונה בכרטיס: תלת-ממד (מרונדר ברקע ונשמר במטמון) או אייקון להילות */
  function thumb(kind, id) {
    const box = h('div', { class: 'thumb' });
    if (kind === 'item' && AURA_ICON[id]) { box.appendChild(icon(AURA_ICON[id], { size: 64 })); return box; }
    const key = kind === 'item' ? `item:${id}` : `pet:${id}`;
    const ready = app.thumbs.get(key);
    if (ready) box.appendChild(h('img', { src: ready, alt: '' }));
    else {
      box.appendChild(icon(kind === 'item' ? SLOT_ICON[findWearable(id).slot] : 'paw', { size: 40, cls: 'ph' }));
      (kind === 'item' ? app.thumbs.item(id, 256) : app.thumbs.pet(id, 256)).then((url) => { if (url) box.replaceChildren(h('img', { src: url, alt: '' })); });
    }
    return box;
  }
  const buyBtn = (price, onBuy, label) => h('button', { class: 'buy tap', 'aria-label': `${t('buy')} ${label} ${formatGems(price)}`, onclick: (e) => { e.stopPropagation(); again = onBuy; onBuy(); again = null; } }, icon('gem', { size: 18 }), h('b', {}, formatGems(price)));
  const regionTag = (r) => (r ? h('span', { class: 'region-tag' }, islandName(r)) : null);

  const boardThumb = () => { const box = h('div', { class: 'thumb' }); skinThumb(app.board.matKey, (url) => box.replaceChildren(h('img', { src: url, alt: '' }))); return box; };
  function itemCard(it) {
    const slot = findWearable(it.id).slot;
    const owned = economy.ownsItem(it.id);
    const equipped = economy.loadout[slot] === it.id;
    const r = RARITY[it.rarity];
    const trial = economy.trialLeft(it.id);
    const name = shortName(it.id);
    let foot;
    if (equipped) foot = h('span', { class: 'state on' }, icon('check', { size: 16 }), t('equipped'));
    else if (owned) foot = h('button', { class: 'equip tap', onclick: (e) => { e.stopPropagation(); economy.equipItem(it.id); preview = { ...economy.loadout }; refreshPreview(); app.applyLoadout(); sound.pop(); if (it.price > 0) app.achievements.unlock('dresser'); } }, t('equip'));
    else if (it.prize) foot = prizeFoot(it);
    else foot = buyBtn(it.price, () => result(economy.buyItem(it.id)), name);
    return h('div', { class: `card rar-${it.rarity} ${preview[slot] === it.id ? 'sel' : ''}`, role: 'button', tabindex: '0', 'aria-label': `${name} — ${tn(r.label, r.labelEn)}`,
      onclick: () => { preview = { ...preview, [slot]: it.id }; refreshPreview(); focus(slot); if (slot === 'fx') shopFx.burst([0.2, 1.3, 0.9]); sound.ui(); render(); },
      onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } } },
      it.id === 'pieces_board' ? boardThumb() : thumb('item', it.id),
      h('span', { class: 'rar-dot', style: { background: r.color }, title: tn(r.label, r.labelEn) }),
      regionTag(it.island),
      trial ? h('span', { class: 'trial' }, icon('hourglass', { size: 12 }), `${Math.ceil(trial / 3600000)}${t('hours')}`) : null,
      h('b', { class: 'nm' }, name),
      h('div', { class: 'card-foot' }, foot));
  }

  /** שלב הגדילה של חיה שבבעלותך: גור / בוגר / אגדי ופס עד השלב הבא */
  function growChip(id) {
    const g = economy.petProgress(id);
    return h('div', { class: 'grow', title: t('petGrowNote') }, h('span', {}, t(`petStage${g.stage}`)), h('i', {}, h('b', { style: { width: `${Math.round(g.pct * 100)}%` } })));
  }

  function petCard(id, fk = 'pets') {
    const p = PETS[id];
    const owned = economy.ownsPet(id, maxEra);
    const equipped = economy.pet === id && !economy.petHue;
    const name = shortName(id);
    let foot;
    if (equipped) foot = h('span', { class: 'state on' }, icon('check', { size: 16 }), t('equipped'));
    else if (owned) foot = h('button', { class: 'equip tap', onclick: (e) => { e.stopPropagation(); economy.equipPet(id, maxEra); previewPet = id; refreshPreview(); app.applyLoadout(); } }, t('equip'));
    else if (p.paid) foot = packBtn(p.paid, null, () => setTab('sets'));
    else if (p.exclusive) foot = h('button', { class: 'equip tap', onclick: (e) => { e.stopPropagation(); setTab('premium'); } }, icon('crown', { size: 15 }), t('fullTitle'));
    else if (p.premium) foot = buyBtn(p.price, () => result(economy.buyPet(id)), name);
    else foot = h('span', { class: 'state' }, icon('lock', { size: 14 }), `${t('era')} ${p.unlockEra}`);
    return h('div', { class: `card rar-${p.premium ? 'legendary' : 'common'} ${previewPet === id ? 'sel' : ''}`, role: 'button', tabindex: '0', 'aria-label': name,
      onclick: () => { previewBot = null; previewPet = id; previewHue = 0; refreshPreview(); focus(fk); sound.petVoice(p.voice); render(); },
      onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } } },
      thumb('pet', id),
      regionTag(p.island),
      h('b', { class: 'nm' }, name),
      owned ? growChip(id) : null,
      h('div', { class: 'card-foot' }, foot));
  }

  /** חיה מעופפת של קן השמיים: חינם על כל 10 איים שנכבשים, או אחת משלוש האגדיות בכסף אמיתי */
  function skyCard(id) {
    const p = PETS[id];
    const owned = economy.ownsPet(id, maxEra);
    const equipped = economy.pet === id && !economy.petHue;
    const name = shortName(id);
    const wear = () => { economy.equipPet(id, maxEra); previewPet = id; previewHue = 0; refreshPreview(); app.applyLoadout(); };
    let foot;
    if (equipped) foot = h('span', { class: 'state on' }, icon('check', { size: 16 }), t('equipped'));
    else if (owned) foot = h('button', { class: 'equip tap', onclick: (e) => { e.stopPropagation(); wear(); sound.pop?.(); } }, t('equip'));
    else if (p.earn) foot = h('span', { class: 'earn' }, icon('lock', { size: 14 }), `${t('earnSkinAt').replace('{n}', p.earn)} (${Math.min(p.earn, app.progression.conqueredCount())}/${p.earn})`);
    else if (p.pack) foot = packBtn(p.pack);
    else foot = realBtn({ id: p.product, price: p.price }, () => realBuy((c) => economy.purchaseSkyPet(id, c), wear, productInfo(p.product)), name);
    return h('div', { class: `card rar-${p.product || p.pack ? 'legendary' : 'epic'} ${previewPet === id ? 'sel' : ''}`, role: 'button', tabindex: '0', 'aria-label': name,
      onclick: () => { previewBot = null; previewPet = id; previewHue = 0; refreshPreview(); focus('sky'); sound.petVoice(p.voice); render(); },
      onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } } },
      thumb('pet', id),
      h('span', { class: 'region-tag' }, p.product || p.pack ? t('premiumTag') : `${p.earn}`),
      h('b', { class: 'nm' }, name),
      owned ? growChip(id) : null,
      h('div', { class: 'card-foot' }, foot));
  }

  /** בוט שנכבש: קונים → גר באי המרכזי ואפשר להזמין אותו למשחק */
  function botCard(id) {
    const d = islandDef(id), b = d.bot;
    const owned = economy.ownsResident(id);
    const price = residentPrice(id);
    const name = tn(b.name.he, b.name.en);
    const box = h('div', { class: 'thumb portrait-thumb' });
    const ready = app.thumbs.get(`bot${id}`);
    if (ready) box.appendChild(h('img', { src: ready, alt: '' }));
    else { box.appendChild(icon('crown', { size: 40, cls: 'ph' })); app.thumbs.avatar(`bot${id}`, b.loadout, b.look, 220).then((url) => { if (url) box.replaceChildren(h('img', { src: url, alt: '' })); }); }
    const foot = owned
      ? h('button', { class: 'equip tap', onclick: (e) => { e.stopPropagation(); m.close(); app.playResident(id); } }, icon('swords', { size: 15 }), t('invitePlay'))
      : buyBtn(price, () => { const res = economy.buyResident(id, price); result(res); if (res.ok) { app.museum.setResidents?.(economy.s.residents); app.achievements.unlock('dresser'); } }, name);
    return h('div', { class: `card rar-${d.boss ? 'legendary' : 'rare'} ${previewBot === id ? 'sel' : ''}`, role: 'button', tabindex: '0', 'aria-label': name,
      onclick: () => { previewBot = id; refreshPreview(); focus('all'); sound.ui(); render(); },
      onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } } },
      box, owned ? h('span', { class: 'trial' }, icon('home', { size: 12 }), t('resident')) : null,
      h('span', { class: 'region-tag' }, tn(d.era.he, d.era.en)),
      h('b', { class: 'nm' }, name), h('div', { class: 'card-foot' }, foot));
  }

  /** הצבע הייחודי של חיית הבוט (כולל החיה עצמה) */
  function petColorCard(id) {
    const b = islandDef(id).bot;
    const hue = b.petHue;
    const owned = economy.ownsPetColor(b.pet, hue);
    const equipped = economy.pet === b.pet && Math.abs(economy.petHue - Math.round(hue * 100) / 100) < 0.005;
    const price = petColorPrice(id);
    const name = tn(`${shortName(b.pet)} של ${b.name.he}`, `${b.name.en}'s ${shortName(b.pet)}`);
    const box = h('div', { class: 'thumb' });
    const key = `pet:${b.pet}:${Math.round(hue * 100) / 100}`;
    const ready = app.thumbs.get(key);
    if (ready) box.appendChild(h('img', { src: ready, alt: '' }));
    else { box.appendChild(icon('paw', { size: 40, cls: 'ph' })); app.thumbs.pet(b.pet, 256, { hue }).then((url) => { if (url) box.replaceChildren(h('img', { src: url, alt: '' })); }); }
    let foot;
    if (equipped) foot = h('span', { class: 'state on' }, icon('check', { size: 16 }), t('equipped'));
    else if (owned) foot = h('button', { class: 'equip tap', onclick: (e) => { e.stopPropagation(); economy.equipPetColor(b.pet, hue); previewPet = b.pet; previewHue = economy.petHue; refreshPreview(); app.applyLoadout(); } }, t('equip'));
    else foot = buyBtn(price, () => result(economy.buyPetColor(b.pet, hue, price)), name);
    return h('div', { class: `card rar-epic ${previewPet === b.pet && Math.abs(previewHue - hue) < 0.01 ? 'sel' : ''}`, role: 'button', tabindex: '0', 'aria-label': name,
      onclick: () => { previewBot = null; previewPet = b.pet; previewHue = hue; refreshPreview(); focus('pets'); sound.ui(); render(); },
      onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } } },
      box, h('span', { class: 'region-tag' }, `${t('island')} ${id}`), h('b', { class: 'nm' }, name), h('div', { class: 'card-foot' }, foot));
  }

  focus(tabFocus(curTab));
  syncFree();
  render();
  return m;
}
