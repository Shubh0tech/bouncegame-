import { BALL_SKINS } from '../data/skins';
import { getWorldTheme } from '../data/worlds';
import { TOTAL_LEVELS } from '../engine/constants';
import { WinResult } from '../engine/GameEngine';
import { SaveData } from '../engine/types';
import { getDailyLevelId, getTodayDateKey, getTotalStars } from '../storage/saveManager';
import { formatTime, renderBallAvatarHtml } from './components/RedBallSvg';

export function renderSkinsModal(
  save: SaveData,
  onSelectSkin: (skinId: string) => void,
  onClose: () => void
): HTMLElement {
  const totalStars = getTotalStars(save);
  const overlay = document.createElement('div');
  overlay.className =
    'fixed inset-0 z-50 bg-[#1E2A4A]/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5';

  overlay.innerHTML = `
    <div class="relative w-full max-w-2xl bg-[#FFFDF7] border-[4.5px] border-[#1E2A4A] rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col max-h-[92vh]">
      <button data-close class="absolute -top-4 -right-4 w-10 h-10 rounded-full bg-[#FF2E4C] border-[3px] border-[#1E2A4A] text-white font-black text-lg flex items-center justify-center shadow-lg hover:scale-110 active:scale-95 transition-transform cursor-pointer">
        ✕
      </button>

      <div class="text-center mb-3">
        <span class="text-xs font-black tracking-widest text-[#0099FF] uppercase">CUSTOMIZE WARDROBE • ★ ${totalStars} STARS</span>
        <h2 class="font-game text-2xl sm:text-3xl font-black text-[#1E2A4A]">10 OVERDRIVE SKINS</h2>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-5 gap-2.5 overflow-y-auto py-1 pr-1">
        ${BALL_SKINS.map((skin) => {
          const unlocked = save.unlockedSkins.includes(skin.id);
          const equipped = save.equippedSkin === skin.id;
          return `
            <button data-skin="${skin.id}" ${unlocked ? '' : 'disabled'}
              class="rounded-2xl p-2.5 flex flex-col items-center text-center transition-all ${
                equipped
                  ? 'bg-red-50 border-[3px] border-[#FF2E4C] ring-2 ring-red-400 cursor-pointer'
                  : unlocked
                  ? 'bg-white border-2 border-sky-300 hover:scale-105 cursor-pointer shadow-sm'
                  : 'bg-slate-100 border-2 border-slate-300 opacity-70 cursor-not-allowed'
              }">
              <div class="w-12 h-12 rounded-full border-[2.5px] flex items-center justify-center shadow relative mb-1.5"
                   style="background: linear-gradient(180deg, ${skin.topColor}, ${skin.midColor}, ${skin.botColor}); border-color: ${skin.strokeColor};">
                <div class="w-4 h-2 bg-white/70 rounded-full absolute top-1 left-2 -rotate-25"></div>
                ${
                  skin.pattern === 'crown' || skin.pattern === 'overdrive'
                    ? '<span class="absolute -top-2.5 text-xs">👑</span>'
                    : ''
                }
                <span class="text-[9px] font-black text-white drop-shadow">● ●</span>
              </div>
              <span class="text-[11px] font-black text-[#1E2A4A] leading-tight">${skin.name}</span>
              <span class="text-[9px] font-extrabold mt-1 px-2 py-0.5 rounded-full ${
                equipped
                  ? 'bg-emerald-500 text-white'
                  : unlocked
                  ? 'bg-sky-100 text-sky-800'
                  : 'bg-slate-200 text-slate-600'
              }">
                ${equipped ? 'EQUIPPED' : unlocked ? 'EQUIP' : `🔒 ${skin.unlockLabel}`}
              </span>
            </button>
          `;
        }).join('')}
      </div>

      <button data-close class="mt-4 w-full py-2.5 rounded-2xl bg-[#1E2A4A] hover:bg-slate-800 text-white font-game font-black text-sm uppercase tracking-wider shadow cursor-pointer">
        CONFIRM SELECTION
      </button>
    </div>
  `;

  overlay.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', onClose);
  });
  overlay.querySelectorAll('[data-skin]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = (btn as HTMLElement).dataset.skin;
      if (id && save.unlockedSkins.includes(id)) {
        onSelectSkin(id);
      }
    });
  });

  return overlay;
}

