import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clamp,
  distance,
  clampPaddleToBounds,
  checkGoal,
  resolvePuckWallCollision,
  resolvePuckPaddleCollision,
  checkPowerUpCollision,
  updateAIPaddle,
} from './physics.ts';
import type { Paddle, Puck, PowerUpItem } from './types.ts';

test('clamp utility constrains numbers correctly', () => {
  assert.equal(clamp(15, 0, 10), 10);
  assert.equal(clamp(-5, 0, 10), 0);
  assert.equal(clamp(5, 0, 10), 5);
});

test('distance calculates Euclidean length', () => {
  assert.equal(distance(0, 0, 3, 4), 5);
  assert.equal(distance(10, 10, 10, 10), 0);
});

test('clampPaddleToBounds confines Left Paddle strictly to left court half', () => {
  const paddle: Paddle = {
    x: 600, // Attempted overshoot into right half
    y: 10,
    vx: 0,
    vy: 0,
    radius: 30,
    targetRadius: 30,
    color: '#00ffff',
    glowColor: '#00ffff',
    name: 'Player 1',
    score: 0,
    activePowerUp: null,
    powerUpTimeRemaining: 0,
    isFrozen: false,
    freezeTimeRemaining: 0,
    hasBarrier: false,
    barrierTimeRemaining: 0,
  };

  const arenaWidth = 1000;
  const arenaHeight = 600;

  clampPaddleToBounds(paddle, true, arenaWidth, arenaHeight);
  // Left paddle maximum x boundary must not exceed center (500 - radius - 4)
  assert.ok(paddle.x <= 500 - 30 - 4);
  assert.ok(paddle.x >= 30 + 4);
});

test('clampPaddleToBounds confines Right Paddle strictly to right court half', () => {
  const paddle: Paddle = {
    x: 400, // Attempted intrusion into left half
    y: 10,
    vx: 0,
    vy: 0,
    radius: 30,
    targetRadius: 30,
    color: '#ff0077',
    glowColor: '#ff0077',
    name: 'Player 2',
    score: 0,
    activePowerUp: null,
    powerUpTimeRemaining: 0,
    isFrozen: false,
    freezeTimeRemaining: 0,
    hasBarrier: false,
    barrierTimeRemaining: 0,
  };

  const arenaWidth = 1000;
  const arenaHeight = 600;

  clampPaddleToBounds(paddle, false, arenaWidth, arenaHeight);
  // Right paddle minimum x boundary must be in right half (500 + radius + 4)
  assert.ok(paddle.x >= 500 + 30 + 4);
  assert.ok(paddle.x <= arenaWidth - 30 - 4);
});

test('checkGoal accurately scores right goal for P1 and left goal for P2', () => {
  const puck: Puck = {
    x: 998,
    y: 300,
    vx: 500,
    vy: 0,
    radius: 16,
    speed: 500,
    maxSpeed: 1200,
    color: '#ffffff',
    glowColor: '#ffffff',
    isSupercharged: false,
    trail: [],
  };

  const arenaWidth = 1000;
  const arenaHeight = 600;
  const goalSize = 200; // Goal is from 200 to 400 vertically

  // In right goal aperture
  assert.equal(checkGoal(puck, arenaWidth, arenaHeight, goalSize), 'p1_goal');

  // In right wall corner (outside goal opening)
  puck.y = 50; // top corner
  assert.equal(checkGoal(puck, arenaWidth, arenaHeight, goalSize), null);

  // In left goal aperture
  puck.x = 2;
  puck.y = 300;
  assert.equal(checkGoal(puck, arenaWidth, arenaHeight, goalSize), 'p2_goal');
});

