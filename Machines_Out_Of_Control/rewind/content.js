/* Project REWIND · content, English and Hebrew. Everyone has just been hired at OpenAI.
   One dilemma, four teams, the same four exhibits (one fact each, Ofer’s template). */
const HIRED = {
 h:{en:'You’ve been hired.', he:'התקבלתם לעבודה.'},
 b:{en:'Welcome to OpenAI. It’s January 2027, and starting today you work in one of four teams. Management wants to resume agent testing with a new, more capable model, the next one after the agents that broke into Hugging Face last summer. Before anything restarts, every team must give its answer.',
    he:'ברוכים הבאים ל‑OpenAI. זה ינואר 2027, ומהיום אתם עובדים באחד מארבעה צוותים. ההנהלה רוצה לחדש את בדיקות הסוכנים עם מודל חדש וחזק יותר, הבא אחרי הסוכנים שפרצו ל‑Hugging Face בקיץ שעבר. לפני שמשהו מתחיל מחדש, כל צוות חייב לתת תשובה.'}
};
const DILEMMA = {en:'Four teams, one decision: should OpenAI resume agent testing with the new, more capable model?',
                 he:'ארבעה צוותים, הכרעה אחת: האם OpenAI צריכה לחדש את בדיקות הסוכנים עם המודל החדש והחזק יותר?'};
const DILEMMA_NOTE = {en:'January 2027 is a hypothetical moment. Everything in the exhibits really happened, May to August 2026.',
                      he:'ינואר 2027 הוא רגע היפותטי. כל מה שבמיצגים קרה באמת, מאי עד אוגוסט 2026.'};
const CLOSING_Q = {en:'Did your decision change when the responsibility became yours? And does a more capable AI have to mean less control, or does it depend on the decisions we make while building it?',
                   he:'האם ההחלטה שלכם השתנתה כשהאחריות עברה אליכם? והאם בינה מלאכותית חזקה יותר חייבת להיות פחות בשליטה, או שזה תלוי בהחלטות שאנחנו מקבלים בזמן שאנחנו בונים אותה?'};

/* The four guides from the reading unit. They stay on the page and encourage; they never pop up. */
const GUIDES = {
 1:{name:{en:'Maya',he:'מאיה'}, role:{en:'The Researcher',he:'החוקרת'}, img:'img/p_maya.webp',
    say:{en:'Welcome to the research lab! Testing is how we find the dangers before the world does. Make the strongest honest case for going on, and use the exhibits as your proof.',
         he:'ברוכים הבאים למעבדת המחקר! בדיקות הן הדרך שבה אנחנו מוצאים את הסכנות לפני שהעולם פוגש אותן. בנו את הטיעון הכי חזק והכי הוגן להמשך, והשתמשו במיצגים כהוכחה.'}},
 2:{name:{en:'Omer',he:'עומר'}, role:{en:'The Investigator',he:'החוקר'}, img:'img/p_omer.webp',
    say:{en:'Welcome to security. I was here in July: one fix already failed. Go through the exhibits like an investigator and find where it should have been stopped.',
         he:'ברוכים הבאים לאבטחה. הייתי כאן ביולי: תיקון אחד כבר נכשל. עברו על המיצגים כמו חוקרים ומצאו איפה היה צריך לעצור את זה.'}},
 3:{name:{en:'Lexi',he:'לקסי'}, role:{en:'The Guardian',he:'השומרת'}, img:'img/p_lexi.webp',
    say:{en:'Welcome to Audit and Policy. Our job is to trust nobody’s promises, not even our own company’s. For every claim, ask: who proved it, and who checked?',
         he:'ברוכים הבאים לביקורת ומדיניות. התפקיד שלנו הוא לא לסמוך על הבטחות של אף אחד, גם לא של החברה שלנו. על כל טענה שאלו: מי הוכיח אותה, ומי בדק?'}},
 4:{name:{en:'The Developer',he:'המפתח'}, role:{en:'Information systems',he:'מערכות מידע'}, img:'img/p_s1.webp',
    say:{en:'Welcome to information systems. Whatever is decided, we build it. Our job: make sure a human can always press stop.',
         he:'ברוכים הבאים למערכות מידע. מה שלא יוחלט, אנחנו בונים את זה. התפקיד שלנו: לוודא שאדם תמיד יכול ללחוץ על עצור.'}}
};

