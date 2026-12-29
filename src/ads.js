import { Capacitor } from '@capacitor/core';
import { AdMob } from '@capacitor-community/admob';

/**
 * Toggle this single variable to switch between Test Simulation Mode and Real AdMob.
 */
export const USE_TEST_MODE = false;
export const INTERSTITIAL_EVERY_N_LEVELS = 4;

export const ADMOB_IDS = {
  appId: 'ca-app-pub-2778689520829977~5814299840',
  rewarded: 'ca-app-pub-2778689520829977/5585546626',
  interstitial: 'ca-app-pub-3940256099942544/1033173712', // Google Test ID
  banner: 'ca-app-pub-3940256099942544/6300978111',       // Google Test ID
};

const isNative = Capacitor.isNativePlatform();
let levelsCompletedSinceInterstitial = 0;

if (isNative && !USE_TEST_MODE) {
  AdMob.initialize({ initializeForTesting: false }).catch(() => {});
}

function showTestAdModal(label, seconds, onComplete) {
  const modal = document.getElementById('modal-ad');
  const timerText = document.getElementById('ad-timer-text');
  const barFill = document.getElementById('ad-bar-fill');
  const closeBtn = document.getElementById('btn-ad-close');
  const titleEl = document.getElementById('ad-modal-title');

  if (!modal) {
    onComplete?.();
    return;
  }

  if (titleEl) titleEl.textContent = label;
  if (closeBtn) closeBtn.classList.add('hidden');
  if (barFill) barFill.style.width = '0%';
  if (timerText) timerText.textContent = `${seconds} ثوانٍ`;
  modal.classList.remove('hidden');

  const totalSteps = seconds * 5;
  let step = 0;
  const interval = setInterval(() => {
    step++;
    const pct = Math.min(100, (step / totalSteps) * 100);
    if (barFill) barFill.style.width = `${pct}%`;
    const left = Math.max(0, Math.ceil(((totalSteps - step) / totalSteps) * seconds));
    if (timerText) timerText.textContent = left > 0 ? `${left} ثوانٍ` : 'انتهى الإعلان!';

    if (step >= totalSteps) {
      clearInterval(interval);
      if (closeBtn) {
        closeBtn.classList.remove('hidden');
        closeBtn.onclick = () => {
          modal.classList.add('hidden');
          onComplete?.();
        };
      } else {
        modal.classList.add('hidden');
        onComplete?.();
      }
    }
  }, 200);
}

export const AdManager = {
  showBanner() {
    const el = document.getElementById('banner-ad-slot');
    if (el) el.classList.remove('hidden');
  },

  async showRewarded(onReward) {
    if (isNative && !USE_TEST_MODE) {
      try {
        await AdMob.prepareRewardVideoAd({ adId: ADMOB_IDS.rewarded });
        await AdMob.showRewardVideoAd();
        onReward?.();
        return;
      } catch {
        // Fallback to test modal if offline / failed
      }
    }
    showTestAdModal('إعلان بمكافأة (تجريبي)', 5, onReward);
  },

  onLevelCompleted(onClose) {
    levelsCompletedSinceInterstitial++;
    if (levelsCompletedSinceInterstitial >= INTERSTITIAL_EVERY_N_LEVELS) {
      levelsCompletedSinceInterstitial = 0;
      this.showInterstitial(onClose);
      return true;
    }
    onClose?.();
    return false;
  },

  async showInterstitial(onClose) {
    if (isNative && !USE_TEST_MODE) {
      try {
        await AdMob.prepareInterstitial({ adId: ADMOB_IDS.interstitial });
        await AdMob.showInterstitial();
        onClose?.();
        return;
      } catch {
        // Fallback
      }
    }
    showTestAdModal('إعلان بيني (تجريبي)', 5, onClose);
  },
};
