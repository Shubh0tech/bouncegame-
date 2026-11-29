/**
 * Shared physics & gameplay constants.
 * Imported by both the 60 FPS game engine and scripts/validateLevels.ts
 * so reachability validation matches real gameplay physics 1:1.
 */
export const FIXED_DT = 1 / 60;
export const MAX_FRAME_DELTA = 0.05;
export const TILE = 48;

export const RADIUS_NORMAL = 20;
export const RADIUS_BIG = 30;

export const GRAVITY = 1550; // px/s^2
export const JUMP_VY = 640; // px/s upward magnitude
export const JUMP_VY_BIG = 590;
export const SPRING_VY = 960; // px/s upward magnitude from rubber bounce spring

export const MAX_SPEED = 320; // px/s horizontal move speed
export const MAX_SPEED_DASH = 490;
export const DASH_DURATION = 0.18;
export const DASH_COOLDOWN = 1.4;

export const ACCEL_GROUND = 2100;
export const ACCEL_AIR = 1450;
export const ACCEL_ICE = 620;
export const FRICTION_GROUND = 1850;
export const FRICTION_ICE = 180;

export const COYOTE_TIME = 0.10; // 100ms
export const JUMP_BUFFER = 0.10; // 100ms

export const WATER_GRAVITY_NORMAL = 420;
export const WATER_BUOYANCY_BIG = -1450;
export const WATER_SWIM_VY = 380;
export const WATER_DRAG = 0.92;

// Exact derived physics bounds for level generation & validation
// maxJumpHeight = vJump^2 / (2 * g)
export const MAX_JUMP_HEIGHT = (JUMP_VY * JUMP_VY) / (2 * GRAVITY); // ~132.1 px
export const MAX_JUMP_HEIGHT_BIG = (JUMP_VY_BIG * JUMP_VY_BIG) / (2 * GRAVITY); // ~112.3 px
export const AIR_TIME_FLAT = (2 * JUMP_VY) / GRAVITY; // ~0.8258 s
export const MAX_JUMP_REACH = MAX_SPEED * AIR_TIME_FLAT; // ~264.2 px

export const MAX_SPRING_HEIGHT = (SPRING_VY * SPRING_VY) / (2 * GRAVITY); // ~297.3 px
export const SPRING_AIR_TIME_FLAT = (2 * SPRING_VY) / GRAVITY; // ~1.2387 s
export const MAX_SPRING_REACH = MAX_SPEED * SPRING_AIR_TIME_FLAT; // ~396.4 px

export const TOTAL_WORLDS = 10;
export const LEVELS_PER_WORLD = 50;
export const TOTAL_LEVELS = TOTAL_WORLDS * LEVELS_PER_WORLD; // 500
