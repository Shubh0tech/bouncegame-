import { sound } from '../audio/SoundEngine';
import { getWorldTheme } from '../data/worlds';
import { GameEngine, HudSnapshot, WinResult } from '../engine/GameEngine';
import { LevelData, SaveData } from '../engine/types';
import { formatClock } from './components/RedBallSvg';

export interface GameplayCallbacks {
  onWin: (result: WinResult) => void;
  onExitToLevels: () => void;
  onRestartLevel: () => void;
}

export class GameplayScreen {
  public readonly element: HTMLElement;
  private engine: GameEngine;
  private level: LevelData;
  private cb: GameplayCallbacks;
  private isPaused = false;
  private isDaily: boolean;
  private cleanupListeners: Array<() => void> = [];

  private elHearts!: HTMLElement;
  private elStateLabel!: HTMLElement;
  private elRingsCount!: HTMLElement;
  private elTimer!: HTMLElement;
  private elBossBar!: HTMLElement;
  private elBossFill!: HTMLElement;
  private elBossTitle!: HTMLElement;
  private elPauseModal!: HTMLElement;
  private elGameOverModal!: HTMLElement;
  private elToast!: HTMLElement;
  private toastTimeout: number | null = null;

  constructor(level: LevelData, save: SaveData, isDaily: boolean, cb: GameplayCallbacks) {
    this.level = level;
    this.isDaily = isDaily;
    this.cb = cb;

    const world = getWorldTheme(level.worldId);
    const isTouchDevice =
      typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
    const showTouch =
      save.settings.showTouchControls === 'always' ||
      (save.settings.showTouchControls === 'auto' && isTouchDevice);

    this.element = document.createElement('div');
    this.element.className = 'bg-slate-950 flex items-center justify-center w-full h-full p-0 md:p-3 select-none';
    this.element.innerHTML = `
      <div class="relative w-full h-full md:max-w-[1240px] md:h-auto md:aspect-[16/9] md:max-h-[96vh] overflow-hidden md:rounded-[26px] md:border-[5px] border-[#131c31] shadow-[0_25px_60px_rgba(0,0,0,0.85)] bg-[#0b0f19]">
        
        <canvas id="gameCanvas" class="w-full h-full block"></canvas>

        <!-- TOP HUD OVERLAY (1:1 Stitch MCP) -->
        <header class="absolute top-0 left-0 right-0 p-3 sm:p-4 z-30 flex items-start justify-between pointer-events-none gap-2">
          
          <!-- Top-Left: Hearts + Ball State -->
          <div class="flex items-center gap-2 sm:gap-3 pointer-events-auto">
            <div id="hudHearts" class="bg-[#0f172a]/80 backdrop-blur-md px-3 py-1.5 rounded-2xl border-[3px] border-[#1e293b] shadow-[0_5px_0_#0f172a] flex items-center gap-1.5"></div>

            <div class="hidden sm:flex bg-[#0f172a]/80 backdrop-blur-md px-3 py-1.5 rounded-2xl border-[3px] border-[#1e293b] shadow-[0_5px_0_#0f172a] items-center gap-2">
              <div class="w-6 h-6 rounded-full bg-gradient-to-b from-[#ff4d6d] to-[#c90e2b] border-2 border-white flex items-center justify-center text-[9px] font-black text-white">1x</div>
              <div class="flex flex-col text-left leading-none">
                <span class="text-[8px] font-bold text-slate-400 uppercase">STATE</span>
                <span id="hudBallState" class="text-[11px] font-black text-amber-300">NORMAL</span>
              </div>
            </div>
          </div>

          <!-- Top-Center: Rings + Timer + Stage Tag -->
          <div class="pointer-events-auto flex flex-col items-center gap-1.5">
            <div class="bg-[#0f172a]/85 backdrop-blur-md px-4 sm:px-5 py-1.5 rounded-2xl border-[3px] border-[#1e293b] shadow-[0_5px_0_#0f172a] flex items-center gap-3 sm:gap-5">
              <div class="flex items-center gap-2">
                <div class="w-5 h-5 rounded-full border-[3px] border-amber-300 bg-amber-400/20 shadow-[0_0_8px_#fbbf24]"></div>
                <span id="hudRings" class="font-game text-white text-base sm:text-lg font-black tabular-nums">0 / ${level.rings.length}</span>
              </div>
              <div class="w-[2px] h-5 bg-slate-700"></div>
              <div class="flex items-center gap-1.5">
                <span class="text-amber-400 text-sm">⏱</span>
                <span id="hudTimer" class="font-game text-white text-base sm:text-lg font-black tabular-nums">00:00</span>
              </div>
              <div class="hidden sm:block bg-[#ff2e4c] px-2.5 py-0.5 rounded-lg border border-[#ff6b81] text-[10px] font-black text-white uppercase tracking-wider">
                ${isDaily ? 'DAILY' : `W${level.worldId}-${String(level.stageInWorld).padStart(2, '0')}`}
              </div>
            </div>

            <!-- Boss Health Bar (shown only in Boss Arenas) -->
            <div id="hudBossBar" class="hidden bg-[#0f172a]/90 px-4 py-1.5 rounded-xl border-2 border-amber-400 flex items-center gap-3 shadow-lg">
              <span id="hudBossTitle" class="text-[11px] font-black text-amber-300 uppercase">👑 BOSS</span>
              <div class="w-36 h-3 bg-slate-800 rounded-full overflow-hidden border border-slate-600">
                <div id="hudBossFill" class="h-full bg-gradient-to-r from-[#FF2E4C] to-[#F59E0B] transition-all duration-150" style="width:100%"></div>
              </div>
            </div>
          </div>

          <!-- Top-Right: Restart & Pause -->
          <div class="flex items-center gap-2 pointer-events-auto">
            <button id="btnQuickRestart" title="Quick Restart (R)" class="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[#0f172a]/80 backdrop-blur-md border-[3px] border-[#1e293b] shadow-[0_5px_0_#0f172a] flex items-center justify-center text-slate-200 hover:text-white active:translate-y-1 cursor-pointer">
              <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.8">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
              </svg>
            </button>
            <button id="btnPause" title="Pause (Esc)" class="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[#0f172a]/80 backdrop-blur-md border-[3px] border-[#1e293b] shadow-[0_5px_0_#0f172a] flex items-center justify-center text-amber-300 active:translate-y-1 cursor-pointer">
              <svg class="w-5 h-5 fill-current" viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1.5"/><rect x="14" y="5" width="4" height="14" rx="1.5"/></svg>
            </button>
          </div>
        </header>

        <!-- CONTROLS HINT (Desktop) -->
        <div class="${showTouch ? 'hidden' : 'hidden md:flex'} absolute bottom-3 left-1/2 -translate-x-1/2 z-20 bg-[#0f172a]/65 backdrop-blur-sm px-3.5 py-1 rounded-full text-[11px] font-bold text-slate-200 pointer-events-none gap-3">
          <span>◀▶ / A D: Roll</span>
          <span>▲ / W / Space: Jump</span>
          <span>Shift: ⚡ Dash</span>
          <span>R: Quick Restart</span>
        </div>

        <!-- ON-SCREEN TOUCH CONTROLS -->
        <div id="touchControls" class="${showTouch ? 'flex' : 'hidden'} absolute bottom-0 left-0 right-0 p-4 sm:p-6 z-30 items-end justify-between pointer-events-none">
          <div class="flex items-center gap-3 pointer-events-auto">
            <button id="btnTouchLeft" class="arcade-control-btn w-18 h-18 sm:w-20 sm:h-20 rounded-3xl flex items-center justify-center text-white">
              <svg class="w-9 h-9" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3.5"><polyline points="15 18 9 12 15 6"/></svg>
            </button>
            <button id="btnTouchRight" class="arcade-control-btn w-18 h-18 sm:w-20 sm:h-20 rounded-3xl flex items-center justify-center text-white">
              <svg class="w-9 h-9" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3.5"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          </div>
          <div class="flex items-center gap-3 pointer-events-auto">
            <button id="btnTouchDash" class="w-13 h-13 rounded-2xl bg-[#0f172a]/75 border-[3px] border-[#38b6ff] shadow-[0_5px_0_#0f172a] flex items-center justify-center text-cyan-300">
              <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
            </button>
            <button id="btnTouchJump" class="arcade-btn-red w-22 h-22 sm:w-24 sm:h-24 rounded-[28px] border-[4px] border-white flex flex-col items-center justify-center text-white">
              <svg class="w-10 h-10 text-amber-200" fill="currentColor" viewBox="0 0 24 24"><path d="M12 4L4 16h16L12 4z"/></svg>
              <span class="font-game text-[11px] font-black text-amber-200 text-stroke-sm -mt-1">JUMP</span>
            </button>
          </div>
        </div>

        <!-- TOAST -->
        <div id="gameToast" class="absolute top-18 left-1/2 -translate-x-1/2 bg-[#131c31]/95 text-amber-300 font-game font-bold text-xs px-4 py-1.5 rounded-full border border-amber-400/50 shadow-lg opacity-0 pointer-events-none transition-opacity duration-200 z-40"></div>

        <!-- PAUSE MODAL (1:1 Stitch MCP) -->
        <div id="pauseModal" class="hidden absolute inset-0 z-50 bg-[#0b0f19]/75 backdrop-blur-sm flex items-center justify-center p-5">
          <div class="relative w-full max-w-[400px] bg-[#fffdf7] border-[4.5px] border-[#131c31] rounded-3xl p-6 arcade-card-shadow flex flex-col items-center text-center">
            <div class="absolute -top-6 px-7 py-1.5 bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 border-[3.5px] border-[#131c31] rounded-2xl shadow-[0_5px_0_#92400e]">
              <span class="font-game font-black text-lg text-[#131c31] uppercase">GAME PAUSED</span>
            </div>
            <div class="mt-4 mb-4">
              <h3 class="text-xs font-bold text-slate-500 uppercase tracking-widest">WORLD ${world.id} • ${world.name}</h3>
              <p class="text-2xl font-black text-[#131c31]">Stage ${String(level.id).padStart(2, '0')}: ${level.name}</p>
            </div>
            <div class="flex flex-col gap-2.5 w-full">
              <button id="btnResume" class="arcade-btn-green w-full py-3.5 rounded-2xl border-[3px] border-[#131c31] text-white font-game text-lg font-black uppercase cursor-pointer">▶ RESUME</button>
              <div class="grid grid-cols-2 gap-2.5">
                <button id="btnPauseRestart" class="bg-slate-100 hover:bg-slate-200 border-[3px] border-[#131c31] py-2.5 rounded-2xl text-slate-800 font-bold text-sm shadow-[0_4px_0_#cbd5e1] cursor-pointer">RESTART</button>
                <button id="btnPauseLevels" class="bg-red-50 hover:bg-red-100 border-[3px] border-[#131c31] py-2.5 rounded-2xl text-red-600 font-bold text-sm shadow-[0_4px_0_#fecaca] cursor-pointer">LEVEL SELECT</button>
              </div>
            </div>
          </div>
        </div>

        <!-- GAME OVER MODAL (Matching Stitch Visual System) -->
        <div id="gameOverModal" class="hidden absolute inset-0 z-50 bg-[#0b0f19]/80 backdrop-blur-sm flex items-center justify-center p-5">
          <div class="relative w-full max-w-[400px] bg-[#fffdf7] border-[4.5px] border-[#131c31] rounded-3xl p-6 arcade-card-shadow flex flex-col items-center text-center">
            <div class="absolute -top-6 px-7 py-1.5 bg-gradient-to-r from-[#FF5E74] to-[#C90E2B] border-[3.5px] border-[#131c31] rounded-2xl shadow-[0_5px_0_#610412]">
              <span class="font-game font-black text-lg text-white uppercase">OUT OF HEARTS!</span>
            </div>
            <div class="mt-4 mb-4">
              <p class="text-xs font-bold text-slate-500 uppercase tracking-widest">STAGE ${String(level.id).padStart(2, '0')}</p>
              <h2 class="text-2xl font-black text-[#131c31] mt-1">Don't Give Up!</h2>
              <p class="text-xs font-bold text-slate-500 mt-1">Tip: Hit <kbd class="px-1.5 py-0.5 bg-slate-200 rounded">R</kbd> anytime for instant retry</p>
            </div>
            <div class="flex flex-col gap-2.5 w-full">
              <button id="btnGameOverRetry" class="arcade-btn-green w-full py-3.5 rounded-2xl border-[3px] border-[#131c31] text-white font-game text-lg font-black uppercase cursor-pointer">↻ RETRY STAGE</button>
              <button id="btnGameOverLevels" class="bg-slate-100 hover:bg-slate-200 border-[3px] border-[#131c31] py-2.5 rounded-2xl text-slate-800 font-bold text-sm shadow-[0_4px_0_#cbd5e1] cursor-pointer">LEVEL SELECT</button>
            </div>
          </div>
        </div>

      </div>
    `;

    this.elHearts = this.element.querySelector('#hudHearts')!;
    this.elStateLabel = this.element.querySelector('#hudBallState')!;
    this.elRingsCount = this.element.querySelector('#hudRings')!;
    this.elTimer = this.element.querySelector('#hudTimer')!;
    this.elBossBar = this.element.querySelector('#hudBossBar')!;
    this.elBossFill = this.element.querySelector('#hudBossFill')!;
    this.elBossTitle = this.element.querySelector('#hudBossTitle')!;
    this.elPauseModal = this.element.querySelector('#pauseModal')!;
    this.elGameOverModal = this.element.querySelector('#gameOverModal')!;
    this.elToast = this.element.querySelector('#gameToast')!;

    const canvas = this.element.querySelector('#gameCanvas') as HTMLCanvasElement;
    this.engine = new GameEngine(canvas, {
      onHudUpdate: (hud) => this.updateHud(hud),
      onWin: (res) => {
        this.cb.onWin(res);
      },
      onGameOver: () => {
        this.elGameOverModal.classList.remove('hidden');
      },
      onAutoPause: () => {
        this.showPause(true);
      },
      onToast: (msg) => this.showToast(msg),
    });

    this.bindControls();
    this.engine.loadLevel(level, save.equippedSkin);
    this.engine.start();
    sound.startMusic(level.worldId);
  }

