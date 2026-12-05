import React from 'react';
import { Paddle, GameSettings } from '../game/types';
import { Pause, RotateCcw, Volume2, VolumeX, Shield, Zap, Snowflake, Magnet, Maximize2 } from 'lucide-react';

interface GameHUDProps {
  p1: Paddle;
  p2: Paddle;
  settings: GameSettings;
  elapsedSeconds: number;
  rallyHits: number;
  onPause: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  p1,
  p2,
  settings,
  elapsedSeconds,
  rallyHits,
  onPause,
  onRestart,
  onToggleMute,
}) => {
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = Math.floor(secs % 60);
    return `${mins.toString().padStart(2, '0')}:${rem.toString().padStart(2, '0')}`;
  };

  const renderPowerUpBadge = (paddle: Paddle, isLeft: boolean) => {
    if (!paddle.activePowerUp && !paddle.hasBarrier && !paddle.isFrozen) return null;

    let icon = <Zap className="w-3.5 h-3.5 text-amber-400" />;
    let label = 'Speed';
    let timeLeft = paddle.powerUpTimeRemaining;
    let badgeColor = 'border-amber-500/40 bg-amber-500/10 text-amber-300';

    if (paddle.hasBarrier) {
      icon = <Shield className="w-3.5 h-3.5 text-cyan-400" />;
      label = 'Barrier';
      timeLeft = paddle.barrierTimeRemaining;
      badgeColor = 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300';
    } else if (paddle.isFrozen) {
      icon = <Snowflake className="w-3.5 h-3.5 text-blue-300 animate-pulse" />;
      label = 'Frozen';
      timeLeft = paddle.freezeTimeRemaining;
      badgeColor = 'border-blue-400/50 bg-blue-500/20 text-blue-200';
    } else if (paddle.activePowerUp === 'giant_paddle') {
      icon = <Maximize2 className="w-3.5 h-3.5 text-emerald-400" />;
      label = 'Giant';
      timeLeft = paddle.powerUpTimeRemaining;
      badgeColor = 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300';
    } else if (paddle.activePowerUp === 'magnet_pull') {
      icon = <Magnet className="w-3.5 h-3.5 text-purple-400" />;
      label = 'Magnet';
      timeLeft = paddle.powerUpTimeRemaining;
      badgeColor = 'border-purple-500/40 bg-purple-500/10 text-purple-300';
    }

    return (
      <div
        className={`flex items-center gap-2 px-2.5 py-1 rounded-md border text-xs font-mono select-none ${badgeColor} ${
          isLeft ? 'flex-row' : 'flex-row-reverse'
        }`}
      >
        {icon}
        <span className="font-semibold">{label}</span>
        <span className="tabular-nums opacity-90">{Math.ceil(timeLeft)}s</span>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 pointer-events-none z-20 flex flex-col justify-between p-3 md:p-6 select-none">
      {/* Top Bar with Scoreboard & Utility Controls */}
      <div className="flex items-center justify-between w-full max-w-6xl mx-auto gap-2 md:gap-4">
        {/* Left Player (P1) Info */}
        <div className="flex items-center gap-2 md:gap-4 shrink-0">
          <div className="flex flex-col items-start">
            <span className="text-[10px] md:text-xs font-mono uppercase tracking-widest text-cyan-400 font-semibold drop-shadow-[0_0_8px_rgba(34,211,238,0.6)]">
              {p1.name}
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl md:text-6xl font-black font-sans tabular-nums text-white tracking-normal drop-shadow-[0_0_20px_rgba(34,211,238,0.8)]">
                {p1.score}
              </span>
              <span className="text-xs md:text-sm font-mono text-cyan-400/80 font-bold">
                /{settings.targetScore}
              </span>
            </div>
            {renderPowerUpBadge(p1, true)}
          </div>
        </div>

        {/* Center Match Metadata */}
        <div className="flex flex-col items-center px-1">
          <div className="text-[9px] md:text-xs uppercase font-mono tracking-widest text-slate-300 font-medium">
            First to {settings.targetScore} Goals
          </div>
          <div className="text-base md:text-2xl font-bold font-mono tabular-nums text-slate-200">
            {formatTime(elapsedSeconds)}
          </div>
          <div className="text-[9px] md:text-[11px] font-mono uppercase tracking-wider text-slate-400 hidden sm:block">
            Rally: <span className="text-cyan-300 tabular-nums font-bold">{rallyHits}</span>
          </div>
        </div>

        {/* Right Player (P2 / AI) Info + Top Controls */}
        <div className="flex items-center gap-2 md:gap-5 shrink-0">
          <div className="flex flex-col items-end">
            <span className="text-[10px] md:text-xs font-mono uppercase tracking-widest text-fuchsia-400 font-semibold drop-shadow-[0_0_8px_rgba(217,70,239,0.6)]">
              {p2.name}
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl md:text-6xl font-black font-sans tabular-nums text-white tracking-normal drop-shadow-[0_0_20px_rgba(217,70,239,0.8)]">
                {p2.score}
              </span>
              <span className="text-xs md:text-sm font-mono text-fuchsia-400/80 font-bold">
                /{settings.targetScore}
              </span>
            </div>
            {renderPowerUpBadge(p2, false)}
          </div>

          {/* Right Utility Buttons */}
          <div className="flex items-center gap-1 pointer-events-auto bg-slate-900/90 p-1 rounded-lg border border-slate-700/60 shadow-lg">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              title="Toggle Audio [M]"
              aria-label="Toggle Audio"
              className="p-1.5 md:p-2 rounded-md text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {settings.audioMuted ? (
                <VolumeX className="w-3.5 h-3.5 md:w-4 md:h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 md:w-4 md:h-4 text-cyan-400" />
              )}
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              title="Restart Match [R]"
              aria-label="Restart Match"
              className="p-1.5 md:p-2 rounded-md text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 md:w-4 md:h-4" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              title="Pause Game [P or Esc]"
              aria-label="Pause Game"
              className="p-1.5 md:p-2 rounded-md text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5 md:w-4 md:h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Subtle Hints */}
      <div className="w-full text-center text-[11px] font-mono text-slate-400/60">
        <span>[P / Esc] Pause · [R] Restart · [M] Mute Audio</span>
      </div>
    </div>
  );
};