export function renderSettingsModal(
  save: SaveData,
  onSaveChanged: () => void,
  onDevJump: (levelId: number) => void,
  onResetProgress: () => void,
  onClose: () => void
): HTMLElement {
  const overlay = document.createElement('div');
  overlay.className =
    'fixed inset-0 z-50 bg-[#1E2A4A]/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5';

  const s = save.settings;
  overlay.innerHTML = `
    <div class="relative w-full max-w-md bg-[#FFFDF7] border-[4.5px] border-[#1E2A4A] rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col max-h-[92vh]">
      <button data-close class="absolute -top-3.5 -right-3.5 z-20 w-10 h-10 rounded-full bg-[#FF2E4C] border-[3px] border-[#1E2A4A] text-white font-black text-lg flex items-center justify-center shadow-lg hover:scale-110 active:scale-95 transition-transform cursor-pointer">
        ✕
      </button>

      <div class="text-center mb-3 shrink-0">
        <span class="text-[11px] font-black tracking-widest text-[#FF7A00] uppercase">PREFERENCES & QA</span>
        <h2 class="font-game text-3xl font-black text-[#1E2A4A]">SETTINGS</h2>
      </div>

      <div class="space-y-2.5 font-game text-sm text-[#1E2A4A] overflow-y-auto overflow-x-hidden pr-1">
        <div class="flex items-center justify-between p-3 bg-white rounded-2xl border-2 border-slate-200">
          <span class="font-bold">Music (${s.musicEnabled ? 'ON' : 'OFF'})</span>
          <div class="flex items-center gap-2">
            <input id="rngMusic" type="range" min="0" max="100" value="${Math.round(s.musicVolume * 100)}" class="w-24 accent-[#FF2E4C]">
            <button id="togMusic" class="px-2.5 py-1 rounded-full ${s.musicEnabled ? 'bg-emerald-500 text-white' : 'bg-slate-300 text-slate-700'} font-black text-xs cursor-pointer">${s.musicEnabled ? 'ON' : 'OFF'}</button>
          </div>
        </div>

        <div class="flex items-center justify-between p-3 bg-white rounded-2xl border-2 border-slate-200">
          <span class="font-bold">Sound FX (${s.sfxEnabled ? 'ON' : 'OFF'})</span>
          <div class="flex items-center gap-2">
            <input id="rngSfx" type="range" min="0" max="100" value="${Math.round(s.sfxVolume * 100)}" class="w-24 accent-[#2ECC71]">
            <button id="togSfx" class="px-2.5 py-1 rounded-full ${s.sfxEnabled ? 'bg-emerald-500 text-white' : 'bg-slate-300 text-slate-700'} font-black text-xs cursor-pointer">${s.sfxEnabled ? 'ON' : 'OFF'}</button>
          </div>
        </div>

        <div class="flex items-center justify-between p-3 bg-white rounded-2xl border-2 border-slate-200">
          <span class="font-bold">Haptic Feedback</span>
          <button id="togHaptic" class="px-3 py-1 rounded-full ${s.hapticsEnabled ? 'bg-emerald-500 text-white' : 'bg-slate-300 text-slate-700'} font-black text-xs cursor-pointer">
            ${s.hapticsEnabled ? 'ON' : 'OFF'}
          </button>
        </div>

        <div class="flex items-center justify-between p-3 bg-white rounded-2xl border-2 border-slate-200">
          <span class="font-bold">Touch Controls</span>
          <button id="togTouch" class="px-3 py-1 rounded-full bg-sky-500 text-white font-black text-xs uppercase cursor-pointer">
            ${s.showTouchControls}
          </button>
        </div>

        <div class="p-3 bg-amber-50 rounded-2xl border-2 border-amber-300">
          <div class="flex items-center justify-between">
            <div>
              <span class="font-black text-[#1E2A4A] block">Dev Level Jumper</span>
              <span class="text-[10px] font-bold text-amber-800">Unlock & test any stage (1–500)</span>
            </div>
            <button id="togDev" class="px-3 py-1 rounded-full ${s.devLevelJumper ? 'bg-amber-500 text-white' : 'bg-slate-300 text-slate-700'} font-black text-xs cursor-pointer">
              ${s.devLevelJumper ? 'ON' : 'OFF'}
            </button>
          </div>
          <div id="devJumpPanel" class="${s.devLevelJumper ? 'mt-2.5 pt-2.5 border-t border-amber-200' : 'hidden'}">
            <div class="flex flex-wrap gap-1.5 mb-2">
              ${[1, 50, 151, 300, 500]
                .map(
                  (lv) =>
                    `<button data-jump="${lv}" class="px-2.5 py-1 rounded-xl bg-[#1E2A4A] text-amber-300 text-xs font-black hover:bg-slate-800 cursor-pointer">Lv ${lv}</button>`
                )
                .join('')}
            </div>
            <div class="flex gap-2">
              <input id="devCustomLv" type="number" min="1" max="${TOTAL_LEVELS}" value="${save.unlockedLevel}" class="w-24 px-2.5 py-1 rounded-xl border-2 border-amber-300 text-xs font-black text-[#1E2A4A]" />
              <button id="btnDevGo" class="flex-1 py-1 rounded-xl bg-emerald-500 text-white text-xs font-black uppercase cursor-pointer">GO TO LEVEL</button>
            </div>
          </div>
        </div>
      </div>

      <div class="mt-4 flex gap-2">
        <button id="btnResetSave" class="px-4 py-2.5 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-700 font-game font-black text-xs uppercase cursor-pointer">
          Reset Save
        </button>
        <button data-close class="flex-1 py-2.5 rounded-xl bg-[#1E2A4A] text-white font-game font-black text-sm uppercase tracking-wider shadow cursor-pointer">
          DONE
        </button>
      </div>
    </div>
  `;

  overlay.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', onClose));

  overlay.querySelector('#rngMusic')?.addEventListener('input', (e) => {
    save.settings.musicVolume = Number((e.target as HTMLInputElement).value) / 100;
    onSaveChanged();
  });
  overlay.querySelector('#rngSfx')?.addEventListener('input', (e) => {
    save.settings.sfxVolume = Number((e.target as HTMLInputElement).value) / 100;
    onSaveChanged();
  });
  overlay.querySelector('#togMusic')?.addEventListener('click', (e) => {
    save.settings.musicEnabled = !save.settings.musicEnabled;
    const btn = e.currentTarget as HTMLElement;
    btn.textContent = save.settings.musicEnabled ? 'ON' : 'OFF';
    btn.className = `px-2.5 py-1 rounded-full ${save.settings.musicEnabled ? 'bg-emerald-500 text-white' : 'bg-slate-300 text-slate-700'} font-black text-xs cursor-pointer`;
    onSaveChanged();
  });
  overlay.querySelector('#togSfx')?.addEventListener('click', (e) => {
    save.settings.sfxEnabled = !save.settings.sfxEnabled;
    const btn = e.currentTarget as HTMLElement;
    btn.textContent = save.settings.sfxEnabled ? 'ON' : 'OFF';
    btn.className = `px-2.5 py-1 rounded-full ${save.settings.sfxEnabled ? 'bg-emerald-500 text-white' : 'bg-slate-300 text-slate-700'} font-black text-xs cursor-pointer`;
    onSaveChanged();
  });
  overlay.querySelector('#togHaptic')?.addEventListener('click', (e) => {
    save.settings.hapticsEnabled = !save.settings.hapticsEnabled;
    const btn = e.currentTarget as HTMLElement;
    btn.textContent = save.settings.hapticsEnabled ? 'ON' : 'OFF';
    btn.className = `px-3 py-1 rounded-full ${save.settings.hapticsEnabled ? 'bg-emerald-500 text-white' : 'bg-slate-300 text-slate-700'} font-black text-xs cursor-pointer`;
    onSaveChanged();
  });
  overlay.querySelector('#togTouch')?.addEventListener('click', (e) => {
    const order: Array<'auto' | 'always' | 'off'> = ['auto', 'always', 'off'];
    const idx = order.indexOf(save.settings.showTouchControls);
    save.settings.showTouchControls = order[(idx + 1) % order.length];
    (e.currentTarget as HTMLElement).textContent = save.settings.showTouchControls;
    onSaveChanged();
  });
  overlay.querySelector('#togDev')?.addEventListener('click', (e) => {
    save.settings.devLevelJumper = !save.settings.devLevelJumper;
    const btn = e.currentTarget as HTMLElement;
    btn.textContent = save.settings.devLevelJumper ? 'ON' : 'OFF';
    btn.className = `px-3 py-1 rounded-full ${save.settings.devLevelJumper ? 'bg-amber-500 text-white' : 'bg-slate-300 text-slate-700'} font-black text-xs cursor-pointer`;
    const panel = overlay.querySelector('#devJumpPanel');
    if (panel) panel.className = save.settings.devLevelJumper ? 'mt-2.5 pt-2.5 border-t border-amber-200' : 'hidden';
    onSaveChanged();
  });

  overlay.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lv = Number((btn as HTMLElement).dataset.jump);
      onDevJump(lv);
    });
  });
  overlay.querySelector('#btnDevGo')?.addEventListener('click', () => {
    const val = Number((overlay.querySelector('#devCustomLv') as HTMLInputElement).value);
    const clamped = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(val || 1)));
    onDevJump(clamped);
  });

  let resetConfirm = false;
  overlay.querySelector('#btnResetSave')?.addEventListener('click', (e) => {
    const btn = e.currentTarget as HTMLElement;
    if (!resetConfirm) {
      resetConfirm = true;
      btn.textContent = 'TAP AGAIN TO CONFIRM';
      return;
    }
    onResetProgress();
  });

  return overlay;
}

