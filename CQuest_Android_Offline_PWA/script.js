/* ===================================================================
   C QUEST — learn C by playing.
   Home (unit path) -> Lesson cards -> Challenges (5 question types)
   -> Result. XP, hearts, stars, streak and progress save locally.
   =================================================================== */
'use strict';
const $ = s => document.querySelector(s);
const KEY = 'cquest.v1';
const fresh = () => ({ xp: 0, units: {}, topics: {}, streak: 0, last: '', sound: true, exam: false, lab: {}, labCode: {} });
let S = (() => { try { return Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return fresh(); } })();
S.topics = S.topics || {};
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

/* ---------- Icons ---------- */
const ICON = {
  check: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 2l3 6.9 7.5.7-5.7 5 1.7 7.4L12 18l-6.5 4 1.7-7.4-5.7-5 7.5-.7z"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z"/></svg>',
  flame: '<svg viewBox="0 0 24 24" fill="#f2b01e"><path d="M12 2s5 4.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5 1-8.5z"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" fill="#f2b01e"><path d="M13 2L4 14h6l-1 8 9-12h-6z"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M9 7h6"/></svg>',
  code: '<svg viewBox="0 0 24 24"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/></svg>',
  dumbbell: '<svg viewBox="0 0 24 24"><path d="M6 8v8M3 10v4M18 8v8M21 10v4M6 12h12"/></svg>',
  sound: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/></svg>',
  mute: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM17 9l4 6M21 9l-4 6"/></svg>',
};
const stars = n => `<div class="stars">${[1, 2, 3].map(i => ICON.star.replace('<svg', `<svg class="${i <= n ? 'on' : ''}"`)).join('')}</div>`;

/* ---------- Sound ---------- */
let ac = null;
function tone(f, d = .12, type = 'triangle', vol = .12, delay = 0) {
  if (!S.sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + .02);
  } catch (e) {}
}
const SFX = {
  tap: () => tone(500, .05), good: () => { tone(660, .1); tone(880, .18, 'triangle', .12, .09); },
  bad: () => { tone(200, .22, 'sawtooth', .08); tone(150, .25, 'sawtooth', .08, .1); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .3, 'triangle', .13, i * .12)),
};

/* ---------- Progress helpers ---------- */
const RANKS = [['Novice', 0], ['Apprentice', 100], ['Coder', 220], ['Engineer', 380], ['C Pro', 520]];
function rankInfo() {
  let i = 0; RANKS.forEach((r, k) => { if (S.xp >= r[1]) i = k; });
  const next = RANKS[i + 1];
  return { name: RANKS[i][0], next, pct: next ? (S.xp - RANKS[i][1]) / (next[1] - RANKS[i][1]) * 100 : 100 };
}
const isDone = i => !!S.units[UNITS[i].id];
const isOpen = i => i === 0 || isDone(i - 1);
const allDone = () => UNITS.every((_, i) => isDone(i));
const today = () => new Date().toISOString().slice(0, 10);
function touchStreak() {
  const t = today(); if (S.last === t) return;
  const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  S.streak = S.last === y ? S.streak + 1 : 1; S.last = t;
}
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const norm = s => String(s).replace(/\s+/g, '');

/* ---------- Syntax highlighting (tiny C tokenizer) ---------- */
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const TOK = /(\/\/.*$)|("(?:\\.|[^"\\])*")|('(?:\\.|[^'\\])*')|(#\w+)|\b(\d+(?:\.\d+)?f?)\b|\b(int|char|float|double|long|short|unsigned|void|FILE|size_t)\b|\b(if|else|for|while|do|switch|case|default|break|continue|return|struct|sizeof|const|static|typedef|NULL|define)\b/g;
function hl(line) {
  return esc(line).replace(TOK, (m, cm, st, ch, pp, nu, ty, kw) =>
    `<span class="${cm ? 'c' : st || ch ? 's' : pp ? 'pp' : nu ? 'n' : ty ? 'ty' : 'k'}">${m}</span>`);
}
/* Code panel. opts.bugs: lines become tappable. opts.blank: ___ becomes an input. */
function codeBlock(src, opts = {}) {
  const lines = src.split('\n');
  const html = lines.map((l, i) => {
    let h = hl(l) || ' ';
    if (opts.blank) h = h.replace('___', '<input class="cin" id="blank" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Your answer">');
    return `<span class="ln" data-i="${i}">${opts.bugs ? `<span class="no">${i + 1}</span>` : ''}${h}</span>`;
  }).join('');
  return `<div class="code ${opts.bugs ? 'bugs' : ''}" role="${opts.bugs ? 'listbox' : 'img'}" aria-label="C code">${html}</div>`;
}

