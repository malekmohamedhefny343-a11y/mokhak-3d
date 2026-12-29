import { LEVELS } from './levels.js';
import { audio } from './audio.js';
import { AdManager } from './ads.js';

const STORAGE_KEY = 'mokhak_2d_progress_v1';
const ADS_FOR_SOLUTION = 3;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { currentLevel: 1, solved: {}, sound: true, bulbs: 100 };
    return { currentLevel: 1, solved: {}, sound: true, bulbs: 100, ...JSON.parse(raw) };
  } catch {
    return { currentLevel: 1, solved: {}, sound: true, bulbs: 100 };
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

function addBulbs(amount) {
  state.bulbs = (Number(state.bulbs) || 0) + amount;
  saveState();
  const elCount = document.getElementById('bulb-count');
  if (elCount) elCount.textContent = String(state.bulbs);
}

const state = loadState();
audio.enabled = state.sound !== false;
AdManager.showBanner();
const initBulbEl = document.getElementById('bulb-count');
if (initBulbEl) initBulbEl.textContent = String(state.bulbs);

const el = {
  shell: document.getElementById('app-shell'),
  home: document.getElementById('screen-home'),
  levelsScreen: document.getElementById('screen-levels'),
  game: document.getElementById('screen-game'),
  grid: document.getElementById('levels-grid'),
  badge: document.getElementById('level-badge'),
  qWords: document.getElementById('question-words'),
  stage: document.getElementById('stage'),
  fx: document.getElementById('fx-layer'),
  modalHint: document.getElementById('modal-hint'),
  hintText: document.getElementById('hint-text'),
  solutionBox: document.getElementById('solution-box'),
  btnShowSol: document.getElementById('btn-show-solution'),
  modalWin: document.getElementById('modal-win'),
  winComment: document.getElementById('win-comment'),
  modalAd: document.getElementById('modal-ad'),
  adTimerText: document.getElementById('ad-timer-text'),
  adBarFill: document.getElementById('ad-bar-fill'),
};

let activeIdx = 0;
let wrongCount = 0;
let solAdCount = 0;
let won = false;
let wordMap = {};

function syncSoundIcons() {
  document.querySelectorAll('.sound-icon').forEach((s) => {
    s.textContent = audio.enabled ? '🔊' : '🔇';
  });
}
syncSoundIcons();

function showScreen(name) {
  el.home.classList.toggle('hidden', name !== 'home');
  el.levelsScreen.classList.toggle('hidden', name !== 'levels');
  el.game.classList.toggle('hidden', name !== 'game');
}

function spawnWrongX(clientX, clientY) {
  const sr = el.shell.getBoundingClientRect();
  const x = clientX - sr.left;
  const y = clientY - sr.top;
  const div = document.createElement('div');
  div.className = 'wrong-x';
  div.style.left = `${x}px`;
  div.style.top = `${y}px`;
  div.innerHTML = `<svg viewBox="0 0 80 80" width="76" height="76"><path d="M18 18 L62 62 M62 18 L18 62" stroke="#232323" stroke-width="18" stroke-linecap="round"/><path d="M18 18 L62 62 M62 18 L18 62" stroke="#ED4C4C" stroke-width="11" stroke-linecap="round"/></svg>`;
  el.fx.appendChild(div);
  setTimeout(() => div.remove(), 580);

  el.shell.classList.remove('shake');
  void el.shell.offsetWidth;
  el.shell.classList.add('shake');
}

function spawnConfetti() {
  const check = document.createElement('div');
  check.className = 'big-check';
  check.innerHTML = `<svg viewBox="0 0 100 100" width="120" height="120"><circle cx="50" cy="50" r="42" fill="#5BC550" stroke="#232323" stroke-width="6"/><path d="M30 51 L44 65 L72 36" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  el.fx.appendChild(check);
  setTimeout(() => check.remove(), 1100);

  const colors = ['#36A9E1', '#5BC550', '#F7941D', '#ED4C4C', '#FFD23F'];
  for (let i = 0; i < 36; i++) {
    const c = document.createElement('div');
    c.className = 'confetti';
    c.style.left = '50%';
    c.style.top = '45%';
    c.style.background = colors[i % colors.length];
    const angle = Math.random() * Math.PI * 2;
    const dist = 70 + Math.random() * 190;
    c.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
    c.style.setProperty('--dy', `${Math.sin(angle) * dist - 40}px`);
    c.style.setProperty('--rot', `${Math.random() * 540}deg`);
    el.fx.appendChild(c);
    setTimeout(() => c.remove(), 1350);
  }
}

function isOverlapping(a, b, pad = 20) {
  const ra = a.getBoundingClientRect();
  const rb = b.getBoundingClientRect();
  return !(
    ra.right + pad < rb.left ||
    ra.left - pad > rb.right ||
    ra.bottom + pad < rb.top ||
    ra.top - pad > rb.bottom
  );
}

function makeDraggable(node, { onStart, onMove, onEnd } = {}) {
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let originLeft = 0;
  let originTop = 0;

  node.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    const rect = node.getBoundingClientRect();
    dragging = true;
    startX = e.clientX;
    startY = e.clientY;
    originLeft = rect.left;
    originTop = rect.top;
    node.setPointerCapture?.(e.pointerId);
    onStart?.(e);
    audio.drag();
  });

  node.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    node.style.position = 'fixed';
    node.style.left = `${originLeft + dx}px`;
    node.style.top = `${originTop + dy}px`;
    node.style.transform = 'none';
    node.style.margin = '0';
    onMove?.(e);
  });

  const endDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    onEnd?.(e);
  };

  node.addEventListener('pointerup', endDrag);
  node.addEventListener('pointercancel', endDrag);
}

function resetBadge() {
  el.badge.className = 'stage-pill';
  el.badge.removeAttribute('style');
  el.badge.textContent = `المرحلة ${activeIdx + 1}`;
}

function loadLevel(idx) {
  activeIdx = Math.max(0, Math.min(idx, LEVELS.length - 1));
  const lvl = LEVELS[activeIdx];
  won = false;
  wrongCount = 0;
  solAdCount = 0;
  wordMap = {};

  resetBadge();
  el.stage.innerHTML = '';
  el.qWords.innerHTML = '';
  el.fx.innerHTML = '';
  el.modalHint.classList.add('hidden');
  el.modalWin.classList.add('hidden');

  // Split question into independent word elements
  lvl.question.split(' ').forEach((word) => {
    const span = document.createElement('span');
    span.className = 'q-word';
    span.textContent = word;
    el.qWords.appendChild(span);
    wordMap[word.replace(/[؟!.,:«»]/g, '')] = span;
  });

  const ctx = {
    audio,
    isOverlapping,
    makeDraggable,
    getQuestionWord: (w) => wordMap[w],
    getLevelBadge: () => el.badge,
    wrong(x, y) {
      if (won) return;
      wrongCount++;
      audio.wrong();
      spawnWrongX(x, y);
      if (wrongCount % 2 === 0) triggerAd();
    },
    win() {
      if (won) return;
      won = true;
      audio.win();
      state.solved[lvl.id] = true;
      if (lvl.id >= state.currentLevel && lvl.id < LEVELS.length) {
        state.currentLevel = lvl.id + 1;
      }
      saveState();
      spawnConfetti();
      el.winComment.textContent = lvl.winText;
      setTimeout(() => el.modalWin.classList.remove('hidden'), 650);
    },
  };

  lvl.render(el.stage, ctx);
  showScreen('game');
}

function renderLevelsGrid() {
  el.grid.innerHTML = '';
  LEVELS.forEach((lvl, i) => {
    const btn = document.createElement('button');
    const solved = Boolean(state.solved[lvl.id]);
    const isCurrent = lvl.id === state.currentLevel;
    btn.className = 'lvl-tile' + (solved ? ' solved' : isCurrent ? ' current' : '');
    btn.innerHTML = `<span>${lvl.id}</span>${solved ? '<span class="tile-check">✔</span>' : ''}`;
    btn.onclick = () => {
      audio.tap();
      loadLevel(i);
    };
    el.grid.appendChild(btn);
  });
  showScreen('levels');
}

function openHint() {
  const lvl = LEVELS[activeIdx];
  el.hintText.textContent = lvl.hint;
  if (solAdCount >= ADS_FOR_SOLUTION) {
    el.solutionBox.textContent = lvl.solution;
    el.solutionBox.classList.remove('hidden');
    el.btnShowSol.classList.add('hidden');
  } else {
    el.solutionBox.classList.add('hidden');
    el.btnShowSol.classList.remove('hidden');
    el.btnShowSol.textContent = `اعرض الحل الكامل (${solAdCount}/${ADS_FOR_SOLUTION} إعلانات)`;
  }
  el.modalHint.classList.remove('hidden');
}

function runAdCountdown(done) {
  el.modalHint.classList.add('hidden');
  el.modalAd.classList.remove('hidden');
  let p = 0;
  el.adBarFill.style.width = '0%';
  el.adTimerText.textContent = '3 ثوانٍ';
  const t = setInterval(() => {
    p += 10;
    el.adBarFill.style.width = `${p}%`;
    const left = Math.max(0, Math.ceil(((100 - p) / 100) * 3));
    el.adTimerText.textContent = left > 0 ? `${left} ثوانٍ` : 'تم!';
    if (p >= 100) {
      clearInterval(t);
      setTimeout(() => {
        el.modalAd.classList.add('hidden');
        done();
      }, 200);
    }
  }, 300);
}

// Navigation & buttons
document.getElementById('btn-start').onclick = () => {
  audio.tap();
  loadLevel((state.currentLevel || 1) - 1);
};
document.getElementById('btn-levels').onclick = () => {
  audio.tap();
  renderLevelsGrid();
};
document.getElementById('btn-levels-back').onclick = () => {
  audio.tap();
  showScreen('home');
};
document.getElementById('btn-back').onclick = () => {
  audio.tap();
  renderLevelsGrid();
};
document.getElementById('btn-restart').onclick = () => {
  audio.tap();
  loadLevel(activeIdx);
};
document.getElementById('btn-hint').onclick = () => {
  audio.tap();
  openHint();
};
document.getElementById('btn-skip').onclick = () => {
  audio.tap();
  AdManager.onLevelCompleted(() => {
    loadLevel((activeIdx + 1) % LEVELS.length);
  });
};
document.getElementById('btn-next-level').onclick = () => {
  audio.tap();
  el.modalWin.classList.add('hidden');
  AdManager.onLevelCompleted(() => {
    loadLevel((activeIdx + 1) % LEVELS.length);
  });
};
el.btnShowSol.onclick = () => {
  audio.tap();
  el.modalHint.classList.add('hidden');
  AdManager.showRewarded(() => {
    solAdCount++;
    openHint();
  });
};

const rewardAdBtn = document.getElementById('btn-reward-ad');
if (rewardAdBtn) {
  rewardAdBtn.onclick = () => {
    audio.tap();
    AdManager.showRewarded(() => {
      addBulbs(25);
      audio.win();
    });
  };
}

const giftOpenBtn = document.getElementById('btn-gift-open');
const modalGift = document.getElementById('modal-gift');
if (giftOpenBtn && modalGift) {
  giftOpenBtn.onclick = () => {
    audio.tap();
    modalGift.classList.remove('hidden');
  };
}

const gift25Btn = document.getElementById('btn-gift-25');
if (gift25Btn && modalGift) {
  gift25Btn.onclick = () => {
    audio.tap();
    addBulbs(25);
    modalGift.classList.add('hidden');
    audio.win();
  };
}

const gift50Btn = document.getElementById('btn-gift-50');
if (gift50Btn && modalGift) {
  gift50Btn.onclick = () => {
    audio.tap();
    modalGift.classList.add('hidden');
    AdManager.showRewarded(() => {
      addBulbs(50);
      audio.win();
    });
  };
}

document.querySelectorAll('#btn-sound, #home-sound-btn, #levels-sound-btn').forEach((btn) => {
  btn.onclick = () => {
    audio.enabled = !audio.enabled;
    state.sound = audio.enabled;
    saveState();
    syncSoundIcons();
    if (audio.enabled) audio.tap();
  };
});

document.querySelectorAll('.preview-card[data-jump]').forEach((card) => {
  card.onclick = () => {
    audio.tap();
    loadLevel(Number(card.dataset.jump) || 0);
  };
});

const diceBtn = document.getElementById('btn-dice');
if (diceBtn) {
  diceBtn.onclick = () => {
    audio.tap();
    loadLevel(Math.floor(Math.random() * LEVELS.length));
  };
}

document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.onclick = () => {
    document.getElementById(btn.dataset.close).classList.add('hidden');
  };
});

window.verifyAllLevels = function verifyAllLevels() {
  const results = [];
  const tempStage = document.createElement('div');
  const dummyBadge = document.createElement('div');
  const dummyCtx = {
    audio: { tap() {}, drag() {}, wrong() {}, crack() {}, win() {} },
    isOverlapping: () => false,
    makeDraggable: () => {},
    getQuestionWord: () => document.createElement('span'),
    getLevelBadge: () => dummyBadge,
    wrong: () => {},
    win: () => {},
  };

  LEVELS.forEach((lvl) => {
    tempStage.innerHTML = '';
    const errors = [];
    if (!lvl.question) errors.push('missing question');
    if (!lvl.hint) errors.push('missing hint');
    if (!lvl.solution) errors.push('missing solution');
    if (!lvl.winText) errors.push('missing winText');
    try {
      lvl.render(tempStage, dummyCtx);
      if (tempStage.children.length === 0) errors.push('empty stage');
    } catch (e) {
      errors.push(e.message);
    }
    results.push({ id: lvl.id, ok: errors.length === 0, errors });
  });

  const failed = results.filter((r) => !r.ok);
  console.log(`verifyAllLevels: ${results.length - failed.length}/${results.length} passed`, failed);
  return { total: results.length, passed: results.length - failed.length, failed };
};

// ===== AI Helper Chat (Unlocked with Rewarded Ad, 100% offline) =====
const btnOpenAi = document.getElementById('btn-open-ai');
const modalAi = document.getElementById('modal-ai-chat');
const aiLog = document.getElementById('ai-chat-log');
const aiInput = document.getElementById('ai-chat-input');
const btnAiSend = document.getElementById('btn-ai-send');

function appendAiMsg(text, isUser = false) {
  if (!aiLog) return;
  const bubble = document.createElement('div');
  bubble.style.cssText = isUser
    ? 'background:#DCFCE7;padding:7px 10px;border-radius:10px;font-weight:700;align-self:flex-start;'
    : 'background:#E0F2FE;padding:7px 10px;border-radius:10px;font-weight:700;align-self:flex-end;';
  bubble.textContent = text;
  aiLog.appendChild(bubble);
  aiLog.scrollTop = aiLog.scrollHeight;
}

if (btnOpenAi && modalAi) {
  btnOpenAi.onclick = () => {
    audio.tap();
    el.modalHint.classList.add('hidden');
    modalAi.classList.remove('hidden');
  };
}

if (btnAiSend && aiInput) {
  const sendAi = () => {
    const q = aiInput.value.trim() || 'ساعدني في المرحلة';
    aiInput.value = '';
    appendAiMsg(q, true);
    modalAi.classList.add('hidden');
    AdManager.showRewarded(() => {
      modalAi.classList.remove('hidden');
      const lvl = LEVELS[activeIdx];
      const wantsFull = /حل|الاجاب|الإجاب|كامل|خطوه|خطوة/.test(q);
      const reply = wantsFull
        ? `المرحلة ${lvl.id} — الحل الكامل: ${lvl.solution}`
        : `المرحلة ${lvl.id} — تلميح ذكي: ${lvl.hint}`;
      appendAiMsg(reply, false);
      audio.win();
    });
  };
  btnAiSend.onclick = sendAi;
  aiInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sendAi();
  });
}
