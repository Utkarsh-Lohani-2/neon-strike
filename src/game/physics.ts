import type { AIDifficulty, Paddle, PowerUpItem, Puck } from './types.ts';

export const PUCK_DEFAULT_RADIUS = 16;
export const PADDLE_DEFAULT_RADIUS = 30;

// Separate radii for Player 1 vs Opponent (Player 2 / AI)
export const P1_DEFAULT_RADIUS = 42; // Larger player paddle size
export const P2_DEFAULT_RADIUS = 30; // Standard opponent paddle size

export const PADDLE_SIZES = {
  standard: 30,
  large: 42,
  mega: 54,
} as const;

export const PUCK_BASE_SPEED = 500;
export const PUCK_MAX_SPEED = 1250;
export const PUCK_FRICTION = 0.9985;

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function distance(x1: number, y1: number, x2: number, y2: number): number {
  return Math.hypot(x2 - x1, y2 - y1);
}

/**
 * Constrains paddle strictly within its designated half of the air hockey arena.
 */
export function clampPaddleToBounds(
  paddle: Paddle,
  isLeft: boolean,
  arenaWidth: number,
  arenaHeight: number
): void {
  const r = paddle.radius;
  // Buffer from walls
  const margin = 4;
  
  if (isLeft) {
    paddle.x = clamp(paddle.x, r + margin, (arenaWidth / 2) - r - 4);
  } else {
    paddle.x = clamp(paddle.x, (arenaWidth / 2) + r + 4, arenaWidth - r - margin);
  }
  
  paddle.y = clamp(paddle.y, r + margin, arenaHeight - r - margin);
}

/**
 * Detects whether the puck entered either goal aperture.
 * Returns 'p1_goal' (if scored in right goal -> Player 1 scores)
 * or 'p2_goal' (if scored in left goal -> Player 2 / AI scores).
 */
export function checkGoal(
  puck: Puck,
  arenaWidth: number,
  arenaHeight: number,
  goalSize: number
): 'p1_goal' | 'p2_goal' | null {
  const goalTop = (arenaHeight - goalSize) / 2;
  const goalBottom = (arenaHeight + goalSize) / 2;

  // Left Goal (Player 2 / AI scores when entering left goal)
  if (puck.x - puck.radius <= 2) {
    if (puck.y >= goalTop && puck.y <= goalBottom) {
      return 'p2_goal';
    }
  }

  // Right Goal (Player 1 scores when entering right goal)
  if (puck.x + puck.radius >= arenaWidth - 2) {
    if (puck.y >= goalTop && puck.y <= goalBottom) {
      return 'p1_goal';
    }
  }

  return null;
}

/**
 * Handles puck reflection off top, bottom, and end-walls outside goal opening.
 */
export function resolvePuckWallCollision(
  puck: Puck,
  arenaWidth: number,
  arenaHeight: number,
  goalSize: number,
  p1Barrier: boolean = false,
  p2Barrier: boolean = false
): { bounced: boolean; wallNormal: 'x' | 'y' | null } {
  const r = puck.radius;
  const goalTop = (arenaHeight - goalSize) / 2;
  const goalBottom = (arenaHeight + goalSize) / 2;
  let bounced = false;
  let wallNormal: 'x' | 'y' | null = null;

  // Top Wall
  if (puck.y - r <= 0) {
    puck.y = r;
    puck.vy = Math.abs(puck.vy);
    bounced = true;
    wallNormal = 'y';
  }
  // Bottom Wall
  else if (puck.y + r >= arenaHeight) {
    puck.y = arenaHeight - r;
    puck.vy = -Math.abs(puck.vy);
    bounced = true;
    wallNormal = 'y';
  }

  // Left Wall (Player 1's goal area)
  if (puck.x - r <= 0) {
    const isInGoal = puck.y >= goalTop && puck.y <= goalBottom;
    if (!isInGoal || p1Barrier) {
      puck.x = r;
      puck.vx = Math.abs(puck.vx);
      bounced = true;
      wallNormal = 'x';
    }
  }

  // Right Wall (Player 2's goal area)
  if (puck.x + r >= arenaWidth) {
    const isInGoal = puck.y >= goalTop && puck.y <= goalBottom;
    if (!isInGoal || p2Barrier) {
      puck.x = arenaWidth - r;
      puck.vx = -Math.abs(puck.vx);
      bounced = true;
      wallNormal = 'x';
    }
  }

  return { bounced, wallNormal };
}

/**
 * Circular elastic collision resolution between puck and paddle with momentum transfer.
 */
