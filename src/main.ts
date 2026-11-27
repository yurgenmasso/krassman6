import './index.css';
import { KrassmanEngine } from './engine/gameEngine';
import { GameHUD } from './ui/hud';
import { GameModals } from './ui/modals';
import { sfx } from './audio/sfx';

const gameContainer = document.getElementById('game-container')!;
const uiRoot = document.getElementById('ui-root')!;

let hud: GameHUD;
let modals: GameModals;

const engine = new KrassmanEngine(gameContainer, {
  onSnapshot: (snap) => {
    hud?.update(snap);
  },
  onEraEvolved: (eraId) => {
    engine.paused = true;
    modals.showEraCard(eraId, () => {
      engine.paused = false;
    });
  },
  onToast: (msg, tone) => {
    hud?.showToast(msg, tone);
  },
  onWarResult: (result) => {
    engine.paused = true;
    modals.showWarResult(result, engine.difficulty);
  },
});

modals = new GameModals(uiRoot, {
  onStartNew: (diff) => {
    engine.startNewGame(diff);
  },
  onContinueSaved: () => {
    if (!engine.loadSavedGame()) {
      engine.startNewGame('normal');
    }
  },
  onResume: () => {
    engine.paused = false;
  },
  onSaveNow: () => {
    engine.saveProgress();
    hud.showToast('💾 Progreso guardado en el dispositivo', 'success');
  },
  onChangeDifficulty: (diff) => {
    engine.setDifficulty(diff);
  },
  onToggleFreePractice: (enabled) => {
    engine.setFreePractice(enabled);
  },
  onToggleMute: () => {
    sfx.muted = !sfx.muted;
    return sfx.muted;
  },
  onContinueAfterVictory: () => {
    engine.continueBuildingAfterVictory();
  },
  onShowCurrentEraCard: () => {
    modals.showEraCard(engine.playerEra, () => {
      engine.paused = false;
    });
  },
});

hud = new GameHUD(uiRoot, engine, () => {
  engine.paused = true;
  modals.showPauseMenu({
    difficulty: engine.difficulty,
    freePractice: engine.freePractice,
    muted: sfx.muted,
    playerEra: engine.playerEra,
  });
});

// Show Start Menu immediately on launch
modals.showMainMenu(engine.hasSavedGame(), engine.difficulty);