export function renderDailyModal(
  save: SaveData,
  onPlayDaily: (levelId: number) => void,
  onClose: () => void
): HTMLElement {
  const dailyId = getDailyLevelId();
  const world = getWorldTheme(Math.floor((dailyId - 1) / 50) + 1);
  const completedToday = save.dailyCompletedDate === getTodayDateKey();

  const overlay = document.createElement('div');
  overlay.className =
    'fixed inset-0 z-50 bg-[#1E2A4A]/75 backdrop-blur-sm flex items-center justify-center p-4';

  overlay.innerHTML = `
    <div class="relative w-full max-w-md bg-gradient-to-b from-[#fffef7] to-[#f4eee1] rounded-[32px] border-[4.5px] border-[#131f38] tactile-card p-6 flex flex-col items-center text-center">
      <button data-close class="absolute -top-3.5 -right-3.5 w-10 h-10 rounded-full bg-[#FF2E4C] border-[3px] border-[#1E2A4A] text-white font-black text-lg flex items-center justify-center shadow-lg cursor-pointer">✕</button>
      <div class="px-4 py-1 rounded-full bg-[#1b2b4c] border-2 border-[#ffb300] text-amber-200 text-xs font-black tracking-widest uppercase mb-2">
        ⚡ DAILY CHALLENGE • ${getTodayDateKey()}
      </div>
      <h2 class="font-game text-3xl font-black text-[#131f38] uppercase">STAGE ${dailyId}</h2>
      <p class="text-xs font-extrabold text-amber-700 uppercase tracking-wider mt-0.5">WORLD ${world.id} • ${world.name}</p>

      <div class="w-full grid grid-cols-2 gap-3 my-4">
        <div class="bg-[#f4ebd9] border-2 border-[#c5b597] rounded-2xl p-3">
          <span class="text-[10px] font-bold text-slate-500 uppercase block">DAILY STREAK</span>
          <span class="text-xl font-black text-[#131f38]">🔥 ${save.dailyStreak} DAYS</span>
        </div>
        <div class="bg-[#f4ebd9] border-2 border-[#c5b597] rounded-2xl p-3">
          <span class="text-[10px] font-bold text-slate-500 uppercase block">STATUS</span>
          <span class="text-base font-black ${completedToday ? 'text-emerald-600' : 'text-amber-600'}">${completedToday ? 'CLEARED ✓' : 'READY!'}</span>
        </div>
      </div>

      <button id="btnStartDaily" class="tactile-btn-green w-full py-3.5 rounded-2xl border-[3.5px] border-[#0d3b1b] text-white font-game text-xl font-black uppercase tracking-wider cursor-pointer">
        ▶ PLAY DAILY STAGE
      </button>
    </div>
  `;

  overlay.querySelector('[data-close]')?.addEventListener('click', onClose);
  overlay.querySelector('#btnStartDaily')?.addEventListener('click', () => onPlayDaily(dailyId));
  return overlay;
}

