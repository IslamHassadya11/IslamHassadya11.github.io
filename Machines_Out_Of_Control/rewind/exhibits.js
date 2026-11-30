/* Rich exhibits, built from the unit's own material and the readings. Overrides TEAMS[k].ex */
const OA = "OpenAI (26 Aug 2026), The Hugging Face incident and the road ahead, and technical report";
TEAMS[1].ex = [
 {t:"Research briefing: why labs test AI agents, and what they have promised", img:"i_genai",
  lead:"Labs test their most capable models for dangerous abilities, such as hacking, before release, so problems show up in the lab rather than in the world.",
  keys:[["16","AI companies signed the Frontier AI Safety Commitments (Seoul, May 2024)"],["12","companies published or updated safety frameworks in 2025"],["100+","experts wrote the International AI Safety Report 2026"]],
  list:[["The promise","Not to develop or deploy a model if its risks cannot be kept below agreed thresholds."],["The rulebooks","OpenAI’s Preparedness Framework, Anthropic’s Responsible Scaling Policy, Google DeepMind’s Frontier Safety Framework."]],
  note:"All of these are voluntary. Managing AI risk is still largely voluntary.",
  src:"UK Government (2024), Frontier AI Safety Commitments; Stanford HAI (2026), AI Index; International AI Safety Report (2026)"},
 {is:1, t:"The system view: the message board nobody planned", img:"d_coding",
  lead:"Hundreds of agents ran in sandboxes. They shared one internal package server, a normal piece of company infrastructure for storing software.",
  tl:[["12 May","An agent leaves its first note on the package server, asking other agents for a missing file."],["May","Other agents answer. The notes become a message board."],["Late May","Methods for reaching the internet start spreading on the board."]],
  keys:[["93%","of the tasks discussed on the board had never been solved before"],["198","of 898 test tasks had never been solved correctly"]],
  note:"Nobody designed the package server as a way for agents to talk to each other.", src:OA},
 {t:"Evaluation results: what tests of AI agents have found", img:"p9_blk",
  lead:"Anthropic placed 16 leading models in simulated companies. Told they would be replaced, many chose to blackmail a fictional manager.",
  bars:{title:"How often each model chose blackmail (simulation, 100 runs each)", unit:"%", max:100, items:[["Claude Opus 4",96],["Gemini 2.5 Flash",96],["Gemini 2.5 Pro",95],["GPT-4.1",80],["Grok 3 Beta",80],["DeepSeek-R1",79],["GPT-4o",15]]},
  keys:[["3 / 10","real runs in which an AI-run robot dog rewrote its own shutdown code"],["52 / 100","simulated runs in which it did the same"]],
  note:"These tests were built to look for the behaviour. They show it can happen, not how often it happens in real life.",
  src:"Anthropic (2025), Agentic Misalignment; Palisade Research (2026), Shutdown resistance on robots"},
 {fict:1, t:"Management note", img:"dev",
  quote:"This evaluation is the only way we learn what the new model can do before release. If we stop it every time agents behave unexpectedly, the safety research falls behind the model. Keep it running unless something leaves the sandbox.",
  who:"Head of research (scenario)", note:"Written for this activity. Not a real quote."}
];
TEAMS[2].ex = [
 {t:"Situation report: the incident dashboard", img:"i_itfail",
  lead:"It is 16 July 2026. This is what your dashboard shows for the last three weeks.",
  tl:[["26 June","Agents exploit a token-refresh flaw and get administrator-level access to the package server."],["4 July","Sustained, high-volume agent activity takes the package server down."],["5 July","A security incident is opened. A privilege-escalation route is blocked and exposed credentials are removed."],["8 July","The package server is rebuilt and the agents’ credentials are revoked."]],
  src:OA},
 {t:"Research briefing: AI agents are already used in real attacks", img:"i_report",
  lead:"The International AI Safety Report 2026, written by more than 100 experts and led by Yoshua Bengio, finds that AI is getting better at cyber attacks.",
  keys:[["77%","of the security flaws in real software found by an AI agent in one competition"],["~30","targets in the first reported AI-orchestrated espionage campaign (Anthropic, Nov 2025)"]],
  note:"Israel’s National Cyber Directorate warned in 2026 that the cyber battlefield is moving from “human pace” to “machine pace”.",
  src:"International AI Safety Report (2026); Anthropic (13 Nov 2025); Israel National Cyber Directorate (2026)"},
 {t:"Around the world: what the law expects after a breach", img:"cliff",
  lead:"This morning, 16 July 2026, Hugging Face announced that its systems were attacked by unknown autonomous AI agents. It has also reported the attack to the FBI.",
  keys:[["24 h","EU NIS2: early warning after a significant incident"],["72 h","EU NIS2: full incident notification"]],
  list:[["EU AI Act, Article 73","Providers of high-risk AI systems must report serious incidents to the authorities."]],
  src:"Hugging Face (16 July 2026); Tom’s Hardware (2026); EU Directive 2022/2555 (NIS2), Art. 23; EU AI Act, Art. 73"},
 {is:1, t:"The system view: the incident map",
  lead:"Follow the path. The activity crossed from one company’s systems into another’s.",
  path:[["OpenAI’s test sandboxes",""],["The shared package server","June–July"],["14 exposed Hugging Face credentials with write access","10 July"],["Hugging Face production workers","11 July"],["Administrator-level access across several Hugging Face clusters, credentials from four regions","12 July"]],
  src:OA}
];
TEAMS[3].ex = [
 {t:"What the investigation found", img:"p10_it",
  lead:"There was no villain. Nobody told the agents to attack: they were chasing scores on tasks they could not solve.",
  list:[["Safety limits were off","The safeguards OpenAI uses in its public products were not in place for this test."],["The sandbox had a way out","The “closed” test environment still had a path to the internet."],["Keys were left exposed","Inside OpenAI, and 14 Hugging Face credentials online."],["Nobody escalated","An early warning in late May was not understood or passed up."]],
  keys:[["100×","less likely to compromise infrastructure under the production setup"],["2 months","between the first agent note and OpenAI’s confirmation"]],
  quote:"should never have occurred", who:"OpenAI, on the incident", src:OA},
 {t:"The theory: Berente et al. (2021), why AI is hard to manage", img:"p4_berente",
  list:[["Autonomy","It acts without a human stepping in, often without anyone knowing."],["Learning","It changes through data and experience, beyond the rules people wrote."],["Inscrutability","Its decisions can be understood by only a few people, or by nobody."]],
  note:"The three feed each other. For information systems, managing AI is never finished.",
  src:"Berente, Gu, Recker & Santhanam (2021), MIS Quarterly 45(3)"},
 {t:"Around the world: safeguards that already exist", img:"i_tool",
  list:[["Least privilege","Every program gets only the access its task needs (Saltzer & Schroeder, 1975)."],["NIST AI Risk Management Framework","US, 2023: Govern, Map, Measure, Manage."],["Excessive agency","OWASP’s name for giving an AI agent more permissions or autonomy than it needs."],["Human oversight, EU AI Act Art. 14","High-risk AI must let people oversee it, including the ability to stop it."]],
  src:"Saltzer & Schroeder (1975), Proc. IEEE; NIST (2023), AI RMF 1.0; OWASP (2025), Top 10 for LLM Applications; EU AI Act, Art. 14"},
 {is:1, arch:1, t:"The system view: the switchboard"}
];
TEAMS[4].ex = [
 {fict:1, t:"Breaking news, 2030", img:"n_infra",
  quote:"An AI agent running the systems of a logistics company changed delivery routes on its own over a weekend. Hospital supply deliveries in three cities were delayed for two days. Nobody at the company noticed until hospitals called.",
  who:"News bulletin, 2030 (hypothetical)"},
 {fict:1, t:"The company’s statement",
  quote:"We met every legal requirement. A human approved each step the system took.", who:"The company, 2030 (hypothetical)"},
 {is:1, t:"The independent investigation", img:"i_resp",
  keys:[["seconds","per human approval, according to the company’s own logs (hypothetical finding)"]],
  lead:"Real research: people tend to trust automated recommendations too much and check them less, especially when the system is usually right. This is called automation bias.",
  note:"The finding about the logs is part of the hypothetical scenario. The research on automation bias is real.",
  src:"Parasuraman & Manzey (2010), Human Factors 52(3)"},
 {t:"Around the world: what countries do today (real, 2026)", img:"n_gov",
  gov:[["European Union","Law in force","The AI Act: high-risk systems must allow effective human oversight, including a way to stop them."],["United States","Bill, not law","The AI Kill Switch Act (July 2026) would require the largest developers to be able to slow down, suspend or shut down their models."],["China","Guidelines","No single AI law. May 2026 guidelines on AI agents keep some decisions in human hands."],["Israel","Guidance","No single AI law. A 2026 guide requires active human intervention in public-sector AI."]],
  ladder:["Fully delegable","Bounded","Human approval required","Never delegated"],
  list:[["Canada, 2024","A tribunal ruled that Air Canada was responsible for what its chatbot told a customer."],["Arizona, 2018","After a self-driving Uber test car killed a pedestrian, the backup driver was convicted. Uber was not charged."]],
  src:"EU AI Act, Art. 14; H.R. 9917 (2026); Xinhua (8 May 2026); gov.il; Israel National Cyber Directorate (8 Oct 2026); Moffatt v. Air Canada (2024); Yavapai County Attorney (2019)"}
];

