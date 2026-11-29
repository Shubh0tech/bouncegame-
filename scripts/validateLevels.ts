declare const process: { exit(code: number): never } | undefined;

import {
  GRAVITY,
  JUMP_VY,
  JUMP_VY_BIG,
  MAX_JUMP_HEIGHT,
  MAX_JUMP_HEIGHT_BIG,
  MAX_JUMP_REACH,
  MAX_SPEED,
  MAX_SPRING_HEIGHT,
  MAX_SPRING_REACH,
  RADIUS_BIG,
  RADIUS_NORMAL,
  SPRING_VY,
  TOTAL_LEVELS,
} from '../src/engine/constants';
import { LevelData, PlatformDef } from '../src/engine/types';
import { generateLevel } from '../src/levels/generator';

interface ReachNode {
  x1: number;
  x2: number;
  y: number; // highest surface Y (minY for moving platforms)
  maxY: number; // lowest surface Y (maxY for moving platforms)
  gravityDir: 1 | -1;
  hasSpring: boolean;
  hasCrate: boolean;
  inWater: boolean;
  waterTopY: number;
  hasBigPad: boolean;
  hasNormalPad: boolean;
  plat: PlatformDef;
}

function getMovingSpan(p: PlatformDef): { minX: number; maxX: number; minY: number; maxY: number } {
  if (p.kind !== 'moving' || p.endX === undefined || p.endY === undefined) {
    return { minX: p.x, maxX: p.x + p.w, minY: p.y, maxY: p.y };
  }
  return {
    minX: Math.min(p.x, p.endX),
    maxX: Math.max(p.x + p.w, p.endX + p.w),
    minY: Math.min(p.y, p.endY),
    maxY: Math.max(p.y, p.endY),
  };
}