export function resolvePuckPaddleCollision(
  puck: Puck,
  paddle: Paddle
): { collided: boolean; hitSpeed: number } {
  const dx = puck.x - paddle.x;
  const dy = puck.y - paddle.y;
  const dist = Math.hypot(dx, dy);
  const minDist = puck.radius + paddle.radius;

  if (dist >= minDist || dist === 0) {
    return { collided: false, hitSpeed: 0 };
  }

  // Normal vector
  const nx = dx / dist;
  const ny = dy / dist;

  // Push puck outside paddle perimeter to avoid sticking
  const penetration = minDist - dist;
  puck.x += nx * penetration;
  puck.y += ny * penetration;

  // Relative velocity
  const relVx = puck.vx - paddle.vx;
  const relVy = puck.vy - paddle.vy;

  // Normal velocity component
  const velAlongNormal = relVx * nx + relVy * ny;

  // Do not resolve if moving apart
  if (velAlongNormal > 0) {
    return { collided: false, hitSpeed: 0 };
  }

  // Restitution factor (punchy bounce)
  const restitution = 1.12;

  // Impulse calculation with mass ratio
  const puckMass = 1;
  const paddleMass = 3.5;
  const impulseScalar = (-(1 + restitution) * velAlongNormal) / (1 / puckMass + 1 / paddleMass);

  // Apply impulse to puck
  puck.vx += (impulseScalar / puckMass) * nx;
  puck.vy += (impulseScalar / puckMass) * ny;

  // Add paddle velocity influence directly for responsive strike feel
  puck.vx += paddle.vx * 0.35;
  puck.vy += paddle.vy * 0.35;

  // Enforce minimum speed so puck never stalls
  const currentSpeed = Math.hypot(puck.vx, puck.vy);
  const minSpeed = 320;
  if (currentSpeed < minSpeed && currentSpeed > 0) {
    const boost = minSpeed / currentSpeed;
    puck.vx *= boost;
    puck.vy *= boost;
  }

  // Speed cap
  const maxAllowed = puck.isSupercharged ? PUCK_MAX_SPEED * 1.35 : PUCK_MAX_SPEED;
  const finalSpeed = Math.hypot(puck.vx, puck.vy);
  if (finalSpeed > maxAllowed) {
    puck.vx = (puck.vx / finalSpeed) * maxAllowed;
    puck.vy = (puck.vy / finalSpeed) * maxAllowed;
  }

  return { collided: true, hitSpeed: finalSpeed };
}

/**
 * Intelligent AI behavior with distinct difficulty algorithms:
 * - Easy: relaxed reaction time, defensive bias, occasional missed corner
 * - Normal: balanced tracking, strikes puck when in zone, returns to guard center
 * - Hard: fast predictive interception, aggressive cut-angle strikes to corners
 */
export function updateAIPaddle(
  ai: Paddle,
  puck: Puck,
  difficulty: AIDifficulty,
  arenaWidth: number,
  arenaHeight: number,
  dt: number
): void {
  const goalX = arenaWidth - 25;
  const goalY = arenaHeight / 2;
  const homeX = arenaWidth * 0.78;
  const homeY = arenaHeight / 2;

  let speedFactor = 550;
  let predictionTime = 0.15;
  let aggressionDistance = arenaWidth * 0.35;

  if (difficulty === 'easy') {
    speedFactor = 380;
    predictionTime = 0.05;
    aggressionDistance = arenaWidth * 0.22;
  } else if (difficulty === 'hard') {
    speedFactor = 820;
    predictionTime = 0.32;
    aggressionDistance = arenaWidth * 0.46;
  }

  // Slow down if frozen by freeze ray
  if (ai.isFrozen) {
    speedFactor *= 0.45;
  }

  let targetX = homeX;
  let targetY = homeY;

  // Is puck on AI's side or heading towards AI?
  const isPuckOnAiSide = puck.x > arenaWidth / 2 - 20;
  const isPuckApproaching = puck.vx > 20;

  if (isPuckOnAiSide || (isPuckApproaching && puck.x > arenaWidth * 0.3)) {
    // Predict puck position based on current velocity
    const predictedX = puck.x + puck.vx * predictionTime;
    let predictedY = puck.y + puck.vy * predictionTime;

    // Bounce prediction off top/bottom walls
    if (predictedY < puck.radius) {
      predictedY = puck.radius + (puck.radius - predictedY);
    } else if (predictedY > arenaHeight - puck.radius) {
      predictedY = (arenaHeight - puck.radius) - (predictedY - (arenaHeight - puck.radius));
    }

    const distToPuck = distance(ai.x, ai.y, puck.x, puck.y);

    // If puck is behind AI (between AI and AI's goal), panic retreat or push away
    if (puck.x > ai.x) {
      targetX = goalX - 35;
      targetY = clamp(puck.y, goalY - 60, goalY + 60);
    } else if (distToPuck < aggressionDistance && isPuckOnAiSide) {
      // Strike attack: angle attack slightly to aim at opponent's goal corners
      targetX = puck.x + 8;
      targetY = predictedY;

      // In hard mode, aim strike at corners
      if (difficulty === 'hard') {
        const aimTop = puck.y > arenaHeight / 2;
        targetY += aimTop ? -18 : 18;
      }
    } else {
      // Defensive guard position between puck and our goal
      targetX = clamp((homeX + predictedX) / 2, arenaWidth * 0.58, arenaWidth - 50);
      targetY = clamp(predictedY, 50, arenaHeight - 50);
    }
  } else {
    // Return to defensive base stance
    targetX = homeX;
    targetY = homeY + Math.sin(Date.now() * 0.003) * 20;
  }

  // Smooth movement towards target with physics velocity
  const dx = targetX - ai.x;
  const dy = targetY - ai.y;
  const dist = Math.hypot(dx, dy);

  if (dist > 2) {
    const moveDist = Math.min(dist, speedFactor * dt);
    ai.vx = (dx / dist) * (moveDist / dt);
    ai.vy = (dy / dist) * (moveDist / dt);
    ai.x += (dx / dist) * moveDist;
    ai.y += (dy / dist) * moveDist;
  } else {
    ai.vx = 0;
    ai.vy = 0;
  }

  // Clamp within AI's right court
  clampPaddleToBounds(ai, false, arenaWidth, arenaHeight);
}

/**
 * Checks if puck collides with a power-up orb.
 */
export function checkPowerUpCollision(puck: Puck, item: PowerUpItem): boolean {
  return distance(puck.x, puck.y, item.x, item.y) <= puck.radius + item.radius;
}
