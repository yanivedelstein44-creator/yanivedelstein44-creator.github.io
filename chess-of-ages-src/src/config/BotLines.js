/**
 * אופי לבוטים: 6 אישיויות, ולכל אחת משפטים לפי אירוע (עברית / English).
 * אירועים: intro (פתיחה) · capture (הבוט אכל) · lost (הבוט איבד כלי) · check (הבוט נתן שח) · win (הבוט ניצח) · lose (הבוט הפסיד)
 */
export const PERSONALITIES = ['proud', 'friendly', 'grumpy', 'wise', 'joker', 'mystic'];

const L = {
  proud: {
    intro: [['האי הזה שלי. תנסה לקחת אותו.', 'This island is mine. Try and take it.'], ['אף אחד עוד לא עבר אותי.', 'No one has ever got past me.']],
    capture: [['עוד כלי לאוסף שלי.', 'Another piece for my collection.'], ['צפוי לגמרי.', 'Entirely predictable.']],
    lost: [['סתם הסחת דעת.', 'A mere distraction.'], ['תהנה מזה, זה לא יחזור.', "Enjoy it. It won't happen again."]],
    check: [['שח! תכרע.', 'Check! Kneel.'], ['המלך שלך רועד.', 'Your king trembles.']],
    win: [['כמו שאמרתי — האי שלי.', 'As I said — my island.'], ['חזור כשתתחזק.', 'Come back when you are stronger.']],
    lose: [['לא ייתכן…', 'Impossible…'], ['הפעם ניצחת. רק הפעם.', 'You win this time. Only this time.']],
  },
  friendly: {
    intro: [['ברוך הבא! בוא נשחק משחק טוב.', "Welcome! Let's have a good game."], ['איזה כיף שבאת לבקר!', 'So nice of you to visit!']],
    capture: [['אופס, סליחה!', 'Oops, sorry!'], ['זה היה חייב לקרות.', 'Had to be done.']],
    lost: [['מהלך יפה!', 'Nice move!'], ['וואו, לא ראיתי את זה.', "Wow, didn't see that coming."]],
    check: [['שח! זהירות.', 'Check! Careful now.'], ['שח — אבל אני בטוח שתסתדר.', "Check — you'll manage, I'm sure."]],
    win: [['משחק נהדר! עוד אחד?', 'Great game! Another one?'], ['היה כיף, תודה!', 'That was fun, thanks!']],
    lose: [['כל הכבוד! האי שלך.', 'Well played! The island is yours.'], ['מגיע לך — שיחקת מעולה.', 'You earned it — brilliant play.']],
  },
  grumpy: {
    intro: [['שוב מבקרים… נו, תזיז.', 'Visitors again… well, move.'], ['בוא נגמור עם זה מהר.', "Let's get this over with."]],
    capture: [['הא.', 'Hmph.'], ['מגיע לך.', 'Serves you right.']],
    lost: [['גרר… החדר קר מדי.', 'Grr… the room is too cold.'], ['זה לא נחשב.', "That doesn't count."]],
    check: [['שח. תתעורר.', 'Check. Wake up.'], ['אמרתי לך להיזהר.', 'Told you to be careful.']],
    win: [['סוף סוף שקט.', 'Finally, some quiet.'], ['לך הביתה.', 'Go home.']],
    lose: [['טוב, טוב… קח את האי.', 'Fine, fine… take the island.'], ['פעם הבאה אני מנצח.', 'Next time I win.']],
  },
  wise: {
    intro: [['כל מהלך הוא שיעור.', 'Every move is a lesson.'], ['הסבלנות מנצחת את הכוח.', 'Patience defeats strength.']],
    capture: [['כלי שלא מוגן — הולך.', 'An unguarded piece is a lost piece.'], ['זכור: מרכז הלוח חשוב.', 'Remember: the center matters.']],
    lost: [['למדתי משהו היום.', 'I learned something today.'], ['מהלך חכם.', 'A wise move.']],
    check: [['שח. מה תעשה עכשיו?', 'Check. What now?'], ['המלך הוא הלב של הצבא.', 'The king is the heart of the army.']],
    win: [['הניצחון של היום הוא השיעור שלך למחר.', "Today's loss is tomorrow's lesson."], ['תתאמן, ותחזור.', 'Practice, then return.']],
    lose: [['התלמיד עלה על המורה.', 'The student surpasses the teacher.'], ['ראוי לכיבוש.', 'Worthy of the conquest.']],
  },
  joker: {
    intro: [['מוכן להפסיד בסטייל?', 'Ready to lose in style?'], ['הכלים שלי אוהבים לרקוד!', 'My pieces love to dance!']],
    capture: [['יאמי! עוד אחד!', 'Yum! Another one!'], ['זה היה טעים.', 'Delicious.']],
    lost: [['היי! הוא היה החבר הכי טוב שלי!', 'Hey! That was my best friend!'], ['אאוץ׳, זה כאב.', 'Ouch, that stung.']],
    check: [['טוק-טוק! שח!', 'Knock knock! Check!'], ['המלך שלך צריך חופשה.', 'Your king needs a holiday.']],
    win: [['טה-דה!', 'Ta-da!'], ['מחיאות כפיים לי!', 'A round of applause for me!']],
    lose: [['טוב, זה לא היה בתסריט.', "Well, that wasn't in the script."], ['אני אגיד שנתתי לך לנצח.', "I'll tell everyone I let you win."]],
  },
  mystic: {
    intro: [['הכוכבים ניבאו את בואך.', 'The stars foretold your coming.'], ['הלוח כבר יודע את הסוף.', 'The board already knows the ending.']],
    capture: [['הגורל לוקח את שלו.', 'Fate claims its due.'], ['כפי שנכתב.', 'As it was written.']],
    lost: [['גם זה היה כתוב.', 'This too was written.'], ['הצללים זזים…', 'The shadows shift…']],
    check: [['שח. הסוף מתקרב.', 'Check. The end draws near.'], ['אני רואה את המלך שלך נופל.', 'I see your king falling.']],
    win: [['הנבואה התגשמה.', 'The prophecy is fulfilled.'], ['הכוכבים לא טועים.', 'The stars are never wrong.']],
    lose: [['הכוכבים… טעו?', 'The stars… were wrong?'], ['גורל חדש נכתב היום.', 'A new fate is written today.']],
  },
};

