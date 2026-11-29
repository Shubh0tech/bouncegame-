import { sound } from '../audio/SoundEngine';
import { getWorldTheme } from '../data/worlds';
import { TOTAL_LEVELS } from '../engine/constants';
import { SaveData } from '../engine/types';
import { getDailyLevelId, getTodayDateKey, getTotalStars } from '../storage/saveManager';
import { renderBallAvatarHtml } from './components/RedBallSvg';

export interface TitleCallbacks {
  onPlayContinue: () => void;
  onOpenLevels: () => void;
  onOpenSkins: () => void;
  onOpenSettings: () => void;
  onOpenDaily: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
}

export function renderTitleScreen(save: SaveData, cb: TitleCallbacks): HTMLElement {
  const totalStars = getTotalStars(save);
  const currentLv = save.unlockedLevel;
  const worldId = Math.floor((currentLv - 1) / 50) + 1;
  const world = getWorldTheme(worldId);
  const dailyDone = save.dailyCompletedDate === getTodayDateKey();
  const dailyId = getDailyLevelId();

  const root = document.createElement('div');
  root.className = 'bg-slate-900 text-slate-800 flex items-center justify-center w-full h-full p-0 md:p-4';

  root.innerHTML = `
    <div class="relative w-full h-full md:max-w-[1240px] md:h-auto md:aspect-[16/9] md:max-h-[96vh] bg-gradient-to-b from-[#2EB5FF] via-[#75CEFF] to-[#D6F4FF] overflow-hidden rounded-none md:rounded-3xl shadow-2xl border-0 md:border-4 border-[#1E2A4A] flex flex-col justify-between select-none">
      
      <!-- BACKGROUND PARALLAX SCENERY (1:1 Stitch MCP) -->
      <div class="absolute inset-0 pointer-events-none overflow-hidden">
        <div class="absolute -top-32 -left-20 w-96 h-96 bg-amber-200/25 rounded-full blur-3xl"></div>

        <!-- Cloud Left -->
        <div class="anim-cloud-1 absolute top-8 left-12 opacity-90">
          <svg width="200" height="82" viewBox="0 0 220 90" fill="none">
            <path d="M40 70C20 70 5 55 5 38C5 22 18 10 35 10C38 10 42 11 45 12C54 5 66 0 80 0C102 0 120 12 126 30C132 26 140 24 148 24C168 24 185 38 188 56C192 55 197 54 202 54C212 54 220 61 220 70C220 80 211 88 200 88H40C25 88 15 80 40 70Z" fill="white" fill-opacity="0.95"/>
          </svg>
        </div>

        <!-- Cloud Right -->
        <div class="anim-cloud-2 absolute top-14 right-20 opacity-85">
          <svg width="170" height="70" viewBox="0 0 180 75" fill="none">
            <path d="M30 60C15 60 2 48 2 34C2 20 14 10 28 10C30 10 33 11 36 12C43 5 54 0 65 0C83 0 98 10 103 25C108 22 115 20 122 20C138 20 152 32 154 47C158 46 162 45 166 45C174 45 180 51 180 58C180 66 173 72 164 72H30C18 72 10 65 30 60Z" fill="white" fill-opacity="0.9"/>
          </svg>
        </div>

        <!-- Distant Soft Hills -->
        <svg class="absolute bottom-16 -left-10 w-[120%] h-56" viewBox="0 0 1400 350" preserveAspectRatio="none">
          <path d="M0,180 Q280,70 620,150 T1260,110 Q1380,130 1450,180 L1450,350 L0,350 Z" fill="#8CE177" opacity="0.6"/>
        </svg>

        <!-- Midground Rolling Hills -->
        <svg class="absolute bottom-6 -left-6 w-[115%] h-56" viewBox="0 0 1400 350" preserveAspectRatio="none">
          <path d="M0,210 Q320,110 700,200 T1400,160 L1400,350 L0,350 Z" fill="#4CD768" opacity="0.9"/>
          <circle cx="210" cy="245" r="5" fill="#FFE552"/>
          <circle cx="580" cy="235" r="5" fill="#FFFFFF"/>
          <circle cx="950" cy="215" r="5" fill="#FFE552"/>
        </svg>

        <!-- Foreground Grass Turf + Dirt -->
        <div class="absolute bottom-0 left-0 right-0 h-24 sm:h-28 bg-gradient-to-b from-[#2ECC71] to-[#1EA855] border-t-8 border-[#A6F77B]">
          <div class="absolute bottom-0 left-0 right-0 h-12 sm:h-14 bg-gradient-to-b from-[#A05C2F] to-[#783F19] border-t-4 border-[#613313] flex items-center justify-around px-8 opacity-95">
            <span class="w-4 h-3 bg-[#693412] rounded-full inline-block"></span>
            <span class="w-6 h-4 bg-[#57290c] rounded-full inline-block"></span>
            <span class="w-5 h-3 bg-[#57290c] rounded-full inline-block"></span>
            <span class="w-7 h-4 bg-[#693412] rounded-full inline-block"></span>
          </div>
        </div>

        <!-- Classic Red Brick Blocks Left -->
        <div class="hidden sm:flex absolute bottom-24 sm:bottom-28 left-12 space-x-1.5 z-10 drop-shadow-lg">
          <div class="w-12 h-12 rounded-xl bg-gradient-to-b from-[#FF6B4A] to-[#D9381E] border-4 border-[#8B1C0B] relative flex items-center justify-center">
            <div class="w-4 h-4 rounded-full border-2 border-amber-300 bg-amber-400 flex items-center justify-center"><span class="text-[9px] font-black text-[#8B1C0B]">★</span></div>
          </div>
          <div class="w-12 h-12 rounded-xl bg-gradient-to-b from-[#FF6B4A] to-[#D9381E] border-4 border-[#8B1C0B]"></div>
          <div class="w-12 h-12 rounded-xl bg-gradient-to-b from-[#FF6B4A] to-[#D9381E] border-4 border-[#8B1C0B]"></div>
        </div>

        <!-- Floating Golden Rings -->
        <div class="anim-ring-1 hidden sm:block absolute bottom-44 left-24 z-10">
          <div class="w-10 h-12 rounded-full border-[5px] border-[#FFC82C] shadow-[0_0_12px_#FFC82C]"></div>
        </div>
        <div class="anim-ring-2 hidden sm:block absolute bottom-48 right-28 z-10">
          <div class="w-9 h-11 rounded-full border-[5px] border-[#FFC82C] shadow-[0_0_12px_#FFC82C]"></div>
        </div>

        <!-- Spring Pad Right -->
        <div class="hidden sm:flex absolute bottom-28 right-20 z-10 flex-col items-center">
          <div class="w-14 h-4 bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 rounded-t-lg border-2 border-amber-700 shadow-md"></div>
          <div class="w-8 h-5 border-x-4 border-slate-700"></div>
          <div class="w-16 h-3 bg-slate-800 rounded-b-lg"></div>
        </div>

        <!-- Hero Red Bounce Ball Character -->
        <div id="heroMascotWrap" class="hidden md:flex absolute bottom-24 left-[21%] -translate-x-1/2 z-20 flex-col items-center pointer-events-auto cursor-pointer">
          <div class="anim-shadow-pulse w-28 h-6 bg-[#0F5A28]/50 rounded-full blur-[2px] mt-40"></div>
          <div id="heroBallBounce" class="anim-bounce-ball absolute top-0">
            ${renderBallAvatarHtml(save.equippedSkin, 'w-32 h-32', true, false)}
          </div>
        </div>
      </div>

      <!-- TOP HUD BAR -->
      <header class="relative z-30 px-4 sm:px-6 pt-4 sm:pt-5 flex items-center justify-between gap-2">
        <div class="flex items-center flex-wrap gap-2 sm:gap-3">
          <!-- Stars Pill -->
          <button id="btnTitleStars" class="pill-hud flex items-center bg-[#FFFDF7] border-[3px] border-[#1E2A4A] rounded-full pl-2 pr-3.5 py-1 shadow-lg hover:scale-105 transition-transform cursor-pointer">
            <div class="w-8 h-8 rounded-full bg-gradient-to-b from-[#FFE866] via-[#FFC82C] to-[#E58900] border-2 border-[#945500] flex items-center justify-center mr-2 -ml-1 text-white text-sm">★</div>
            <div class="flex flex-col text-left">
              <span class="text-[9px] uppercase tracking-wider font-extrabold text-[#7A8A9E] leading-none">STARS</span>
              <div class="flex items-baseline space-x-1">
                <span class="text-base sm:text-lg font-black text-[#1E2A4A] leading-none">${totalStars}</span>
                <span class="text-[10px] font-bold text-[#8C9AA8] leading-none">/ ${TOTAL_LEVELS * 3}</span>
              </div>
            </div>
          </button>

          <!-- Rings Pill -->
          <div class="hidden sm:flex pill-hud items-center bg-[#FFFDF7] border-[3px] border-[#1E2A4A] rounded-full pl-2 pr-3.5 py-1 shadow-lg">
            <div class="w-8 h-8 rounded-full bg-gradient-to-b from-[#FFD338] via-[#FFB703] to-[#DE6F00] border-2 border-[#8F4700] flex items-center justify-center mr-2 -ml-1">
              <div class="w-4 h-4 rounded-full border-2 border-[#FFF28F]"></div>
            </div>
            <div class="flex flex-col text-left">
              <span class="text-[9px] uppercase tracking-wider font-extrabold text-[#7A8A9E] leading-none">RINGS</span>
              <span class="text-base sm:text-lg font-black text-[#1E2A4A] leading-none">${save.totalRingsCollected.toLocaleString()}</span>
            </div>
          </div>

          <!-- World / Stage Indicator Pill -->
          <div class="hidden md:flex pill-hud items-center bg-gradient-to-r from-[#FF5E79] to-[#FF2A4D] border-[3px] border-[#1E2A4A] text-white rounded-full px-3.5 py-1.5 shadow-lg font-black text-xs tracking-wide">
            <span class="text-amber-300 mr-1.5">WORLD ${world.id}</span> • LEVEL ${String(currentLv).padStart(2, '0')}
          </div>

          <!-- Daily Challenge Pill -->
          <button id="btnDaily" class="pill-hud flex items-center bg-gradient-to-r ${dailyDone ? 'from-emerald-500 to-teal-600' : 'from-amber-400 to-orange-500'} border-[3px] border-[#1E2A4A] text-white rounded-full px-3 py-1.5 shadow-lg font-black text-xs tracking-wide hover:scale-105 transition-transform cursor-pointer">
            <span>⚡ DAILY Lv ${dailyId} ${dailyDone ? '✓' : ''}</span>
          </button>
        </div>

        <!-- Top Right: Sound FX, Music, Settings -->
        <div class="flex items-center space-x-2">
          <button id="btnSound" class="btn-hud w-11 h-11 rounded-2xl bg-gradient-to-b from-[#40A5FF] to-[#0A6FD6] border-[3px] border-[#0A3D73] flex items-center justify-center text-white relative cursor-pointer ${save.settings.sfxEnabled ? '' : 'opacity-50 grayscale'}" title="Toggle Sound FX">
            <div class="gloss-sheen absolute inset-0 rounded-xl pointer-events-none"></div>
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.6">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"/>
            </svg>
          </button>

          <button id="btnMusic" class="btn-hud w-11 h-11 rounded-2xl bg-gradient-to-b from-[#40A5FF] to-[#0A6FD6] border-[3px] border-[#0A3D73] flex items-center justify-center text-white relative cursor-pointer ${save.settings.musicEnabled ? '' : 'opacity-50 grayscale'}" title="Toggle Music">
            <div class="gloss-sheen absolute inset-0 rounded-xl pointer-events-none"></div>
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.6">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2z"/>
            </svg>
          </button>

          <button id="btnSettings" class="btn-hud w-11 h-11 rounded-2xl bg-gradient-to-b from-[#FFB82E] to-[#E67E00] border-[3px] border-[#8C4600] flex items-center justify-center text-white relative group cursor-pointer" title="Settings">
            <div class="gloss-sheen absolute inset-0 rounded-xl pointer-events-none"></div>
            <svg class="w-5 h-5 group-hover:rotate-45 transition-transform duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.6">
              <path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/>
              <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
            </svg>
          </button>
        </div>
      </header>

      <!-- CENTER LOGO -->
      <div class="relative z-20 flex flex-col items-center justify-center my-auto pointer-events-none px-4">
        <div class="flex items-center space-x-1.5 bg-[#1E2A4A] text-amber-300 px-4 py-1 rounded-full text-[11px] font-black tracking-widest uppercase shadow-md border-2 border-white/60 mb-2">
          <span>★</span>
          <span>500-LEVEL ARCADE PHYSICS PLATFORMER</span>
          <span>★</span>
        </div>

        <h1 class="font-game text-5xl sm:text-6xl md:text-7xl font-black tracking-wide text-transparent bg-clip-text bg-gradient-to-b from-[#FFF275] via-[#FF3053] to-[#B8001F] title-red-bounce uppercase leading-none text-center">
          RED BOUNCE
        </h1>

        <div class="anim-badge inline-block mt-2 relative">
          <div class="bg-gradient-to-r from-[#FFCC00] via-[#FF7A00] to-[#E60026] text-white px-7 py-1.5 rounded-2xl border-[3px] border-[#FFF8CC] shadow-[0_6px_0_#750013,0_10px_16px_rgba(0,0,0,0.45)] flex items-center space-x-2">
            <span class="text-amber-200 text-base">⚡</span>
            <span class="font-game text-lg sm:text-2xl font-black tracking-widest uppercase text-white">500 OVERDRIVE</span>
            <span class="text-amber-200 text-base">⚡</span>
          </div>
          <div class="absolute inset-x-2 top-1 h-2 bg-white/50 rounded-full pointer-events-none"></div>
        </div>
      </div>

      <!-- BOTTOM ACTION BAR -->
      <footer class="relative z-30 pb-6 pt-2 px-6 flex items-center justify-center space-x-4 sm:space-x-8">
        <!-- LEVELS -->
        <button id="btnLevels" class="btn-circle-yellow flex flex-col items-center justify-center w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-b from-[#FFD84D] via-[#FFAE00] to-[#E07000] border-4 border-[#7A3B00] relative cursor-pointer">
          <div class="gloss-sheen absolute inset-0 rounded-2xl pointer-events-none"></div>
          <div class="w-10 h-10 rounded-2xl bg-white/20 border-2 border-white/50 flex items-center justify-center text-[#5C2B00] mb-0.5">
            <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.6">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"/>
            </svg>
          </div>
          <span class="font-game text-xs font-black text-white drop-shadow-[0_2px_2px_#612F00] uppercase tracking-wider">LEVELS</span>
        </button>

        <!-- PLAY -->
        <button id="btnPlay" class="btn-play-bounce flex items-center justify-center px-8 sm:px-14 py-4 sm:py-5 rounded-3xl bg-gradient-to-b from-[#4EF288] via-[#2CD468] to-[#1DAA50] border-[5px] border-[#0F5A29] relative cursor-pointer overflow-hidden">
          <div class="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/70 to-transparent pointer-events-none rounded-t-2xl"></div>
          <div class="w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-white/25 border-2 border-white/75 flex items-center justify-center mr-3">
            <svg class="w-7 h-7 text-white fill-current translate-x-0.5" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
          </div>
          <div class="flex flex-col text-left">
            <span class="font-game text-3xl sm:text-5xl font-black text-white tracking-wider leading-none drop-shadow-[0_3px_2px_#0C421E]">PLAY</span>
            <span class="text-[10px] sm:text-xs font-black text-emerald-100 uppercase tracking-widest leading-none mt-1">
              ${currentLv === 1 ? 'START STAGE 01' : `CONTINUE STAGE ${String(currentLv).padStart(2, '0')}`}
            </span>
          </div>
        </button>

        <!-- SKINS -->
        <button id="btnSkins" class="btn-circle-blue flex flex-col items-center justify-center w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-b from-[#33C4FF] via-[#0099FF] to-[#0066CC] border-4 border-[#003870] relative cursor-pointer">
          <div class="gloss-sheen absolute inset-0 rounded-2xl pointer-events-none"></div>
          <div class="w-10 h-10 rounded-2xl bg-white/20 border-2 border-white/50 flex items-center justify-center mb-0.5">
            ${renderBallAvatarHtml(save.equippedSkin, 'w-7 h-7', false, false)}
          </div>
          <span class="font-game text-xs font-black text-white drop-shadow-[0_2px_2px_#002E5C] uppercase tracking-wider">SKINS</span>
        </button>
      </footer>
    </div>
  `;

  root.querySelector('#btnPlay')?.addEventListener('click', () => {
    sound.playClick();
    cb.onPlayContinue();
  });
  root.querySelector('#btnLevels')?.addEventListener('click', () => {
    sound.playClick();
    cb.onOpenLevels();
  });
  root.querySelector('#btnSkins')?.addEventListener('click', () => {
    sound.playClick();
    cb.onOpenSkins();
  });
  root.querySelector('#btnTitleStars')?.addEventListener('click', () => {
    sound.playClick();
    cb.onOpenSkins();
  });
  root.querySelector('#btnSettings')?.addEventListener('click', () => {
    sound.playClick();
    cb.onOpenSettings();
  });
  root.querySelector('#btnDaily')?.addEventListener('click', () => {
    sound.playClick();
    cb.onOpenDaily();
  });
  root.querySelector('#btnSound')?.addEventListener('click', cb.onToggleSound);
  root.querySelector('#btnMusic')?.addEventListener('click', cb.onToggleMusic);

  root.querySelector('#heroMascotWrap')?.addEventListener('click', () => {
    sound.unlock();
    sound.playBounce(500);
  });

  return root;
}