/* ---------- Rendering helpers ---------- */
const app = $('#app');
function view(html) { app.innerHTML = html; window.scrollTo(0, 0); $('#sheet').className = 'sheet'; $('#sheet').innerHTML = ''; }
function openModal(html) { $('#mbody').innerHTML = html; $('#modal').classList.add('on'); }
function closeModal() { $('#modal').classList.remove('on'); }
$('#mx').onclick = closeModal; $('#modal').onclick = e => { if (e.target.id === 'modal') closeModal(); };

/* ===================== HOME / FULL COURSE ===================== */
let courseView = 'full';
const topicKey = (phase, topic) => `p${phase}-t${topic}`;
const phaseDoneCount = i => TOPIC_PHASES[i].topics.filter((_, j) => S.topics[topicKey(i,j)]).length;
const totalTopicsDone = () => TOPIC_PHASES.reduce((n, p, i) => n + phaseDoneCount(i), 0);
const phaseUnlocked = i => i === 0 || phaseDoneCount(i - 1) === TOPIC_PHASES[i - 1].topics.length;
function phaseQuestions(i) {
  const groups = [
    UNITS[0].qs,
    [...UNITS[1].qs, ...UNITS[2].qs],
    [...UNITS[3].qs, ...UNITS[4].qs],
    [...UNITS[4].qs, ...UNITS[2].qs],
    UNITS[5].qs,
    UNITS[6].qs,
    UNITS[7].qs,
    UNITS[8].qs,
    UNITS[9].qs,
    UNITS.flatMap(u => u.qs)
  ];
  return shuffle(groups[i]).slice(0, i === 9 ? 10 : 5);
}
function home() {
  run = null;
  const r = rankInfo(), doneCount = UNITS.filter((_, i) => isDone(i)).length;
  const totalDone = totalTopicsDone();
  const phases = TOPIC_PHASES.map((p, i) => {
    const count = phaseDoneCount(i), total = p.topics.length, open = phaseUnlocked(i);
    const cls = count === total ? 'done' : open ? (totalDone === 0 || TOPIC_PHASES.slice(0,i).every((_,k)=>phaseDoneCount(k)===TOPIC_PHASES[k].topics.length) ? 'cur' : '') : 'lock';
    return `<section class="course-phase ${cls}">
      <button class="phase-head" data-phase="${i}" ${open ? '' : 'disabled'}>
        <span class="phase-number">${i+1}</span><span class="phase-info"><b>${p.title}</b><small>${p.level} · ${count}/${total} topics</small><span class="phase-track"><i style="width:${count/total*100}%"></i></span></span>
        <span class="phase-open">${count===total?'Review':open?'Start':'Locked'}</span>
      </button>
    </section>`;
  }).join('');
  view(`<header class="hero"><div class="wrap">
      <div class="brandrow"><div class="logo"><b>C</b>Quest</div><div class="chips"><span class="chip" title="Day streak">${ICON.flame}${S.streak}</span><span class="chip" title="XP">${ICON.bolt}${S.xp}</span></div></div>
      <div class="rank"><h2>${r.name}</h2><span>${r.next ? (r.next[1]-S.xp)+' XP to '+r.next[0] : 'Top rank reached'}</span></div>
      <div class="xpbar"><i style="width:${r.pct}%"></i></div></div></header>
    <main class="wrap">
      <div class="tools">
        <button class="tbtn" id="bPractice" ${doneCount ? '' : 'disabled'}>${ICON.dumbbell}Practice</button>
        <button class="tbtn" id="bNotes">${ICON.book}Cheat sheet</button>
        <button class="tbtn lab" id="bLab">${ICON.code}Code Lab</button>
        <button class="tbtn" id="bSound" aria-label="Toggle sound">${S.sound ? ICON.sound : ICON.mute}${S.sound?'On':'Off'}</button></div>
      <div class="course-switch"><button id="quickView" class="${courseView==='quick'?'active':''}">Quick Start</button><button id="fullView" class="${courseView==='full'?'active':''}">Full Course <small>${totalDone}/233</small></button></div>
      ${courseView==='full' ? `<div class="course-summary"><b>${totalDone} of 233 topics</b><span>${Math.round(totalDone/233*100)}%</span></div><div class="course-total"><i style="width:${totalDone/233*100}%"></i></div><div class="path full-path">${phases}</div>` : `<div class="quick-start"><span class="tag">START HERE</span><h3>Quick Start · C Programming Fundamentals</h3><p>Begin with the original guided lessons and challenges.</p><button class="go" id="quickStart">Start</button></div><div class="path">${UNITS.map((u,i)=>{const d=S.units[u.id],open=isOpen(i);return `<div class="unit ${d?'done':open?'':'lock'}"><div class="dot">${d?ICON.check:i+1}</div><div class="ucard"><div class="utext"><h3>${u.title}</h3><p>${u.sub}</p>${stars(d?d.stars:0)}</div><button class="go" data-u="${i}" ${open?'':'disabled'}>${d?'Replay':open?'Start':'Locked'}</button></div></div>`}).join('')}</div>`}
      <div class="unit ${S.exam?'done':(UNITS.every((_,i)=>isDone(i))?'cur':'lock')}"><div class="dot">${ICON.star}</div><div class="ucard"><div class="glyph">C Pro</div><div class="utext"><h3>The Pro Exam</h3><p>Complete the Quick Start units to unlock the original exam.</p></div><button class="go" id="bExam" ${UNITS.every((_,i)=>isDone(i))?'':'disabled'}>${S.exam?'Retake':'Locked'}</button></div></div>
    </main>`);
  $('#quickView').onclick=()=>{courseView='quick';home();};
  $('#fullView').onclick=()=>{courseView='full';home();};
  $('#bPractice').onclick=practice; $('#bNotes').onclick=notes; $('#bLab').onclick=()=>{SFX.tap();lab();}; $('#bExam').onclick=exam;
  $('#bSound').onclick=()=>{S.sound=!S.sound;persist();SFX.tap();home();};
  if($('#quickStart')) $('#quickStart').onclick=()=>lesson(0,0);
  document.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>{SFX.tap();lesson(+b.dataset.u,0);});
  document.querySelectorAll('[data-phase]').forEach(b=>b.onclick=()=>openPhase(+b.dataset.phase));
}
function openPhase(i) {
  const p=TOPIC_PHASES[i], count=phaseDoneCount(i);
  const rows=p.topics.map((name,j)=>{const done=!!S.topics[topicKey(i,j)];return `<button class="topic-row ${done?'completed':''}" data-topic="${j}"><span class="topic-check">${done?ICON.check:(j+1)}</span><span>${name}</span><small>${done?'Completed':'Learn'}</small></button>`;}).join('');
  view(`<div class="shell"><div class="wrap"><div class="bar"><button class="xbtn" id="x">×</button><div><b>Phase ${i+1} · ${p.title}</b><small class="phase-subtitle">${count} of ${p.topics.length} topics completed</small></div></div><div class="course-total"><i style="width:${count/p.topics.length*100}%"></i></div><div class="topic-list">${rows}</div>${count===p.topics.length?'<button class="go phase-test" id="phaseTest">Take Phase Test</button>':''}</div></div>`);
  $('#x').onclick=home;
  document.querySelectorAll('[data-topic]').forEach(b=>b.onclick=()=>openTopic(i,+b.dataset.topic));
  if($('#phaseTest')) $('#phaseTest').onclick=()=>begin({kind:'unit',unit:i,title:p.title,qs:phaseQuestions(i),hearts:3});
}
function topicExample(title, phase) {
  const t=title.toLowerCase();
  if(t.includes('printf')) return '#include <stdio.h>\nint main(void) {\n    printf("Hello, C!\\n");\n    return 0;\n}';
  if(t.includes('scanf')) return '#include <stdio.h>\nint main(void) {\n    int age;\n    scanf("%d", &age);\n    printf("%d", age);\n    return 0;\n}';
  if(t.includes('for loop') || t==='loops' || t.includes('loop')) return 'for (int i = 1; i <= 5; i++) {\n    printf("%d\\n", i);\n}';
  if(t.includes('if') || t.includes('decision')) return 'if (score >= 50) {\n    printf("Pass");\n} else {\n    printf("Try again");\n}';
  if(t.includes('array') || t.includes('matrix')) return 'int marks[3] = {80, 90, 75};\nfor (int i = 0; i < 3; i++) {\n    printf("%d ", marks[i]);\n}';
  if(t.includes('string') || t.includes('strlen') || t.includes('strcpy') || t.includes('strcat') || t.includes('strcmp')) return '#include <string.h>\nchar name[] = "CQuest";\nprintf("%zu", strlen(name));';
  if(t.includes('pointer') || t.includes('malloc') || t.includes('calloc') || t.includes('realloc') || t.includes('free')) return 'int value = 10;\nint *ptr = &value;\nprintf("%d", *ptr);';
  if(t.includes('function') || t.includes('recursion')) return 'int add(int a, int b) {\n    return a + b;\n}\nprintf("%d", add(4, 5));';
  if(t.includes('struct') || t.includes('union') || t.includes('typedef')) return 'struct Student {\n    int id;\n    char grade;\n};\nstruct Student s = {101, \'A\'};';
  if(t.includes('file') || t.includes('fopen') || t.includes('fclose') || t.includes('fprintf') || t.includes('fscanf')) return 'FILE *fp = fopen("data.txt", "w");\nif (fp != NULL) {\n    fprintf(fp, "Hello");\n    fclose(fp);\n}';
  if(t.includes('linked list') || t.includes('node')) return 'struct Node {\n    int data;\n    struct Node *next;\n};';
  if(t.includes('stack')) return 'int stack[100];\nint top = -1;\nstack[++top] = 25;';
  if(t.includes('queue')) return 'int queue[100];\nint front = 0, rear = -1;\nqueue[++rear] = 25;';
  if(t.includes('binary search')) return 'int low = 0, high = n - 1;\nwhile (low <= high) {\n    int mid = low + (high-low)/2;\n    /* compare key with a[mid] */\n}';
  if(t.includes('sort')) return 'for (int i = 0; i < n - 1; i++) {\n    for (int j = 0; j < n - i - 1; j++) {\n        if (a[j] > a[j+1]) {\n            int temp=a[j]; a[j]=a[j+1]; a[j+1]=temp;\n        }\n    }\n}';
  if(t.includes('switch')) return 'switch (choice) {\n    case 1: printf("One"); break;\n    case 2: printf("Two"); break;\n    default: printf("Invalid");\n}';
  return `/* ${title} */\n#include <stdio.h>\n\nint main(void) {\n    // Practise the ${title.toLowerCase()} concept here.\n    printf("C programming\\n");\n    return 0;\n}`;
}
function openTopic(i,j) {
  const p=TOPIC_PHASES[i], title=p.topics[j], key=topicKey(i,j), done=!!S.topics[key];
  const previous=j>0?p.topics[j-1]:null, next=j<p.topics.length-1?p.topics[j+1]:null;
  const explanation=`In this topic, you will learn the purpose of ${title}, the rules you need to follow, and how it fits into ${p.title}. Read the example, trace it line by line, then try changing the values and predicting the result before running it.`;
  view(`<div class="shell"><div class="wrap"><div class="bar"><button class="xbtn" id="x">×</button><div class="prog"><i style="width:${(j+1)/p.topics.length*100}%"></i></div></div><div class="main"><span class="tag">Phase ${i+1} · Topic ${j+1} of ${p.topics.length}</span><h1 class="q">${title}</h1><div class="lcard"><h2>What you will learn</h2><p>${explanation}</p><h2>Example</h2>${codeBlock(topicExample(title,i))}<p><b>Practice:</b> Explain what each line does. Modify the example and check how the output changes.</p></div></div><div class="foot"><div class="in"><button class="ghost" id="phaseBack">Topics</button><button class="go" id="completeTopic">${done?'Completed ✓':'Mark complete'}</button></div></div></div></div>`);
  $('#x').onclick=()=>openPhase(i); $('#phaseBack').onclick=()=>openPhase(i);
  $('#completeTopic').onclick=()=>{if(!S.topics[key]){S.topics[key]=true;S.xp+=5;touchStreak();persist();} if(next)openTopic(i,j+1); else openPhase(i);};
}

