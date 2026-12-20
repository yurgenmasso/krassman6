import './index.css';
import { KrassmanEngine } from './engine/gameEngine';
import { GameHUD } from './ui/hud';
import { InventoryModal } from './ui/inventoryModal';
import { StartAndPauseMenus } from './ui/startMenu';
import { TacticalModals } from './ui/tacticalModals';
import { ChestModal } from './ui/chestModal';

const gameContainer = document.getElementById('game-container')!;
const uiRoot = document.getElementById('ui-root')!;

let hud: GameHUD;
let inventoryModal: InventoryModal;
let tacticalModals: TacticalModals;
let chestModal: ChestModal;

const engine = new KrassmanEngine(gameContainer, {
  onSnapshot: (snap) => hud?.update(snap),
  onToast: (msg) => hud?.showToast(msg),
  onRequestDetonatorConfirm: (count) => tacticalModals.openDetonatorConfirm(count),
  onOpenSiloConsole: (siloPos) => tacticalModals.openSiloLaunchConsole(siloPos),
  onOpenCraftingTab: (tier) => inventoryModal.open(tier === 'basico' ? 'crafteo_basico' : 'crafteo_avanzado'),
  onOpenChest: (chestKey, rec) => chestModal.open(chestKey, rec),
  onOpenTruckCargo: (truck) => chestModal.openTruckCargo(truck),
  onSelectVaultNumber: (onPicked) => tacticalModals.openVaultNumberSelector(onPicked),
  onOpenCustomVehiclePrompt: (seatPos) => tacticalModals.openCustomVehiclePrompt(seatPos),
});

inventoryModal = new InventoryModal(uiRoot, engine);
tacticalModals = new TacticalModals(uiRoot, engine);
chestModal = new ChestModal(uiRoot, engine);

const menus = new StartAndPauseMenus(uiRoot, {
  onStartNew: (worldName, settings) => engine.startNewWorld(settings, worldName),
  onLoadWorld: async (worldId) => {
    const ok = await engine.loadWorldById(worldId);
    if (!ok) {
      hud.showToast('⚠️ No se pudo cargar el mundo seleccionado');
      void menus.showStartMenu(engine.settings);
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
    if (document.pointerLockElement) document.exitPointerLock();
    engine.paused = true;
    menus.showPauseMenu(engine.settings, engine.currentWorldName);
  },
  onOpenInventory: () => inventoryModal.open(),
  onToggleInventory: () => {
    if (inventoryModal.isOpen()) {
      inventoryModal.close();
    } else if (!engine.paused) {
      inventoryModal.open();
    }
  },
  isAnyModalOpen: () => inventoryModal.isOpen(),
});

// Show Multi-World Start Menu for Krassman 3.0.0
void menus.showStartMenu(engine.settings);