export function renderVictoryModal(
  result: WinResult,
  skinId: string,
  isNewBestTime: boolean,
  newlyUnlockedSkins: string[],
  onRetry: () => void,
  onStages: () => void,
  onNextLevel: () => void
): HTMLElement {
  const worldId = Math.floor((result.levelId - 1) / 50) + 1;
  const world = getWorldTheme(worldId);

  const overlay = document.createElement('div');
  overlay.className =
    'fixed inset-0 z-50 bg-[#081226]/70 backdrop-blur-[4px] flex items-center justify-center p-3 sm:p-5';

  const starSvg = (earned: boolean, sizeCls: string, extraCls: string) =>
    earned
      ? `<div class="${extraCls}"><svg class="${sizeCls} drop-shadow-[0_6px_0_#9a5700]" fill="#FBC02D" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" stroke="#10192e" stroke-linejoin="round" stroke-width="1.8"/></svg></div>`
      : `<div class="${extraCls} opacity-70"><svg class="${sizeCls} drop-shadow-[0_5px_0_#141f36]" fill="#303f5e" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" stroke="#10192e" stroke-linejoin="round" stroke-width="1.8"/></svg></div>`;

  overlay.innerHTML = `
    <canvas id="victoryConfetti" class="absolute inset-0 pointer-events-none w-full h-full"></canvas>
    <div class="relative w-full max-w-[580px] bg-gradient-to-b from-[#fffef7] to-[#f4eee1] rounded-[34px] border-[5px] border-[#131f38] tactile-card z-20 pt-14 pb-5 px-5 sm:px-7 flex flex-col items-center mt-6">
      <div class="absolute -top-20 w-72 h-72 rounded-full pointer-events-none opacity-25 anim-ray-spin flex items-center justify-center overflow-hidden">
        <div class="w-full h-full bg-[conic-gradient(from_0deg,transparent_0deg,rgba(255,215,0,0.8)_20deg,transparent_40deg,rgba(255,215,0,0.8)_60deg,transparent_80deg,rgba(255,215,0,0.8)_100deg,transparent_120deg,rgba(255,215,0,0.8)_140deg,transparent_160deg,rgba(255,215,0,0.8)_180deg,transparent_200deg,rgba(255,215,0,0.8)_220deg,transparent_240deg,rgba(255,215,0,0.8)_260deg,transparent_280deg,rgba(255,215,0,0.8)_300deg,transparent_320deg,rgba(255,215,0,0.8)_340deg,transparent_360deg)]"></div>
      </div>

      <div class="absolute -top-14 -right-4 sm:-right-6 animate-mascot z-30">
        ${renderBallAvatarHtml(skinId, 'w-20 h-20 sm:w-24 sm:h-24', false, true)}
      </div>

      <div class="absolute -top-14 flex items-end justify-center gap-3 z-20">
        ${starSvg(result.stars >= 1, 'w-14 h-14', 'anim-star-pop-1 -rotate-[10deg]')}
        ${starSvg(result.stars >= 2, 'w-18 h-18', 'anim-star-pop-2 -translate-y-2 scale-110 glow-gold')}
        ${starSvg(result.stars >= 3, 'w-14 h-14', 'anim-star-pop-3 rotate-[10deg]')}
      </div>

      <div class="relative w-full max-w-[440px] -mt-4 mb-2 flex flex-col items-center">
        <div class="w-full py-2 px-5 rounded-2xl bg-gradient-to-b from-[#ffd54f] via-[#ffb300] to-[#f57c00] border-[3.5px] border-[#131f38] gold-ribbon-shadow flex items-center justify-center relative overflow-hidden">
          <div class="absolute top-0 left-0 right-0 h-1/2 bg-gradient-to-b from-white/55 to-transparent pointer-events-none"></div>
          <h1 class="text-2xl sm:text-3xl font-black text-white uppercase tracking-wider text-center arcade-title-shadow arcade-text-white-stroke">
            STAGE ${String(result.levelId).padStart(2, '0')} CLEARED!
          </h1>
        </div>
        <div class="mt-1 px-4 py-0.5 rounded-full bg-[#1b2b4c] border-2 border-[#ffb300] flex items-center gap-1.5">
          <span class="w-2 h-2 rounded-full bg-[#3ae374]"></span>
          <span class="text-[11px] font-extrabold tracking-widest text-amber-200 uppercase">WORLD ${world.id} • ${world.name}</span>
        </div>
      </div>

      <div class="w-full space-y-2 my-2">
        <div class="w-full bg-[#f4ebd9] border-2 border-[#c5b597] rounded-2xl px-4 py-2 flex items-center justify-between">
          <div>
            <span class="text-[10px] font-bold text-slate-500 uppercase block">CLEAR TIME</span>
            <span class="text-lg font-black text-[#15233e]">${formatTime(result.elapsed)}</span>
          </div>
          ${
            isNewBestTime
              ? '<span class="px-3 py-1 bg-gradient-to-r from-emerald-500 to-teal-500 border border-[#0d592f] rounded-full text-[11px] font-extrabold text-white uppercase">⚡ NEW BEST!</span>'
              : ''
          }
        </div>

        <div class="w-full bg-[#f4ebd9] border-2 border-[#c5b597] rounded-2xl px-4 py-2 flex items-center justify-between">
          <div>
            <span class="text-[10px] font-bold text-slate-500 uppercase block">RINGS COLLECTED</span>
            <span class="text-lg font-black text-[#15233e]">${result.ringsCollected} / ${result.totalRings}</span>
          </div>
          <span class="px-3 py-1 bg-gradient-to-r from-amber-400 to-yellow-500 border border-amber-800 rounded-full text-[11px] font-black text-amber-950 uppercase">★ PERFECT!</span>
        </div>

        <div class="w-full bg-[#f4ebd9] border-2 border-[#c5b597] rounded-2xl px-4 py-2 flex items-center justify-between">
          <div>
            <span class="text-[10px] font-bold text-slate-500 uppercase block">NO-DEATH BONUS</span>
            <span class="text-lg font-black ${result.noDeath ? 'text-emerald-600' : 'text-slate-400'}">${result.noDeath ? '+500 PTS' : '+0 PTS'}</span>
          </div>
          ${
            newlyUnlockedSkins.length > 0
              ? `<span class="px-3 py-1 bg-[#FF2E4C] rounded-full text-[11px] font-black text-white uppercase animate-pulse">🎁 NEW SKIN UNLOCKED!</span>`
              : `<span class="text-xs font-black text-slate-500 uppercase">STAGE REWARD</span>`
          }
        </div>

        <div class="w-full bg-gradient-to-r from-[#172544] via-[#1e325c] to-[#172544] rounded-2xl p-2.5 border-2 border-[#2b4478] flex items-center justify-between text-white">
          <span class="text-sm font-extrabold text-amber-300 uppercase pl-1">🏆 TOTAL SCORE</span>
          <span class="text-2xl font-black text-white tracking-wider pr-1">${result.score.toLocaleString()} <span class="text-xs text-amber-400">PTS</span></span>
        </div>
      </div>

      <div class="w-full grid grid-cols-12 gap-2.5 mt-2">
        <button id="btnVictoryRetry" class="col-span-3 h-14 rounded-2xl bg-gradient-to-b from-[#38bdf8] via-[#0ea5e9] to-[#0284c7] border-[3px] border-[#0c253b] tactile-btn-blue flex flex-col items-center justify-center cursor-pointer text-white">
          <span class="text-lg font-black">↻</span>
          <span class="text-[9px] font-black uppercase">RETRY</span>
        </button>
        <button id="btnVictoryStages" class="col-span-3 h-14 rounded-2xl bg-gradient-to-b from-[#fcd34d] via-[#f59e0b] to-[#d97706] border-[3px] border-[#592c00] tactile-btn-gold flex flex-col items-center justify-center cursor-pointer text-amber-950">
          <span class="text-lg font-black">▦</span>
          <span class="text-[9px] font-black uppercase">STAGES</span>
        </button>
        <button id="btnVictoryNext" class="col-span-6 h-14 rounded-2xl border-[3.5px] border-[#0d3b1b] tactile-btn-green flex items-center justify-center gap-2 px-4 cursor-pointer">
          <div class="flex flex-col items-start leading-tight">
            <span class="text-base sm:text-lg font-black text-white tracking-wider arcade-text-stroke uppercase">
              ${result.levelId < TOTAL_LEVELS ? 'NEXT LEVEL ▶' : '500 COMPLETE! ★'}
            </span>
            <span class="text-[10px] font-black text-emerald-950 uppercase tracking-widest -mt-0.5">
              ${result.levelId < TOTAL_LEVELS ? `STAGE ${String(result.levelId + 1).padStart(2, '0')}` : 'OVERDRIVE MASTER'}
            </span>
          </div>
        </button>
      </div>
    </div>
  `;

  overlay.querySelector('#btnVictoryRetry')?.addEventListener('click', onRetry);
  overlay.querySelector('#btnVictoryStages')?.addEventListener('click', onStages);
  overlay.querySelector('#btnVictoryNext')?.addEventListener('click', onNextLevel);

  // Confetti particle burst
  const canvas = overlay.querySelector('#victoryConfetti') as HTMLCanvasElement | null;
  if (canvas) {
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const resize = () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      };
      resize();
      const colors = ['#f59e0b', '#10b981', '#38bdf8', '#ec4899', '#f43f5e', '#fbbf24', '#ffffff'];
      const parts = Array.from({ length: 56 }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height - 250,
        size: Math.random() * 8 + 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        vx: (Math.random() - 0.5) * 2.5,
        vy: Math.random() * 2.4 + 1.5,
        rot: Math.random() * Math.PI * 2,
      }));
      let anim = 0;
      const tick = () => {
        if (!overlay.isConnected) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (const p of parts) {
          p.x += p.vx;
          p.y += p.vy;
          p.rot += 0.08;
          if (p.y > canvas.height + 20) {
            p.y = -20;
            p.x = Math.random() * canvas.width;
          }
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
          ctx.restore();
        }
        anim = requestAnimationFrame(tick);
      };
      anim = requestAnimationFrame(tick);
      void anim;
    }
  }

  return overlay;
}