/* ===================== LESSON ===================== */
function cardHTML(c) { return `<div class="lcard"><h2>${c.h}</h2><p>${c.p}</p>${c.code ? codeBlock(c.code) : ''}</div>`; }
function lesson(i, step) {
  const u = UNITS[i], c = u.cards[step], last = step === u.cards.length - 1;
  view(`<div class="shell"><div class="wrap">
    <div class="bar"><button class="xbtn" id="x" aria-label="Back to home">×</button><div class="prog"><i style="width:${(step + 1) / (u.cards.length + 1) * 100}%"></i></div></div>
    <div class="main"><span class="tag">Unit ${i + 1} · ${u.title}</span>${cardHTML(c)}
      <div class="dots">${u.cards.map((_, k) => `<i class="${k === step ? 'on' : ''}"></i>`).join('')}</div></div></div>
    <div class="foot"><div class="in">${step ? '<button class="ghost" id="back">Back</button>' : ''}<button class="go" id="next">${last ? 'Start challenges' : 'Next'}</button></div></div></div>`);
  $('#x').onclick = home;
  if (step) $('#back').onclick = () => lesson(i, step - 1);
  $('#next').onclick = () => { SFX.tap(); last ? begin({ kind: 'unit', unit: i, title: u.title, qs: u.qs, hearts: 3 }) : lesson(i, step + 1); };
}
function notes() {
  const open = UNITS.map((u, i) => isOpen(i) ? `<h2 style="margin:18px 0 10px;font-size:20px">Unit ${i + 1}: ${u.title}</h2>${u.cards.map(cardHTML).join('')}` : '').join('');
  view(`<div class="shell notes"><div class="wrap"><div class="bar"><button class="xbtn" id="x" aria-label="Back">×</button><h1 style="font-size:22px;font-weight:800">Cheat sheet</h1></div>
    <div class="main">${open}</div></div></div>`);
  $('#x').onclick = home;
}

