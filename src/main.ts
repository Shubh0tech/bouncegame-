import './styles/stitch.css';
import { sound } from './audio/SoundEngine';
import { LEVELS_PER_WORLD, TOTAL_LEVELS } from './engine/constants';
import { WinResult } from './engine/GameEngine';
import { generateLevel } from './levels/generator';
import {
  createDefaultSave,
  loadSave,
  persistSave,
  recordLevelWin,
} from './storage/saveManager';
import { GameplayScreen } from './ui/GameplayScreen';
import { renderLevelSelectScreen } from './ui/LevelSelectScreen';
import {
  renderDailyModal,
  renderSettingsModal,
  renderSkinsModal,
  renderVictoryModal,
} from './ui/Modals';
import { renderTitleScreen } from './ui/TitleScreen';

class RedBounceApp {
  private container: HTMLElement;
  private save = loadSave();
  private activeGameplay: GameplayScreen | null = null;
  private activeModal: HTMLElement | null = null;
  private currentScreen: 'title' | 'levels' | 'game' = 'title';
  private lastWorldId = 1;
  private lastPage = 0;

  constructor(container: HTMLElement) {
    this.container = container;
    sound.updateSettings(this.save.settings);

    // Unlock Web Audio cleanly on first interaction anywhere
    const unlockOnce = () => {
      sound.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce);
    window.addEventListener('keydown', unlockOnce);

    this.showTitle();
  }

  private closeModal(): void {
    if (this.activeModal) {
      this.activeModal.remove();
      this.activeModal = null;
    }
  }

  private clearGameplay(): void {
    if (this.activeGameplay) {
      this.activeGameplay.destroy();
      this.activeGameplay = null;
    }
  }

  private showTitle(): void {
    this.clearGameplay();
    this.closeModal();
    this.currentScreen = 'title';
    this.container.innerHTML = '';

    const screen = renderTitleScreen(this.save, {
      onPlayContinue: () => this.startLevel(this.save.unlockedLevel, false),
      onOpenLevels: () => {
        const cur = this.save.unlockedLevel;
        this.lastWorldId = Math.floor((cur - 1) / LEVELS_PER_WORLD) + 1;
        this.lastPage = Math.floor(((cur - 1) % LEVELS_PER_WORLD) / 10);
        this.showLevels();
      },
      onOpenSkins: () => this.openSkinsModal(),
      onOpenSettings: () => this.openSettingsModal(),
      onOpenDaily: () => this.openDailyModal(),
      onToggleSound: () => {
        sound.unlock();
        this.save.settings.sfxEnabled = !this.save.settings.sfxEnabled;
        sound.updateSettings(this.save.settings);
        persistSave(this.save);
        this.showTitle();
      },
      onToggleMusic: () => {
        sound.unlock();
        this.save.settings.musicEnabled = !this.save.settings.musicEnabled;
        sound.updateSettings(this.save.settings);
        persistSave(this.save);
        this.showTitle();
      },
    });
    this.container.appendChild(screen);
  }

  private showLevels(): void {
    this.clearGameplay();
    this.closeModal();
    this.currentScreen = 'levels';
    this.container.innerHTML = '';

    const screen = renderLevelSelectScreen(this.save, this.lastWorldId, this.lastPage, {
      onBack: () => this.showTitle(),
      onStartLevel: (lvId) => {
        this.lastWorldId = Math.floor((lvId - 1) / LEVELS_PER_WORLD) + 1;
        this.lastPage = Math.floor(((lvId - 1) % LEVELS_PER_WORLD) / 10);
        this.startLevel(lvId, false);
      },
      onToggleAudio: () => {
        sound.unlock();
        this.save.settings.sfxEnabled = !this.save.settings.sfxEnabled;
        this.save.settings.musicEnabled = this.save.settings.sfxEnabled;
        sound.updateSettings(this.save.settings);
        persistSave(this.save);
      },
    });
    this.container.appendChild(screen);
  }

  private startLevel(levelId: number, isDaily: boolean): void {
    this.clearGameplay();
    this.closeModal();
    this.currentScreen = 'game';
    this.container.innerHTML = '';

    const clamped = Math.max(1, Math.min(TOTAL_LEVELS, levelId));
    const levelData = generateLevel(clamped);

    this.activeGameplay = new GameplayScreen(levelData, this.save, isDaily, {
      onWin: (res) => this.handleWin(res, isDaily),
      onExitToLevels: () => {
        this.lastWorldId = Math.floor((clamped - 1) / LEVELS_PER_WORLD) + 1;
        this.lastPage = Math.floor(((clamped - 1) % LEVELS_PER_WORLD) / 10);
        this.showLevels();
      },
      onRestartLevel: () => this.startLevel(clamped, isDaily),
    });

    this.container.appendChild(this.activeGameplay.element);
  }

  private handleWin(res: WinResult, isDaily: boolean): void {
    const { newlyUnlockedSkins, isNewBestTime } = recordLevelWin(
      this.save,
      res.levelId,
      res.stars,
      res.elapsed,
      res.score,
      res.ringsCollected,
      isDaily
    );

    this.closeModal();
    this.activeModal = renderVictoryModal(
      res,
      this.save.equippedSkin,
      isNewBestTime,
      newlyUnlockedSkins,
      () => this.startLevel(res.levelId, isDaily),
      () => {
        this.lastWorldId = Math.floor((res.levelId - 1) / LEVELS_PER_WORLD) + 1;
        this.lastPage = Math.floor(((res.levelId - 1) % LEVELS_PER_WORLD) / 10);
        this.showLevels();
      },
      () => {
        if (res.levelId < TOTAL_LEVELS) {
          this.startLevel(res.levelId + 1, false);
        } else {
          this.showLevels();
        }
      }
    );
    this.container.appendChild(this.activeModal);
  }

  private openSkinsModal(): void {
    this.closeModal();
    this.activeModal = renderSkinsModal(
      this.save,
      (skinId) => {
        sound.playClick();
        this.save.equippedSkin = skinId;
        persistSave(this.save);
        this.openSkinsModal();
        if (this.currentScreen === 'title') {
          this.showTitle();
          this.openSkinsModal();
        }
      },
      () => this.closeModal()
    );
    this.container.appendChild(this.activeModal);
  }

  private openSettingsModal(): void {
    this.closeModal();
    this.activeModal = renderSettingsModal(
      this.save,
      () => {
        sound.updateSettings(this.save.settings);
        persistSave(this.save);
      },
      (lv) => {
        sound.playClick();
        this.closeModal();
        this.startLevel(lv, false);
      },
      () => {
        this.save = createDefaultSave();
        persistSave(this.save);
        sound.updateSettings(this.save.settings);
        this.showTitle();
      },
      () => this.closeModal()
    );
    this.container.appendChild(this.activeModal);
  }

  private openDailyModal(): void {
    this.closeModal();
    this.activeModal = renderDailyModal(
      this.save,
      (dailyId) => {
        sound.playClick();
        this.startLevel(dailyId, true);
      },
      () => this.closeModal()
    );
    this.container.appendChild(this.activeModal);
  }
}

const appRoot = document.getElementById('app');
if (appRoot) {
  new RedBounceApp(appRoot);
}