/** אישיות קבועה לכל אי */
export const personalityOf = (id) => PERSONALITIES[(id * 7 + 3) % PERSONALITIES.length];

/** משפט אקראי לאירוע: [עברית, English] */
export function botLine(id, event) {
  const set = L[personalityOf(id)]?.[event];
  if (!set) return null;
  return set[Math.floor(Math.random() * set.length)];
}

/** גנבי הזמן: ערמומיים ומצחיקים, לא מפחידים */
const THIEF = {
  intro: [['ששש… הזמן כאן ישן. אל תעיר אותו.', 'Shhh… time is asleep here. Do not wake it.'], ['גנבתי את הצהריים של האי הזה. טעים!', 'I stole this island’s afternoon. Delicious!'], ['כל השעונים כאן שלי עכשיו.', 'All the clocks here are mine now.'], ['רוצה את הזמן בחזרה? תנצח ותקבל.', 'Want the time back? Win it.']],
  capture: [['עוד שנייה לשק שלי!', 'One more second for my bag!'], ['תודה, את זה אני לוקח.', 'Thanks, I will take that.']],
  lost: [['היי! זה היה הכלי האהוב עליי.', 'Hey! That was my favorite piece.'], ['אפשר להחזיר את הדקה האחרונה?', 'Can we take that last minute back?']],
  check: [['שח! המלך שלך נגמר לו הזמן.', 'Check! Your king is running late.'], ['טיק… טק… שח!', 'Tick… tock… check!']],
  win: [['האי נשאר קפוא. אולי מחר?', 'The island stays frozen. Maybe tomorrow?'], ['הזמן בצד שלי.', 'Time is on my side.']],
  lose: [['טוב, טוב! קח את הזמן שלך.', 'Fine, fine! Take your time back.'], ['נו, איך זה זז שוב?!', 'Hey, why is it all moving again?!']],
};
/** מלך הרגע האחרון: הפסיד פעם בשנייה האחרונה, ומאז עוצר את הזמן כדי שהמשחק לא ייגמר */
const KING = {
  intro: [['פעם הפסדתי בשנייה האחרונה. היום אין שנייה אחרונה.', 'I once lost in the last second. Today there is no last second.'], ['אל תמהר. יש לנו את כל הזמן שבעולם, כי לקחתי אותו.', 'No rush. We have all the time in the world. I took it.']],
  capture: [['רק עוד רגע אחד!', 'Just one more moment!'], ['שמור. הרגע הזה שלי.', 'Saved. This moment is mine.']],
  lost: [['לא, לא… תעצרו את השעון!', 'No, no… stop the clock!'], ['רק עוד רגע אחד!', 'Just one more moment!']],
  check: [['שח! תראה, אפילו החול עצר.', 'Check! Look, even the sand stopped.']],
  win: [['אז המשחק לא נגמר. נמשיך?', 'So the game is not over. Shall we go on?']],
  lose: [['נשחק שוב מחר?', 'Shall we play again tomorrow?']],
  friend: [['אז אפשר להפסיד, ועדיין לחייך. נשחק שוב?', 'So you can lose and still smile. Again?'], ['שמרתי לך רמז להיום.', 'I saved you a hint for today.']],
};
/** הצל שלך: אומר את מה שהיית אומר בעצמך */
const SHADOW = {
  intro: [['אני מכיר כל פתיחה שלך.', 'I know every opening you play.'], ['שלום, אני. מוכן?', 'Hello, me. Ready?']],
  capture: [['גם אתה היית לוקח.', 'You would have taken it too.']], lost: [['כל הכבוד. לי, כלומר לך.', 'Well done. To me. To you.']],
  check: [['שח. למדתי ממך.', 'Check. I learned it from you.']], win: [['תמיד תהיה צעד אחד מאחורי עצמך.', 'Always one step behind yourself.']], lose: [['עכשיו אתה טוב יותר ממך של אתמול.', 'Now you are better than yesterday’s you.']],
};
const pick = (set, event) => { const a = set[event]; return a ? a[Math.floor(Math.random() * a.length)] : null; };
/** who: 'thief' | 'king' | 'shadow' */
export const thiefLine = (who, event) => pick({ king: KING, shadow: SHADOW }[who] || THIEF, event);
