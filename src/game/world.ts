import type { RegionId } from './progressionTypes';
import { REGION_CATALOG } from './regions';
import type { SpriteAtlas } from './sprites';
import type { WorldObstacle, WorldProp } from './types';

export const WORLD_SIZE = 2880;
export const TILE_SIZE = 32;
export const GRID_TILES = WORLD_SIZE / TILE_SIZE; // 90x90 tiles
export const WORLD_MARGIN = 64;

function mulberry32(seed: number): () => number {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface ArenaWorld {
  regionId: RegionId;
  tiles: Uint8Array;
  props: WorldProp[];
  obstacles: WorldObstacle[];
}

const REGION_SEEDS: Record<RegionId, number> = {
  ruinas_esquecidas: 42109,
  floresta_corrompida: 73819,
  complexo_abandonado: 91243,
  terras_do_abismo: 66613,
  terras_vulcanicas: 55107,
  dimensao_fraturada: 88421,
};

export function createArenaWorld(
  regionId: RegionId = 'ruinas_esquecidas',
  seed = REGION_SEEDS[regionId]
): ArenaWorld {
  const rng = mulberry32(seed);
  const tiles = new Uint8Array(GRID_TILES * GRID_TILES);

  for (let y = 0; y < GRID_TILES; y++) {
    for (let x = 0; x < GRID_TILES; x++) {
      const idx = y * GRID_TILES + x;
      const r = rng();
      if (r < 0.62) tiles[idx] = 0;
      else if (r < 0.80) tiles[idx] = 1;
      else if (r < 0.94) tiles[idx] = 2;
      else tiles[idx] = 3;
    }
  }

  const centerX = WORLD_SIZE / 2;
  const centerY = WORLD_SIZE / 2;

  const obstacles: WorldObstacle[] = [];
  const obstacleKinds: Array<WorldObstacle['kind']> =
    regionId === 'ruinas_esquecidas'
      ? ['broken_column', 'ancient_statue', 'broken_wall', 'obelisk']
      : regionId === 'floresta_corrompida'
        ? ['twisted_tree', 'exposed_roots', 'pillar']
        : regionId === 'complexo_abandonado'
          ? ['lab_console', 'heavy_machine', 'conduit']
          : regionId === 'terras_do_abismo'
            ? ['abyss_cluster', 'warped_monolith', 'obelisk']
            : regionId === 'terras_vulcanicas'
              ? ['warped_monolith', 'pillar', 'conduit']
              : ['warped_monolith', 'abyss_cluster', 'obelisk'];

  let obsId = 1;

  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + 0.3;
    const dist = 320;
    const ox = centerX + Math.cos(angle) * dist;
    const oy = centerY + Math.sin(angle) * dist;
    const kind = obstacleKinds[i % obstacleKinds.length];
    obstacles.push({
      id: obsId++,
      kind,
      x: ox,
      y: oy,
      radius: 19,
      drawWidth: 42,
      drawHeight: 36,
      pulseOffset: rng() * Math.PI * 2,
    });
  }

  for (let i = 0; i < 54; i++) {
    const ox = 180 + rng() * (WORLD_SIZE - 360);
    const oy = 180 + rng() * (WORLD_SIZE - 360);
    const distToCenter = Math.hypot(ox - centerX, oy - centerY);
    if (distToCenter < 420) continue;

    let overlaps = false;
    for (const other of obstacles) {
      if (Math.hypot(ox - other.x, oy - other.y) < 130) {
        overlaps = true;
        break;
      }
    }
    if (overlaps) continue;

    const kind = obstacleKinds[Math.floor(rng() * obstacleKinds.length)];
    obstacles.push({
      id: obsId++,
      kind,
      x: ox,
      y: oy,
      radius: kind === 'conduit' || kind === 'broken_wall' || kind === 'exposed_roots' ? 20 : 18,
      drawWidth: 42,
      drawHeight:
        kind === 'conduit' || kind === 'broken_wall' || kind === 'exposed_roots'
          ? 24
          : 36,
      pulseOffset: rng() * Math.PI * 2,
    });
  }

  const props: WorldProp[] = [];
  const propKinds: Array<WorldProp['kind']> =
    regionId === 'ruinas_esquecidas'
      ? ['carved_inscription', 'moss', 'fern', 'carved_inscription', 'crystal']
      : regionId === 'floresta_corrompida'
        ? ['toxic_mushroom', 'supernatural_flora', 'corruption_patch', 'fern', 'moss']
        : regionId === 'complexo_abandonado'
          ? ['floor_cables', 'abandoned_gear', 'floor_cables', 'crystal']
          : regionId === 'terras_do_abismo'
            ? ['dimensional_rift_prop', 'shadow_pool', 'crystal', 'dimensional_rift_prop']
            : regionId === 'terras_vulcanicas'
              ? ['shadow_pool', 'crystal', 'corruption_patch', 'flower']
              : ['dimensional_rift_prop', 'crystal', 'carved_inscription', 'shadow_pool'];

  for (let i = 0; i < 420; i++) {
    const px = 90 + rng() * (WORLD_SIZE - 180);
    const py = 90 + rng() * (WORLD_SIZE - 180);
    const kind = propKinds[Math.floor(rng() * propKinds.length)];
    props.push({
      kind,
      x: px,
      y: py,
      variant: Math.floor(rng() * 4),
    });
  }

  return { regionId, tiles, props, obstacles };
}