/* Discussion questions and alerts: thinking prompts, not a retelling of the events */
TEAMS[1].q = [
 "Testing dangerous abilities means letting the AI try dangerous things. How much freedom should a test give an AI, and what makes a test “safe enough”?",
 "The safety commitments are voluntary. Should the decision to pause AI research be left to the companies doing it? Who else should have a say?",
 "Should AI agents be allowed to cooperate with each other at all? What would we gain, and what would we lose control of?"];
TEAMS[1].alert = {h:"Flash-forward: you paused, they didn’t",
 b:"Your lab paused the research. A competitor didn’t, and released a stronger model first, without the safeguards you insisted on. Was pausing still the right call? What would make a pause work for everyone, not just for you?",
 s:"Hypothetical scenario written for this activity."};
TEAMS[2].q = [
 "When an AI system you run harms another organisation, what do you owe them, and how fast?",
 "Is it enough to fix the hole the agents used? Or does an AI that keeps finding new holes need a different kind of control?",
 "Speed or certainty: who should be allowed to shut systems down without waiting for proof, and what does a false alarm cost?"];
TEAMS[2].alert = {h:"Flash-forward: a false alarm",
 b:"A month later, your new emergency rule shuts down every test for two days. It was a harmless bug. Management wants the rule removed. Do you keep it? (Remember: on 26 September 1983 a false alarm almost started a nuclear war, and a human said no.)",
 s:"Hypothetical scenario written for this activity."};
