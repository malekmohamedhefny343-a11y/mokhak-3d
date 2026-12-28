import { GameEngine } from './engine.js';
import { LEVELS } from './levels.js';
import { generateDailyPuzzle } from './daily.js';
import {
  getLocalDateString,
  loadGameState,
  saveGameState,
  recordDailySolved,
  getActiveStreak,
} from './prng.js';
import { sfx } from './audio.js';
import { SARCASTIC_WRONG, CONGRATS_RIGHT, pickRandom } from './messages.js';

const state = loadGameState();
sfx.enabled = state.soundEnabled !== false;

const ADSTERRA_DIRECT_LINK = 'https://full-measure.org/4/fd9ff4c7ab44670c55d97c859d1d73a9';
let lastAutoAdTime = 0;

function triggerAdsterraAd(force = false) {
  const now = Date.now();
  if (!force && now - lastAutoAdTime < 10000) return;
  lastAutoAdTime = now;
  window.open(ADSTERRA_DIRECT_LINK, '_blank', 'noopener,noreferrer');
}

const el = {
  canvasWrap: document.getElementById('canvas-wrap'),
  badgeMode: document.getElementById('badge-mode'),
  badgeNum: document.getElementById('badge-num'),
  attempts: document.getElementById('attempts-count'),
  streakMini: document.getElementById('streak-mini'),
  questionText: document.getElementById('question-text'),
  questionSub: document.getElementById('question-sub'),
  toast: document.getElementById('toast'),
  dragGhost: document.getElementById('drag-ghost'),
  screenMenu: document.getElementById('screen-menu'),
  screenLevels: document.getElementById('screen-levels'),
  screenHint: document.getElementById('screen-hint'),
  screenWin: document.getElementById('screen-win'),
  screenAd: document.getElementById('screen-ad'),
  levelsGrid: document.getElementById('levels-grid'),
  continueLabel: document.getElementById('continue-label'),
  menuDailyDate: document.getElementById('menu-daily-date'),
  menuDailyStatus: document.getElementById('menu-daily-status'),
  menuStreak: document.getElementById('menu-streak'),
  hintText1: document.getElementById('hint-text-1'),
  hintText2: document.getElementById('hint-text-2'),
  hintBox2: document.getElementById('hint-box-2'),
  btnRevealHint2: document.getElementById('btn-reveal-hint2'),
  winTitle: document.getElementById('win-title'),
  winMessage: document.getElementById('win-message'),
  winAttempts: document.getElementById('win-attempts'),
  winHints: document.getElementById('win-hints'),
  winStreak: document.getElementById('win-streak'),
  winStreakWrap: document.getElementById('win-streak-wrap'),
  btnNext: document.getElementById('btn-next'),
  adBanner: document.getElementById('ad-banner'),
  adProgressBar: document.getElementById('ad-progress-bar'),
  adCountdown: document.getElementById('ad-countdown'),
};

const engine = new GameEngine(el.canvasWrap);

let activePuzzle = null;
let activeHandlers = null;
let attempts = 0;
let hintsUsed = 0;
let hint2Unlocked = false;
let hint2AdProgress = 0;
const HINT2_ADS_REQUIRED = 3;
let levelWon = false;
let toastTimer = null;

if (state.adBannerHidden) {
  el.adBanner.classList.add('hidden');
}