/* ===================== CHALLENGE ENGINE ===================== */
let run = null;
function begin(o) {
  run = { ...o, queue: o.qs.map(q => ({ q, first: true })), hearts: o.hearts, max: o.hearts, total: o.qs.length, done: 0, xp: 0, miss: 0 };
  nextQ();
}
const TYPE = { mc: 'Multiple choice', out: 'Predict the output', fill: 'Fill in the blank', order: 'Arrange the code', bug: 'Find the bug' };

function nextQ() {
  if (!run.queue.length) return finish(true);
  const item = run.queue[0], q = item.q; let ans = null, checked = false;
  const pieces = renderers[q.t](q, v => { ans = v; $('#check').disabled = !hasAns(q, ans); });
  view(`<div class="shell"><div class="wrap">
    <div class="bar"><button class="xbtn" id="x" aria-label="Quit">×</button><div class="prog"><i style="width:${run.done / run.total * 100}%"></i></div>
      <div class="hearts">${ICON.heart}${run.hearts}</div></div>
    <div class="main" id="qmain"><span class="tag">${TYPE[q.t]}${item.first ? '' : ' · second try'}</span>
      <h1 class="q">${q.q}</h1>${pieces.html}</div></div>
    <div class="foot" id="foot"><div class="in">${run.kind === 'unit' ? '<button class="ghost" id="review">Review</button>' : ''}<button class="go" id="check" disabled>Check</button></div></div></div>`);
  pieces.init();
  $('#x').onclick = () => openModal(`<h2>Leave this challenge?</h2><p>Your progress in this round will be lost.</p><div class="btnrow"><button class="go alt" id="stay">Keep going</button><button class="go" id="leave">Leave</button></div>`) || ($('#stay').onclick = closeModal, $('#leave').onclick = () => { closeModal(); home(); });
  if (run.kind === 'unit') $('#review').onclick = () => openModal(`<h2>Review: ${UNITS[run.unit].title}</h2>${UNITS[run.unit].cards.map(cardHTML).join('')}`);
  $('#check').onclick = () => {
    if (checked || !hasAns(q, ans)) return; checked = true;
    const ok = isCorrect(q, ans); pieces.reveal(ans, ok);
    if (ok) { run.done++; run.xp += item.first ? 10 : 5; SFX.good(); } else { run.hearts--; run.miss++; run.queue.push({ q, first: false }); SFX.bad(); document.querySelector('.main').classList.add('shake'); }
    run.queue.shift();
    $('.hearts').innerHTML = ICON.heart + run.hearts; $('.prog i').style.width = run.done / run.total * 100 + '%';
    $('#foot').style.display = 'none';
    const sh = $('#sheet'); sh.className = 'sheet on ' + (ok ? 'ok' : 'bad');
    const cheer = ['Nice!', 'Exactly!', 'You got it!', 'Sharp!', 'Correct!'][Math.floor(Math.random() * 5)];
    sh.innerHTML = `<div class="in"><h3>${ok ? cheer : 'Not quite'}</h3>
      ${ok ? '' : `<p><b>Answer:</b> ${answerText(q)}</p>`}<p>${q.why}</p>
      <button class="go" id="cont">${run.hearts <= 0 && !ok ? 'See results' : 'Continue'}</button></div>`;
    $('#cont').focus();
    $('#cont').onclick = () => { SFX.tap(); run.hearts <= 0 ? finish(false) : nextQ(); };
  };
}
const hasAns = (q, a) => q.t === 'order' ? a && a.length === q.lines.length : q.t === 'out' || q.t === 'fill' ? !!(a && norm(a)) : a !== null && a !== undefined;
function isCorrect(q, a) {
  if (q.t === 'mc' || q.t === 'bug') return a === q.a;
  if (q.t === 'order') return a.every((v, i) => q.lines[v] === q.lines[i]);
  return [q.a].concat(q.alt || []).some(x => norm(x) === norm(a));
}
function answerText(q) {
  if (q.t === 'mc') return q.o[q.a];
  if (q.t === 'bug') return 'line ' + (q.a + 1);
  if (q.t === 'order') return '<code>' + q.lines.map(esc).join('<br>') + '</code>';
  return '<code>' + esc(q.a) + '</code>';
}

