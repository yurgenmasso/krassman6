import './index.css';
import { KrassmanEngine } from './engine/gameEngine';
import { CraftsmanHUD } from './ui/hud';
import { InventoryModal } from './ui/inventoryModal';
import { CreativeModals } from './ui/creativeModals';

const gameContainer = document.getElementById('game-container')!;
const uiRoot = document.getElementById('ui-root')!;

let hud: CraftsmanHUD;

const engine = new KrassmanEngine(gameContainer, {
  onSnapshot: (snap) => {
    hud?.update(snap);
  },
  onToast: (msg) => {
    hud?.showToast(msg);
  },
});

const inventoryModal = new InventoryModal(uiRoot, engine);
const creativeModals = new CreativeModals(uiRoot, engine);

hud = new CraftsmanHUD(uiRoot, engine, {
  onOpenWeather: () => creativeModals.openWeatherModal(),
  onOpenIdeas: () => creativeModals.openIdeasModal(),
  onOpenPause: () => creativeModals.openPauseModal(),
  onOpenInventory: () => inventoryModal.open(),
});

engine.emitSnapshot();
