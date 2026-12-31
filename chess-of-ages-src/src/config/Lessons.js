/**
 * השיעורים של בית הספר. כל טקסט הוא [עברית, English], נכתב בכל שפה בנפרד: עד שני משפטים קצרים, ותגובה למה שהשחקן עשה.
 * scripts/test-school.mjs בודק כל עמדה, כל תשובה ואורך של כל טקסט.
 *
 * סוגי צעדים:
 *  say   הסבר. mark: משבצות מסומנות
 *  gems  לאסוף את כל היהלומים. only: סוג הכלי שזז. ‎{n} בטקסט = המספר הקטן ביותר של מהלכים (מחושב)
 *  take  לאכול את כל הכלים השחורים (הם לא זזים)
 *  move  אחד המהלכים ב-ok (או כל מהלך של okType). reply: התשובה של השחור
 *  mate  מט ב-n מהלכים, כל פתרון נכון מתקבל
 *  quiz  שאלה על העמדה. a: תשובות, right: הנכונה
 *  play  משחק מלא מול המורה
 */
const W = ' w - - 0 1', B = ' b - - 0 1';
const line = (f, r) => [...'abcdefgh'].filter((x) => x !== f).map((x) => x + r).concat([1, 2, 3, 4, 5, 6, 7, 8].filter((y) => y !== r).map((y) => f + y));
const diag = (f, r) => { const F = 'abcdefgh', i = F.indexOf(f), out = []; for (let k = -7; k <= 7; k++) if (k) for (const s of [1, -1]) { const x = i + k, y = r + k * s; if (F[x] && y > 0 && y < 9) out.push(F[x] + y); } return out; };

export const CLASSES = [
  { id: 1, t: ['הכלים', 'The pieces'], d: ['איך כל כלי זז ואוכל', 'How each piece moves and captures'], icon: 'rook' },
  { id: 2, t: ['החוקים והמט', 'Rules and checkmate'], d: ['שח, מט, פט ומשחק ראשון', 'Check, mate, stalemate and a first game'], icon: 'crown' },
  { id: 3, t: ['טקטיקה ראשונה', 'First tactics'], d: ['מזלג, ריתוק, שיפוד', 'Forks, pins and skewers'], icon: 'swords', soon: true },
  { id: 4, t: ['משחק שלם', 'The whole game'], d: ['פתיחה, תוכנית וסיום', 'Opening, plan and endgame'], icon: 'target', soon: true },
];
/** כיתות 5–9 והניתוח האישי: "האקדמיה". עוד לא נמכרת — קודם צריך להיות תוכן */
export const ACADEMY = { classes: [5, 9] };

