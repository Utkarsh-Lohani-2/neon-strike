import React from 'react';
import { GameSettings, GameMode, AIDifficulty, ArenaTheme } from '../game/types';
import { soundEngine } from '../game/audio';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Play, Volume2, VolumeX, Bot, Users, Zap, Sparkles, Share2, Download } from 'lucide-react';

interface TitleScreenProps {
  settings: GameSettings;
  onUpdateSettings: (newSettings: Partial<GameSettings>) => void;
  onStartGame: () => void;
  onOpenShare: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  settings,
  onUpdateSettings,
  onStartGame,
  onOpenShare,
}) => {
  const { isInstallable, isInstalled, install } = usePWAInstall();

  const handleToggleSound = () => {
    const nextMuted = !settings.audioMuted;
    onUpdateSettings({ audioMuted: nextMuted });
    soundEngine.setMuted(nextMuted);
    if (!nextMuted) {
      soundEngine.playButtonClick();
    }
  };

  const handleModeChange = (mode: GameMode) => {
    soundEngine.playButtonClick();
    onUpdateSettings({ mode });
  };

  const handleDifficultyChange = (difficulty: AIDifficulty) => {
    soundEngine.playButtonClick();
    onUpdateSettings({ difficulty });
  };

  const handleThemeChange = (theme: ArenaTheme) => {
    soundEngine.playButtonClick();
    onUpdateSettings({ theme });
  };

  const handleScoreChange = (targetScore: number) => {
    soundEngine.playButtonClick();
    onUpdateSettings({ targetScore });
  };

  const handlePowerUpsToggle = () => {
    soundEngine.playButtonClick();
    onUpdateSettings({ powerUpsEnabled: !settings.powerUpsEnabled });
  };

  const handleInstallClick = async () => {
    soundEngine.playButtonClick();
    await install();
  };

  return (
    <div className="relative min-h-screen w-full flex flex-col justify-between items-center text-white overflow-y-auto select-none p-4 md:p-8">
      {/* Background key-art with dark scrim */}
      <div 
        className="fixed inset-0 bg-cover bg-center bg-no-repeat -z-10 transition-all duration-700 scale-105"
        style={{
          backgroundImage: `url('/src/assets/images/neon_cyber_arena_backdrop_1792261319978.jpg')`,
        }}
      >
        <div className="absolute inset-0 bg-slate-950/80 backdrop-brightness-75" />
        <div className="absolute inset-0 bg-radial from-transparent via-slate-950/60 to-slate-950" />
      </div>

      {/* Top Header Bar */}
      <header className="w-full max-w-5xl flex items-center justify-between py-3 z-10 gap-2">
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 rounded-full bg-cyan-400 shadow-[0_0_12px_#22d3ee]" />
          <span className="text-xs uppercase tracking-widest font-mono text-cyan-300 font-bold">
            NEON STRIKE
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* PWA / Android Install Button */}
          {isInstallable && !isInstalled && (
            <button
              onClick={handleInstallClick}
              aria-label="Install Android App"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400 text-xs font-mono text-emerald-300 hover:bg-emerald-500/30 transition-all cursor-pointer shadow-[0_0_12px_rgba(16,185,129,0.3)]"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Install Android App</span>
              <span className="sm:hidden">Install</span>
            </button>
          )}

          {/* Share Button */}
          <button
            onClick={() => {
              soundEngine.playButtonClick();
              onOpenShare();
            }}
            aria-label="Share Game"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-700/60 hover:border-cyan-500/80 text-xs font-mono text-slate-300 hover:text-white transition-all cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Share</span>
          </button>

          {/* Sound Toggle */}
          <button
            onClick={handleToggleSound}
            aria-label={settings.audioMuted ? 'Unmute Audio' : 'Mute Audio'}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-700/60 hover:border-cyan-500/80 text-xs font-mono text-slate-300 hover:text-white transition-all cursor-pointer"
          >
            {settings.audioMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-cyan-400" />}
            <span className="hidden sm:inline">{settings.audioMuted ? 'Muted' : 'Sound On'}</span>
          </button>
        </div>
      </header>

      {/* Center Hero Lockup */}
      <main className="w-full max-w-3xl flex flex-col items-center my-auto py-4 z-10">
        {/* Emblem & Title */}
        <div className="text-center mb-6 relative">
          <div className="inline-flex items-center gap-2 text-xs uppercase tracking-widest font-mono text-cyan-400/90 mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>High-Velocity Air Hockey</span>
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-sky-200 to-fuchsia-400 drop-shadow-[0_0_35px_rgba(34,211,238,0.5)]">
            NEON STRIKE
          </h1>
          <p className="mt-2 text-sm md:text-base text-slate-300/90 font-light max-w-lg mx-auto">
            Deflect, smash, and outmaneuver in electro-charged neon stadiums.
          </p>
        </div>

        {/* Configuration Card */}
        <div className="w-full bg-slate-900/85 border border-slate-700/80 rounded-2xl p-6 md:p-8 shadow-2xl shadow-cyan-950/40 space-y-6">
          {/* Mode Selector */}
          <div>
            <label className="block text-xs uppercase font-mono tracking-wider text-slate-400 mb-2.5">
              Game Mode
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleModeChange('1p')}
                className={`flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl font-medium text-sm transition-all cursor-pointer border ${
                  settings.mode === '1p'
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-[0_0_15px_rgba(34,211,238,0.3)]'
                    : 'bg-slate-800/60 border-slate-700/60 text-slate-300 hover:border-slate-500'
                }`}
              >
                <Bot className="w-4 h-4" />
                <span>1 Player vs AI</span>
              </button>
              <button
                type="button"
                onClick={() => handleModeChange('2p')}
                className={`flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl font-medium text-sm transition-all cursor-pointer border ${
                  settings.mode === '2p'
                    ? 'bg-fuchsia-500/20 border-fuchsia-400 text-fuchsia-300 shadow-[0_0_15px_rgba(217,70,239,0.3)]'
                    : 'bg-slate-800/60 border-slate-700/60 text-slate-300 hover:border-slate-500'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>2 Players Local</span>
              </button>
            </div>
          </div>

          {/* AI Difficulty (only in 1P mode) */}
          {settings.mode === '1p' && (
            <div>
              <label className="block text-xs uppercase font-mono tracking-wider text-slate-400 mb-2">
                Cyber AI Difficulty
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['easy', 'normal', 'hard'] as AIDifficulty[]).map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => handleDifficultyChange(diff)}
                    className={`py-2 px-3 rounded-lg text-xs font-mono uppercase tracking-wider transition-all cursor-pointer border ${
                      settings.difficulty === diff
                        ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200 font-bold'
                        : 'bg-slate-800/40 border-slate-700/50 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {diff === 'easy' ? 'Rookie' : diff === 'normal' ? 'Veteran' : 'Overlord'}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Target Score: 3, 5, 7, 10 goals */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs uppercase font-mono tracking-wider text-slate-400">
                Match Length (Goals to Win)
              </label>
              <span className="text-[11px] font-mono text-cyan-400">
                {settings.targetScore === 3
                  ? 'Hit Goal 3 Times to Win'
                  : settings.targetScore === 5
                  ? 'Hit Goal 5 Times to Win'
                  : settings.targetScore === 7
                  ? 'Hit Goal 7 Times to Win'
                  : 'Hit Goal 10 Times to Win'}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[
                { pts: 3, label: '3 Goals', sub: '3 Hits' },
                { pts: 5, label: '5 Goals', sub: '5 Hits' },
                { pts: 7, label: '7 Goals', sub: '7 Hits' },
                { pts: 10, label: '10 Goals', sub: '10 Hits' },
              ].map(({ pts, label, sub }) => (
                <button
                  key={pts}
                  type="button"
                  onClick={() => handleScoreChange(pts)}
                  className={`py-2.5 px-2 rounded-xl text-center transition-all cursor-pointer border flex flex-col items-center justify-center ${
                    settings.targetScore === pts
                      ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.3)]'
                      : 'bg-slate-800/40 border-slate-700/50 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className="text-sm font-mono font-bold">{label}</span>
                  <span className="text-[10px] font-mono opacity-80">{sub}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Player Paddle Size */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs uppercase font-mono tracking-wider text-slate-400">
                Player 1 Paddle Size
              </label>
              <span className="text-[11px] font-mono text-cyan-400">
                {settings.p1PaddleSize === 'standard' ? 'Standard (30px)' : settings.p1PaddleSize === 'mega' ? 'Mega (54px)' : 'Large (42px)'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { size: 'standard', label: 'Standard', sub: '30px' },
                { size: 'large', label: 'Large', sub: '42px' },
                { size: 'mega', label: 'Mega Size', sub: '54px' },
              ].map(({ size, label, sub }) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => {
                    soundEngine.playButtonClick();
                    onUpdateSettings({ p1PaddleSize: size as 'standard' | 'large' | 'mega' });
                  }}
                  className={`py-2 px-2 rounded-xl text-center transition-all cursor-pointer border flex flex-col items-center justify-center ${
                    settings.p1PaddleSize === size
                      ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.3)]'
                      : 'bg-slate-800/40 border-slate-700/50 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className="text-xs font-mono font-bold">{label}</span>
                  <span className="text-[10px] font-mono opacity-80">{sub}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Arena Power-ups & Theme */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div>
              <label className="block text-xs uppercase font-mono tracking-wider text-slate-400 mb-2">
                Arena Power-Ups
              </label>
              <button
                type="button"
                onClick={handlePowerUpsToggle}
                className={`w-full py-2.5 px-3 rounded-lg text-xs font-mono font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer border ${
                  settings.powerUpsEnabled
                    ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                    : 'bg-slate-800/40 border-slate-700/50 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>{settings.powerUpsEnabled ? 'Power-Ups ON' : 'Classic (No Items)'}</span>
              </button>
            </div>

            <div>
              <label className="block text-xs uppercase font-mono tracking-wider text-slate-400 mb-2">
                Arena Environment
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'cyber_neon', label: 'Neon' },
                  { id: 'synthwave_80s', label: '80s' },
                  { id: 'quantum_void', label: 'Void' },
                ].map((theme) => (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => handleThemeChange(theme.id as ArenaTheme)}
                    className={`py-2 px-1 text-center rounded-lg text-xs font-medium transition-all cursor-pointer border truncate ${
                      settings.theme === theme.id
                        ? 'bg-sky-500/25 border-sky-400 text-sky-200 font-semibold'
                        : 'bg-slate-800/40 border-slate-700/50 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {theme.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Launch Button */}
          <button
            type="button"
            data-start="true"
            onClick={onStartGame}
            className="w-full mt-4 py-4 px-6 rounded-xl font-bold text-base tracking-wide uppercase transition-all duration-200 flex items-center justify-center gap-3 cursor-pointer bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 shadow-[0_0_30px_rgba(6,182,212,0.6)] hover:shadow-[0_0_40px_rgba(6,182,212,0.85)] hover:scale-[1.01] active:scale-[0.99]"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>Start Match (Score {settings.targetScore} Goals)</span>
          </button>
        </div>
      </main>

      {/* Control hints footer */}
      <footer className="w-full max-w-4xl text-center text-xs text-slate-400/80 font-mono py-2 z-10">
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <span>P1: Mouse / Touch or WASD</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span>P2: Arrow Keys or Right Touch</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span>[Space / Enter] Start</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span>[P / Esc] Pause</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span>[M] Mute</span>
        </div>
      </footer>
    </div>
  );
};