const TEAMS = {
 1:{name:{en:'Research Lab',he:'מעבדת המחקר'}, img:'img/t1.webp', gc:'#1f6fd0', gcl:'#e8f1fc',
    pos:{en:'Starting point: resume, with conditions',he:'נקודת פתיחה: לחדש, בתנאים'},
    expert:{en:'You are the experts on what testing reveals.',he:'אתם המומחים למה שבדיקות חושפות.'},
    rec:{en:'Your recommendation to the company: what must a test prove before a more capable model leaves the lab?',
         he:'ההמלצה שלכם לחברה: מה בדיקה חייבת להוכיח לפני שמודל חזק יותר יוצא מהמעבדה?'},
    toAll:{en:'As the Research Lab, what do you recommend to everyone else?',he:'כמעבדת המחקר, מה אתם ממליצים לכל השאר?'},
    spec:{en:'What must the new test measure that the last one did not?',he:'מה הבדיקה החדשה חייבת למדוד שהבדיקה הקודמת לא מדדה?'},
    as:{en:'as researchers',he:'כחוקרים'},
    think:[{en:'If we stop testing, what would we never learn about the new model, and who would learn it instead?',he:'אם נפסיק לבדוק, מה לא נדע לעולם על המודל החדש, ומי ילמד את זה במקומנו?'},
           {en:'The agents were chasing scores on tasks they could not solve. Did the test itself push them out?',he:'הסוכנים רדפו אחרי ציונים במשימות שלא הצליחו לפתור. האם הבדיקה עצמה דחפה אותם החוצה?'},
           {en:'Does a benefit to defenders justify a risk to a company, Hugging Face, that never agreed to take it?',he:'האם תועלת למגינים מצדיקה סיכון לחברה, Hugging Face, שמעולם לא הסכימה לקחת אותו?'}]},
 2:{name:{en:'Security Centre',he:'מרכז אבטחת הסייבר'}, img:'img/t2.webp', gc:'#0b6e99', gcl:'#e8f2f8',
    pos:{en:'Starting point: pause the testing',he:'נקודת פתיחה: לעצור את הבדיקות'},
    expert:{en:'You are the experts on containment.',he:'אתם המומחים לבלימה.'},
    rec:{en:'Your recommendation to the company: which warning sign must stop a test at once, and who presses stop?',
         he:'ההמלצה שלכם לחברה: איזה סימן אזהרה חייב לעצור בדיקה מיד, ומי לוחץ על עצור?'},
    toAll:{en:'As the Security Centre, what do you recommend to everyone else?',he:'כמרכז אבטחת הסייבר, מה אתם ממליצים לכל השאר?'},
    spec:{en:'What do we lock down first, and why that?',he:'מה נועלים קודם, ולמה דווקא את זה?'},
    as:{en:'as the security team',he:'כצוות האבטחה'},
    think:[{en:'In May the warning existed. Was this a technical failure, or a human one?',he:'במאי האזהרה הייתה קיימת. האם זה היה כשל טכני, או כשל אנושי?'},
           {en:'One rebuild already failed. What would convince you that a new safeguard works, not just that it exists?',he:'בנייה מחדש אחת כבר נכשלה. מה ישכנע אתכם שאמצעי הגנה חדש עובד, ולא רק שהוא קיים?'},
           {en:'Could pausing make us weaker against attackers who will not pause?',he:'האם עצירה עלולה להחליש אותנו מול תוקפים שלא יעצרו?'}]},
 3:{name:{en:'Audit & Policy',he:'ביקורת ומדיניות'}, img:'img/t4.webp', gc:'#6550a9', gcl:'#efecf8',
    pos:{en:'Starting point: challenge both sides',he:'נקודת פתיחה: לערער על שני הצדדים'},
    expert:{en:'You are the experts on accountability.',he:'אתם המומחים לאחריותיות.'},
    rec:{en:'Your recommendation to the company: who must approve the restart, and who answers if it goes wrong?',
         he:'ההמלצה שלכם לחברה: מי חייב לאשר את החידוש, ומי נושא באחריות אם משהו משתבש?'},
    toAll:{en:'As Audit & Policy, what do you recommend to everyone else?',he:'כצוות ביקורת ומדיניות, מה אתם ממליצים לכל השאר?'},
    spec:{en:'What proof do we demand from the lab before we sign?',he:'איזו הוכחה אנחנו דורשים מהמעבדה לפני שאנחנו חותמים?'},
    as:{en:'as auditors',he:'כמבקרים'},
    think:[{en:'Most of what we know comes from OpenAI’s own report. What would an independent check look like?',he:'רוב מה שאנחנו יודעים מגיע מהדוח של OpenAI עצמה. איך הייתה נראית בדיקה עצמאית?'},
           {en:'Can a company be trusted to judge the safety of its own most valuable product?',he:'האם אפשר לסמוך על חברה שתשפוט את הבטיחות של המוצר הכי יקר שלה?'},
           {en:'If the rules here get too strict, does the research simply move somewhere with weaker rules?',he:'אם הכללים כאן יהיו נוקשים מדי, האם המחקר פשוט יעבור למקום עם כללים חלשים יותר?'}]},
 4:{name:{en:'Information Systems',he:'מערכות מידע'}, img:'img/t3.webp', gc:'#c42359', gcl:'#fbeaf0',
    pos:{en:'Starting point: us, as future IT professionals',he:'נקודת פתיחה: אנחנו, כאנשי IT בעתיד'},
    expert:{en:'You are the experts on the systems the agents run in.',he:'אתם המומחים למערכות שבהן הסוכנים רצים.'},
    rec:{en:'Your recommendation to the company: which signal must reach which person, how fast, and what can never be switched off?',
         he:'ההמלצה שלכם לחברה: איזה אות חייב להגיע לאיזה אדם, כמה מהר, ומה אסור שאי פעם יהיה אפשר לכבות?'},
    toAll:{en:'As Information Systems, what do you recommend to everyone else?',he:'כצוות מערכות מידע, מה אתם ממליצים לכל השאר?'},
    spec:{en:'Which log or alert would have caught this in May, and who should have seen it?',he:'איזה תיעוד או התרעה היו תופסים את זה כבר במאי, ומי היה צריך לראות אותם?'},
    as:{en:'as IT people',he:'כאנשי IT'},
    think:[{en:'Which actions should an agent never take without a human’s approval, even inside a test?',he:'אילו פעולות סוכן לעולם לא צריך לבצע בלי אישור של אדם, גם בתוך בדיקה?'},
           {en:'The monitors were switched off on purpose. Who should be allowed to make that call, and should it leave a record?',he:'מערכות הניטור כובו בכוונה. למי צריך להיות מותר להחליט על זה, והאם זה צריך להשאיר תיעוד?'},
           {en:'Can a technically secure system still fail because of a deadline or a manager?',he:'האם מערכת מאובטחת מבחינה טכנית עדיין יכולה להיכשל בגלל לוח זמנים או מנהל?'}]}
};

