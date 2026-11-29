import { sound } from '../audio/SoundEngine';
import { getWorldTheme, WORLDS } from '../data/worlds';
import { LEVELS_PER_WORLD, TOTAL_WORLDS } from '../engine/constants';
import { SaveData } from '../engine/types';
import { generateLevel } from '../levels/generator';
import { getTotalStars, getWorldStars } from '../storage/saveManager';
import { formatTime, renderBallAvatarHtml } from './components/RedBallSvg';

export interface LevelSelectCallbacks {
  onBack: () => void;
  onStartLevel: (levelId: number) => void;
  onToggleAudio: () => void;
}

export function renderLevelSelectScreen(
  save: SaveData,
  initialWorldId: number,
  initialPage: number,
  cb: LevelSelectCallbacks
): HTMLElement {
  let selectedWorldId = Math.max(1, Math.min(TOTAL_WORLDS, initialWorldId));
  let selectedPage = Math.max(0, Math.min(4, initialPage)); // 5 pages x 10 levels = 50 per world

  const root = document.createElement('div');
  root.className = 'bg-slate-950 flex items-center justify-center w-full h-full p-0 md:p-4 overflow-hidden';

  const draw = () => {
    const world = getWorldTheme(selectedWorldId);
    const totalStars = getTotalStars(save);
    const worldStars = getWorldStars(save, selectedWorldId);
    const startLv = (selectedWorldId - 1) * LEVELS_PER_WORLD + 1;
    const endLv = selectedWorldId * LEVELS_PER_WORLD;

    let clearedInWorld = 0;
    for (let id = startLv; id <= endLv; id++) {
      if (save.records[id]) clearedInWorld++;
    }
    const zonePct = Math.round((clearedInWorld / LEVELS_PER_WORLD) * 100);

    const pageStart = startLv + selectedPage * 10;
    const pageEnd = pageStart + 9;
    const effectiveUnlocked = save.settings.devLevelJumper ? 500 : save.unlockedLevel;

    root.innerHTML = `
      <main class="relative w-full h-full md:max-w-[1180px] md:h-auto md:aspect-[16/9] md:max-h-[96vh] md:rounded-3xl overflow-hidden md:border-[6px] border-[#0d1527] shadow-[0_20px_50px_rgba(0,0,0,0.8)] select-none flex flex-col justify-between"
            style="background: linear-gradient(180deg, ${world.skyTop} 0%, ${world.skyMid} 60%, ${world.skyBottom} 100%);">

        <!-- Scenery Backdrop -->
        <div class="absolute inset-0 pointer-events-none">
          <div class="absolute -bottom-10 -left-20 w-[60%] h-72 rounded-[100%] opacity-45" style="background:${world.hillFar}"></div>
          <div class="absolute -bottom-12 -right-20 w-[65%] h-80 rounded-[100%] opacity-55" style="background:${world.hillNear}"></div>
          <div class="absolute bottom-0 left-0 right-0 h-28 rounded-t-[50%_20px]" style="background: linear-gradient(180deg, ${world.groundTop}, ${world.groundBorder});">
            <div class="absolute bottom-0 left-0 right-0 h-8 border-t-4 border-black/30 opacity-85" style="background:${world.groundBody}"></div>
          </div>
        </div>

        <!-- HEADER -->
        <header class="relative z-20 flex items-center justify-between px-4 sm:px-6 pt-3 sm:pt-4 pb-1 gap-2">
          <div class="flex items-center gap-2 sm:gap-3">
            <button id="btnBackMenu" aria-label="Go Back" class="arcade-btn btn-amber-tactile w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center text-white cursor-pointer">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.5" viewBox="0 0 24 24">
                <line x1="19" x2="6" y1="12" y2="12"></line>
                <polyline points="12 18 6 12 12 6"></polyline>
              </svg>
            </button>
            <div class="hidden lg:flex items-center bg-[#ef4444] border-[3px] border-[#0f172a] shadow-[0_4px_0_#991b1b] rounded-full px-3 py-1 text-white font-extrabold text-xs">
              <span class="text-yellow-200 mr-1.5 font-black">WORLD ${world.id}</span> • LV ${startLv}–${endLv}
            </div>
          </div>

          <!-- Center 3D Golden World Banner -->
          <div class="relative bg-gradient-to-b from-[#fef08a] via-[#f59e0b] to-[#d97706] border-[3.5px] border-[#151e36] px-4 sm:px-8 py-1.5 rounded-2xl shadow-[0_6px_0_#78350f,0_10px_16px_rgba(0,0,0,0.35)] flex items-center gap-2">
            <div class="sheen-overlay"></div>
            <span class="text-[10px] sm:text-xs text-amber-950 font-black uppercase bg-amber-300/80 px-2 py-0.5 rounded-md border border-amber-500/50">W${world.id}</span>
            <h1 class="text-base sm:text-2xl font-black text-white text-stroke-md uppercase tracking-wider text-shadow-3d truncate max-w-[200px] sm:max-w-none">
              ${world.icon} ${world.name}
            </h1>
          </div>

          <div class="flex items-center gap-2">
            <div class="flex items-center bg-white border-[3px] border-[#0f172a] rounded-full pl-1.5 pr-2.5 py-1 shadow-[0_4px_0_#0f172a]">
              <div class="w-6 h-6 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-300 border-2 border-[#0f172a] flex items-center justify-center text-xs text-white font-black">★</div>
              <div class="ml-1.5 flex flex-col leading-tight">
                <span class="text-[8px] font-black text-slate-400 uppercase">WORLD</span>
                <span class="text-xs font-black text-[#0f172a] leading-none">${worldStars}<span class="text-slate-400 text-[10px]">/150</span></span>
              </div>
            </div>

            <button id="btnLvlAudio" class="arcade-btn btn-blue-tactile w-10 h-10 rounded-xl flex items-center justify-center text-white cursor-pointer ${save.settings.sfxEnabled ? '' : 'opacity-60'}">
              <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414z"/>
              </svg>
            </button>
          </div>
        </header>

        <!-- FROSTED LEVEL GRID CARD -->
        <section class="relative z-10 mx-auto w-[95%] max-w-[1040px] my-auto flex flex-col items-center">
          <div class="relative w-full bg-white/85 backdrop-blur-md rounded-3xl border-[4px] border-[#0f172a] p-3 sm:p-5 shadow-[0_10px_0_#1e293b,0_18px_24px_rgba(0,0,0,0.35)]">
            
            <!-- Board Header + Pagination -->
            <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2.5 border-b-2 border-slate-300/80 px-1">
              <div class="flex items-center gap-2">
                <span class="w-3 h-3 rounded-full bg-emerald-500 border border-[#0f172a]"></span>
                <span class="text-xs sm:text-sm font-extrabold text-slate-800 uppercase">Stages ${pageStart}–${pageEnd}</span>
                <span class="text-[11px] font-black text-amber-700 bg-amber-100 border border-amber-300 px-2.5 py-0.5 rounded-full">
                  ${zonePct}% CLEARED
                </span>
              </div>

              <!-- 5-Page World Pagination (10 levels per page = 50 levels per world) -->
              <div class="flex items-center gap-1.5">
                ${[0, 1, 2, 3, 4]
                  .map((p) => {
                    const pS = startLv + p * 10;
                    const pE = pS + 9;
                    const active = p === selectedPage;
                    return `<button data-page="${p}" class="px-2.5 py-1 rounded-xl text-[11px] font-black border-2 transition-all cursor-pointer ${
                      active
                        ? 'bg-[#FF2E4C] text-white border-[#0f172a] shadow-[0_2px_0_#7A0517]'
                        : 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200'
                    }">${pS}–${pE}</button>`;
                  })
                  .join('')}
              </div>
            </div>

            <!-- 5x2 Grid (10 Stages) -->
            <div class="grid grid-cols-2 sm:grid-cols-5 gap-2.5 sm:gap-3.5 pt-6">
              ${Array.from({ length: 10 }, (_, idx) => {
                const lvId = pageStart + idx;
                const rec = save.records[lvId];
                const isDone = Boolean(rec);
                const isCurrent = lvId === save.unlockedLevel;
                const isUnlocked = lvId <= effectiveUnlocked;
                const isBoss = lvId % 50 === 0;
                const isMiniBoss = !isBoss && lvId % 10 === 0;

                if (isCurrent) {
                  return `
                    <article data-lv="${lvId}" class="arcade-btn level-card-current relative rounded-2xl p-2 flex flex-col items-center justify-between h-24 sm:h-28">
                      <div class="sheen-overlay"></div>
                      <div class="hidden sm:flex absolute -top-9 flex-col items-center z-30 pointer-events-none animate-mascot">
                        <span class="bg-[#22c55e] text-white border-2 border-[#0f172a] text-[8px] font-black uppercase px-2 rounded-full mb-[-4px] z-10">READY!</span>
                        ${renderBallAvatarHtml(save.equippedSkin, 'w-10 h-10', false, false)}
                      </div>
                      <div class="flex items-center gap-1 mt-0.5">
                        <span class="text-xl sm:text-2xl font-black text-white text-stroke-md">${String(lvId).padStart(2, '0')}</span>
                        ${isBoss ? '<span class="bg-red-600 text-white text-[8px] font-black px-1 rounded border border-black">BOSS</span>' : isMiniBoss ? '<span class="bg-amber-900 text-amber-200 text-[8px] font-black px-1 rounded">⚡</span>' : ''}
                      </div>
                      <div class="text-white/50 text-xs">${rec ? '★'.repeat(rec.stars) : '☆☆☆'}</div>
                      <div class="w-full bg-[#16a34a] rounded-lg py-0.5 border-2 border-[#0f172a] text-center text-[10px] font-black text-white uppercase tracking-wider">
                        ▶ PLAY!
                      </div>
                    </article>
                  `;
                }

                if (isDone || isUnlocked) {
                  const stars = rec?.stars ?? 0;
                  return `
                    <article data-lv="${lvId}" class="arcade-btn level-card-done relative rounded-2xl p-2 flex flex-col items-center justify-between h-24 sm:h-28">
                      <div class="sheen-overlay"></div>
                      <div class="flex items-center gap-1">
                        <span class="text-xl sm:text-2xl font-black text-white text-stroke-md">${String(lvId).padStart(2, '0')}</span>
                        ${isBoss ? '<span class="bg-red-600 text-white text-[8px] font-black px-1 rounded border border-black">BOSS</span>' : isMiniBoss ? '<span class="bg-amber-400 text-slate-900 text-[8px] font-black px-1 rounded">⚡</span>' : ''}
                      </div>
                      <div class="flex items-center gap-0.5">
                        ${[1, 2, 3].map((s) => `<span class="text-sm ${s <= stars ? 'text-yellow-300' : 'text-slate-400/50'}">★</span>`).join('')}
                      </div>
                      <div class="w-full bg-[#034d75]/80 rounded-lg py-0.5 border border-sky-400/40 text-center">
                        <span class="text-[10px] font-black text-sky-100">${rec ? `⏱ ${formatTime(rec.bestTime)}` : 'UNLOCKED'}</span>
                      </div>
                    </article>
                  `;
                }

                return `
                  <article class="level-card-locked relative rounded-2xl p-2 flex flex-col items-center justify-between h-24 sm:h-28">
                    <div class="sheen-overlay"></div>
                    <div class="flex items-center gap-1">
                      <span class="text-xl sm:text-2xl font-black text-slate-400/80 text-stroke-sm">${String(lvId).padStart(2, '0')}</span>
                      ${isBoss ? '<span class="bg-red-900/80 text-red-300 text-[8px] font-black px-1 rounded border border-red-500/50 uppercase">BOSS</span>' : ''}
                    </div>
                    <div class="w-7 h-7 bg-slate-700 rounded-xl border-2 border-slate-900 flex items-center justify-center text-amber-400 text-xs">🔒</div>
                    <div class="w-full bg-slate-800/80 rounded-lg py-0.5 text-center">
                      <span class="text-[9px] font-bold text-slate-300">Beat Lv ${lvId - 1}</span>
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
          </div>
        </section>

        <!-- BOTTOM WORLD-SWITCHER PILL (10 Worlds) -->
        <footer class="relative z-20 pb-3 sm:pb-4 pt-1 px-4 flex items-center justify-center">
          <nav class="flex items-center gap-2 bg-[#0f172a]/90 backdrop-blur-md border-[3px] border-[#1e293b] p-1.5 rounded-2xl shadow-[0_6px_12px_rgba(0,0,0,0.45)] max-w-full overflow-x-auto">
            <button id="btnPrevWorld" class="w-8 h-8 shrink-0 rounded-xl bg-slate-800 border-2 border-slate-700 text-white flex items-center justify-center cursor-pointer disabled:opacity-35" ${selectedWorldId <= 1 ? 'disabled' : ''}>◀</button>
            <div class="flex items-center gap-1.5 overflow-x-auto px-1">
              ${WORLDS.map((w) => {
                const wStart = (w.id - 1) * 50 + 1;
                const wUnlocked = wStart <= effectiveUnlocked;
                const active = w.id === selectedWorldId;
                return `
                  <button data-world="${w.id}" class="shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                    active
                      ? 'bg-emerald-600 border-emerald-300 text-white shadow-[0_2px_0_#065f46]'
                      : wUnlocked
                      ? 'bg-slate-700 border-slate-500 text-slate-100 hover:bg-slate-600'
                      : 'bg-slate-800 border-slate-700 text-slate-400'
                  }" title="World ${w.id}: ${w.name}">
                    <span>${w.icon}</span>
                    <span>W${w.id}</span>
                  </button>
                `;
              }).join('')}
            </div>
            <button id="btnNextWorld" class="w-8 h-8 shrink-0 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 border-2 border-[#0f172a] text-slate-950 flex items-center justify-center cursor-pointer disabled:opacity-35" ${selectedWorldId >= TOTAL_WORLDS ? 'disabled' : ''}>▶</button>
          </nav>
          <div class="hidden xl:flex absolute right-6 items-center gap-2 bg-[#0f172a]/75 px-3 py-1 rounded-full text-amber-300 text-xs font-black">
            ★ ${totalStars} / 1500
          </div>
        </footer>

        <!-- LEVEL PREVIEW MODAL -->
        <div id="lvPreviewModal" class="hidden absolute inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"></div>
      </main>
    `;

    root.querySelector('#btnBackMenu')?.addEventListener('click', () => {
      sound.playClick();
      cb.onBack();
    });
    root.querySelector('#btnLvlAudio')?.addEventListener('click', () => {
      cb.onToggleAudio();
      draw();
    });
    root.querySelector('#btnPrevWorld')?.addEventListener('click', () => {
      if (selectedWorldId > 1) {
        sound.playClick();
        selectedWorldId--;
        selectedPage = 0;
        draw();
      }
    });
    root.querySelector('#btnNextWorld')?.addEventListener('click', () => {
      if (selectedWorldId < TOTAL_WORLDS) {
        sound.playClick();
        selectedWorldId++;
        selectedPage = 0;
        draw();
      }
    });
    root.querySelectorAll('[data-world]').forEach((b) => {
      b.addEventListener('click', () => {
        sound.playClick();
        selectedWorldId = Number((b as HTMLElement).dataset.world);
        selectedPage = 0;
        draw();
      });
    });
    root.querySelectorAll('[data-page]').forEach((b) => {
      b.addEventListener('click', () => {
        sound.playClick();
        selectedPage = Number((b as HTMLElement).dataset.page);
        draw();
      });
    });

    root.querySelectorAll('[data-lv]').forEach((card) => {
      card.addEventListener('click', () => {
        const lvId = Number((card as HTMLElement).dataset.lv);
        sound.playClick();
        openPreviewModal(lvId);
      });
    });
  };

  const openPreviewModal = (lvId: number) => {
    const modal = root.querySelector('#lvPreviewModal') as HTMLElement | null;
    if (!modal) return;
    const lvData = generateLevel(lvId);
    const world = getWorldTheme(lvData.worldId);
    const rec = save.records[lvId];

    modal.innerHTML = `
      <div class="relative w-full max-w-md bg-gradient-to-b from-[#ffffff] to-[#e2e8f0] rounded-3xl border-[4.5px] border-[#0f172a] shadow-[0_20px_40px_rgba(0,0,0,0.6)] p-6 flex flex-col items-center text-center">
        <button id="btnClosePrev" class="absolute -top-3 -right-3 w-10 h-10 rounded-full bg-rose-500 border-[3px] border-[#0f172a] text-white font-black text-lg flex items-center justify-center cursor-pointer">✕</button>
        <span class="text-xs font-black text-amber-600 tracking-widest uppercase bg-amber-100 border border-amber-300 px-3 py-1 rounded-full mb-2">
          WORLD ${world.id} • ${world.name}
        </span>
        <h2 class="text-2xl sm:text-3xl font-black text-slate-900 uppercase tracking-wide">
          STAGE ${String(lvId).padStart(2, '0')}: ${lvData.name}
        </h2>
        <div class="w-full bg-slate-100 border-2 border-slate-300 rounded-2xl p-3 my-4 text-left flex flex-col gap-2 text-xs font-bold text-slate-700">
          <div class="flex justify-between"><span>★ Collect All Golden Rings</span><span class="text-amber-600 font-black">${lvData.rings.length} RINGS</span></div>
          <div class="flex justify-between"><span>★ Beat Par Time</span><span class="text-sky-700 font-black">&lt; ${formatTime(lvData.parTime)}</span></div>
          <div class="flex justify-between"><span>★ Your Best Time</span><span class="text-emerald-600 font-black">${rec ? formatTime(rec.bestTime) : '--:--.-'}</span></div>
        </div>
        <button id="btnLaunchStage" class="arcade-btn w-full py-3.5 px-6 rounded-2xl bg-gradient-to-b from-[#4ade80] via-[#22c55e] to-[#15803d] border-[3.5px] border-[#0f172a] shadow-[0_6px_0_#14532d] text-white font-black text-xl uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer">
          ▶ START OVERDRIVE
        </button>
      </div>
    `;
    modal.classList.remove('hidden');
    modal.querySelector('#btnClosePrev')?.addEventListener('click', () => modal.classList.add('hidden'));
    modal.querySelector('#btnLaunchStage')?.addEventListener('click', () => {
      modal.classList.add('hidden');
      cb.onStartLevel(lvId);
    });
  };

  draw();
  return root;
}
