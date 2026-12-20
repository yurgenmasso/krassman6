import { BlockId, HotbarItem, InventoryTab } from '../types';
import { ATLAS_COLS, getTileForFace, TILE_SIZE, VoxelAtlasBundle } from '../engine/textures';
import { DYE_ITEMS, isFlowerBlock } from '../data/catalog';
import { BED_COLORS, isBedFurniture } from '../mods/furniture';

/**
 * Krassman 3.0.0 — 100% Emoji-Free Procedural Canvas Icon Generator
 * Renders isometric 3D block thumbnails directly from the live voxel texture atlas
 * and crisp pixel-art sprites for every furniture, bed color, dye, tool, shotgun,
 * bucket, bomb, missile, vehicle, structure, NPC, animal, and inventory tab.
 */
const iconCache = new Map<string, string>();
const SIZE = 48;

function createCanvas(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = SIZE;
  c.height = SIZE;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function drawTileSlice(
  ctx: CanvasRenderingContext2D,
  atlasCanvas: HTMLCanvasElement,
  tileIdx: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const col = tileIdx % ATLAS_COLS;
  const row = Math.floor(tileIdx / ATLAS_COLS);
  ctx.drawImage(atlasCanvas, col * TILE_SIZE, row * TILE_SIZE, TILE_SIZE, TILE_SIZE, dx, dy, dw, dh);
}

/**
 * Renders an isometric 3D cube using the real atlas top & side textures!
 * Flat/transparent botanical blocks (flowers, crops) render as crisp front sprites.
 */
export function renderBlockIconDataUrl(atlas: VoxelAtlasBundle, blockId: BlockId): string {
  const [c, ctx] = createCanvas();

  // Flat sprite blocks (flowers, sprouts, doors) look cleanest centered upright
  if (
    isFlowerBlock(blockId) ||
    blockId === BlockId.DoorClosed ||
    blockId === BlockId.DoorOpen ||
    blockId === BlockId.Fence ||
    (blockId >= BlockId.CropWheat1 && blockId <= BlockId.CropPumpkin2)
  ) {
    const tIdx = getTileForFace(blockId, 'side');
    drawTileSlice(ctx, atlas.canvas, tIdx, 6, 4, 36, 40);
    return c.toDataURL();
  }

  const topTile = getTileForFace(blockId, 'top');
  const sideTile = getTileForFace(blockId, 'side');
  const tCol = topTile % ATLAS_COLS;
  const tRow = Math.floor(topTile / ATLAS_COLS);
  const sCol = sideTile % ATLAS_COLS;
  const sRow = Math.floor(sideTile / ATLAS_COLS);

  // Isometric cube geometry centered in 48x48
  const cx = 24;
  const cy = 24;
  const rx = 18;
  const ry = 9.5;
  const h = 19;

  // Top face
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - h * 0.55 - ry);
  ctx.lineTo(cx + rx, cy - h * 0.55);
  ctx.lineTo(cx, cy - h * 0.55 + ry);
  ctx.lineTo(cx - rx, cy - h * 0.55);
  ctx.closePath();
  ctx.clip();
  ctx.setTransform(rx / TILE_SIZE, ry / TILE_SIZE, -rx / TILE_SIZE, ry / TILE_SIZE, cx, cy - h * 0.55 - ry);
  ctx.drawImage(atlas.canvas, tCol * TILE_SIZE, tRow * TILE_SIZE, TILE_SIZE, TILE_SIZE, 0, 0, TILE_SIZE, TILE_SIZE);
  ctx.restore();

  // Left face (slightly shaded)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - rx, cy - h * 0.55);
  ctx.lineTo(cx, cy - h * 0.55 + ry);
  ctx.lineTo(cx, cy - h * 0.55 + ry + h);
  ctx.lineTo(cx - rx, cy - h * 0.55 + h);
  ctx.closePath();
  ctx.clip();
  ctx.setTransform(rx / TILE_SIZE, ry / TILE_SIZE, 0, h / TILE_SIZE, cx - rx, cy - h * 0.55);
  ctx.drawImage(atlas.canvas, sCol * TILE_SIZE, sRow * TILE_SIZE, TILE_SIZE, TILE_SIZE, 0, 0, TILE_SIZE, TILE_SIZE);
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
  ctx.restore();

  // Right face (deeper shade)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - h * 0.55 + ry);
  ctx.lineTo(cx + rx, cy - h * 0.55);
  ctx.lineTo(cx + rx, cy - h * 0.55 + h);
  ctx.lineTo(cx, cy - h * 0.55 + ry + h);
  ctx.closePath();
  ctx.clip();
  ctx.setTransform(rx / TILE_SIZE, -ry / TILE_SIZE, 0, h / TILE_SIZE, cx, cy - h * 0.55 + ry);
  ctx.drawImage(atlas.canvas, sCol * TILE_SIZE, sRow * TILE_SIZE, TILE_SIZE, TILE_SIZE, 0, 0, TILE_SIZE, TILE_SIZE);
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
  ctx.restore();

  // Crisp dark pixel outline
  ctx.strokeStyle = 'rgba(15,23,42,0.72)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - h * 0.55 - ry);
  ctx.lineTo(cx + rx, cy - h * 0.55);
  ctx.lineTo(cx + rx, cy - h * 0.55 + h);
  ctx.lineTo(cx, cy - h * 0.55 + ry + h);
  ctx.lineTo(cx - rx, cy - h * 0.55 + h);
  ctx.lineTo(cx - rx, cy - h * 0.55);
  ctx.closePath();
  ctx.stroke();

  return c.toDataURL();
}