/* One renderer per question type: returns {html, init(), reveal()}. */
const renderers = {
  mc(q, set) {
    const order = shuffle(q.o.map((_, i) => i));
    return {
      html: `<div class="opts">${order.map((oi, k) => `<button class="opt" data-o="${oi}"><kbd>${k + 1}</kbd><span>${q.o[oi]}</span></button>`).join('')}</div>`,
      init() {
        const bs = [...document.querySelectorAll('.opt')];
        bs.forEach(b => b.onclick = () => { if (b.disabled) return; SFX.tap(); bs.forEach(x => x.classList.remove('sel')); b.classList.add('sel'); set(+b.dataset.o); });
        window.__mcKeys = n => bs[n] && bs[n].click();
      },
      reveal(a, ok) { document.querySelectorAll('.opt').forEach(b => { b.disabled = true; if (+b.dataset.o === q.a) b.classList.add('right'); else if (+b.dataset.o === a) b.classList.add('wrong'); }); }
    };
  },
  out(q, set) {
    return { html: codeBlock(q.code) + `<div class="answer"><span>Output:</span><input id="ans" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Output"></div>`,
      init() { const i = $('#ans'); i.oninput = () => set(i.value); i.focus({ preventScroll: true }); },
      reveal(a, ok) { $('#ans').disabled = true; $('.answer').style.borderColor = ok ? 'var(--green)' : 'var(--red)'; } };
  },
  fill(q, set) {
    return { html: codeBlock(q.code, { blank: true }),
      init() { const i = $('#blank'); i.oninput = () => set(i.value); i.focus({ preventScroll: true }); },
      reveal(a, ok) { const i = $('#blank'); i.disabled = true; i.classList.add(ok ? 'ok' : 'no'); } };
  },
  bug(q, set) {
    return { html: codeBlock(q.code, { bugs: true }),
      init() {
        const ls = [...document.querySelectorAll('.code .ln')];
        ls.forEach(l => l.onclick = () => { if (l.dataset.locked) return; SFX.tap(); ls.forEach(x => x.classList.remove('sel')); l.classList.add('sel'); set(+l.dataset.i); });
      },
      reveal(a, ok) { const ls = [...document.querySelectorAll('.code .ln')]; ls.forEach(l => l.dataset.locked = 1); ls[q.a].classList.remove('sel'); ls[q.a].classList.add('good'); if (!ok) ls[a].classList.add('sel'); } };
  },
  order(q, set) {
    const idx = shuffle(q.lines.map((_, i) => i)); let pick = [];
    const draw = () => {
      $('#slots').innerHTML = pick.length ? pick.map((v, k) => `<button class="lc" data-k="${k}">${esc(q.lines[v])}</button>`).join('') : '<div class="ph">Tap lines below to build the code here…</div>';
      $('#pool').innerHTML = idx.map(v => `<button class="lc ${pick.includes(v) ? 'used' : ''}" data-v="${v}">${esc(q.lines[v])}</button>`).join('');
      set(pick.slice());
    };
    return { html: '<div class="slots" id="slots"></div><div class="pool" id="pool"></div>',
      init() {
        draw();
        $('#pool').onclick = e => { const b = e.target.closest('[data-v]'); if (!b || run.locked) return; SFX.tap(); pick.push(+b.dataset.v); draw(); };
        $('#slots').onclick = e => { const b = e.target.closest('[data-k]'); if (!b || run.locked) return; SFX.tap(); pick.splice(+b.dataset.k, 1); draw(); };
      },
      reveal(a, ok) { run.locked = true; setTimeout(() => run.locked = false, 0); $('#slots').style.outline = '3px solid ' + (ok ? 'var(--green)' : 'var(--red)'); $('#pool').onclick = $('#slots').onclick = null; } };
  },
};

