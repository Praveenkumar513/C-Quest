/* ===================================================================
   CODE LAB — write real C in the browser and run it instantly.
   Uses the mini interpreter (interp.js). Challenges check the output.
   =================================================================== */
let LS = null;   // lab state: {id, fails, live, hint, err, timer}
const normOut = s => String(s).replace(/\r/g, '').split('\n').map(l => l.trimEnd()).join('\n').trim();
const LAB_KEYS = ['{', '}', '(', ')', '[', ']', ';', '"', '*', '&', '#', '<', '>', '=', '%', '\\'];

function labCode(id) { return (S.labCode && S.labCode[id]) || (id === 'play' ? PLAY : LAB.find(l => l.id === id).starter); }
function labSave(id, code) { S.labCode = S.labCode || {}; S.labCode[id] = code; persist(); }

function lab(id) {
  id = id || (LAB.find(l => !(S.lab || {})[l.id]) || LAB[0]).id;
  const ch = id === 'play' ? null : LAB.find(l => l.id === id);
  LS = { id, ch, fails: 0, hint: 0, live: id === 'play', err: 0 };
  const done = l => (S.lab || {})[l.id];
  const chips = LAB.map((l, i) => `<button class="lchip ${l.id === id ? 'on' : ''} ${done(l) ? 'ok' : ''}" data-id="${l.id}">${done(l) ? ICON.check : i + 1}<span>${l.title}</span></button>`).join('')
    + `<button class="lchip play ${id === 'play' ? 'on' : ''}" data-id="play"><span>Playground</span></button>`;
  view(`<div class="shell lab"><div class="wrap wide">
    <div class="bar"><button class="xbtn" id="x" aria-label="Back to home">×</button><h1 class="labtitle">Code Lab</h1><span class="chip dark">${ICON.bolt}<b id="xpv">${S.xp}</b></span></div>
    <div class="chips2" id="chips">${chips}</div>
    <div class="labgrid">
      <section>
        <div class="lcard task">${ch ? `<span class="tag">Challenge · +${ch.xp} XP</span><h2>${ch.title}</h2><p>${ch.desc}</p>
          <div class="explbl">Expected output</div><pre class="expect">${esc(ch.expected)}</pre>`
          : `<span class="tag">Playground</span><h2>Free coding</h2><p>Write any C you like. Your code runs as you type. Try breaking it on purpose: go past the end of an array, or forget a semicolon, and read the error.</p>`}
        </div>
        <div class="edwrap">
          <div class="edbar"><button class="go run" id="run"><svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" style="margin-right:6px;vertical-align:-1px"><path d="M6 4l14 8-14 8z"/></svg>Run</button>
            <button class="mini" id="reset">Reset</button>
            ${ch ? '<button class="mini" id="hint">Hint</button><button class="mini" id="sol" disabled>Solution</button>' : ''}
            <label class="live"><input type="checkbox" id="live" ${LS.live ? 'checked' : ''}> Live</label></div>
          <div class="ed"><div class="gut" aria-hidden="true"><div id="gutin"></div></div>
            <div class="edin"><pre id="hlp" aria-hidden="true"></pre>
            <textarea id="ta" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="C code editor"></textarea></div></div>
          <div class="keys" id="keys"><button data-k="    ">Tab</button>${LAB_KEYS.map(k => `<button data-k="${k.replace(/"/g, '&quot;')}">${esc(k)}</button>`).join('')}</div>
        </div>
      </section>
      <section><div class="console"><div class="chead"><b>Output</b><span id="stat" class="stat2">Ready</span></div><pre id="cout" class="cout"></pre><div id="cmsg"></div></div></section>
    </div></div></div>`);
  const ta = $('#ta'); ta.value = labCode(id);
  $('#x').onclick = home;
  $('#chips').onclick = e => { const b = e.target.closest('.lchip'); if (b) { labSave(LS.id, ta.value); SFX.tap(); lab(b.dataset.id); } };
  ta.addEventListener('input', () => { LS.err = 0; labSave(id, ta.value); paint(); clearTimeout(LS.timer); if (LS.live) LS.timer = setTimeout(() => runLab(false), 450); });
  ta.addEventListener('scroll', syncScroll);
  ta.addEventListener('keydown', labKey);
  $('#run').onclick = () => runLab(true);
  $('#live').onchange = e => { LS.live = e.target.checked; if (LS.live) runLab(false); };
  $('#reset').onclick = () => openModal(`<h2>Reset your code?</h2><p>Your current code will be replaced with the starting code.</p><div class="btnrow"><button class="go alt" id="n">Cancel</button><button class="go" id="y">Reset</button></div>`) || ($('#n').onclick = closeModal, $('#y').onclick = () => { closeModal(); ta.value = id === 'play' ? PLAY : ch.starter; LS.err = 0; labSave(id, ta.value); paint(); $('#cout').textContent = ''; $('#cmsg').innerHTML = ''; setStat('Ready', ''); });
  if (ch) {
    $('#hint').onclick = () => { const h = ch.hints[Math.min(LS.hint, ch.hints.length - 1)]; openModal(`<h2>Hint ${Math.min(LS.hint + 1, ch.hints.length)} of ${ch.hints.length}</h2><p>${h}</p><button class="go" onclick="closeModal()">Got it</button>`); LS.hint++; };
    $('#sol').onclick = () => { openModal(`<h2>Reference solution</h2><p>Try to understand it line by line. Then type it in your own words.</p>${codeBlock(ch.solution)}<div class="btnrow"><button class="go alt" onclick="closeModal()">Close</button><button class="go" id="use">Use this code</button></div>`); $('#use').onclick = () => { closeModal(); ta.value = ch.solution; labSave(id, ta.value); paint(); }; };
  }
  $('#keys').addEventListener('mousedown', e => e.preventDefault());
  $('#keys').onclick = e => { const b = e.target.closest('button'); if (b) { insertText(b.dataset.k); ta.focus(); } };
  paint(); if (LS.live) runLab(false);
}

/* Render the syntax-highlighted layer and line numbers behind the textarea. */
function paint() {
  const ta = $('#ta'), lines = ta.value.split('\n');
  $('#hlp').innerHTML = lines.map((l, i) => `<span class="eln ${LS.err === i + 1 ? 'err' : ''}">${hl(l) || ' '}</span>`).join('');
  $('#gutin').innerHTML = lines.map((_, i) => `<span class="${LS.err === i + 1 ? 'err' : ''}">${i + 1}</span>`).join('');
  syncScroll();
}
function syncScroll() { const ta = $('#ta'); $('#hlp').scrollTop = ta.scrollTop; $('#hlp').scrollLeft = ta.scrollLeft; $('#gutin').style.transform = `translateY(${-ta.scrollTop}px)`; }
function insertText(t) { const ta = $('#ta'); ta.setRangeText(t, ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); }

/* Editor niceties: Tab, auto-indent, smart closing brace, Ctrl+Enter to run. */
function labKey(e) {
  const ta = e.target;
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); runLab(true); return; }
  if (e.key === 'Tab') { e.preventDefault(); insertText('    '); return; }
  if (e.key === 'Enter') {
    e.preventDefault(); const before = ta.value.slice(0, ta.selectionStart), line = before.slice(before.lastIndexOf('\n') + 1);
    let ind = /^\s*/.exec(line)[0]; if (/\{\s*$/.test(line)) ind += '    ';
    insertText('\n' + ind); return;
  }
  if (e.key === '}') {
    const before = ta.value.slice(0, ta.selectionStart), line = before.slice(before.lastIndexOf('\n') + 1);
    if (/^\s+$/.test(line) && line.length >= 4) { e.preventDefault(); ta.setRangeText('}', ta.selectionStart - 4, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); }
  }
}

function setStat(text, cls) { const s = $('#stat'); if (s) { s.textContent = text; s.className = 'stat2 ' + cls; } }

/* Run the program. submit=true also checks the challenge and awards XP. */
function runLab(submit) {
  const ta = $('#ta'); if (!ta) return;
  const t0 = performance.now(), res = CInterp.run(ta.value), ms = Math.round(performance.now() - t0);
  LS.err = res.error && res.error.line ? res.error.line : 0; paint();
  $('#cout').textContent = res.out;
  let msg = '';
  if (res.error) {
    msg += `<div class="lmsg bad"><b>${res.error.line ? 'Line ' + res.error.line + ': ' : ''}</b>${esc(res.error.msg)}</div>`;
    setStat('Error', 'bad');
  } else setStat(`Finished in ${ms} ms · exit ${res.exit === undefined ? 0 : res.exit}`, 'ok');
  res.warnings.forEach(w => msg += `<div class="lmsg warn">${esc(w)}</div>`);
  const ch = LS.ch;
  if (ch && !res.error) {
    const ok = normOut(res.out) === normOut(ch.expected) && !(ch.noLeak && res.warnings.length);
    if (ok && submit) {
      const first = !(S.lab || {})[ch.id]; S.lab = S.lab || {}; S.lab[ch.id] = true;
      if (first) { S.xp += ch.xp; touchStreak(); }
      persist(); SFX.win(); setStat('Challenge complete!', 'ok');
      const idx = LAB.findIndex(l => l.id === ch.id), next = LAB[idx + 1];
      msg += `<div class="lmsg good"><b>${first ? '+' + ch.xp + ' XP · ' : ''}Challenge complete!</b> Your output matches.</div><div class="btnrow">${next ? `<button class="go" id="nextc">Next: ${next.title}</button>` : '<button class="go" id="nextc">Back to Playground</button>'}</div>`;
      $('#xpv').textContent = S.xp;
      const chip = document.querySelector(`.lchip[data-id="${ch.id}"]`); if (chip) { chip.classList.add('ok'); chip.firstChild.outerHTML = ICON.check; }
      setTimeout(() => { const b = $('#nextc'); if (b) b.onclick = () => { labSave(ch.id, ta.value); lab(next ? next.id : 'play'); }; }, 0);
    } else if (!ok && submit) {
      LS.fails++; SFX.bad(); setStat('Not yet', 'bad');
      msg += `<div class="lmsg bad"><b>Output does not match yet.</b></div><div class="explbl">Expected</div><pre class="expect">${esc(ch.expected)}</pre><div class="explbl">Yours</div><pre class="expect mine">${esc(res.out) || '(nothing printed)'}</pre>`;
      if (LS.fails >= 2 && $('#sol')) $('#sol').disabled = false;
    } else if (!submit) {
      msg += ok ? `<div class="lmsg good">Output looks right. Press <b>Run</b> to submit it.</div>` : '';
    }
  } else if (!res.error && !res.out) msg += '<div class="lmsg">Your program printed nothing. Add a <code>printf</code>!</div>';
  $('#cmsg').innerHTML = msg;
  if (submit && res.error) { SFX.bad(); }
}