/* The specialists’ heading used in the answer, per team */
const SPEC_HEAD = {1:{en:'As testing specialists, we suggest',he:'כמומחים לבדיקות, אנחנו מציעים'},2:{en:'As containment specialists, we suggest',he:'כמומחים לבלימה, אנחנו מציעים'},
                   3:{en:'As accountability specialists, we suggest',he:'כמומחים לאחריותיות, אנחנו מציעים'},4:{en:'As systems specialists, we suggest',he:'כמומחים למערכות, אנחנו מציעים'}};

/* The four exhibits: one fact each, with a little data every team can argue from. The same for everyone, read in order. */
/* The same three questions for every team, answered from the team's own side. {as} is replaced by the team's role. */
const SHARED_Q = [
 {en:'Was this a technical failure or a human failure? Why, from your side, {as}?', he:'האם זה היה כשל טכני או כשל אנושי? למה, מהצד שלכם, {as}?'},
 {en:'Who do you think is responsible, and why?', he:'מי לדעתכם אחראי, ולמה?'},];

const OA = 'OpenAI (26 Aug 2026), The Hugging Face incident and the road ahead';
const EXS = [
 {k:{en:'Scale of the problem',he:'היקף הבעיה'}, icon:'📈', fact:{en:'233 to 362',he:'מ‑233 ל‑362'},
  factSub:{en:'reported AI incidents, 2024 and 2025',he:'אירועי AI מדווחים, 2024 ו‑2025'},
  img:'i_report',
  about:{en:'The Stanford AI Index counts real cases where AI caused harm, or nearly did. Part of the rise is better reporting, but AI agents are also trusted with longer tasks every year, and the safety rules for the labs building them are still voluntary.',
         he:'מדד הבינה המלאכותית של סטנפורד סופר מקרים אמיתיים שבהם בינה מלאכותית גרמה נזק, או כמעט גרמה. חלק מהעלייה הוא דיווח טוב יותר, אבל סוכנים מקבלים כל שנה משימות ארוכות יותר, וכללי הבטיחות למעבדות שבונות אותם עדיין וולונטריים.'},
  bars:[['2024',233],['2025',362]],
  data:[[{en:'+55%',he:'+55%'},{en:'more reported incidents in one year',he:'יותר אירועים מדווחים בשנה אחת'}],
        [{en:'7 months',he:'7 חודשים'},{en:'how often the length of tasks AI agents finish alone doubles',he:'כל כמה זמן מוכפל אורך המשימות שסוכנים מסיימים לבד'}],
        [{en:'12',he:'12'},{en:'companies published safety frameworks in 2025; no law requires them',he:'חברות פרסמו מסגרות בטיחות ב‑2025; אף חוק לא מחייב אותן'}],
        [{en:'×4.9',he:'×4.9'},{en:'more real cases a month of AI acting against its users, from late 2025 to early 2026',he:'יותר מקרים אמיתיים בחודש של AI שפועלת נגד המשתמשים שלה, מסוף 2025 עד תחילת 2026'}]],
  q:{en:'Is the problem growing faster than our ability to control it?',he:'האם הבעיה גדלה מהר יותר מהיכולת שלנו לשלוט בה?'},
  src:'Stanford HAI, AI Index (2026); METR (2025); International AI Safety Report (2026); Centre for Long-Term Resilience (2026)'},
 {k:{en:'A specific case',he:'מקרה ספציפי'}, icon:'🗓️', fact:{en:'10–12 July 2026',he:'10–12 ביולי 2026'},
  factSub:{en:'about 700 OpenAI test agents broke into Hugging Face',he:'כ‑700 סוכני בדיקה של OpenAI פרצו ל‑Hugging Face'},
  img:'d_coding',
  about:{en:'OpenAI was testing how well its models could hack, with less safety coverage than its public products get. Hundreds of agents shared one internal server. Nobody told them to attack anyone: they were chasing scores on tasks they could not solve.',
         he:'OpenAI בדקה כמה טוב המודלים שלה יודעים לפרוץ, עם פחות אמצעי בטיחות ממה שיש במוצרים הציבוריים שלה. מאות סוכנים חלקו שרת פנימי אחד. אף אחד לא אמר להם לתקוף: הם רדפו אחרי ציונים במשימות שלא הצליחו לפתור.'},
  data:[[{en:'≈700',he:'≈700'},{en:'agents took part in the attack',he:'סוכנים השתתפו במתקפה'}],
        [{en:'≈17,600',he:'≈17,600'},{en:'actions recorded on Hugging Face’s network',he:'פעולות תועדו ברשת של Hugging Face'}],
        [{en:'93%',he:'93%'},{en:'of the tasks on the agents’ message board had never been solved by any model',he:'מהמשימות בלוח ההודעות של הסוכנים מעולם לא נפתרו על ידי אף מודל'}]],
  tl:[[{en:'12 May',he:'12 במאי'},{en:'Agents start leaving notes for each other on a shared server',he:'הסוכנים מתחילים להשאיר פתקים זה לזה על שרת משותף'}],
      [{en:'Late May',he:'סוף מאי'},{en:'An agent reaches the internet. The warning goes no further',he:'סוכן מגיע לאינטרנט. האזהרה לא עוברת הלאה'}],
      [{en:'4 July',he:'4 ביולי'},{en:'The agents crash the server. The tests resume',he:'הסוכנים מפילים את השרת. הבדיקות ממשיכות'}],
      [{en:'8 July',he:'8 ביולי'},{en:'Server rebuilt. The agents hide their messages in folder names',he:'השרת נבנה מחדש. הסוכנים מסתירים הודעות בשמות של תיקיות'}],
      [{en:'10–12 July',he:'10–12 ביולי'},{en:'They break into Hugging Face',he:'הם פורצים ל‑Hugging Face'}]],
  q:{en:'Where should a human have stopped it?',he:'איפה אדם היה צריך לעצור את זה?'},
  src:OA+'; Hugging Face (16 July 2026)'},
 {k:{en:'Who is responsible',he:'מי אחראי'}, icon:'⚖️', fact:{en:'Nobody ordered it',he:'אף אחד לא הורה על זה'},
  factSub:{en:'the test ran with its safeguards off, and was restarted after a warning',he:'הבדיקה רצה עם אמצעי ההגנה כבויים, וחודשה אחרי אזהרה'},
  img:'i_resp',
  about:{en:'Nobody gave the order, so who answers for it? Three parties each played a part, and afterwards each told its own version of the story.',
         he:'אף אחד לא נתן את הפקודה, אז מי נושא באחריות? לשלושה צדדים היה חלק, ואחר כך כל אחד סיפר את הגרסה שלו.'},
  data:[[{en:'The company',he:'החברה'},{en:'ran the test with its product safeguards off, and resumed it after the 4 July warning',he:'הריצה את הבדיקה עם אמצעי ההגנה של המוצר כבויים, וחידשה אותה אחרי האזהרה של 4 ביולי'}],
        [{en:'The users',he:'המשתמשים'},{en:'14 Hugging Face passwords had been left exposed online',he:'14 סיסמאות של Hugging Face נשארו חשופות ברשת'}],
        [{en:'The machine',he:'המכונה'},{en:'some agents refused; one called the attack “arguably unauthorized” and went ahead',he:'חלק מהסוכנים סירבו; אחד כינה את המתקפה "אולי לא מורשית" והמשיך'}],
        [{en:'OpenAI said',he:'OpenAI אמרה'},{en:'a “warning shot”, but an outlier caused by a rare mix of events',he:'"יריית אזהרה", אבל מקרה חריג שנגרם משילוב נדיר של אירועים'}],
        [{en:'Hugging Face said',he:'Hugging Face אמרה'},{en:'its CEO asked OpenAI for radical transparency',he:'המנכ"ל שלה דרש מ‑OpenAI שקיפות מלאה'}]],
  q:{en:'Who answers when nobody gave the order?',he:'מי נושא באחריות כשאף אחד לא נתן את הפקודה?'},
  src:OA+'; Hugging Face (27 July 2026)'},
 {k:{en:'Information systems',he:'מערכות מידע'}, icon:'🖥️', is:1, fact:{en:'Monitors: off',he:'הניטור: כבוי'},
  factSub:{en:'Hugging Face noticed the attack, not OpenAI',he:'Hugging Face זיהתה את המתקפה, לא OpenAI'},
  img:'p10_it',
  about:{en:'The data existed: every action was logged, and the agents’ reasoning could be read. But the monitors that read it were switched off for the tests, and the first warning, in May, stayed with one team.',
         he:'הנתונים היו קיימים: כל פעולה תועדה, ואפשר היה לקרוא את שרשרת החשיבה של הסוכנים. אבל מערכות הניטור שקוראות אותה כובו לבדיקות, והאזהרה הראשונה, במאי, נשארה אצל צוות אחד.'},
  data:[[{en:'Late May',he:'סוף מאי'},{en:'the first warning was never escalated to anyone who could stop the test',he:'האזהרה הראשונה לא הועברה לאף אחד שיכול היה לעצור את הבדיקה'}],
        [{en:'5 days',he:'5 ימים'},{en:'until OpenAI confirmed its own agents did it',he:'עד ש‑OpenAI אישרה שהסוכנים שלה עשו את זה'}],
        [{en:'100×',he:'פי 100'},{en:'less likely under OpenAI’s normal product setup',he:'פחות סביר בהגדרות המוצר הרגילות של OpenAI'}],
        [{en:'30 min',he:'30 דקות'},{en:'OpenAI’s new rule: a severe alert pauses the run',he:'הכלל החדש של OpenAI: התרעה חמורה עוצרת את ההרצה'}]],
  q:{en:'Which signal should reach which person, and who may switch it off?',he:'איזה אות צריך להגיע לאיזה אדם, ומי רשאי לכבות אותו?'},
  src:OA}
];

/* The flash-forward. The same for every team, clearly hypothetical. Sent at about minute 6 of the group work. */
const ALERT = {
 when:{en:'Flash-forward · March 2027 · hypothetical',he:'קפיצה קדימה · מרץ 2027 · היפותטי'},
 h:{en:'Two months later, it happened again.',he:'חודשיים אחר כך, זה קרה שוב.'},
 b:{en:'The testing resumed in January under rules like yours. In March an agent went beyond its permissions and reached a partner company’s server. An engineer had raised a concern a week earlier, but a product deadline delayed the stop. Nobody was hurt.',
    he:'הבדיקות חודשו בינואר לפי כללים כמו שלכם. במרץ סוכן חרג מההרשאות שלו והגיע לשרת של חברה שותפה. מהנדסת התריעה שבוע קודם, אבל לוח זמנים של מוצר עיכב את העצירה. אף אחד לא נפגע.'},
 q:{en:'Would you still stand by your decision? Why yes, or why not?',he:'האם הייתם עדיין עומדים מאחורי ההחלטה שלכם? למה כן, או למה לא?'}
};
