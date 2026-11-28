import './index.css';
import { KrassmanEngine } from './engine/gameEngine';
import { GameHUD } from './ui/hud';
import { InventoryModal } from './ui/inventoryModal';
import { StartAndPauseMenus } from './ui/startMenu';

const gameContainer = document.getElementById('game-container')!;
const uiRoot = document.getElementById('ui-root')!;

let hud: GameHUD;

const engine = new KrassmanEngine(gameContainer, {
  onSnapshot: (snap) => hud?.update(snap),
  onToast: (msg) => hud?.showToast(msg),
});

const inventoryModal = new InventoryModal(uiRoot, engine);

const menus = new StartAndPauseMenus(uiRoot, {
  onStartNew: (settings) => engine.startNewWorld(settings),
  onContinue: (settings) => {
    if (!engine.loadSavedGame(settings)) {
      engine.startNewWorld(settings);
    }
  },
  onResume: () => {
    engine.paused = false;
  },
  onSaveNow: () => {
    engine.saveProgress();
    hud.showToast('💾 Mundo guardado');
  },
  onUpdateSettings: (settings) => engine.applySettings(settings),
});

hud = new GameHUD(uiRoot, engine, {
  onOpenPause: () => {
    engine.paused = true;
    menus.showPauseMenu(engine.settings, engine.hasSavedGame());
  },
  onOpenInventory: () => inventoryModal.open(),
});

// Show Start Menu for Krassman 1.0.1
menus.showStartMenu(engine.hasSavedGame(), engine.settings);