function showToast(msg, type = 'info', duration = 2200) {
  el.toast.textContent = msg;
  el.toast.className = `toast ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.toast.classList.add('hidden');
  }, duration);
}

function updateMenuStats() {
  const today = getLocalDateString();
  const streak = getActiveStreak(state, today);
  const solvedToday = Boolean(state.dailyHistory[today]);
  el.streakMini.textContent = streak;
  el.menuStreak.textContent = streak;
  el.menuDailyDate.textContent = today;
  el.menuDailyStatus.textContent = solvedToday ? 'تم الحل اليوم ✅' : 'متاح الآن';
  el.continueLabel.textContent = `المرحلة ${Math.min(state.currentLevel || 1, LEVELS.length)}`;
}

function renderQuestion(text, subText) {
  el.questionText.innerHTML = '';
  const parts = text.split(/(\[\[.*?\]\])/g);
  for (const part of parts) {
    if (part.startsWith('[[') && part.endsWith(']]')) {
      const word = part.slice(2, -2);
      const span = document.createElement('span');
      span.className = 'draggable-word';
      span.textContent = word;
      span.dataset.word = word;
      bindDraggableWord(span, word);
      el.questionText.appendChild(span);
    } else {
      el.questionText.appendChild(document.createTextNode(part));
    }
  }

  if (subText) {
    el.questionSub.textContent = subText;
    el.questionSub.classList.remove('hidden');
  } else {
    el.questionSub.classList.add('hidden');
  }
}

function bindDraggableWord(span, word) {
  let dragging = false;

  const onMove = (e) => {
    if (!dragging) return;
    el.dragGhost.style.left = `${e.clientX}px`;
    el.dragGhost.style.top = `${e.clientY}px`;
  };

  const onUp = (e) => {
    if (!dragging) return;
    dragging = false;
    el.dragGhost.classList.add('hidden');
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);

    if (activeHandlers?.dropTargets && activeHandlers?.onWordDrop) {
      const hit = engine.raycastFromClient(e.clientX, e.clientY, activeHandlers.dropTargets);
      if (hit) {
        const ok = activeHandlers.onWordDrop(word, hit.object);
        if (ok) span.classList.add('used');
      } else {
        api.wrong('اسحب الكلمة فوق المجسم نفسه في المشهد!');
      }
    }
  };

  span.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragging = true;
    el.dragGhost.textContent = word;
    el.dragGhost.style.left = `${e.clientX}px`;
    el.dragGhost.style.top = `${e.clientY}px`;
    el.dragGhost.classList.remove('hidden');
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  });
}

const api = {
  sfx,
  toast: showToast,
  wrong(customMsg) {
    if (levelWon) return;
    attempts++;
    el.attempts.textContent = attempts;
    sfx.wrong();
    showToast(customMsg || pickRandom(SARCASTIC_WRONG), 'error');
    if (attempts % 2 === 0) {
      triggerAdsterraAd();
    }
  },
  win(customMsg) {
    if (levelWon) return;
    levelWon = true;
    attempts = Math.max(1, attempts + 1);
    el.attempts.textContent = attempts;
    sfx.win();

    if (activePuzzle.isDaily) {
      recordDailySolved(state, activePuzzle.dateStr, attempts, hintsUsed);
      el.winStreakWrap.classList.remove('hidden');
      el.winStreak.textContent = `${getActiveStreak(state, activePuzzle.dateStr)} 🔥`;
      el.btnNext.textContent = 'العودة للمراحل';
    } else {
      state.solvedLevels[activePuzzle.id] = { attempts, hints: hintsUsed };
      if (activePuzzle.id >= (state.currentLevel || 1) && activePuzzle.id < LEVELS.length) {
        state.currentLevel = activePuzzle.id + 1;
      }
      saveGameState(state);
      el.winStreakWrap.classList.add('hidden');
      el.btnNext.textContent = activePuzzle.id < LEVELS.length ? 'المرحلة التالية' : 'لغز اليوم';
    }

    updateMenuStats();
    el.winTitle.textContent = activePuzzle.isDaily ? 'أتممت لغز اليوم!' : 'عبقري!';
    el.winMessage.textContent = customMsg || pickRandom(CONGRATS_RIGHT);
    el.winAttempts.textContent = attempts;
    el.winHints.textContent = hintsUsed;
    setTimeout(() => el.screenWin.classList.remove('hidden'), 550);
  },
};

function loadPuzzle(puzzle) {
  activePuzzle = puzzle;
  attempts = 0;
  hintsUsed = 0;
  hint2Unlocked = false;
  hint2AdProgress = 0;
  levelWon = false;

  el.attempts.textContent = '0';
  el.badgeMode.textContent = puzzle.isDaily ? 'لغز اليوم' : 'مرحلة';
  el.badgeNum.textContent = puzzle.isDaily ? puzzle.dateStr.slice(5) : puzzle.id;

  el.screenMenu.classList.add('hidden');
  el.screenLevels.classList.add('hidden');
  el.screenWin.classList.add('hidden');
  el.screenHint.classList.add('hidden');

  engine.clearLevel();
  renderQuestion(puzzle.question, puzzle.subText);
  activeHandlers = puzzle.setup(engine, api);
  engine.activeHandlers = activeHandlers;
  showToast(puzzle.title, 'info', 1600);
}

function openLevelsGrid() {
  el.levelsGrid.innerHTML = '';
  LEVELS.forEach((lvl) => {
    const btn = document.createElement('button');
    btn.className = 'level-tile';
    const solved = Boolean(state.solvedLevels[lvl.id]);
    if (solved) btn.classList.add('solved');
    if (lvl.id === state.currentLevel) btn.classList.add('current');
    btn.innerHTML = `<span>${lvl.id}</span><small>${solved ? '✅' : ''}</small>`;
    btn.onclick = () => {
      sfx.tap();
      loadPuzzle(lvl);
    };
    el.levelsGrid.appendChild(btn);
  });
  el.screenLevels.classList.remove('hidden');
}

function openHintModal() {
  if (!activePuzzle) return;
  if (hintsUsed === 0) hintsUsed = 1;
  el.hintText1.textContent = activePuzzle.hint1;
  if (hint2Unlocked) {
    el.hintBox2.classList.remove('locked');
    el.hintText2.textContent = activePuzzle.hint2;
    el.btnRevealHint2.classList.add('hidden');
  } else {
    const remaining = HINT2_ADS_REQUIRED - hint2AdProgress;
    el.hintBox2.classList.add('locked');
    el.hintText2.textContent = `شاهد ${remaining} ${remaining === 1 ? 'إعلان' : 'إعلانات'} لفتح التلميح الأوضح (${hint2AdProgress}/${HINT2_ADS_REQUIRED}).`;
    el.btnRevealHint2.textContent = hint2AdProgress === 0
      ? 'شاهد إعلان لفتح التلميح (0/3)'
      : `شاهد الإعلان التالي (${hint2AdProgress}/${HINT2_ADS_REQUIRED})`;
    el.btnRevealHint2.classList.remove('hidden');
  }
  el.screenHint.classList.remove('hidden');
}

function playRewardedAdThen(callback) {
  el.screenHint.classList.add('hidden');
  el.screenAd.classList.remove('hidden');
  let progress = 0;
  el.adProgressBar.style.width = '0%';
  el.adCountdown.textContent = '3 ثوانٍ...';
  const timer = setInterval(() => {
    progress += 10;
    el.adProgressBar.style.width = `${progress}%`;
    const left = Math.max(0, Math.ceil(((100 - progress) / 100) * 3));
    el.adCountdown.textContent = left > 0 ? `${left} ثوانٍ...` : 'تم!';
    if (progress >= 100) {
      clearInterval(timer);
      setTimeout(() => {
        el.screenAd.classList.add('hidden');
        callback();
      }, 200);
    }
  }, 300);
}

// Button bindings
document.getElementById('btn-play').onclick = () => {
  sfx.tap();
  const idx = Math.max(0, Math.min((state.currentLevel || 1) - 1, LEVELS.length - 1));
  loadPuzzle(LEVELS[idx]);
};

document.getElementById('btn-open-daily').onclick = () => {
  sfx.tap();
  loadPuzzle(generateDailyPuzzle(getLocalDateString()));
};

document.getElementById('btn-daily-quick').onclick = () => {
  sfx.tap();
  loadPuzzle(generateDailyPuzzle(getLocalDateString()));
};

document.getElementById('btn-open-levels').onclick = () => {
  sfx.tap();
  openLevelsGrid();
};

document.getElementById('btn-menu').onclick = () => {
  sfx.tap();
  updateMenuStats();
  el.screenMenu.classList.remove('hidden');
};

document.getElementById('btn-restart').onclick = () => {
  if (!activePuzzle) return;
  sfx.tap();
  loadPuzzle(activePuzzle.isDaily ? generateDailyPuzzle(activePuzzle.dateStr) : activePuzzle);
};

document.getElementById('btn-hint').onclick = () => {
  sfx.tap();
  openHintModal();
};

el.btnRevealHint2.onclick = () => {
  sfx.tap();
  triggerAdsterraAd(true);
  playRewardedAdThen(() => {
    hint2AdProgress++;
    if (hint2AdProgress >= HINT2_ADS_REQUIRED) {
      hint2Unlocked = true;
      hintsUsed = 2;
      showToast('تم فتح التلميح الأوضح! 🎉', 'success', 1800);
    } else {
      const remaining = HINT2_ADS_REQUIRED - hint2AdProgress;
      showToast(`ممتاز! باقي ${remaining} ${remaining === 1 ? 'إعلان' : 'إعلانات'} لفتح التلميح.`, 'info', 1800);
    }
    openHintModal();
  });
};

el.btnNext.onclick = () => {
  sfx.tap();
  if (activePuzzle?.isDaily) {
    loadPuzzle(LEVELS[0]);
  } else if (activePuzzle && activePuzzle.id < LEVELS.length) {
    loadPuzzle(LEVELS[activePuzzle.id]);
  } else {
    loadPuzzle(generateDailyPuzzle(getLocalDateString()));
  }
};

document.getElementById('btn-win-menu').onclick = () => {
  sfx.tap();
  el.screenWin.classList.add('hidden');
  updateMenuStats();
  el.screenMenu.classList.remove('hidden');
};

document.getElementById('btn-sound').onclick = () => {
  state.soundEnabled = !state.soundEnabled;
  sfx.enabled = state.soundEnabled;
  saveGameState(state);
  showToast(sfx.enabled ? 'الصوت: مفعّل 🔊' : 'الصوت: مكتوم 🔇', 'info', 1200);
};

document.getElementById('btn-close-ad').onclick = () => {
  el.adBanner.classList.add('hidden');
  state.adBannerHidden = true;
  saveGameState(state);
};

document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.onclick = () => {
    document.getElementById(btn.dataset.close).classList.add('hidden');
  };
});

// Auto-check midnight rollover every minute so daily puzzle refreshes automatically
let knownToday = getLocalDateString();
setInterval(() => {
  const nowStr = getLocalDateString();
  if (nowStr !== knownToday) {
    knownToday = nowStr;
    updateMenuStats();
    if (activePuzzle?.isDaily) {
      showToast('نزل لغز اليوم الجديد! 🎉', 'success', 3000);
      loadPuzzle(generateDailyPuzzle(nowStr));
    }
  }
}, 60 * 1000);

updateMenuStats();