  private bindControls(): void {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.engine.input.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.engine.input.right = true;
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
        e.preventDefault();
        if (!this.engine.input.jumpHeld) this.engine.input.jumpJustPressed = true;
        this.engine.input.jumpHeld = true;
      }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyX') {
        this.engine.input.dashJustPressed = true;
      }
      if (e.code === 'KeyR') {
        this.cb.onRestartLevel();
      }
      if (e.code === 'Escape' || e.code === 'KeyP') {
        this.togglePause();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.engine.input.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.engine.input.right = false;
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
        this.engine.input.jumpHeld = false;
      }
    };

    const onResize = () => this.engine.handleResize();
    const onVisibility = () => {
      if (document.hidden) {
        this.engine.triggerVisibilityPause();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisibility);
    this.cleanupListeners.push(() => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
    });

    // Touch bindings
    const bindTouchHold = (selector: string, onDown: () => void, onUp: () => void) => {
      const btn = this.element.querySelector(selector);
      if (!btn) return;
      const down = (ev: Event) => {
        ev.preventDefault();
        sound.unlock();
        btn.classList.add('pressed');
        onDown();
      };
      const up = (ev: Event) => {
        ev.preventDefault();
        btn.classList.remove('pressed');
        onUp();
      };
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('pointerleave', up);
    };

    bindTouchHold(
      '#btnTouchLeft',
      () => (this.engine.input.left = true),
      () => (this.engine.input.left = false)
    );
    bindTouchHold(
      '#btnTouchRight',
      () => (this.engine.input.right = true),
      () => (this.engine.input.right = false)
    );
    bindTouchHold(
      '#btnTouchJump',
      () => {
        this.engine.input.jumpJustPressed = true;
        this.engine.input.jumpHeld = true;
      },
      () => {
        this.engine.input.jumpHeld = false;
      }
    );
    bindTouchHold(
      '#btnTouchDash',
      () => {
        this.engine.input.dashJustPressed = true;
      },
      () => {}
    );

    // HUD buttons
    this.element.querySelector('#btnQuickRestart')?.addEventListener('click', () => {
      sound.playClick();
      this.cb.onRestartLevel();
    });
    this.element.querySelector('#btnPause')?.addEventListener('click', () => {
      sound.playClick();
      this.togglePause();
    });
    this.element.querySelector('#btnResume')?.addEventListener('click', () => {
      sound.playClick();
      this.showPause(false);
    });
    this.element.querySelector('#btnPauseRestart')?.addEventListener('click', () => {
      sound.playClick();
      this.cb.onRestartLevel();
    });
    this.element.querySelector('#btnPauseLevels')?.addEventListener('click', () => {
      sound.playClick();
      this.cb.onExitToLevels();
    });
    this.element.querySelector('#btnGameOverRetry')?.addEventListener('click', () => {
      sound.playClick();
      this.cb.onRestartLevel();
    });
    this.element.querySelector('#btnGameOverLevels')?.addEventListener('click', () => {
      sound.playClick();
      this.cb.onExitToLevels();
    });

    if (this.level.isBoss && this.level.boss) {
      this.showToast(`👑 BOSS FIGHT: ${this.level.boss.name}!`);
    } else if (this.isDaily) {
      this.showToast(`⚡ DAILY CHALLENGE: Stage ${this.level.id}`);
    }
  }

  private togglePause(): void {
    this.showPause(!this.isPaused);
  }

  private showPause(paused: boolean): void {
    this.isPaused = paused;
    this.engine.setPaused(paused);
    if (paused) {
      this.elPauseModal.classList.remove('hidden');
    } else {
      this.elPauseModal.classList.add('hidden');
    }
  }

  private updateHud(hud: HudSnapshot): void {
    // Hearts
    let heartsHtml = '';
    for (let i = 0; i < hud.maxHearts; i++) {
      if (i < hud.hearts) {
        heartsHtml += `<svg viewBox="0 0 32 32" class="w-6 h-6 drop-shadow-[0_2px_0_#991b1b]"><path d="M16 28S3 19 3 10.5A7.5 7.5 0 0 1 16 6.3 7.5 7.5 0 0 1 29 10.5C29 19 16 28 16 28Z" fill="#ff2e4c" stroke="#131c31" stroke-width="2.5"/></svg>`;
      } else {
        heartsHtml += `<svg viewBox="0 0 32 32" class="w-6 h-6 opacity-50"><path d="M16 28S3 19 3 10.5A7.5 7.5 0 0 1 16 6.3 7.5 7.5 0 0 1 29 10.5C29 19 16 28 16 28Z" fill="#334155" stroke="#0f172a" stroke-width="2.5"/></svg>`;
      }
    }
    this.elHearts.innerHTML = heartsHtml;

    this.elStateLabel.textContent = hud.gravityInverted
      ? 'GRAVITY ⬆'
      : hud.isBig
      ? 'BIG (INFLATED)'
      : 'NORMAL';
    this.elStateLabel.className = `text-[11px] font-black ${
      hud.gravityInverted ? 'text-purple-300' : hud.isBig ? 'text-emerald-400' : 'text-amber-300'
    }`;

    this.elRingsCount.textContent = `${hud.ringsCollected} / ${hud.totalRings}`;
    this.elTimer.textContent = formatClock(hud.elapsed);

    if (hud.bossHp !== undefined && hud.bossMaxHp !== undefined) {
      this.elBossBar.classList.remove('hidden');
      this.elBossTitle.textContent = `👑 ${hud.bossName ?? 'BOSS'}`;
      this.elBossFill.style.width = `${Math.max(0, (hud.bossHp / hud.bossMaxHp) * 100)}%`;
    } else {
      this.elBossBar.classList.add('hidden');
    }
  }

  private showToast(msg: string): void {
    this.elToast.textContent = msg;
    this.elToast.classList.remove('opacity-0');
    this.elToast.classList.add('opacity-100');
    if (this.toastTimeout !== null) window.clearTimeout(this.toastTimeout);
    this.toastTimeout = window.setTimeout(() => {
      this.elToast.classList.remove('opacity-100');
      this.elToast.classList.add('opacity-0');
    }, 1700);
  }

  public destroy(): void {
    this.engine.stop();
    sound.stopMusic();
    if (this.toastTimeout !== null) window.clearTimeout(this.toastTimeout);
    this.cleanupListeners.forEach((fn) => fn());
    this.cleanupListeners = [];
  }
}