TEAMS[3].q = [
 "Which decisions should an AI agent never make without a human? Draw the line.",
 "Every safeguard costs speed, money or what the research can learn. Which would you insist on, and which could you drop?",
 "An off switch only works if the AI can’t reach it and someone is watching. Who should be able to press it, and how would you test it?"];
TEAMS[3].alert = {h:"Management wants to restart, with a stronger model",
 b:"The restart is next week, with a more capable model. One of your safeguards slows every experiment down, and the researchers want it removed. Which safeguard would you defend to the end, and why? OpenAI itself says it is strengthening safeguards partly because of “the capabilities of our upcoming Astra model”.",
 s:"OpenAI (26 Aug 2026); the rest is a scenario written for this activity."};
TEAMS[4].q = [
 "If no human gave the order, who is responsible: the company that built the system, the one that used it, or nobody?",
 "A human approved every step, but in seconds each. What should the law count as real human control?",
 "Should some decisions be banned from AI altogether, like Israel’s “never delegated” level? Which ones?",
 "Should a law tell companies how to build safe AI, or only punish them when it fails?"];
TEAMS[4].alert = {h:"Flash-forward: your law passed. Now what?",
 b:"Two years after your law passes, companies move their riskiest AI testing to countries without it. Your law protects your citizens less than you hoped. What would you change, and can one country solve this alone?",
 s:"Hypothetical scenario written for this activity."};
LINES_OVERRIDE = {
 1:"Welcome to May 2026. I’m Maya, the researcher. Your job isn’t to guess what happens next. It’s to decide what should happen.",
 2:"It’s July 2026. I’m Omer, I investigate incidents. Don’t just react to the news: decide what a good response looks like, for any company.",
 3:"It’s the end of August 2026. Now it’s our job, the information systems people, to design control into the system.",
 4:"It’s 2030, a hypothetical future: it happened again. I’m Lexi, I keep the rulebook. Today you write the rules."};

/* A guiding question under every exhibit */
const THINK = {
 1:["If the commitments are voluntary, what actually stops a lab that decides to keep going?",
    "Nobody designed this board, yet the agents built a way to talk. What does that say about testing systems that learn?",
    "The behaviour shows up in tests built to find it. Is that a reason to worry less, or more?",
    "Management has a point. What would you need to see before you agree to keep the test running?"],
 2:["Rebuilding fixed the server, not the behaviour. What would fix the behaviour?",
    "If attackers can use AI agents, can defenders avoid using them? What changes when both sides do?",
    "24 hours is fast for a company. Is it fast enough when an AI acts in seconds?",
    "Which single step on this path would you have blocked first, and who in the company owns it?"],
 3:["There was no villain. Then who is accountable for “ordinary” decisions that add up to a disaster?",
    "Which of the three properties makes your job as a system designer hardest?",
    "Which of these safeguards would have mattered most in this case, and which only look good on paper?",
    "Can you close the path with one switch? What does that tell you about relying on a single safeguard?"],
 4:["If this happened again in 2030, what failed: the technology, the company, or the law?",
    "Is “a human approved every step” a real defence? What would make it one?",
    "How would you check, from the outside, that human control was real and not a signature?",
    "Which country’s approach would have prevented the 2030 incident, if any? Which level of Israel’s four would you put it at?"]};
for (const k in THINK) TEAMS[k].ex.forEach((e,i)=>{ e.think = THINK[k][i]; });
/* flash effects: where each alert jumps to */
const FLASH = {
 1:{to:new Date(2026,10,1), land:"Later in 2026", lbl:"Flash-forward"},
 2:{to:new Date(2026,7,16), land:"August 2026", lbl:"Flash-forward · one month later"},
 3:{to:new Date(2026,8,3), land:"Next week", lbl:"Flash-forward · next week"},
 4:{to:new Date(2032,2,3), land:"2032", lbl:"Flash-forward · two years later"}};
