export type GameState = 'title' | 'playing' | 'paused' | 'gameover';

export type GameMode = '1p' | '2p';

export type AIDifficulty = 'easy' | 'normal' | 'hard';

export type ArenaTheme = 'cyber_neon' | 'synthwave_80s' | 'quantum_void';

export type PowerUpType = 
  | 'speed_puck'    // Blazing fast puck
  | 'giant_paddle'  // Increases paddle diameter
  | 'goal_barrier'  // Creates an energy forcefield in front of goal
  | 'magnet_pull'   // Curves puck towards opponent's goal
  | 'freeze_ray';   // Temporarily slows opponent paddle

export interface Vector2D {
  x: number;
  y: number;
}

export interface Paddle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  targetRadius: number;
  color: string;
  glowColor: string;
  name: string;
  score: number;
  activePowerUp: PowerUpType | null;
  powerUpTimeRemaining: number; // seconds
  isFrozen: boolean;
  freezeTimeRemaining: number;
  hasBarrier: boolean;
  barrierTimeRemaining: number;
}

export interface Puck {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  speed: number;
  maxSpeed: number;
  color: string;
  glowColor: string;
  isSupercharged: boolean;
  trail: Array<{ x: number; y: number; alpha: number; radius: number }>;
}

export interface PowerUpItem {
  id: string;
  type: PowerUpType;
  x: number;
  y: number;
  radius: number;
  color: string;
  duration: number; // effect duration in seconds
  lifetime: number; // remaining lifetime before despawn
  pulsePhase: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  decay: number;
  spark?: boolean;
}

export interface ArenaConfig {
  width: number;
  height: number;
  goalSize: number;
  goalDepth: number;
  cornerCut: number;
  centerCircleRadius: number;
  accentColor: string;
  gridColor: string;
  wallColor: string;
  surfaceColor: string;
}

export interface GameSettings {
  mode: GameMode;
  difficulty: AIDifficulty;
  targetScore: number;
  powerUpsEnabled: boolean;
  theme: ArenaTheme;
  p1Control: 'mouse' | 'wasd';
  audioMuted: boolean;
  sfxVolume: number;
  musicVolume: number;
  p1PaddleSize: 'standard' | 'large' | 'mega';
}

export interface MatchStats {
  durationSeconds: number;
  totalHits: number;
  maxRally: number;
  currentRally: number;
  maxPuckSpeed: number;
  p1Powerups: number;
  p2Powerups: number;
  p1Goals: number;
  p2Goals: number;
  winner: 'p1' | 'p2' | null;
}