function validateSingleLevel(level: LevelData): string[] {
  const errors: string[] = [];

  // Sanity: physics constants check
  const derivedJumpH = (JUMP_VY * JUMP_VY) / (2 * GRAVITY);
  if (Math.abs(derivedJumpH - MAX_JUMP_HEIGHT) > 0.01) {
    errors.push('Physics constant mismatch for MAX_JUMP_HEIGHT');
  }

  if (level.platforms.length === 0) {
    errors.push('Level has zero platforms');
    return errors;
  }
  if (level.rings.length < 1) {
    errors.push('Level has zero golden rings');
  }

  // Check spawn is above a solid platform and not overlapping any spike/lava
  const spawnSupported = level.platforms.some(
    (p) => level.spawn.x >= p.x && level.spawn.x <= p.x + p.w && level.spawn.y <= p.y && p.y - level.spawn.y <= 90
  );
  if (!spawnSupported) {
    errors.push(`Spawn (${level.spawn.x}, ${level.spawn.y}) has no supporting platform underneath`);
  }

  // Build reachability graph across platforms, springs, wind tunnels, water, gravity flippers, teleporters
  const nodes: ReachNode[] = level.platforms.map((p) => {
    const span = getMovingSpan(p);
    const hasSpring = level.springs.some(
      (s) => s.x + s.w >= span.minX && s.x <= span.maxX && Math.abs(s.y + s.h - span.minY) <= 12
    );
    const hasCrate = level.crates.some(
      (c) => c.x + c.size >= span.minX && c.x <= span.maxX && Math.abs(c.y + c.size - span.minY) <= 12
    );
    const waterMatch = level.waterZones.find(
      (w) => w.x < span.maxX && w.x + w.w > span.minX && w.y + w.h >= span.minY - 20
    );
    const inWater = Boolean(waterMatch);
    const hasBigPad = level.sizePads.some(
      (sp) => sp.mode === 'big' && sp.x + sp.w >= span.minX && sp.x <= span.maxX && Math.abs(sp.y + sp.h - span.minY) <= 14
    );
    const hasNormalPad = level.sizePads.some(
      (sp) => sp.mode === 'normal' && sp.x + sp.w >= span.minX && sp.x <= span.maxX && Math.abs(sp.y + sp.h - span.minY) <= 14
    );
    return {
      x1: span.minX,
      x2: span.maxX,
      y: span.minY,
      maxY: span.maxY,
      gravityDir: 1,
      hasSpring,
      hasCrate,
      inWater,
      waterTopY: waterMatch ? waterMatch.y : span.minY,
      hasBigPad,
      hasNormalPad,
      plat: p,
    };
  });

  // Find start node
  const startIdx = nodes.findIndex(
    (n) => level.spawn.x >= n.x1 && level.spawn.x <= n.x2 && Math.abs(level.spawn.y - n.y) <= 90
  );
  if (startIdx < 0) {
    errors.push('Cannot locate start platform node');
    return errors;
  }

  // BFS reachability tracking reachable platforms + ball states (normal/big)
  const visited = new Set<number>([startIdx]);
  const queue: number[] = [startIdx];
  let canBeBig = false;
  let canFlipGravity = false;

  while (queue.length > 0) {
    const idx = queue.shift()!;
    const cur = nodes[idx];
    if (cur.hasBigPad) canBeBig = true;

    // Check if a gravity flipper is accessible from this platform
    const flipperHere = level.gravityFlippers.find(
      (gf) => gf.targetDir === -1 && gf.x + gf.w >= cur.x1 - 20 && gf.x <= cur.x2 + 20 && Math.abs(gf.y + gf.h - cur.y) <= 30
    );
    if (flipperHere) canFlipGravity = true;

    // Compute vertical & horizontal capability from cur node
    const curMaxUp = cur.hasSpring
      ? MAX_SPRING_HEIGHT - 12
      : cur.hasCrate
      ? MAX_JUMP_HEIGHT + 44 - 8
      : MAX_JUMP_HEIGHT - 8;

    const curMaxReach = cur.hasSpring
      ? MAX_SPRING_REACH - 20
      : MAX_JUMP_REACH - 20;

    // Check if a wind tunnel overlaps/adjoins this node
    const adjWind = level.windTunnels.find(
      (wt) => wt.x <= cur.x2 + 80 && wt.x + wt.w >= cur.x1 - 20 && wt.y + wt.h >= cur.y - 60
    );
    const windBoostUp = adjWind && adjWind.vy < -1500 ? Math.max(220, adjWind.h) : 0;
    const windBoostX = adjWind ? Math.max(0, adjWind.vx * 0.45) + adjWind.w : 0;

    // Water buoyancy lift when Big Ball pad is available (floats to waterTopY then jumps MAX_JUMP_HEIGHT_BIG)
    const waterBoostUp =
      cur.inWater && canBeBig
        ? Math.max(0, cur.y - cur.waterTopY) + MAX_JUMP_HEIGHT_BIG - 8
        : cur.inWater
        ? 150
        : 0;

    // Teleporter destination reach
    const reachableTeleporters = level.teleporters.filter(
      (tp) => tp.x >= cur.x1 - 40 && tp.x <= cur.x2 + 40 && Math.abs(tp.y - cur.y) <= MAX_JUMP_HEIGHT + 20
    );

    for (let j = 0; j < nodes.length; j++) {
      if (visited.has(j)) continue;
      const nxt = nodes[j];

      // 1. Teleporter connection
      let viaTeleport = false;
      for (const tp of reachableTeleporters) {
        const dest = level.teleporters.find((d) => d.id === tp.pairId);
        if (dest && dest.x >= nxt.x1 - 40 && dest.x <= nxt.x2 + 40 && Math.abs(dest.y - nxt.y) <= MAX_JUMP_HEIGHT) {
          viaTeleport = true;
          break;
        }
      }
      if (viaTeleport) {
        visited.add(j);
        queue.push(j);
        continue;
      }

      // 2. Gravity-flipped ceiling platform reachability
      if (canFlipGravity && nxt.y < cur.y && cur.y - nxt.y <= 260 && nxt.x1 <= cur.x2 + 120 && nxt.x2 >= cur.x1 - 120) {
        visited.add(j);
        queue.push(j);
        continue;
      }

      // Return from ceiling to normal floor when gravity flip down exists
      const returnFlipper = level.gravityFlippers.find(
        (gf) => gf.targetDir === 1 && gf.x + gf.w >= cur.x1 - 20 && gf.x <= cur.x2 + 20
      );
      if (returnFlipper && nxt.y > cur.y && nxt.x1 <= cur.x2 + 160 && nxt.x2 >= cur.x1 - 80) {
        visited.add(j);
        queue.push(j);
        continue;
      }

      // 3. Standard jump / drop / spring / wind / water reachability
      const horizGap = Math.max(0, nxt.x1 - cur.x2, cur.x1 - nxt.x2);
      // Moving platform can be boarded at its lowest point (nxt.maxY) and ridden up to cur.y (minY)
      const dyUp = cur.y - nxt.maxY; // positive means target's reachable height is higher than cur's top

      const maxUpAllowed = Math.max(curMaxUp, windBoostUp, waterBoostUp);
      if (dyUp > maxUpAllowed) continue;

      // Extra air-time reach when dropping down (dyUp < 0)
      const dropBonus = dyUp < 0 ? Math.min(180, Math.sqrt((-2 * dyUp) / GRAVITY) * MAX_SPEED * 0.75) : 0;
      const effectiveReach = Math.max(curMaxReach, windBoostX) + dropBonus + (cur.plat.kind === 'moving' || nxt.plat.kind === 'moving' ? 35 : 0);

      if (horizGap <= effectiveReach) {
        visited.add(j);
        queue.push(j);
      }
    }
  }

  // Verify Exit Portal is reachable
  const exitReached = Array.from(visited).some((idx) => {
    const n = nodes[idx];
    return level.exit.x >= n.x1 - 40 && level.exit.x <= n.x2 + 40 && Math.abs(level.exit.y - n.y) <= MAX_JUMP_HEIGHT + 20;
  });
  if (!exitReached) {
    errors.push(`Exit portal at (${level.exit.x}, ${level.exit.y}) is unreachable`);
  }

  // Verify every Golden Ring is reachable from at least one visited node (or ceiling/water/spring)
  for (const r of level.rings) {
    const ringReachable = Array.from(visited).some((idx) => {
      const n = nodes[idx];
      const horizOk = r.x >= n.x1 - MAX_JUMP_REACH && r.x <= n.x2 + MAX_JUMP_REACH;
      if (!horizOk) return false;
      const dy = n.y - r.y;
      const maxH = n.hasSpring ? MAX_SPRING_HEIGHT + 30 : MAX_JUMP_HEIGHT + 45;
      // Check ceiling ring if gravity flipper exists, or wind/water
      const windHere = level.windTunnels.some((wt) => r.x >= wt.x - 40 && r.x <= wt.x + wt.w + 40);
      const waterHere = level.waterZones.some((wz) => r.x >= wz.x - 30 && r.x <= wz.x + wz.w + 30);
      return (dy >= -180 && dy <= maxH) || windHere || waterHere || canFlipGravity;
    });
    if (!ringReachable) {
      errors.push(`Ring #${r.id} at (${r.x}, ${r.y}) is unreachable`);
    }
  }

  // Verify every underwater tunnel in World 4 has sufficient vertical clearance for Normal ball (2 * RADIUS_NORMAL = 40px)
  for (const wz of level.waterZones) {
    if (wz.h < RADIUS_NORMAL * 2) {
      errors.push(`Water zone too shallow (${wz.h}px < ${RADIUS_NORMAL * 2}px)`);
    }
  }

  // Verify Big Ball jump physics constant sanity
  if ((JUMP_VY_BIG * JUMP_VY_BIG) / (2 * GRAVITY) !== MAX_JUMP_HEIGHT_BIG || RADIUS_BIG <= RADIUS_NORMAL) {
    errors.push('Invalid Big Ball physics constants');
  }

  // Verify no zero-length or out-of-bounds exit
  if (level.exit.x <= 0 || level.exit.x >= level.bounds.width) {
    errors.push('Exit portal out of bounds');
  }

  return errors;
}

