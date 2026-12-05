import React from 'react';
import { Trophy, RotateCcw, Home, Zap, Clock, Activity, Flame, Share2 } from 'lucide-react';
import { MatchStats, GameSettings } from '../game/types';

interface GameOverModalProps {
  stats: MatchStats;
  settings: GameSettings;
  p1Name: string;
  p2Name: string;
  p1Score: number;
  p2Score: number;
  onPlayAgain: () => void;
  onMainMenu: () => void;
  onOpenShare: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  stats,
  settings,
  p1Name,
  p2Name,
  p1Score,
  p2Score,
  onPlayAgain,
  onMainMenu,
  onOpenShare,
}) => {
  const isP1Winner = p1Score > p2Score;
  const winnerName = isP1Winner ? p1Name : p2Name;
  const isAiDefeat = settings.mode === '1p' && !isP1Winner;

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = Math.floor(secs % 60);
    return `${mins}m ${rem}s`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-xs select-none">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-700/80 rounded-2xl p-6 md:p-8 shadow-2xl shadow-cyan-950/60 text-white flex flex-col items-center">
        {/* Victory Icon / Banner */}
        <div className="flex flex-col items-center mb-6 text-center">
          <div
            className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-3 shadow-lg ${
              isP1Winner
                ? 'bg-cyan-500/20 border border-cyan-400 text-cyan-300 shadow-[0_0_25px_rgba(34,211,238,0.4)]'
                : 'bg-fuchsia-500/20 border border-fuchsia-400 text-fuchsia-300 shadow-[0_0_25px_rgba(217,70,239,0.4)]'
            }`}
          >
            <Trophy className="w-8 h-8" />
          </div>

          <span className="text-xs uppercase font-mono tracking-widest text-slate-400">
            {isAiDefeat ? 'Match Concluded' : 'Victory Claimed'}
          </span>
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight mt-1 text-slate-100">
            {winnerName} TRIUMPHS!
          </h2>
        </div>

        {/* Final Scoreboard Display */}
        <div className="w-full flex items-center justify-center gap-6 py-4 px-6 bg-slate-950/60 border border-slate-800 rounded-xl mb-6">
          <div className="text-center">
            <div className="text-xs font-mono uppercase text-cyan-400">{p1Name}</div>
            <div className="text-4xl md:text-5xl font-black font-sans tabular-nums text-cyan-300">
              {p1Score}
            </div>
            <div className="text-[10px] font-mono text-slate-400">Goals Scored</div>
          </div>
          <div className="text-2xl font-mono text-slate-500 font-bold">:</div>
          <div className="text-center">
            <div className="text-xs font-mono uppercase text-fuchsia-400">{p2Name}</div>
            <div className="text-4xl md:text-5xl font-black font-sans tabular-nums text-fuchsia-300">
              {p2Score}
            </div>
            <div className="text-[10px] font-mono text-slate-400">Goals Scored</div>
          </div>
        </div>

        {/* Match Performance Metrics Grid */}
        <div className="w-full grid grid-cols-2 gap-3 mb-6">
          <div className="p-3 bg-slate-800/40 border border-slate-700/50 rounded-lg flex items-center gap-3">
            <Clock className="w-4 h-4 text-cyan-400 shrink-0" />
            <div>
              <div className="text-[10px] font-mono uppercase text-slate-400">Duration</div>
              <div className="text-sm font-mono font-bold tabular-nums text-slate-200">
                {formatTime(stats.durationSeconds)}
              </div>
            </div>
          </div>

          <div className="p-3 bg-slate-800/40 border border-slate-700/50 rounded-lg flex items-center gap-3">
            <Flame className="w-4 h-4 text-amber-400 shrink-0" />
            <div>
              <div className="text-[10px] font-mono uppercase text-slate-400">Top Speed</div>
              <div className="text-sm font-mono font-bold tabular-nums text-slate-200">
                {Math.round(stats.maxPuckSpeed)} px/s
              </div>
            </div>
          </div>

          <div className="p-3 bg-slate-800/40 border border-slate-700/50 rounded-lg flex items-center gap-3">
            <Activity className="w-4 h-4 text-emerald-400 shrink-0" />
            <div>
              <div className="text-[10px] font-mono uppercase text-slate-400">Longest Rally</div>
              <div className="text-sm font-mono font-bold tabular-nums text-slate-200">
                {stats.maxRally} hits
              </div>
            </div>
          </div>

          <div className="p-3 bg-slate-800/40 border border-slate-700/50 rounded-lg flex items-center gap-3">
            <Zap className="w-4 h-4 text-purple-400 shrink-0" />
            <div>
              <div className="text-[10px] font-mono uppercase text-slate-400">Power-Ups</div>
              <div className="text-sm font-mono font-bold tabular-nums text-slate-200">
                {stats.p1Powerups + stats.p2Powerups} taken
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="w-full space-y-3">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="w-full py-3.5 px-4 rounded-xl font-bold text-sm uppercase tracking-wider bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_20px_rgba(6,182,212,0.5)]"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Play Again [Enter]</span>
          </button>

          <button
            type="button"
            onClick={onOpenShare}
            className="w-full py-3 px-4 rounded-xl font-semibold text-sm bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-cyan-300 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Share2 className="w-4 h-4 text-cyan-400" />
            <span>Share Result & Challenge Friend</span>
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="w-full py-3 px-4 rounded-xl font-medium text-sm bg-slate-900/60 hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
};
