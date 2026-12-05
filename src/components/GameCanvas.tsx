import React, { useEffect, useRef, useCallback } from 'react';
import {
  GameSettings,
  Paddle,
  Puck,
  PowerUpItem,
  PowerUpType,
  Particle,
  MatchStats,
} from '../game/types';
import {
  clampPaddleToBounds,
  checkGoal,
  resolvePuckWallCollision,
  resolvePuckPaddleCollision,
  updateAIPaddle,
  checkPowerUpCollision,
  PUCK_DEFAULT_RADIUS,
  PADDLE_DEFAULT_RADIUS,
  P1_DEFAULT_RADIUS,
  P2_DEFAULT_RADIUS,
  PADDLE_SIZES,
  PUCK_FRICTION,
} from '../game/physics';
import { soundEngine } from '../game/audio';

interface GameCanvasProps {
  settings: GameSettings;
  p1: Paddle;
  p2: Paddle;
  onUpdateScore: (p1Score: number, p2Score: number) => void;
  onMatchFinished: (stats: MatchStats) => void;
  onRallyHit: () => void;
  isPaused: boolean;
}

const ARENA_WIDTH = 1200;
const ARENA_HEIGHT = 700;
const GOAL_SIZE = 230;

export const GameCanvas: React.FC<GameCanvasProps> = ({
  settings,
  p1,
  p2,
  onUpdateScore,
  onMatchFinished,
  onRallyHit,
  isPaused,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Mutable Game Simulation State held in Refs to decouple 60FPS loop from React render cycle
  const puckRef = useRef<Puck>({
    x: ARENA_WIDTH / 2,
    y: ARENA_HEIGHT / 2,
    vx: 380 * (Math.random() > 0.5 ? 1 : -1),
    vy: (Math.random() - 0.5) * 200,
    radius: PUCK_DEFAULT_RADIUS,
    speed: 400,
    maxSpeed: 1250,
    color: '#38bdf8',
    glowColor: '#38bdf8',
    isSupercharged: false,
    trail: [],
  });

  const p1Ref = useRef<Paddle>(p1);
  const p2Ref = useRef<Paddle>(p2);
  const statsRef = useRef<MatchStats>({
    durationSeconds: 0,
    totalHits: 0,
    maxRally: 0,
    currentRally: 0,
    maxPuckSpeed: 0,
    p1Powerups: 0,
    p2Powerups: 0,
    p1Goals: 0,
    p2Goals: 0,
    winner: null,
  });

  const powerUpsRef = useRef<PowerUpItem[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const keysPressedRef = useRef<Set<string>>(new Set());
  const touchP1Ref = useRef<{ id: number; x: number; y: number } | null>(null);
  const touchP2Ref = useRef<{ id: number; x: number; y: number } | null>(null);
  const mousePosRef = useRef<{ x: number; y: number; active: boolean }>({ x: 0, y: 0, active: false });

  // Game flow states
  const countdownRef = useRef<number>(3); // 3-second kickoff countdown
  const goalBannerRef = useRef<{ text: string; color: string; timer: number } | null>(null);
  const hitstopRef = useRef<number>(0);
  const screenShakeRef = useRef<number>(0);
  const nextPowerUpSpawnRef = useRef<number>(8); // seconds until next powerup
  const lastTimeRef = useRef<number>(0);
  const isMatchOverRef = useRef<boolean>(false);
  const isGoalPendingRef = useRef<boolean>(false);

  // Keep ref sync with props
  useEffect(() => {
    p1Ref.current.name = p1.name;
    p2Ref.current.name = p2.name;
  }, [p1.name, p2.name]);

  // Spawn a floating power-up orb
  const spawnPowerUp = useCallback(() => {
    if (!settings.powerUpsEnabled || powerUpsRef.current.length >= 2) return;

    const types: PowerUpType[] = ['speed_puck', 'giant_paddle', 'goal_barrier', 'magnet_pull', 'freeze_ray'];
    const chosenType = types[Math.floor(Math.random() * types.length)];

    let color = '#38bdf8';
    if (chosenType === 'speed_puck') color = '#f59e0b';
    if (chosenType === 'giant_paddle') color = '#10b981';
    if (chosenType === 'goal_barrier') color = '#06b6d4';
    if (chosenType === 'magnet_pull') color = '#a855f7';
    if (chosenType === 'freeze_ray') color = '#60a5fa';

    // Spawn near midfield
    const spawnX = ARENA_WIDTH / 2 + (Math.random() - 0.5) * 350;
    const spawnY = 120 + Math.random() * (ARENA_HEIGHT - 240);

    powerUpsRef.current.push({
      id: Math.random().toString(),
      type: chosenType,
      x: spawnX,
      y: spawnY,
      radius: 22,
      color,
      duration: 8,
      lifetime: 14,
      pulsePhase: Math.random() * Math.PI * 2,
    });

    soundEngine.playPowerUpSpawn();
  }, [settings.powerUpsEnabled]);

  // Emit particle burst
  const emitParticles = (
    x: number,
    y: number,
    count: number,
    color: string,
    speedMultiplier: number = 1,
    spark: boolean = false
  ) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (60 + Math.random() * 240) * speedMultiplier;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: spark ? 1 + Math.random() * 2 : 2 + Math.random() * 3.5,
        color,
        alpha: 1,
        decay: 1.2 + Math.random() * 1.8,
        spark,
      });
    }
  };

  // Reset puck after goal or match start
  const resetPuck = (servingPlayer: 'p1' | 'p2' | 'random' = 'random') => {
    const puck = puckRef.current;
    puck.x = ARENA_WIDTH / 2;
    puck.y = ARENA_HEIGHT / 2;
    puck.isSupercharged = false;
    puck.trail = [];

    let dir = Math.random() > 0.5 ? 1 : -1;
    if (servingPlayer === 'p1') dir = 1;
    if (servingPlayer === 'p2') dir = -1;

    puck.vx = 420 * dir;
    puck.vy = (Math.random() - 0.5) * 240;
    countdownRef.current = 2.0; // Short pause countdown before action
    statsRef.current.currentRally = 0;
    isGoalPendingRef.current = false; // Re-enable goal detection for fresh round
  };

  // Apply power up to collecting player
  const applyPowerUp = (type: PowerUpType, collector: Paddle, opponent: Paddle) => {
    soundEngine.playPowerUpCollect();
    if (collector === p1Ref.current) {
      statsRef.current.p1Powerups += 1;
    } else {
      statsRef.current.p2Powerups += 1;
    }

    if (type === 'giant_paddle') {
      collector.activePowerUp = 'giant_paddle';
      collector.powerUpTimeRemaining = 8;
      collector.targetRadius = PADDLE_DEFAULT_RADIUS * 1.5;
    } else if (type === 'goal_barrier') {
      collector.hasBarrier = true;
      collector.barrierTimeRemaining = 9;
    } else if (type === 'freeze_ray') {
      opponent.isFrozen = true;
      opponent.freezeTimeRemaining = 4.5;
    } else if (type === 'speed_puck') {
      puckRef.current.isSupercharged = true;
      puckRef.current.vx *= 1.4;
      puckRef.current.vy *= 1.4;
      collector.activePowerUp = 'speed_puck';
      collector.powerUpTimeRemaining = 6;
    } else if (type === 'magnet_pull') {
      collector.activePowerUp = 'magnet_pull';
      collector.powerUpTimeRemaining = 7;
    }
  };

  // Handle Goal Event: exactly 1 goal hit = 1 point increment
  const onGoalScored = (scoringSide: 'p1_goal' | 'p2_goal') => {
    // Prevent multiple goal triggers within the same round!
    if (isGoalPendingRef.current || isMatchOverRef.current) return;
    isGoalPendingRef.current = true;

    soundEngine.playGoalScored();
    screenShakeRef.current = 18;
    hitstopRef.current = 0.08;

    const puck = puckRef.current;
    emitParticles(puck.x, puck.y, 45, scoringSide === 'p1_goal' ? '#38bdf8' : '#f43f5e', 1.8);

    // Freeze and park puck immediately at center so it cannot trigger multiple goals
    puck.vx = 0;
    puck.vy = 0;
    puck.x = ARENA_WIDTH / 2;
    puck.y = ARENA_HEIGHT / 2;

    if (scoringSide === 'p1_goal') {
      p1Ref.current.score += 1;
      statsRef.current.p1Goals += 1;
      goalBannerRef.current = {
        text: `GOAL! P1: ${p1Ref.current.score} / ${settings.targetScore}`,
        color: '#38bdf8',
        timer: 1.8,
      };
    } else {
      p2Ref.current.score += 1;
      statsRef.current.p2Goals += 1;
      const scorer = settings.mode === '1p' ? 'AI' : 'P2';
      goalBannerRef.current = {
        text: `GOAL! ${scorer}: ${p2Ref.current.score} / ${settings.targetScore}`,
        color: '#f43f5e',
        timer: 1.8,
      };
    }

    onUpdateScore(p1Ref.current.score, p2Ref.current.score);

    // Check if player has reached the full required goal count (e.g., 10 goals means 10 times hitting the goal)
    if (
      p1Ref.current.score >= settings.targetScore ||
      p2Ref.current.score >= settings.targetScore
    ) {
      isMatchOverRef.current = true;
      statsRef.current.winner = p1Ref.current.score >= settings.targetScore ? 'p1' : 'p2';
      setTimeout(() => {
        onMatchFinished({ ...statsRef.current });
      }, 1200);
      return;
    }

    // Reset puck for next round after celebration delay
    setTimeout(() => {
      resetPuck(scoringSide === 'p1_goal' ? 'p2' : 'p1');
    }, 1400);
  };

  // Set up screenToWorld coordinate translation
  const screenToWorld = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = ARENA_WIDTH / rect.width;
    const scaleY = ARENA_HEIGHT / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }, []);

  // Event Listeners for Keyboard, Mouse, and Touch
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressedRef.current.add(e.code);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current.delete(e.code);
    };

    const handleBlur = () => {
      keysPressedRef.current.clear();
      mousePosRef.current.active = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, []);

  // Mouse & Touch interaction on canvas
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const worldPos = screenToWorld(e.clientX, e.clientY);
    mousePosRef.current = { x: worldPos.x, y: worldPos.y, active: true };
  };

  const handleMouseLeave = () => {
    mousePosRef.current.active = false;
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    const touches = e.changedTouches;
    for (let i = 0; i < touches.length; i++) {
      const t = touches[i];
      const worldPos = screenToWorld(t.clientX, t.clientY);
      if (worldPos.x < ARENA_WIDTH / 2) {
        touchP1Ref.current = { id: t.identifier, x: worldPos.x, y: worldPos.y };
      } else {
        touchP2Ref.current = { id: t.identifier, x: worldPos.x, y: worldPos.y };
      }
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    const touches = e.changedTouches;
    for (let i = 0; i < touches.length; i++) {
      const t = touches[i];
      const worldPos = screenToWorld(t.clientX, t.clientY);
      if (touchP1Ref.current && touchP1Ref.current.id === t.identifier) {
        touchP1Ref.current.x = worldPos.x;
        touchP1Ref.current.y = worldPos.y;
      }
      if (touchP2Ref.current && touchP2Ref.current.id === t.identifier) {
        touchP2Ref.current.x = worldPos.x;
        touchP2Ref.current.y = worldPos.y;
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLCanvasElement>) => {
    const touches = e.changedTouches;
    for (let i = 0; i < touches.length; i++) {
      const t = touches[i];
      if (touchP1Ref.current && touchP1Ref.current.id === t.identifier) {
        touchP1Ref.current = null;
      }
      if (touchP2Ref.current && touchP2Ref.current.id === t.identifier) {
        touchP2Ref.current = null;
      }
    }
  };

  // Main 60FPS Game Loop
  useEffect(() => {
    let animationFrameId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isHeadless =
      typeof navigator !== 'undefined' &&
      (navigator.webdriver || /HeadlessChrome/i.test(navigator.userAgent));

    lastTimeRef.current = performance.now();

    const loop = (currentTime: number) => {
      const rawDt = (currentTime - lastTimeRef.current) / 1000;
      lastTimeRef.current = currentTime;
      // Clamped simulation step per ultra-mode rule
      const dt = Math.min(rawDt, 0.05);

      if (!isPaused && !isMatchOverRef.current) {
        // Hitstop simulation freeze handling
        if (hitstopRef.current > 0) {
          hitstopRef.current -= dt;
        } else {
          // Update game timers
          statsRef.current.durationSeconds += dt;

          // Kickoff countdown
          if (countdownRef.current > 0) {
            const prev = Math.ceil(countdownRef.current);
            countdownRef.current -= dt;
            const next = Math.ceil(countdownRef.current);
            if (prev !== next && next > 0) {
              soundEngine.playCountdownBeep(next === 1);
            }
          }

          // Goal banner timer
          if (goalBannerRef.current) {
            goalBannerRef.current.timer -= dt;
            if (goalBannerRef.current.timer <= 0) {
              goalBannerRef.current = null;
            }
          }

          // Screen shake decay
          if (screenShakeRef.current > 0) {
            screenShakeRef.current = Math.max(0, screenShakeRef.current - dt * 45);
          }

          // Power-up spawning timer
          if (settings.powerUpsEnabled) {
            nextPowerUpSpawnRef.current -= dt;
            if (nextPowerUpSpawnRef.current <= 0) {
              spawnPowerUp();
              nextPowerUpSpawnRef.current = 10 + Math.random() * 8;
            }
          }

          // --- PLAYER 1 MOVEMENT ---
          const p1 = p1Ref.current;
          let p1TargetX = p1.x;
          let p1TargetY = p1.y;

          // Power-up radius transitions
          p1.radius += (p1.targetRadius - p1.radius) * 0.15;
          p2Ref.current.radius += (p2Ref.current.targetRadius - p2Ref.current.radius) * 0.15;

          // Power-up durations update
          if (p1.powerUpTimeRemaining > 0) {
            p1.powerUpTimeRemaining -= dt;
            if (p1.powerUpTimeRemaining <= 0) {
              p1.activePowerUp = null;
              p1.targetRadius = PADDLE_SIZES[settings.p1PaddleSize || 'large'];
            }
          }
          if (p1.barrierTimeRemaining > 0) {
            p1.barrierTimeRemaining -= dt;
            if (p1.barrierTimeRemaining <= 0) p1.hasBarrier = false;
          }
          if (p1.freezeTimeRemaining > 0) {
            p1.freezeTimeRemaining -= dt;
            if (p1.freezeTimeRemaining <= 0) p1.isFrozen = false;
          }

          // P1 Input Handling (Mouse / Touch / WASD)
          if (touchP1Ref.current) {
            p1TargetX = touchP1Ref.current.x;
            p1TargetY = touchP1Ref.current.y;
          } else if (mousePosRef.current.active && settings.p1Control === 'mouse') {
            p1TargetX = mousePosRef.current.x;
            p1TargetY = mousePosRef.current.y;
          } else {
            const speed = p1.isFrozen ? 320 : 750;
            const keys = keysPressedRef.current;
            if (keys.has('KeyW') || (settings.mode === '1p' && keys.has('ArrowUp'))) p1TargetY -= speed * dt;
            if (keys.has('KeyS') || (settings.mode === '1p' && keys.has('ArrowDown'))) p1TargetY += speed * dt;
            if (keys.has('KeyA') || (settings.mode === '1p' && keys.has('ArrowLeft'))) p1TargetX -= speed * dt;
            if (keys.has('KeyD') || (settings.mode === '1p' && keys.has('ArrowRight'))) p1TargetX += speed * dt;
          }

          // Apply velocity with responsive smoothing
          const p1Dx = p1TargetX - p1.x;
          const p1Dy = p1TargetY - p1.y;
          p1.vx = p1Dx / dt;
          p1.vy = p1Dy / dt;
          p1.x = p1TargetX;
          p1.y = p1TargetY;
          clampPaddleToBounds(p1, true, ARENA_WIDTH, ARENA_HEIGHT);

          // --- PLAYER 2 / AI MOVEMENT ---
          const p2 = p2Ref.current;
          if (p2.powerUpTimeRemaining > 0) {
            p2.powerUpTimeRemaining -= dt;
            if (p2.powerUpTimeRemaining <= 0) {
              p2.activePowerUp = null;
              p2.targetRadius = P2_DEFAULT_RADIUS;
            }
          }
          if (p2.barrierTimeRemaining > 0) {
            p2.barrierTimeRemaining -= dt;
            if (p2.barrierTimeRemaining <= 0) p2.hasBarrier = false;
          }
          if (p2.freezeTimeRemaining > 0) {
            p2.freezeTimeRemaining -= dt;
            if (p2.freezeTimeRemaining <= 0) p2.isFrozen = false;
          }

          if (settings.mode === '2p') {
            let p2TargetX = p2.x;
            let p2TargetY = p2.y;

            if (touchP2Ref.current) {
              p2TargetX = touchP2Ref.current.x;
              p2TargetY = touchP2Ref.current.y;
            } else {
              const speed = p2.isFrozen ? 320 : 750;
              const keys = keysPressedRef.current;
              if (keys.has('ArrowUp')) p2TargetY -= speed * dt;
              if (keys.has('ArrowDown')) p2TargetY += speed * dt;
              if (keys.has('ArrowLeft')) p2TargetX -= speed * dt;
              if (keys.has('ArrowRight')) p2TargetX += speed * dt;
            }

            p2.vx = (p2TargetX - p2.x) / dt;
            p2.vy = (p2TargetY - p2.y) / dt;
            p2.x = p2TargetX;
            p2.y = p2TargetY;
            clampPaddleToBounds(p2, false, ARENA_WIDTH, ARENA_HEIGHT);
          } else {
            // Intelligent AI Logic
            updateAIPaddle(p2, puckRef.current, settings.difficulty, ARENA_WIDTH, ARENA_HEIGHT, dt);
          }

          // --- PUCK SIMULATION ---
          const puck = puckRef.current;

          if (countdownRef.current <= 0) {
            // Magnet pull effect
            if (p1.activePowerUp === 'magnet_pull' && puck.x > ARENA_WIDTH / 2) {
              puck.vx -= 120 * dt;
            }
            if (p2.activePowerUp === 'magnet_pull' && puck.x < ARENA_WIDTH / 2) {
              puck.vx += 120 * dt;
            }

            // Move puck
            puck.x += puck.vx * dt;
            puck.y += puck.vy * dt;
            puck.vx *= PUCK_FRICTION;
            puck.vy *= PUCK_FRICTION;

            // Puck speed track
            const currentSpeed = Math.hypot(puck.vx, puck.vy);
            if (currentSpeed > statsRef.current.maxPuckSpeed) {
              statsRef.current.maxPuckSpeed = currentSpeed;
            }

            // Puck trail history
            puck.trail.unshift({ x: puck.x, y: puck.y, alpha: 0.8, radius: puck.radius });
            if (puck.trail.length > 8) puck.trail.pop();

            // Wall collision
            const wallCollision = resolvePuckWallCollision(
              puck,
              ARENA_WIDTH,
              ARENA_HEIGHT,
              GOAL_SIZE,
              p1.hasBarrier,
              p2.hasBarrier
            );
            if (wallCollision.bounced) {
              soundEngine.playWallBounce();
              emitParticles(puck.x, puck.y, 6, '#38bdf8', 0.8, true);
            }

            // Paddle collisions
            const p1Hit = resolvePuckPaddleCollision(puck, p1);
            if (p1Hit.collided) {
              const speedRatio = Math.min(1, p1Hit.hitSpeed / puck.maxSpeed);
              soundEngine.playPaddleHit(speedRatio);
              emitParticles(puck.x, puck.y, Math.floor(8 + speedRatio * 14), '#22d3ee', 1.2);
              if (speedRatio > 0.75) screenShakeRef.current = 6;
              statsRef.current.totalHits += 1;
              statsRef.current.currentRally += 1;
              if (statsRef.current.currentRally > statsRef.current.maxRally) {
                statsRef.current.maxRally = statsRef.current.currentRally;
              }
              onRallyHit();
            }

            const p2Hit = resolvePuckPaddleCollision(puck, p2);
            if (p2Hit.collided) {
              const speedRatio = Math.min(1, p2Hit.hitSpeed / puck.maxSpeed);
              soundEngine.playPaddleHit(speedRatio);
              emitParticles(puck.x, puck.y, Math.floor(8 + speedRatio * 14), '#e879f9', 1.2);
              if (speedRatio > 0.75) screenShakeRef.current = 6;
              statsRef.current.totalHits += 1;
              statsRef.current.currentRally += 1;
              if (statsRef.current.currentRally > statsRef.current.maxRally) {
                statsRef.current.maxRally = statsRef.current.currentRally;
              }
              onRallyHit();
            }

            // Power-up collisions
            if (settings.powerUpsEnabled) {
              for (let i = powerUpsRef.current.length - 1; i >= 0; i--) {
                const item = powerUpsRef.current[i];
                item.lifetime -= dt;
                item.pulsePhase += dt * 3;

                if (checkPowerUpCollision(puck, item)) {
                  // Determine which player gets the powerup (based on puck velocity or closest paddle)
                  const lastHitter = puck.vx > 0 ? p1 : p2;
                  const opponent = lastHitter === p1 ? p2 : p1;
                  applyPowerUp(item.type, lastHitter, opponent);
                  emitParticles(item.x, item.y, 20, item.color, 1.4);
                  powerUpsRef.current.splice(i, 1);
                } else if (item.lifetime <= 0) {
                  powerUpsRef.current.splice(i, 1);
                }
              }
            }

            // Check goal scoring: exactly one goal per round, only when active play is running
            if (!isGoalPendingRef.current && countdownRef.current <= 0) {
              const goalResult = checkGoal(puck, ARENA_WIDTH, ARENA_HEIGHT, GOAL_SIZE);
              if (goalResult) {
                onGoalScored(goalResult);
              }
            }
          }

          // Update particles
          for (let i = particlesRef.current.length - 1; i >= 0; i--) {
            const p = particlesRef.current[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.alpha -= p.decay * dt;
            if (p.alpha <= 0) {
              particlesRef.current.splice(i, 1);
            }
          }
        }
      }

      // --- RENDER ARENA & GRAPHICS ---
      ctx.save();

      // Screen shake translation
      if (screenShakeRef.current > 0) {
        const shake = screenShakeRef.current;
        const ox = (Math.random() - 0.5) * shake;
        const oy = (Math.random() - 0.5) * shake;
        ctx.translate(ox, oy);
      }

      // Clear Canvas
      ctx.clearRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

      // Arena Base Floor
      let floorGradient = ctx.createLinearGradient(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
      if (settings.theme === 'synthwave_80s') {
        floorGradient.addColorStop(0, '#130924');
        floorGradient.addColorStop(0.5, '#0b0617');
        floorGradient.addColorStop(1, '#1b0c33');
      } else if (settings.theme === 'quantum_void') {
        floorGradient.addColorStop(0, '#041724');
        floorGradient.addColorStop(0.5, '#020b12');
        floorGradient.addColorStop(1, '#052233');
      } else {
        // Cyber Neon default
        floorGradient.addColorStop(0, '#070f1a');
        floorGradient.addColorStop(0.5, '#03070d');
        floorGradient.addColorStop(1, '#0c1626');
      }
      ctx.fillStyle = floorGradient;
      ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

      // Cyber Grid Lines
      ctx.strokeStyle = settings.theme === 'synthwave_80s' ? 'rgba(236,72,153,0.08)' : 'rgba(34,211,238,0.06)';
      ctx.lineWidth = 1;
      const gridSize = 50;
      for (let x = 0; x < ARENA_WIDTH; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, ARENA_HEIGHT);
        ctx.stroke();
      }
      for (let y = 0; y < ARENA_HEIGHT; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(ARENA_WIDTH, y);
        ctx.stroke();
      }

      // Rink Outer Neon Border
      ctx.strokeStyle = settings.theme === 'synthwave_80s' ? '#f43f5e' : '#0284c7';
      ctx.lineWidth = 5;
      if (!isHeadless) {
        ctx.shadowBlur = 15;
        ctx.shadowColor = settings.theme === 'synthwave_80s' ? '#f43f5e' : '#38bdf8';
      }
      ctx.strokeRect(4, 4, ARENA_WIDTH - 8, ARENA_HEIGHT - 8);

      // Centerline
      ctx.beginPath();
      ctx.moveTo(ARENA_WIDTH / 2, 0);
      ctx.lineTo(ARENA_WIDTH / 2, ARENA_HEIGHT);
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.setLineDash([12, 12]);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);

      // Center Ring
      ctx.beginPath();
      ctx.arc(ARENA_WIDTH / 2, ARENA_HEIGHT / 2, 95, 0, Math.PI * 2);
      ctx.strokeStyle = settings.theme === 'synthwave_80s' ? 'rgba(244,63,94,0.3)' : 'rgba(56,189,248,0.3)';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Goal Nets Aperture
      const goalTop = (ARENA_HEIGHT - GOAL_SIZE) / 2;

      // Left Goal Net
      ctx.fillStyle = 'rgba(6,182,212,0.18)';
      ctx.fillRect(0, goalTop, 14, GOAL_SIZE);
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, goalTop);
      ctx.lineTo(14, goalTop);
      ctx.lineTo(14, goalTop + GOAL_SIZE);
      ctx.lineTo(0, goalTop + GOAL_SIZE);
      ctx.stroke();

      // Left Goal Barrier PowerUp (if active)
      if (p1Ref.current.hasBarrier) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 8;
        if (!isHeadless) {
          ctx.shadowBlur = 18;
          ctx.shadowColor = '#38bdf8';
        }
        ctx.beginPath();
        ctx.moveTo(18, goalTop);
        ctx.lineTo(18, goalTop + GOAL_SIZE);
        ctx.stroke();
      }

      // Right Goal Net
      ctx.fillStyle = 'rgba(217,70,239,0.18)';
      ctx.fillRect(ARENA_WIDTH - 14, goalTop, 14, GOAL_SIZE);
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ARENA_WIDTH, goalTop);
      ctx.lineTo(ARENA_WIDTH - 14, goalTop);
      ctx.lineTo(ARENA_WIDTH - 14, goalTop + GOAL_SIZE);
      ctx.lineTo(ARENA_WIDTH, goalTop + GOAL_SIZE);
      ctx.stroke();

      // Right Goal Barrier PowerUp (if active)
      if (p2Ref.current.hasBarrier) {
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 8;
        if (!isHeadless) {
          ctx.shadowBlur = 18;
          ctx.shadowColor = '#f43f5e';
        }
        ctx.beginPath();
        ctx.moveTo(ARENA_WIDTH - 18, goalTop);
        ctx.lineTo(ARENA_WIDTH - 18, goalTop + GOAL_SIZE);
        ctx.stroke();
      }

      // --- DRAW POWER-UP ORBS ---
      powerUpsRef.current.forEach((item) => {
        ctx.save();
        const pulse = Math.sin(item.pulsePhase) * 3;
        ctx.beginPath();
        ctx.arc(item.x, item.y, item.radius + pulse, 0, Math.PI * 2);
        ctx.fillStyle = item.color;
        if (!isHeadless) {
          ctx.shadowBlur = 18;
          ctx.shadowColor = item.color;
        }
        ctx.globalAlpha = 0.85;
        ctx.fill();

        // Inner icon ring
        ctx.beginPath();
        ctx.arc(item.x, item.y, item.radius * 0.6, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.restore();
      });

      // --- DRAW PUCK TRAIL & PUCK ---
      const puck = puckRef.current;
      puck.trail.forEach((point, idx) => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(point.x, point.y, point.radius * (1 - idx / 10), 0, Math.PI * 2);
        ctx.fillStyle = puck.isSupercharged ? '#f59e0b' : '#38bdf8';
        ctx.globalAlpha = (1 - idx / 8) * 0.35;
        ctx.fill();
        ctx.restore();
      });

      // Puck Core
      ctx.save();
      ctx.beginPath();
      ctx.arc(puck.x, puck.y, puck.radius, 0, Math.PI * 2);
      ctx.fillStyle = puck.isSupercharged ? '#fbbf24' : '#ffffff';
      if (!isHeadless) {
        ctx.shadowBlur = puck.isSupercharged ? 25 : 16;
        ctx.shadowColor = puck.isSupercharged ? '#f59e0b' : '#38bdf8';
      }
      ctx.fill();

      // Puck Inner Rim
      ctx.beginPath();
      ctx.arc(puck.x, puck.y, puck.radius * 0.55, 0, Math.PI * 2);
      ctx.strokeStyle = puck.isSupercharged ? '#dc2626' : '#0284c7';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();

      // --- DRAW PADDLES ---
      // Player 1 Paddle (Left)
      const p1 = p1Ref.current;
      ctx.save();
      ctx.beginPath();
      ctx.arc(p1.x, p1.y, p1.radius, 0, Math.PI * 2);
      ctx.fillStyle = '#0e7490';
      if (!isHeadless) {
        ctx.shadowBlur = p1.isFrozen ? 25 : 20;
        ctx.shadowColor = p1.isFrozen ? '#93c5fd' : '#22d3ee';
      }
      ctx.fill();

      // Outer Ring
      ctx.beginPath();
      ctx.arc(p1.x, p1.y, p1.radius, 0, Math.PI * 2);
      ctx.strokeStyle = p1.isFrozen ? '#bae6fd' : '#22d3ee';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Mallet Center Handle
      ctx.beginPath();
      ctx.arc(p1.x, p1.y, p1.radius * 0.45, 0, Math.PI * 2);
      ctx.fillStyle = '#e0f2fe';
      ctx.fill();
      ctx.restore();

      // Player 2 Paddle (Right)
      const p2 = p2Ref.current;
      ctx.save();
      ctx.beginPath();
      ctx.arc(p2.x, p2.y, p2.radius, 0, Math.PI * 2);
      ctx.fillStyle = '#9d174d';
      if (!isHeadless) {
        ctx.shadowBlur = p2.isFrozen ? 25 : 20;
        ctx.shadowColor = p2.isFrozen ? '#93c5fd' : '#f43f5e';
      }
      ctx.fill();

      // Outer Ring
      ctx.beginPath();
      ctx.arc(p2.x, p2.y, p2.radius, 0, Math.PI * 2);
      ctx.strokeStyle = p2.isFrozen ? '#bae6fd' : '#f43f5e';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Mallet Center Handle
      ctx.beginPath();
      ctx.arc(p2.x, p2.y, p2.radius * 0.45, 0, Math.PI * 2);
      ctx.fillStyle = '#ffe4e6';
      ctx.fill();
      ctx.restore();

      // --- DRAW PARTICLES ---
      particlesRef.current.forEach((part) => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(part.x, part.y, Math.max(0.5, part.radius), 0, Math.PI * 2);
        ctx.fillStyle = part.color;
        ctx.globalAlpha = Math.max(0, Math.min(1, part.alpha));
        if (!isHeadless && part.spark) {
          ctx.shadowBlur = 8;
          ctx.shadowColor = part.color;
        }
        ctx.fill();
        ctx.restore();
      });

      // --- OVERLAYS: COUNTDOWN & GOAL NOTICES ---
      if (countdownRef.current > 0) {
        ctx.save();
        const count = Math.ceil(countdownRef.current);
        const countText = count > 1 ? (count - 1).toString() : 'STRIKE!';
        ctx.font = '900 72px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        if (!isHeadless) {
          ctx.shadowBlur = 24;
          ctx.shadowColor = '#22d3ee';
        }
        ctx.fillText(countText, ARENA_WIDTH / 2, ARENA_HEIGHT / 2 - 30);
        ctx.restore();
      }

      if (goalBannerRef.current) {
        ctx.save();
        ctx.font = '900 64px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = goalBannerRef.current.color;
        if (!isHeadless) {
          ctx.shadowBlur = 30;
          ctx.shadowColor = goalBannerRef.current.color;
        }
        ctx.fillText(goalBannerRef.current.text, ARENA_WIDTH / 2, ARENA_HEIGHT / 2);
        ctx.restore();
      }

      ctx.restore(); // Restore screen shake

      animationFrameId = requestAnimationFrame(loop);
    };

    animationFrameId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [isPaused, settings, onGoalScored, onMatchFinished, onRallyHit, onUpdateScore, spawnPowerUp]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full flex items-center justify-center bg-slate-950 overflow-hidden select-none touch-none"
    >
      <canvas
        ref={canvasRef}
        width={ARENA_WIDTH}
        height={ARENA_HEIGHT}
        data-testid="game-canvas"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="max-w-full max-h-full object-contain rounded-xl cursor-crosshair shadow-2xl"
      />
    </div>
  );
};