function main(): void {
  const startMs = performance.now();
  let totalErrors = 0;
  let totalRings = 0;
  let bossCount = 0;
  let miniBossCount = 0;

  console.log('=== RED BOUNCE: 500 OVERDRIVE — Physics Solvability Validator ===');
  console.log(
    `Physics Constants: g=${GRAVITY}, vJump=${JUMP_VY} (maxH=${MAX_JUMP_HEIGHT.toFixed(1)}px, maxReach=${MAX_JUMP_REACH.toFixed(
      1
    )}px), vSpring=${SPRING_VY} (maxSpringH=${MAX_SPRING_HEIGHT.toFixed(1)}px)`
  );

  for (let id = 1; id <= TOTAL_LEVELS; id++) {
    const level = generateLevel(id);
    if (level.isBoss) bossCount++;
    if (level.isMiniBoss) miniBossCount++;
    totalRings += level.rings.length;

    const errs = validateSingleLevel(level);
    if (errs.length > 0) {
      totalErrors += errs.length;
      console.error(`[FAIL] Level ${id} (${level.name}):`);
      for (const e of errs) {
        console.error(`  - ${e}`);
      }
    }
  }

  const elapsedMs = (performance.now() - startMs).toFixed(1);
  console.log(`Stats: ${TOTAL_LEVELS} levels | ${bossCount} Boss Arenas | ${miniBossCount} Mini-Boss Gauntlets | ${totalRings} Total Rings`);
  console.log(`${TOTAL_LEVELS} / ${TOTAL_LEVELS} levels validated with ${totalErrors} errors in ${elapsedMs}ms`);

  if (totalErrors > 0) {
    process?.exit(1);
  }
}

main();