function drawBedIcon(ctx: CanvasRenderingContext2D, hexColor: string) {
  // Legs
  ctx.fillStyle = '#5c2e0e';
  ctx.fillRect(6, 30, 5, 10);
  ctx.fillRect(37, 30, 5, 10);
  // Wooden base
  ctx.fillStyle = '#92400e';
  ctx.fillRect(6, 26, 36, 7);
  // White pillow on left
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(8, 17, 11, 9);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(8, 24, 11, 2);
  // Colored blanket
  ctx.fillStyle = hexColor;
  ctx.fillRect(19, 17, 21, 10);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(19, 25, 21, 2);
  // Outline
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(6, 17, 36, 16);
}

function drawBucketIcon(ctx: CanvasRenderingContext2D, liquidColor?: string) {
  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.moveTo(10, 14);
  ctx.lineTo(38, 14);
  ctx.lineTo(34, 40);
  ctx.lineTo(14, 40);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Rim
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(9, 12, 30, 5);
  ctx.strokeRect(9, 12, 30, 5);

  if (liquidColor) {
    ctx.fillStyle = liquidColor;
    ctx.fillRect(13, 15, 22, 8);
    ctx.fillRect(16, 22, 16, 10);
  }
}

function drawShotgunIcon(ctx: CanvasRenderingContext2D, id: string) {
  ctx.save();
  ctx.translate(24, 24);
  ctx.rotate(-0.42);
  // Stock
  ctx.fillStyle = id === 'escopeta_corredera' || id === 'escopeta_doble' ? '#78350f' : '#1e293b';
  ctx.fillRect(-20, 0, 13, 7);
  // Receiver
  ctx.fillStyle = '#334155';
  ctx.fillRect(-8, -3, 14, 8);
  // Barrel
  ctx.fillStyle = id === 'escopeta_tactica' ? '#0f172a' : '#64748b';
  ctx.fillRect(5, -3, 17, 4);
  if (id === 'escopeta_doble') {
    ctx.fillRect(5, 1, 17, 3);
  } else if (id === 'escopeta_corredera') {
    ctx.fillStyle = '#b45309';
    ctx.fillRect(7, 1, 9, 4);
  } else if (id === 'escopeta_tactica') {
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(-3, -7, 6, 4);
  } else if (id === 'escopeta_pesada') {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(2, 7, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMissileIcon(ctx: CanvasRenderingContext2D) {
  // Exact 3.0.0 Silo Missile: white body, red tip nosecone, 2-row checkered band, 2 dark-gray nozzles
  // White nosecone + red tip
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(24, 4);
  ctx.lineTo(31, 15);
  ctx.lineTo(17, 15);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(24, 4);
  ctx.lineTo(27.5, 9.5);
  ctx.lineTo(20.5, 9.5);
  ctx.closePath();
  ctx.fill();

  // 2-row black & white checkered band
  for (let r = 0; r < 2; r++) {
    for (let col = 0; col < 4; col++) {
      ctx.fillStyle = (r + col) % 2 === 0 ? '#0f172a' : '#f8fafc';
      ctx.fillRect(17 + col * 3.5, 15 + r * 3, 3.5, 3);
    }
  }

  // Long white cylindrical body
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(17, 21, 14, 17);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(27, 21, 4, 17);

  // Two dark-gray conical nozzles at base
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(18, 38); ctx.lineTo(23, 38); ctx.lineTo(24, 44); ctx.lineTo(17, 44); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(25, 38); ctx.lineTo(30, 38); ctx.lineTo(31, 44); ctx.lineTo(24, 44); ctx.closePath(); ctx.fill();

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1;
  ctx.strokeRect(17, 15, 14, 23);
}

function drawDetonatorIcon(ctx: CanvasRenderingContext2D) {
  // Antenna + red tip
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(14, 8, 3, 10);
  ctx.fillStyle = '#ef4444';
  ctx.beginPath(); ctx.arc(15.5, 7, 3.5, 0, Math.PI * 2); ctx.fill();
  // Gray metallic box
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(11, 17, 26, 26);
  // Black vertical stripes
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(15, 17, 2.5, 26);
  ctx.fillRect(22.5, 17, 2.5, 26);
  ctx.fillRect(30, 17, 2.5, 26);
  // Orange LED
  ctx.fillStyle = '#f97316';
  ctx.beginPath(); ctx.arc(32, 22, 2.5, 0, Math.PI * 2); ctx.fill();
  // Big Red Button
  ctx.fillStyle = '#dc2626';
  ctx.beginPath(); ctx.arc(24, 31, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(11, 17, 26, 26);
}

function drawDyeIcon(ctx: CanvasRenderingContext2D, hex: string) {
  ctx.fillStyle = hex;
  ctx.beginPath();
  ctx.arc(24, 26, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(19, 21, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(24, 26, 13, 0, Math.PI * 2);
  ctx.stroke();
}

function drawVehicleIcon(ctx: CanvasRenderingContext2D, id: string) {
  if (id === 'avion_nuclear' || id === 'avion_pasajeros') {
    const bodyCol = id === 'avion_nuclear' ? '#475569' : '#f8fafc';
    const accent = id === 'avion_nuclear' ? '#eab308' : '#0284c7';
    ctx.fillStyle = bodyCol;
    ctx.fillRect(8, 21, 32, 8);
    ctx.fillStyle = accent;
    ctx.fillRect(10, 24, 28, 3);
    // Wings & tail
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(19, 10, 9, 28);
    ctx.fillStyle = accent;
    ctx.fillRect(8, 14, 6, 8);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(8, 21, 32, 8);
    return;
  }
  if (id === 'bus') {
    ctx.fillStyle = '#eab308';
    ctx.fillRect(5, 14, 38, 20);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(8, 17, 32, 7);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(5, 25, 38, 3);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(13, 35, 5, 0, Math.PI * 2); ctx.arc(35, 35, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.strokeRect(5, 14, 38, 20);
    return;
  }
  if (id === 'camion_carga') {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(6, 13, 24, 19);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(6, 21, 24, 3);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(30, 18, 12, 14);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(34, 20, 7, 5);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(13, 34, 5, 0, Math.PI * 2); ctx.arc(24, 34, 5, 0, Math.PI * 2); ctx.arc(36, 34, 5, 0, Math.PI * 2); ctx.fill();
    return;
  }
  // Car
  ctx.fillStyle = id === 'carro_deportivo' ? '#ef4444' : '#0284c7';
  ctx.fillRect(7, 22, 34, 11);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(14, 14, 20, 9);
  ctx.fillStyle = '#7dd3fc';
  ctx.fillRect(16, 16, 16, 6);
  ctx.fillStyle = '#0f172a';
  ctx.beginPath(); ctx.arc(14, 34, 5, 0, Math.PI * 2); ctx.arc(34, 34, 5, 0, Math.PI * 2); ctx.fill();
}

function drawNpcIcon(ctx: CanvasRenderingContext2D, id: string) {
  const skin = id === 'mutante_irradiado' ? '#84cc16' : '#fde68a';
  const torso =
    id === 'militar_moderno' ? '#4d7c0f'
      : id === 'artillero' ? '#1e293b'
      : id === 'saqueador' ? '#9a3412'
      : id === 'mutante_irradiado' ? '#365314'
      : id === 'aldeano_granjero' ? '#65a30d'
      : id === 'aldeano_bibliotecario' ? '#f8fafc'
      : '#0284c7';
  // Head
  ctx.fillStyle = skin;
  ctx.fillRect(16, 6, 16, 15);
  // Eyes
  ctx.fillStyle = id === 'artillero' || id === 'mutante_irradiado' ? '#ef4444' : '#0f172a';
  ctx.fillRect(19, 12, 3, 3);
  ctx.fillRect(26, 12, 3, 3);
  // Helmet / Hat
  if (id === 'militar_moderno' || id === 'artillero') {
    ctx.fillStyle = id === 'militar_moderno' ? '#365314' : '#0f172a';
    ctx.fillRect(15, 4, 18, 6);
  } else if (id === 'aldeano_granjero') {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(11, 5, 26, 4);
  }
  // Torso & Legs
  ctx.fillStyle = torso;
  ctx.fillRect(14, 21, 20, 14);
  ctx.fillStyle = '#334155';
  ctx.fillRect(15, 35, 8, 9);
  ctx.fillRect(25, 35, 8, 9);
}

function drawAnimalIcon(ctx: CanvasRenderingContext2D, id: string) {
  const body =
    id === 'vaca' ? '#f8fafc'
      : id === 'cerdo' ? '#f9a8d4'
      : id === 'oveja' ? '#e2e8f0'
      : id === 'gallina' ? '#ffffff'
      : id === 'caballo' ? '#92400e'
      : id === 'lobo' ? '#94a3b8'
      : '#d6d3d1';
  ctx.fillStyle = body;
  ctx.fillRect(10, 18, 24, 14);
  ctx.fillRect(30, 12, 11, 11);
  if (id === 'vaca') {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(14, 20, 7, 6);
    ctx.fillRect(24, 24, 6, 6);
  }
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(36, 15, 2, 2);
  ctx.fillStyle = '#475569';
  ctx.fillRect(12, 32, 4, 9);
  ctx.fillRect(28, 32, 4, 9);
}

function drawStructureIcon(ctx: CanvasRenderingContext2D, id: string) {
  if (id === 'puerta_refugio' || id === 'refugio_subterraneo' || id === 'refugio_abandonado') {
    ctx.fillStyle = id === 'refugio_abandonado' ? '#7c2d12' : '#475569';
    ctx.fillRect(6, 8, 36, 34);
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(24, 25, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(24, 25, 6, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (id === 'silo_nuclear') {
    ctx.fillStyle = '#334155';
    ctx.fillRect(6, 28, 36, 14);
    drawMissileIcon(ctx);
    return;
  }
  if (id === 'hospital') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(7, 10, 34, 32);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(21, 14, 6, 16);
    ctx.fillRect(16, 19, 16, 6);
    ctx.strokeStyle = '#334155';
    ctx.strokeRect(7, 10, 34, 32);
    return;
  }
  if (id === 'arbol_manzana') {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(20, 26, 8, 16);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(10, 8, 28, 20);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(15, 13, 4, 4);
    ctx.fillRect(28, 18, 4, 4);
    return;
  }
  // Building silhouette with windows
  const wallCol =
    id === 'estacion_policia' ? '#2563eb'
      : id === 'supermercado' ? '#ea580c'
      : id === 'torre_apartamentos' ? '#7e22ce'
      : id === 'base_militar' ? '#15803d'
      : id === 'gasolinera' ? '#dc2626'
      : id === 'casa_comun' ? '#b45309'
      : id === 'torre_vidrio' ? '#0891b2'
      : id === 'fabrica_chimeneas' ? '#52525b'
      : '#0284c7';
  ctx.fillStyle = wallCol;
  ctx.fillRect(10, 8, 28, 34);
  ctx.fillStyle = '#bae6fd';
  for (let y = 12; y <= 30; y += 7) {
    ctx.fillRect(14, y, 6, 4);
    ctx.fillRect(28, y, 6, 4);
  }
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(21, 33, 6, 9);
  ctx.strokeStyle = '#0f172a';
  ctx.strokeRect(10, 8, 28, 34);
}

function drawFurnitureIcon(ctx: CanvasRenderingContext2D, id: string) {
  if (isBedFurniture(id as never)) {
    const col = BED_COLORS[id] ?? 0xdc2626;
    drawBedIcon(ctx, `#${col.toString(16).padStart(6, '0')}`);
    return;
  }
  if (id === 'cofre') {
    ctx.fillStyle = '#92400e';
    ctx.fillRect(8, 14, 32, 24);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(8, 14, 32, 9);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(21, 20, 6, 7);
    ctx.strokeStyle = '#2b1d12';
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 14, 32, 24);
    return;
  }
  if (id === 'consola_control' || id === 'consola_silo') {
    ctx.fillStyle = '#64748b';
    ctx.fillRect(10, 26, 5, 16);
    ctx.fillRect(33, 26, 5, 16);
    ctx.fillStyle = id === 'consola_silo' ? '#334155' : '#eab308';
    ctx.fillRect(7, 10, 34, 18);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(11, 14, 8, 8);
    ctx.fillStyle = id === 'consola_silo' ? '#ef4444' : '#09090b';
    ctx.fillRect(25, 14, 12, 9);
    ctx.strokeStyle = '#0f172a';
    ctx.strokeRect(7, 10, 34, 18);
    return;
  }
  if (id === 'mesa' || id === 'mesa_trabajo' || id === 'mesa_ingenieria') {
    ctx.fillStyle = id === 'mesa_ingenieria' ? '#eab308' : '#b45309';
    ctx.fillRect(7, 14, 34, 7);
    ctx.fillStyle = id === 'mesa_ingenieria' ? '#334155' : '#78350f';
    ctx.fillRect(10, 21, 5, 19);
    ctx.fillRect(33, 21, 5, 19);
    return;
  }
  if (id === 'silla') {
    ctx.fillStyle = '#92400e';
    ctx.fillRect(14, 10, 5, 22);
    ctx.fillRect(14, 24, 20, 5);
    ctx.fillRect(14, 29, 5, 12);
    ctx.fillRect(29, 29, 5, 12);
    return;
  }
  if (id === 'sofa') {
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(7, 22, 34, 12);
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(7, 14, 34, 9);
    ctx.fillStyle = '#075985';
    ctx.fillRect(5, 19, 5, 15);
    ctx.fillRect(38, 19, 5, 15);
    return;
  }
  // TV / Desk / Console
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(8, 10, 32, 22);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(11, 13, 26, 16);
  ctx.fillStyle = '#475569';
  ctx.fillRect(18, 32, 12, 6);
}

function drawToolIcon(ctx: CanvasRenderingContext2D, id: string) {
  if (id === 'detonador_nuclear') {
    drawDetonatorIcon(ctx);
    return;
  }
  if (id.startsWith('escopeta_')) {
    drawShotgunIcon(ctx, id);
    return;
  }
  const dye = DYE_ITEMS.find((d) => d.id === id);
  if (dye) {
    drawDyeIcon(ctx, dye.color);
    return;
  }
  if (id === 'cubo_vacio') { drawBucketIcon(ctx); return; }
  if (id === 'cubo_agua') { drawBucketIcon(ctx, '#38bdf8'); return; }
  if (id === 'cubo_veneno') { drawBucketIcon(ctx, '#22c55e'); return; }
  if (id === 'cubo_radiactivo') { drawBucketIcon(ctx, '#a3e635'); return; }
  if (id === 'cubo_lava') { drawBucketIcon(ctx, '#f97316'); return; }
  if (id === 'cubo_leche') { drawBucketIcon(ctx, '#f8fafc'); return; }
  if (id === 'cubo_petroleo') { drawBucketIcon(ctx, '#111827'); return; }
  if (id === 'cubo_gasolina') { drawBucketIcon(ctx, '#fbbf24'); return; }
  if (id === 'beber_jugo') {
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(14, 14, 20, 26);
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.arc(24, 27, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(26, 7, 3, 9);
    ctx.strokeStyle = '#78350f';
    ctx.strokeRect(14, 14, 20, 26);
    return;
  }
  if (id === 'pico_hierro') {
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(11, 38); ctx.lineTo(34, 15); ctx.stroke();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(16, 10); ctx.quadraticCurveTo(32, 10, 38, 30); ctx.stroke();
    return;
  }
  if (id === 'hacha_hierro') {
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(12, 38); ctx.lineTo(32, 14); ctx.stroke();
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(24, 10, 14, 12);
    ctx.strokeStyle = '#334155';
    ctx.strokeRect(24, 10, 14, 12);
    return;
  }
  if (id === 'palo') {
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(12, 38); ctx.lineTo(36, 10); ctx.stroke();
    return;
  }
  if (id === 'manzana') {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.arc(24, 27, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#78350f'; ctx.fillRect(23, 10, 3, 6);
    ctx.fillStyle = '#22c55e'; ctx.fillRect(26, 10, 6, 4);
    return;
  }
  if (id === 'pan') {
    ctx.fillStyle = '#d97706';
    ctx.fillRect(7, 20, 34, 14);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(10, 16, 28, 7);
    ctx.strokeStyle = '#78350f';
    ctx.strokeRect(7, 20, 34, 14);
    return;
  }
  if (id.startsWith('semilla_') || id === 'brote_manzana') {
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(22, 16, 4, 22);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(13, 12, 10, 8);
    ctx.fillRect(25, 16, 10, 8);
    return;
  }
  // Generic crop/food
  const foodCol =
    id === 'zanahoria_item' ? '#f97316'
      : id === 'sandia_item' ? '#ef4444'
      : id === 'calabaza_item' ? '#ea580c'
      : id === 'remolacha_item' ? '#be123c'
      : '#eab308';
  ctx.fillStyle = foodCol;
  ctx.beginPath(); ctx.arc(24, 26, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(21, 10, 6, 7);
}

/**
 * Returns a cached dataURL PNG thumbnail for ANY HotbarItem (block, tool, furniture, nuke, vehicle, structure, npc, animal).
 * Zero Unicode emojis anywhere!
 */
export function getItemIconUrl(
  atlas: VoxelAtlasBundle,
  item: Pick<HotbarItem, 'kind' | 'id' | 'blockId'>
): string {
  // Custom blocks can be edited by the user at runtime, so bypass cache for Custom1..Custom20
  if (item.kind === 'block' && item.blockId !== undefined) {
    if (item.blockId >= BlockId.Custom1 && item.blockId <= BlockId.Custom20) {
      return renderBlockIconDataUrl(atlas, item.blockId);
    }
    const key = `block:${item.blockId}`;
    let url = iconCache.get(key);
    if (!url) {
      url = renderBlockIconDataUrl(atlas, item.blockId);
      iconCache.set(key, url);
    }
    return url;
  }

  const key = `${item.kind}:${item.id}`;
  let url = iconCache.get(key);
  if (url) return url;

  if (item.kind === 'nuke') {
    if (item.id === 'bomba_nuclear') {
      url = renderBlockIconDataUrl(atlas, BlockId.NukeBomb);
    } else if (item.id === 'tnt') {
      url = renderBlockIconDataUrl(atlas, BlockId.TNT);
    } else {
      const [c, ctx] = createCanvas();
      drawMissileIcon(ctx);
      url = c.toDataURL();
    }
    iconCache.set(key, url);
    return url;
  }

  const [c, ctx] = createCanvas();
  if (item.kind === 'furniture') drawFurnitureIcon(ctx, item.id);
  else if (item.kind === 'tool') drawToolIcon(ctx, item.id);
  else if (item.kind === 'vehicle') drawVehicleIcon(ctx, item.id);
  else if (item.kind === 'structure') drawStructureIcon(ctx, item.id);
  else if (item.kind === 'npc') drawNpcIcon(ctx, item.id);
  else if (item.kind === 'animal') drawAnimalIcon(ctx, item.id);

  url = c.toDataURL();
  iconCache.set(key, url);
  return url;
}

/**
 * Returns a cached emoji-free dataURL thumbnail for each of the 7 Inventory Tabs.
 */
export function getTabIconUrl(atlas: VoxelAtlasBundle, tab: InventoryTab): string {
  const key = `tab:${tab}`;
  let url = iconCache.get(key);
  if (url) return url;

  if (tab === 'bloques') {
    url = renderBlockIconDataUrl(atlas, BlockId.Grass);
  } else if (tab === 'muebles') {
    url = getItemIconUrl(atlas, { kind: 'furniture', id: 'cama_roja' });
  } else if (tab === 'bombas') {
    url = renderBlockIconDataUrl(atlas, BlockId.NukeBomb);
  } else if (tab === 'armas') {
    url = getItemIconUrl(atlas, { kind: 'tool', id: 'escopeta_tactica' });
  } else if (tab === 'edificios') {
    url = getItemIconUrl(atlas, { kind: 'structure', id: 'edificio_ciudad_azul' });
  } else if (tab === 'creador') {
    const [c, ctx] = createCanvas();
    // 4-color pixel palette brush icon
    ctx.fillStyle = '#ef4444'; ctx.fillRect(6, 6, 17, 17);
    ctx.fillStyle = '#facc15'; ctx.fillRect(25, 6, 17, 17);
    ctx.fillStyle = '#22c55e'; ctx.fillRect(6, 25, 17, 17);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(25, 25, 17, 17);
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2; ctx.strokeRect(6, 6, 36, 36);
    url = c.toDataURL();
  } else {
    url = getItemIconUrl(atlas, { kind: 'furniture', id: 'cofre' });
  }
  iconCache.set(key, url);
  return url;
}