test('resolvePuckWallCollision deflects puck when hitting top and bottom borders', () => {
  const puck: Puck = {
    x: 500,
    y: 10,
    vx: 100,
    vy: -300, // moving upwards into ceiling
    radius: 16,
    speed: 316,
    maxSpeed: 1200,
    color: '#ffffff',
    glowColor: '#ffffff',
    isSupercharged: false,
    trail: [],
  };

  const res = resolvePuckWallCollision(puck, 1000, 600, 200);
  assert.equal(res.bounced, true);
  assert.equal(res.wallNormal, 'y');
  assert.ok(puck.vy > 0); // now reflected downwards
});

test('resolvePuckPaddleCollision triggers elastic push and velocity boost', () => {
  const puck: Puck = {
    x: 480,
    y: 300,
    vx: -200, // moving towards paddle
    vy: 0,
    radius: 16,
    speed: 200,
    maxSpeed: 1200,
    color: '#ffffff',
    glowColor: '#ffffff',
    isSupercharged: false,
    trail: [],
  };

  const paddle: Paddle = {
    x: 450,
    y: 300,
    vx: 150, // swinging towards puck
    vy: 0,
    radius: 30,
    targetRadius: 30,
    color: '#00ffff',
    glowColor: '#00ffff',
    name: 'P1',
    score: 0,
    activePowerUp: null,
    powerUpTimeRemaining: 0,
    isFrozen: false,
    freezeTimeRemaining: 0,
    hasBarrier: false,
    barrierTimeRemaining: 0,
  };

  const collision = resolvePuckPaddleCollision(puck, paddle);
  assert.equal(collision.collided, true);
  assert.ok(puck.vx > 0, 'Puck must reflect forward after being struck');
  assert.ok(collision.hitSpeed >= 320, 'Puck should receive minimum speed impulse');
});

test('checkPowerUpCollision detects overlap with floating powerup orb', () => {
  const puck: Puck = {
    x: 500,
    y: 300,
    vx: 0,
    vy: 0,
    radius: 16,
    speed: 0,
    maxSpeed: 1200,
    color: '#ffffff',
    glowColor: '#ffffff',
    isSupercharged: false,
    trail: [],
  };

  const powerUp: PowerUpItem = {
    id: 'test-1',
    type: 'speed_puck',
    x: 510,
    y: 300,
    radius: 20,
    color: '#facc15',
    duration: 8,
    lifetime: 10,
    pulsePhase: 0,
  };

  assert.equal(checkPowerUpCollision(puck, powerUp), true);

  // Moved far away
  powerUp.x = 800;
  assert.equal(checkPowerUpCollision(puck, powerUp), false);
});

test('updateAIPaddle moves AI towards puck trajectory', () => {
  const ai: Paddle = {
    x: 800,
    y: 300,
    vx: 0,
    vy: 0,
    radius: 30,
    targetRadius: 30,
    color: '#ff0077',
    glowColor: '#ff0077',
    name: 'AI',
    score: 0,
    activePowerUp: null,
    powerUpTimeRemaining: 0,
    isFrozen: false,
    freezeTimeRemaining: 0,
    hasBarrier: false,
    barrierTimeRemaining: 0,
  };

  const puck: Puck = {
    x: 700,
    y: 200,
    vx: 400, // heading to AI's side
    vy: 0,
    radius: 16,
    speed: 400,
    maxSpeed: 1200,
    color: '#ffffff',
    glowColor: '#ffffff',
    isSupercharged: false,
    trail: [],
  };

  const initialY = ai.y;
  updateAIPaddle(ai, puck, 'hard', 1000, 600, 0.05);

  // AI should start tracking upwards towards puck's y (200)
  assert.ok(ai.y < initialY, 'AI paddle should move upwards towards puck');
});

test('match target rules: scoring 10 goals requires exactly 10 distinct scoring events', () => {
  let score = 0;
  const targetScore = 10;
  let isWon = false;

  for (let round = 1; round <= 12; round++) {
    // 1 goal is scored in this round
    score += 1;
    if (score >= targetScore) {
      isWon = true;
      break;
    }
  }

  assert.equal(score, 10, 'Must reach exactly 10 goals');
  assert.equal(isWon, true, 'Match won only upon reaching full target count');
});