export const LESSONS = [
  // ---------- כיתה 1: הכלים ----------
  { id: 'rook', c: 1, ic: 'r', t: ['הצריח', 'The rook'], steps: [
    { k: 'say', fen: '8/8/8/8/3R4/8/8/8' + W, mark: line('d', 4), x: ['זה הצריח. הוא זז רק ישר, כמה משבצות שהוא רוצה.', 'This is the rook. It moves in straight lines, as far as it likes.'] },
    { k: 'gems', p: 1, fen: '8/8/8/8/8/8/2R5/8' + W, gems: ['c6'], x: ['קח את היהלום.', 'Take the gem.'], good: ['יפה. מהלך אחד, חצי לוח.', 'Nice. One move, half the board.'] },
    { k: 'gems', p: 3, fen: '8/8/8/2P5/8/8/2R5/8' + W, only: 'r', gems: ['c7'], x: ['יש רגלי בדרך, והצריח לא קופץ מעליו. מצא דרך מסביב.', "There's a pawn in the way, and rooks can't jump. Go around it."] },
    { k: 'take', p: 2, fen: '8/8/2p2p2/8/8/8/2R5/8' + W, x: ['הרגלים האלה שחורים, אז אפשר לאכול אותם. פשוט תיכנס למשבצת שלהם.', 'These pawns are black, so you can take them. Just move onto their square.'] },
    { k: 'gems', p: 6, fen: '8/8/8/8/8/8/2R5/8' + W, gems: ['c6', 'g6', 'g3', 'a3', 'e8'], x: ['חמישה יהלומים. אפשר לסיים ב-{n} מהלכים.', 'Five gems. It can be done in {n} moves.'], good: ['זהו הצריח. הבא בתור: הרץ, זה שזז באלכסון.', "That's the rook. Next up: the bishop, the one that moves diagonally."] },
  ] },
  { id: 'bishop', c: 1, ic: 'b', t: ['הרץ', 'The bishop'], steps: [
    { k: 'say', fen: '8/8/8/8/3B4/8/8/8' + W, mark: diag('d', 4), x: ['הרץ זז רק באלכסון.', 'The bishop only moves diagonally.'] },
    { k: 'gems', p: 1, fen: '8/8/8/8/8/8/8/2B5' + W, gems: ['g5'], x: ['קח את היהלום.', 'Take the gem.'] },
    { k: 'quiz', fen: '8/8/8/8/8/8/8/2B5' + W, mark: ['f5'], x: ['הרץ עומד על משבצת כהה. הוא יוכל להגיע פעם למשבצת הבהירה המסומנת?', 'This bishop stands on a dark square. Can it ever reach the marked light one?'], a: [['כן, אם יתאמץ', 'Yes, if it tries hard'], ['לא, אף פעם', 'No, never']], right: 1, good: ['נכון. רץ נשאר כל המשחק על אותו צבע.', 'Right. A bishop stays on one colour all game.'], bad: ['תנסה בראש: כל צעד באלכסון נשאר על אותו צבע.', 'Try it in your head: every diagonal step keeps the same colour.'] },
    { k: 'take', p: 4, fen: '8/8/7p/6p1/1p6/8/8/2B5' + W, x: ['שלושה רגלים, כולם על משבצות כהות. קח אותם.', 'Three pawns, all on dark squares. Take them.'] },
    { k: 'gems', p: 5, fen: '8/8/8/8/8/8/8/5B2' + W, gems: ['h3', 'c8', 'a6', 'd7', 'b5'], x: ['אתגר: חמישה יהלומים ב-{n} מהלכים.', 'Challenge: five gems in {n} moves.'] },
  ] },
  { id: 'pair', c: 1, ic: 'r', t: ['צריח ורץ יחד', 'Rook and bishop together'], steps: [
    { k: 'take', p: 2, fen: '8/8/8/p5p1/8/8/8/R1B5' + W, x: ['עכשיו יש לך שניים. מי לוקח את מי?', 'Now you have two. Who takes which?'] },
    { k: 'gems', p: 3, fen: '8/8/8/8/8/8/8/R1B5' + W, gems: ['a8', 'h6', 'h8'], x: ['שלושה יהלומים ב-{n} מהלכים. לא חייבים להזיז רק אחד.', "Three gems in {n} moves. You don't have to use just one piece."] },
    { k: 'quiz', fen: '8/8/8/3R4/8/8/8/2B5' + W, x: ['מי מהם יכול להגיע לכל משבצת בלוח?', 'Which one can reach every square on the board?'], a: [['הצריח', 'The rook'], ['הרץ', 'The bishop']], right: 0, good: ['נכון, ולכן הצריח שווה יותר.', "Right, and that's why the rook is worth more."], bad: ['הרץ תקוע על צבע אחד. זה חצי מהלוח.', "The bishop is stuck on one colour. That's half the board."] },
    { k: 'take', p: 5, fen: '7p/8/8/6p1/8/p7/8/R1B4p' + W, x: ['ארבעה רגלים ב-{n} מהלכים.', 'Four pawns in {n} moves.'] },
  ] },
  { id: 'queen', c: 1, ic: 'q', t: ['המלכה', 'The queen'], steps: [
    { k: 'say', fen: '8/8/8/8/3Q4/8/8/8' + W, mark: [...line('d', 4), ...diag('d', 4)], x: ['המלכה היא צריח ורץ בכלי אחד. החזקה ביותר על הלוח.', 'The queen is a rook and a bishop in one. Strongest piece on the board.'] },
    { k: 'gems', p: 2, fen: '8/8/8/8/8/8/8/3Q4' + W, gems: ['d7', 'h3'], x: ['שני יהלומים, שני מהלכים.', 'Two gems, two moves.'] },
    { k: 'take', p: 3, fen: '8/1p4p1/8/8/8/8/1p6/6Q1' + W, x: ['שלושה רגלים ב-{n} מהלכים.', 'Three pawns in {n} moves.'] },
    { k: 'gems', p: 5, fen: '8/8/8/8/8/8/8/3Q4' + W, gems: ['a4', 'e8', 'h5', 'h1', 'a8'], x: ['אתגר: {n} מהלכים לחמישה יהלומים.', 'Challenge: {n} moves for five gems.'], good: ['היא מהירה, אבל אל תמהר להוציא אותה. ירדפו אחריה.', "She's fast, but don't rush her out. Everyone will chase her."] },
  ] },
  { id: 'king', c: 1, ic: 'k', t: ['המלך', 'The king'], steps: [
    { k: 'say', fen: '8/8/8/8/3K4/8/8/8' + W, mark: ['c3', 'd3', 'e3', 'c4', 'e4', 'c5', 'd5', 'e5'], x: ['המלך זז משבצת אחת, לכל כיוון. הוא איטי, ואסור לאבד אותו.', "The king moves one square, any direction. He's slow, and you can't lose him."] },
    { k: 'gems', p: 2, fen: '8/8/8/8/8/8/8/4K3' + W, gems: ['e2', 'f3'], x: ['קח את שני היהלומים.', 'Take both gems.'] },
    { k: 'gems', p: 3, fen: '8/8/b7/8/8/8/8/4K3' + W, only: 'k', gems: ['e4'], mark: ['b5', 'c4', 'd3', 'e2', 'f1'], x: ['הרץ השחור שומר על האלכסון המסומן. למלך אסור לעמוד שם, אז תעקוף.', "The black bishop guards the marked diagonal. The king can't stand there, so go around."] },
    { k: 'take', p: 1, fen: '8/8/8/8/8/3r4/2K5/8' + W, x: ['אף אחד לא שומר על הצריח הזה. המלך יכול לאכול אותו.', "Nobody protects this rook. The king can take it."] },
    { k: 'quiz', fen: '8/8/8/8/4p3/3r4/2K5/8' + W, x: ['עכשיו יש לו רגלי ששומר עליו. המלך יכול לאכול?', 'Now a pawn protects it. Can the king take?'], a: [['כן', 'Yes'], ['לא', 'No']], right: 1, good: ['נכון. הרגלי היה אוכל אותו בחזרה, ולמלך אסור להיכנס לסכנה.', "Right. The pawn would take back, and a king can't walk into danger."], bad: ['הרגלי שומר על המשבצת הזאת באלכסון.', 'The pawn guards that square diagonally.'] },
    { k: 'mate', n: 1, fen: '6k1/8/6K1/8/8/8/8/R7' + W, x: ['טעימה מההמשך: תן שח שהמלך השחור לא יכול לברוח ממנו. זה מט, וזה ניצחון.', "A taste of what's next: give a check the black king can't escape. That's checkmate, and you win."] },
  ] },
  { id: 'knight', c: 1, ic: 'n', t: ['הפרש', 'The knight'], steps: [
    { k: 'say', fen: '8/8/8/8/3N4/8/8/8' + W, mark: ['b3', 'b5', 'c2', 'c6', 'e2', 'e6', 'f3', 'f5'], x: ["הפרש זז בצורת ר': שתיים ישר ואחת הצידה.", 'The knight moves in an L: two straight, one to the side.'] },
    { k: 'gems', p: 1, fen: '8/8/8/8/8/8/8/6N1' + W, gems: ['f3'], x: ['קפיצה אחת.', 'One hop.'] },
    { k: 'gems', p: 1, fen: '8/8/8/8/8/8/PPPPPPPP/1N6' + W, only: 'n', gems: ['c3'], x: ['הוא קופץ מעל כולם. היחיד שלא מחכה בתור.', "He jumps over everyone. The only one who doesn't wait in line."] },
    { k: 'take', p: 2, fen: '8/8/8/3p4/8/2p5/8/1N6' + W, x: ['שני רגלים, שתי קפיצות.', 'Two pawns, two hops.'] },
    { k: 'gems', p: 4, fen: '8/8/8/8/8/8/8/1N6' + W, gems: ['d2', 'f3', 'e5', 'c4'], x: ['ארבעה יהלומים ב-{n} קפיצות.', 'Four gems in {n} hops.'] },
    { k: 'gems', p: 3, fen: '8/8/8/8/3N4/8/8/8' + W, gems: ['d5'], x: ['היהלום ממש לידך, והפרש צריך {n} קפיצות. זה הפרש.', "The gem is right next to you, and it takes {n} hops. That's knights for you."] },
  ] },
  { id: 'pawn', c: 1, ic: 'p', t: ['הרגלי', 'The pawn'], steps: [
    { k: 'gems', p: 1, fen: '8/8/8/8/8/8/4P3/8' + W, gems: ['e4'], x: ['הרגלי הולך רק קדימה, משבצת אחת. במהלך הראשון שלו מותר שתיים.', 'Pawns only go forward, one square. On their first move they may go two.'] },
    { k: 'quiz', fen: '8/8/8/4p3/4P3/8/8/8' + W, x: ['הרגלי הלבן יכול לזוז עכשיו?', 'Can the white pawn move now?'], a: [['כן', 'Yes'], ['לא, הוא חסום', "No, it's blocked"]], right: 1, good: ['נכון. מה שעומד מולו עוצר אותו.', "Right. Whatever stands in front stops it."], bad: ['הוא הולך רק ישר, ושם עומד רגלי שחור.', "It only walks straight ahead, and there's a black pawn there."] },
    { k: 'take', p: 1, fen: '8/8/8/3p4/4P3/8/8/8' + W, x: ['אבל אוכלים באלכסון. קח את הרגלי השחור.', 'But pawns capture diagonally. Take the black one.'] },
    { k: 'take', p: 3, fen: '8/8/8/4p3/3p4/2p5/1P6/8' + W, x: ['מדרגות. שלושה ברצף.', 'A staircase. Three in a row.'] },
    { k: 'move', fen: '8/3P4/8/8/8/8/8/8' + W, okType: 'p', x: ['צעד אחד לסוף הלוח. רגלי שמגיע לשם הופך למלכה, או לכל כלי שתבחר.', 'One step from the end. A pawn that gets there becomes a queen, or any piece you choose.'], good: ['לכן שומרים גם על הרגלים הקטנים.', "That's why even the small ones matter."] },
  ] },
  { id: 'squares', c: 1, ic: 'k', t: ['שמות המשבצות', 'Naming the squares'], steps: [
    { k: 'say', fen: '8/8/8/8/4R3/8/8/8' + W, mark: ['e4'], x: ['לכל משבצת יש שם: אות למטה ומספר בצד. הצריח עומד על e4.', 'Every square has a name: a letter below, a number at the side. The rook is on e4.'] },
    { k: 'move', fen: '8/8/8/8/8/8/8/R7' + W, ok: ['a1a5'], x: ['שים את הצריח על a5.', 'Put the rook on a5.'], bad: ['האות היא הטור, המספר הוא השורה.', 'The letter is the column, the number is the row.'] },
    { k: 'move', fen: '8/8/8/R7/8/8/8/8' + W, ok: ['a5f5'], x: ['עכשיו על f5.', 'Now to f5.'], bad: ['אותה שורה, טור f.', 'Same row, column f.'] },
    { k: 'move', fen: '8/8/8/8/8/8/8/2B3N1' + W, ok: ['g1f3'], x: ['כשכתוב Nf3, זה הפרש ל-f3. תעשה את זה.', 'Nf3 means knight to f3. Go ahead.'], bad: ['N זה הפרש. חפש את f3.', 'N is the knight. Look for f3.'] },
    { k: 'move', fen: '8/8/8/8/8/8/8/2B3N1' + W, ok: ['c1g5'], x: ['ו-Bg5?', 'And Bg5?'], bad: ['B זה הרץ. חפש את g5.', 'B is the bishop. Look for g5.'], good: ['עכשיו אתה יכול לקרוא כל משחק שנכתב. סיימת את כיתה א.', 'Now you can read any game ever written down. Class one done.'] },
  ] },

  // ---------- כיתה 2: החוקים והמט ----------
  { id: 'check', c: 2, ic: 'k', t: ['שח', 'Check'], steps: [
    { k: 'say', fen: '4r1k1/8/8/8/8/8/8/4K3' + W, mark: ['e1'], x: ['הצריח מאיים על המלך. זה שח, וחייבים לטפל בזה עכשיו.', "The rook attacks the king. That's check, and you must deal with it now."] },
    { k: 'move', fen: '4r1k1/8/8/8/8/8/8/4K3' + W, okType: 'k', x: ['דרך ראשונה: לברוח.', 'First way out: run.'] },
    { k: 'move', fen: '4r1k1/8/8/8/8/R7/8/4K3' + W, ok: ['a3e3'], x: ['דרך שנייה: לחסום. שים את הצריח באמצע.', 'Second way: block. Put your rook in between.'], bad: ['זה גם עוזר, אבל עכשיו מתרגלים חסימה.', "That works too, but we're practising blocks."] },
    { k: 'move', fen: '6k1/8/8/Q7/8/8/5PPP/4r1K1' + W, ok: ['a5e1'], x: ['דרך שלישית, הכי נעימה: לאכול את מי שנתן את השח.', 'Third way, the nicest: take the piece giving check.'], bad: ['המלכה רואה את הצריח באלכסון.', 'Your queen sees that rook on the diagonal.'] },
    { k: 'move', fen: '6k1/5pp1/8/8/8/8/8/3R2K1' + W, ok: ['d1d8'], x: ['תורך לתת שח.', 'Your turn to give check.'], bad: ['חפש שורה שבה הצריח רואה את המלך.', 'Find a line where the rook sees the king.'], good: ['שח. הוא יברח ל-h7, אז זה עוד לא מט.', "Check. He'll run to h7, so it isn't mate yet."] },
  ] },
  { id: 'mate1', c: 2, ic: 'q', t: ['מט: השורה האחרונה', 'Mate: the back rank'], steps: [
    { k: 'say', fen: '3R2k1/5ppp/8/8/8/8/8/6K1' + B, mark: ['f8', 'h8'], x: ['שח, ואין לאן לברוח, מה לחסום או מי שיאכל. זה מט. המשחק נגמר.', "Check, with nowhere to run, nothing to block and nobody to take. That's mate. Game over."] },
    { k: 'mate', n: 1, fen: '6k1/5ppp/8/8/8/8/8/3R2K1' + W, x: ['תורך. מט במהלך אחד.', 'Your turn. Mate in one.'] },
    { k: 'mate', n: 1, fen: 'k7/7R/8/8/8/8/8/1K4R1' + W, x: ['צריח אחד סוגר שורה, השני נותן מט.', 'One rook closes a row, the other gives mate.'] },
    { k: 'mate', n: 1, fen: '7k/8/6K1/8/8/8/8/1Q6' + W, x: ['המלך שלך עוזר. איפה המלכה נותנת מט?', 'Your king helps. Where does the queen give mate?'] },
    { k: 'mate', n: 1, fen: '1r4k1/5ppp/8/8/8/8/1R3PPP/1R4K1' + W, x: ['הוא שומר על השורה. אתה תוקף אותה פעמיים.', 'He guards the back row. You attack it twice.'], bad: ['חפש אכילה עם שח.', 'Look for a capture with check.'], alt: 2 },
  ] },
  { id: 'mate2', c: 2, ic: 'n', t: ['מט: עבודת צוות', 'Mate: teamwork'], steps: [
    { k: 'mate', n: 1, fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR' + ' w KQkq - 0 1', x: ['מט סנדלרים. המלכה תוקפת, והרץ שומר עליה.', "Scholar's mate. The queen attacks, the bishop protects her."] },
    { k: 'mate', n: 1, fen: '5rk1/5ppp/8/7Q/8/3B4/8/6K1' + W, x: ['אותו רעיון, משבצת אחרת.', 'Same idea, different square.'] },
    { k: 'mate', n: 1, fen: '6rk/6pp/8/6N1/8/8/8/6K1' + W, x: ['המלך חנוק בין החברים שלו. רק הפרש יכול להיכנס.', 'The king is smothered by his own friends. Only the knight gets in.'] },
    { k: 'mate', n: 1, fen: '7k/R7/5N2/8/8/8/8/6K1' + W, x: ['הפרש סוגר לו שתי משבצות. תסיים.', 'The knight takes two squares from him. Finish it.'] },
    { k: 'quiz', fen: 'r5k1/5ppp/8/8/8/8/1Q3PPP/6K1' + W, mark: ['b8'], x: ['אם המלכה תלך ל-b8 זה יהיה שח. זה מט?', 'Queen to b8 gives check. Is it mate?'], a: [['כן', 'Yes'], ['לא', 'No']], right: 1, good: ['נכון, הצריח פשוט יאכל אותה. תמיד בודקים מי יכול לאכול.', 'Right, the rook just takes her. Always check who can capture.'], bad: ['תסתכל על הצריח ב-a8.', 'Look at the rook on a8.'] },
  ] },
  { id: 'stalemate', c: 2, ic: 'k', t: ['פט', 'Stalemate'], steps: [
    { k: 'say', fen: '7k/5Q2/6K1/8/8/8/8/8' + B, mark: ['g8', 'g7', 'h7'], x: ['תור השחור. אין שח, אבל גם אין לו מהלך חוקי. זה פט, וזה תיקו.', "Black to move. No check, but no legal move either. That's stalemate, and it's a draw."] },
    { k: 'quiz', fen: '7k/6Q1/6K1/8/8/8/8/8' + B, x: ['תור השחור. מט או פט?', 'Black to move. Mate or stalemate?'], a: [['מט', 'Mate'], ['פט', 'Stalemate']], right: 0, good: ['מט. המלכה נותנת שח, והמלך שלך שומר עליה.', 'Mate. The queen gives check and your king protects her.'], bad: ['יש כאן שח. בפט אין שח.', "There's a check here. Stalemate has no check."] },
    { k: 'quiz', fen: 'k7/2Q5/1K6/8/8/8/8/8' + B, x: ['ועכשיו?', 'And now?'], a: [['מט', 'Mate'], ['פט', 'Stalemate']], right: 1, good: ['פט. היה ניצחון בטוח, ונגמר בתיקו.', 'Stalemate. A sure win, thrown away for a draw.'], bad: ['אף אחד לא מאיים על המלך. רק אין לו לאן ללכת.', 'Nobody attacks the king. He just has nowhere to go.'] },
    { k: 'mate', n: 1, fen: '7k/8/5K2/8/8/8/8/6Q1' + W, x: ['אותם כלים. הפעם תן מט, לא פט.', 'Same pieces. This time mate him, no stalemate.'] },
    { k: 'mate', n: 1, fen: 'k7/8/1K6/8/8/8/8/7R' + W, x: ['כשאתה מוביל בהרבה, לפני כל מהלך תשאל: יש לו לאן לזוז?', 'When you are far ahead, ask before every move: does he have a move left?'] },
  ] },
  { id: 'castle', c: 2, ic: 'r', t: ['הצרחה', 'Castling'], steps: [
    { k: 'move', fen: 'r3k2r/pppq1ppp/8/8/8/8/PPPQ1PPP/R3K2R w KQkq - 0 1', ok: ['e1g1'], x: ['המלך זז שתי משבצות אל הצריח, והצריח קופץ לצד השני. נסה: מלך ל-g1.', 'The king moves two squares toward the rook, and the rook hops over. Try it: king to g1.'], bad: ['המלך, שתי משבצות ימינה.', 'The king, two squares to the right.'], good: ['המלך בטוח והצריח נכנס למשחק. שניים במהלך אחד.', 'King safe, rook in play. Two things in one move.'] },
    { k: 'move', fen: 'r3k2r/pppq1ppp/8/8/8/8/PPPQ1PPP/R3K2R w KQkq - 0 1', ok: ['e1c1'], x: ['אפשר גם לצד השני. מלך ל-c1.', 'The other side works too. King to c1.'], bad: ['המלך, שתי משבצות שמאלה.', 'The king, two squares to the left.'] },
    { k: 'quiz', fen: '4k3/8/8/8/8/8/8/4KB1R w K - 0 1', x: ['אפשר להצריח עכשיו?', 'Can you castle here?'], a: [['כן', 'Yes'], ['לא, הרץ באמצע', "No, the bishop is in the way"]], right: 1, good: ['נכון. בין המלך לצריח חייב להיות ריק.', 'Right. The squares between king and rook must be empty.'], bad: ['יש שם רץ. קודם מפנים.', "There's a bishop there. Clear the way first."] },
    { k: 'quiz', fen: '4kr2/8/8/8/8/8/8/4K2R w K - 0 1', mark: ['f1'], x: ['הדרך פנויה, אבל הצריח השחור רואה את f1. מותר?', 'The path is clear, but the black rook sees f1. Allowed?'], a: [['כן', 'Yes'], ['לא', 'No']], right: 1, good: ['נכון. המלך לא עובר דרך משבצת מאוימת.', "Right. The king can't pass through an attacked square."], bad: ['המלך צריך לעבור ב-f1, ושם מסוכן.', "The king has to cross f1, and it's not safe there."] },
    { k: 'say', fen: 'r3k2r/pppq1ppp/8/8/8/8/PPPQ1PPP/R3K2R w KQkq - 0 1', x: ['ועוד כלל אחד: אם המלך או הצריח כבר זזו, אי אפשר. אז להצריח מוקדם.', "One more rule: if the king or that rook has already moved, it's off. So castle early."] },
  ] },
  { id: 'promote', c: 2, ic: 'p', t: ['הכתרה', 'Promotion'], steps: [
    { k: 'move', fen: '8/4P3/8/8/8/8/8/k1K5' + W, okType: 'p', x: ['קח אותו עד הסוף.', 'Take it all the way.'], bad: ['הרגלי, לא המלך.', 'The pawn, not the king.'] },
    { k: 'move', fen: '3r2k1/4P3/8/8/8/8/8/6K1' + W, ok: ['e7d8'], x: ['אפשר להכתיר גם תוך כדי אכילה.', 'You can promote while capturing, too.'], bad: ['יש צריח ב-d8, באלכסון מהרגלי.', "There's a rook on d8, diagonal from the pawn."] },
    { k: 'move', fen: '8/3q1P1k/8/8/8/8/8/6K1' + W, ok: ['f7f8n'], x: ['כמעט תמיד בוחרים מלכה. כאן יש משהו טוב יותר: כלי שנותן שח ומאיים על המלכה.', "It's almost always a queen. Here there's better: a piece that checks and hits the queen."], bad: ['מי קופץ מ-f8 גם ל-h7 וגם ל-d7?', 'Who jumps from f8 to both h7 and d7?'], good: ['פרש. המלך חייב לזוז, ואתה לוקח את המלכה.', 'A knight. The king must move, and you take the queen.'] },
  ] },
  { id: 'values', c: 2, ic: 'q', t: ['כמה שווה כל כלי', 'What each piece is worth'], steps: [
    { k: 'say', fen: '8/8/8/8/P1N1B3/8/2R1Q3/8' + W, x: ['רגלי 1, פרש 3, רץ 3, צריח 5, מלכה 9. המלך לא נספר, בלעדיו אין משחק.', "Pawn 1, knight 3, bishop 3, rook 5, queen 9. The king isn't counted. No king, no game."] },
    { k: 'move', fen: '4k3/8/8/2b3r1/4N3/8/8/4K3' + W, ok: ['e4g5'], x: ['הפרש יכול לאכול אחד משניים. קח את השווה יותר.', 'The knight can take one of two. Take the more valuable one.'], bad: ['רץ שווה 3. יש שם גם 5.', "A bishop is 3. There's a 5 on offer."] },
    { k: 'quiz', fen: '4k3/8/4p3/3n4/8/8/8/3RK3' + W, x: ['כדאי לצריח לאכול את הפרש?', 'Should the rook take the knight?'], a: [['כן, פרש בחינם', 'Yes, free knight'], ['לא, הרגלי יאכל בחזרה', 'No, the pawn takes back']], right: 1, good: ['נכון. נתת 5 וקיבלת 3.', "Right. You'd give 5 and get 3."], bad: ['תסתכל על הרגלי ב-e6. מה הוא יעשה?', 'Look at the pawn on e6. What will it do?'] },
    { k: 'quiz', fen: '4k3/8/3p4/4r3/8/3N4/8/4K3' + W, x: ['וכאן, הפרש על הצריח המוגן?', 'And here, knight takes the protected rook?'], a: [['כן', 'Yes'], ['לא', 'No']], right: 0, good: ['כן. נתת 3 וקיבלת 5. כזה עושים כל פעם.', 'Yes. You give 3 and get 5. Do that every time.'], bad: ['תספור: פרש 3, צריח 5.', 'Count it: knight 3, rook 5.'] },
  ] },
  { id: 'ladder', c: 2, ic: 'r', t: ['מט בשני צריחים', 'Two-rook mate'], steps: [
    { k: 'say', fen: '8/4k3/R7/8/8/8/8/1R4K1' + W, mark: ['b6', 'c6', 'd6', 'e6', 'f6', 'g6', 'h6'], x: ['צריח אחד סוגר שורה. המלך לא יכול לחצות אותה.', "One rook closes a row. The king can't cross it."] },
    { k: 'mate', n: 2, fen: '8/4k3/R7/1R6/8/8/8/6K1' + W, x: ['השני נותן שח ודוחף אותו למעלה. ואז מתחלפים. מט בשניים.', 'The other gives check and pushes him up. Then they swap. Mate in two.'], bad: ['סגור לו את השורה הבאה.', 'Close the next row.'] },
    { k: 'move', fen: '2k5/1R6/R7/8/8/8/8/6K1' + W, ok: ['b7e7', 'b7f7', 'b7g7', 'b7h7'], x: ['המלך תוקף את הצריח. תברח רחוק, אבל תישאר באותה שורה.', 'The king attacks your rook. Slide far away, but stay on the same row.'], bad: ['רחוק ממנו, ובלי לעזוב את שורה 7.', 'Far from him, without leaving row 7.'] },
    { k: 'mate', n: 2, fen: '8/5k2/1R6/R7/8/8/8/6K1' + W, x: ['עוד פעם, מהתחלה.', 'Once more, from the start.'] },
  ] },
  { id: 'passant', c: 2, ic: 'p', t: ['הכאה דרך הילוכו', 'En passant'], steps: [
    { k: 'say', fen: '4k3/8/8/3pP3/8/8/8/4K3' + ' w - d6 0 1', mark: ['d6'], x: ['השחור קפץ עכשיו שתי משבצות ונעמד לידך. מותר לך לאכול אותו כאילו זז רק אחת.', 'Black just jumped two squares and landed beside you. You may take him as if he moved only one.'] },
    { k: 'move', fen: '4k3/8/8/3pP3/8/8/8/4K3' + ' w - d6 0 1', ok: ['e5d6'], x: ['נסה: אלכסון אל d6.', 'Try it: diagonally to d6.'], bad: ['הרגלי שלך, באלכסון, למשבצת הריקה.', 'Your pawn, diagonally, onto the empty square.'], good: ['החוק הכי מוזר בשחמט. עכשיו כבר לא יפתיעו אותך.', "The oddest rule in chess. Now nobody can surprise you with it."] },
    { k: 'quiz', fen: '4k3/8/8/3pP3/8/8/8/4K3' + W, x: ['השחור קפץ לפני שני מהלכים. עדיין אפשר?', 'Black jumped two moves ago. Can you still do it?'], a: [['כן', 'Yes'], ['לא, רק מיד', 'No, only right away']], right: 1, good: ['נכון. מיד, או אף פעם.', 'Right. Immediately, or never.'], bad: ['הזכות הזאת נעלמת אחרי מהלך אחד.', 'That right disappears after one move.'] },
  ] },
  { id: 'game', c: 2, ic: 'k', t: ['המשחק הראשון', 'Your first game'], steps: [
    { k: 'say', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', mark: ['d4', 'e4', 'd5', 'e5'], x: ['שלושה דברים להתחלה: רגלי למרכז, פרשים ורצים החוצה, ולהצריח.', 'Three things to start: a pawn to the centre, knights and bishops out, then castle.'] },
    { k: 'play', x: ['עכשיו נגדי. הרמזים בחינם, ואני לא ממהר.', "Now against me. Hints are free, and I'm in no hurry."] },
  ] },
];
export const lessonsOf = (c) => LESSONS.filter((l) => l.c === c);
export const LESSON_GEMS = 15;
export const CLASS_GEMS = 60;