export function renderArenaGround(
  ctx: CanvasRenderingContext2D,
  world: ArenaWorld,
  atlas: SpriteAtlas,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  time: number
) {
  const region = REGION_CATALOG[world.regionId];
  const pal = region.palette;
  const floorTiles = atlas.regionTiles[world.regionId] ?? atlas.floorTiles;

  const startCol = Math.max(0, Math.floor(camX / TILE_SIZE));
  const endCol = Math.min(GRID_TILES - 1, Math.ceil((camX + viewW) / TILE_SIZE));
  const startRow = Math.max(0, Math.floor(camY / TILE_SIZE));
  const endRow = Math.min(GRID_TILES - 1, Math.ceil((camY + viewH) / TILE_SIZE));

  ctx.fillStyle = pal.voidBg;
  ctx.fillRect(0, 0, viewW, viewH);

  for (let row = startRow; row <= endRow; row++) {
    const sy = Math.floor(row * TILE_SIZE - camY);
    for (let col = startCol; col <= endCol; col++) {
      const sx = Math.floor(col * TILE_SIZE - camX);
      const tileVariant = world.tiles[row * GRID_TILES + col];
      ctx.drawImage(floorTiles[tileVariant], sx, sy);
    }
  }

  // Ancient central arena glyph circle
  const cx = WORLD_SIZE / 2 - camX;
  const cy = WORLD_SIZE / 2 - camY;
  if (cx > -300 && cx < viewW + 300 && cy > -300 && cy < viewH + 300) {
    ctx.save();
    ctx.strokeStyle = pal.glyphPrimary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 160, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = pal.glyphSecondary;
    ctx.beginPath();
    ctx.arc(cx, cy, 112, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const pad = 32;
  for (const prop of world.props) {
    const sx = prop.x - camX;
    const sy = prop.y - camY;
    if (sx < -pad || sx > viewW + pad || sy < -pad || sy > viewH + pad) continue;

    const sprite = atlas.props[prop.kind] ?? atlas.props.moss;
    if (
      prop.kind === 'crystal' ||
      prop.kind === 'flower' ||
      prop.kind === 'carved_inscription' ||
      prop.kind === 'toxic_mushroom' ||
      prop.kind === 'supernatural_flora' ||
      prop.kind === 'dimensional_rift_prop'
    ) {
      const glowAlpha = 0.14 + 0.08 * Math.sin(time * 2.5 + prop.variant);
      ctx.fillStyle =
        prop.kind === 'dimensional_rift_prop'
          ? `rgba(192, 132, 252, ${glowAlpha.toFixed(3)})`
          : prop.kind === 'toxic_mushroom' || prop.kind === 'supernatural_flora'
            ? `rgba(132, 204, 22, ${glowAlpha.toFixed(3)})`
            : prop.kind === 'carved_inscription'
              ? `rgba(56, 189, 248, ${glowAlpha.toFixed(3)})`
              : world.regionId === 'terras_do_abismo'
                ? `rgba(244, 63, 94, ${glowAlpha.toFixed(3)})`
                : world.regionId === 'complexo_abandonado'
                  ? `rgba(245, 158, 11, ${glowAlpha.toFixed(3)})`
                  : world.regionId === 'terras_vulcanicas'
                    ? `rgba(249, 115, 22, ${glowAlpha.toFixed(3)})`
                    : `rgba(34, 211, 238, ${glowAlpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.drawImage(sprite, Math.floor(sx - sprite.width / 2), Math.floor(sy - sprite.height / 2));
  }

  const minBound = WORLD_MARGIN - camX;
  const maxBoundX = WORLD_SIZE - WORLD_MARGIN - camX;
  const maxBoundY = WORLD_SIZE - WORLD_MARGIN - camY;
  ctx.save();
  ctx.strokeStyle = pal.barrierPrimary;
  ctx.lineWidth = 4;
  ctx.strokeRect(minBound, minBound, maxBoundX - minBound, maxBoundY - minBound);
  ctx.strokeStyle = pal.barrierSecondary;
  ctx.lineWidth = 2;
  ctx.strokeRect(minBound - 6, minBound - 6, maxBoundX - minBound + 12, maxBoundY - minBound + 12);
  ctx.restore();
}