/* ===================== FINISH ===================== */
function finish(won) {
  const accuracy = Math.round(run.total / (run.total + run.miss) * 100);
  if (!won) {
    view(`<div class="shell"><div class="wrap center"><div style="width:90px;margin:20px auto;color:var(--red)">${ICON.heart.replace('<svg', '<svg fill="#d64545" opacity=".35"')}</div>
      <h1>Out of hearts</h1><p>Mistakes are how you learn C. Review the lesson and try again: you've got this.</p>
      <div class="btnrow">${run.kind === 'unit' ? '<button class="go alt" id="rv">Review lesson</button>' : ''}<button class="go" id="again">Try again</button></div>
      <p style="margin-top:14px"><button class="tbtn" style="max-width:200px;margin:auto" id="hm">Home</button></p></div></div>`);
    const r = run; SFX.bad();
    $('#again').onclick = () => begin({ kind: r.kind, unit: r.unit, title: r.title, qs: r.qs, hearts: r.max });
    $('#hm').onclick = home; if ($('#rv')) $('#rv').onclick = () => lesson(r.unit, 0);
    return;
  }
  SFX.win(); touchStreak();
  const st = Math.max(1, Math.min(3, run.hearts)); let gain = run.xp, first = false, title = 'Lesson complete!', extra = '';
  if (run.kind === 'unit') {
    const id = UNITS[run.unit].id, prev = S.units[id]; first = !prev;
    if (!first) gain = Math.floor(gain / 2); if (st === 3) gain += 20;
    S.units[id] = { stars: Math.max(st, prev ? prev.stars : 0) };
  } else if (run.kind === 'exam') { S.exam = true; title = 'Exam passed!'; gain += 50; first = true; }
  else { title = 'Practice done!'; }
  S.xp += gain; persist();
  const n = UNITS.findIndex((_, i) => isOpen(i) && !isDone(i));
  const cert = run.kind === 'exam' ? `<div class="cert"><b>$ ./certificate</b><br>This certifies that you are<br><b style="font-size:24px">★ a C Pro ★</b><br>variables · control flow · pointers · memory · bits<br>XP: <b>${S.xp}</b></div>` : '';
  view(`<div class="shell"><div class="wrap center">
    <div class="bigstars">${[1, 2, 3].map(i => ICON.star.replace('<svg', `<svg class="${run.kind === 'practice' ? 'on' : i <= st ? 'on' : ''}"`)).join('')}</div>
    <h1>${title}</h1><p>${run.kind === 'exam' ? 'Every unit conquered. You can read, write and debug real C.' : run.miss ? 'Every mistake you review is a bug you will never ship.' : 'Flawless! Not a single mistake.'}</p>${cert}
    <div class="stats"><div><small>XP earned</small><b>+${gain}</b></div><div><small>Accuracy</small><b>${accuracy}%</b></div><div><small>Streak</small><b>${S.streak}d</b></div></div>
    <div class="btnrow">${run.kind === 'unit' && n >= 0 && n !== run.unit ? '<button class="go" id="nxt">Next unit</button>' : '<button class="go" id="hm">Home</button>'}</div>
    <p style="margin-top:12px"><button class="tbtn" style="max-width:220px;margin:auto" id="hm2">${run.kind === 'unit' && n >= 0 && n !== run.unit ? 'Home' : 'Replay'}</button></p></div></div>`);
  const r = run;
  if ($('#nxt')) $('#nxt').onclick = () => lesson(n, 0);
  if ($('#hm')) $('#hm').onclick = home;
  $('#hm2').onclick = () => r.kind === 'unit' && n >= 0 && n !== r.unit ? home() : (r.kind === 'unit' ? lesson(r.unit, 0) : home());
}

/* ---------- Practice and exam ---------- */
function pool(onlyDone) { return UNITS.filter((_, i) => !onlyDone || isDone(i)).flatMap(u => u.qs); }
function practice() { SFX.tap(); begin({ kind: 'practice', title: 'Practice', qs: shuffle(pool(true)).slice(0, 6), hearts: 5 }); }
function exam() { SFX.tap(); begin({ kind: 'exam', title: 'Pro Exam', qs: UNITS.flatMap(u => shuffle(u.qs).slice(0, 1)).concat(shuffle(pool(false)).slice(0, 0)), hearts: 3 }); }

/* ---------- Keyboard shortcuts ---------- */
document.addEventListener('keydown', e => {
  if ($('#modal').classList.contains('on')) { if (e.key === 'Escape') closeModal(); return; }
  const cont = $('#cont'), chk = $('#check');
  if (e.key === 'Enter') { if (cont) { e.preventDefault(); cont.click(); } else if (chk && !chk.disabled) { e.preventDefault(); chk.click(); } }
  else if (/^[1-4]$/.test(e.key) && document.activeElement.tagName !== 'INPUT' && window.__mcKeys && $('.opt')) window.__mcKeys(+e.key - 1);
});

home();
