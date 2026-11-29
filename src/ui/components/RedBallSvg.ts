import { BallSkin } from '../../engine/types';
import { getSkinById } from '../../data/skins';

export function renderBallAvatarHtml(skinId: string, sizeClass = 'w-12 h-12', showSpeedBadge = false, crown = false): string {
  const skin: BallSkin = getSkinById(skinId);
  return `
    <div class="relative ${sizeClass} rounded-full border-[3px] flex items-center justify-center shadow-lg overflow-visible"
         style="background: linear-gradient(180deg, ${skin.topColor} 0%, ${skin.midColor} 55%, ${skin.botColor} 100%); border-color: ${skin.strokeColor}; box-shadow: inset 0 4px 6px rgba(255,255,255,0.65), inset 0 -5px 8px rgba(0,0,0,0.45), 0 8px 14px rgba(0,0,0,0.3);">
      <div class="absolute top-1 left-2 w-1/2 h-1/4 rounded-full bg-white/75 -rotate-25 pointer-events-none"></div>
      ${
        crown
          ? `<div class="absolute -top-4 left-1/2 -translate-x-1/2 text-lg drop-shadow-[0_2px_0_#92400e] pointer-events-none">👑</div>`
          : ''
      }
      ${
        showSpeedBadge
          ? `<div class="absolute -top-1 right-0 rotate-12 bg-amber-400 text-[#7A0517] text-[8px] font-black px-1.5 py-0.5 rounded-full border border-[#1E2A4A] shadow pointer-events-none">⚡ SPEED</div>`
          : ''
      }
      <div class="relative z-10 flex flex-col items-center pt-1">
        <div class="flex items-center gap-1.5">
          <div class="w-3 h-4 bg-white rounded-full border-[1.5px] border-[#131c31] relative overflow-hidden flex items-center justify-center">
            <div class="w-1.5 h-2.5 bg-[#131c31] rounded-full relative">
              <div class="w-1 h-1 bg-white rounded-full absolute top-0.5 left-0.5"></div>
            </div>
          </div>
          <div class="w-3 h-4 bg-white rounded-full border-[1.5px] border-[#131c31] relative overflow-hidden flex items-center justify-center">
            <div class="w-1.5 h-2.5 bg-[#131c31] rounded-full relative">
              <div class="w-1 h-1 bg-white rounded-full absolute top-0.5 left-0.5"></div>
            </div>
          </div>
        </div>
        <div class="w-3.5 h-2 bg-[#4a0404] rounded-b-full border border-[#131c31] mt-0.5 flex items-end justify-center overflow-hidden">
          <div class="w-2.5 h-1 bg-[#ff4d6d] rounded-t-full"></div>
        </div>
      </div>
    </div>
  `;
}

export function formatTime(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const tenths = Math.floor((clamped * 10) % 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export function formatClock(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
