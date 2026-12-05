import React from 'react';
import { Play, RotateCcw, Home, Volume2, VolumeX, Share2 } from 'lucide-react';
import { GameSettings } from '../game/types';

interface PauseModalProps {
  settings: GameSettings;
  onResume: () => void;
  onRestart: () => void;
  onQuitToMenu: () => void;
  onOpenShare: () => void;
  onUpdateSettings: (newSettings: Partial<GameSettings>) => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  settings,
  onResume,
  onRestart,
  onQuitToMenu,
  onOpenShare,
  onUpdateSettings,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs select-none">
      <div className="w-full max-w-md bg-slate-900 border border-slate-700/80 rounded-2xl p-6 md:p-8 shadow-2xl shadow-cyan-950/50 text-white flex flex-col items-center">
        {/* Header */}
        <div className="text-center mb-6">
          <span className="text-xs uppercase font-mono tracking-widest text-cyan-400">
            Game Suspended
          </span>
          <h2 className="text-3xl font-extrabold tracking-tight mt-1 text-slate-100">
            MATCH PAUSED
          </h2>
        </div>

        {/* Audio Volume Controls inside pause */}
        <div className="w-full bg-slate-800/50 border border-slate-700/60 rounded-xl p-4 mb-6 space-y-3">
          <div className="flex items-center justify-between text-xs font-mono text-slate-300">
            <span className="flex items-center gap-1.5">
              {settings.audioMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-cyan-400" />}
              <span>Audio Master</span>
            </span>
            <button
              onClick={() => onUpdateSettings({ audioMuted: !settings.audioMuted })}
              className="text-cyan-400 hover:underline cursor-pointer"
            >
              {settings.audioMuted ? 'Unmute' : 'Mute'}
            </button>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>Music Volume</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.musicVolume}
              onChange={(e) => onUpdateSettings({ musicVolume: parseFloat(e.target.value) })}
              className="w-32 accent-cyan-400 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>SFX Volume</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.sfxVolume}
              onChange={(e) => onUpdateSettings({ sfxVolume: parseFloat(e.target.value) })}
              className="w-32 accent-cyan-400 cursor-pointer"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="w-full space-y-3">
          <button
            type="button"
            data-start="true"
            onClick={onResume}
            className="w-full py-3.5 px-4 rounded-xl font-bold text-sm uppercase tracking-wider bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_20px_rgba(6,182,212,0.5)]"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Resume Match [Esc]</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full py-3 px-4 rounded-xl font-semibold text-sm bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restart Match [R]</span>
          </button>

          <button
            type="button"
            onClick={onOpenShare}
            className="w-full py-3 px-4 rounded-xl font-semibold text-sm bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-cyan-300 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Share2 className="w-4 h-4 text-cyan-400" />
            <span>Share & Install Android App</span>
          </button>

          <button
            type="button"
            onClick={onQuitToMenu}
            className="w-full py-3 px-4 rounded-xl font-medium text-sm bg-transparent hover:bg-slate-800/40 text-slate-400 hover:text-slate-200 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
};
