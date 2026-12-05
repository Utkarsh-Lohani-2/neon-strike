/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GameState, GameSettings, Paddle, MatchStats } from './game/types';
import { P1_DEFAULT_RADIUS, P2_DEFAULT_RADIUS, PADDLE_SIZES } from './game/physics';
import { soundEngine } from './game/audio';
import { TitleScreen } from './components/TitleScreen';
import { GameHUD } from './components/GameHUD';
import { GameCanvas } from './components/GameCanvas';
import { PauseModal } from './components/PauseModal';
import { GameOverModal } from './components/GameOverModal';
import { ShareModal } from './components/ShareModal';

export default function App() {
  const [gameState, setGameState] = useState<GameState>('title');
  const [isShareOpen, setIsShareOpen] = useState<boolean>(false);

  const [settings, setSettings] = useState<GameSettings>({
    mode: '1p',
    difficulty: 'normal',
    targetScore: 5, // Improved experience: First to 5 or 3 points
    powerUpsEnabled: true,
    theme: 'cyber_neon',
    p1Control: 'mouse',
    audioMuted: false,
    sfxVolume: 0.7,
    musicVolume: 0.45,
    p1PaddleSize: 'large', // Player 1 default paddle size
  });

  const [p1, setP1] = useState<Paddle>({
    x: 200,
    y: 350,
    vx: 0,
    vy: 0,
    radius: P1_DEFAULT_RADIUS,
    targetRadius: P1_DEFAULT_RADIUS,
    color: '#06b6d4',
    glowColor: '#22d3ee',
    name: 'Player 1',
    score: 0,
    activePowerUp: null,
    powerUpTimeRemaining: 0,
    isFrozen: false,
    freezeTimeRemaining: 0,
    hasBarrier: false,
    barrierTimeRemaining: 0,
  });

  const [p2, setP2] = useState<Paddle>({
    x: 1000,
    y: 350,
    vx: 0,
    vy: 0,
    radius: P2_DEFAULT_RADIUS,
    targetRadius: P2_DEFAULT_RADIUS,
    color: '#d946ef',
    glowColor: '#f43f5e',
    name: 'Cyber AI',
    score: 0,
    activePowerUp: null,
    powerUpTimeRemaining: 0,
    isFrozen: false,
    freezeTimeRemaining: 0,
    hasBarrier: false,
    barrierTimeRemaining: 0,
  });

  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [rallyHits, setRallyHits] = useState<number>(0);
  const [gameKey, setGameKey] = useState<number>(0); // Incremented to hard reset canvas instance
  const [finalStats, setFinalStats] = useState<MatchStats | null>(null);

  // Sync dataset.state to document.body for testing & game shell specification
  useEffect(() => {
    document.body.dataset.state = gameState;
  }, [gameState]);

  // Check ?autostart=1 on boot
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      handleStartGame();
    }
  }, []);

  // Update settings helper
  const handleUpdateSettings = (newSettings: Partial<GameSettings>) => {
    setSettings((prev) => {
      const updated = { ...prev, ...newSettings };
      if (newSettings.mode) {
        setP2((prevP2) => ({
          ...prevP2,
          name: newSettings.mode === '1p' ? 'Cyber AI' : 'Player 2',
        }));
      }
      if (newSettings.musicVolume !== undefined) {
        soundEngine.setMusicVolume(newSettings.musicVolume);
      }
      if (newSettings.sfxVolume !== undefined) {
        soundEngine.setSfxVolume(newSettings.sfxVolume);
      }
      if (newSettings.audioMuted !== undefined) {
        soundEngine.setMuted(newSettings.audioMuted);
      }
      return updated;
    });
  };

  // Start / Launch match
  const handleStartGame = useCallback(() => {
    const p1Radius = PADDLE_SIZES[settings.p1PaddleSize || 'large'];
    setP1((prev) => ({
      ...prev,
      score: 0,
      activePowerUp: null,
      hasBarrier: false,
      isFrozen: false,
      radius: p1Radius,
      targetRadius: p1Radius,
    }));
    setP2((prev) => ({
      ...prev,
      name: settings.mode === '1p' ? 'Cyber AI' : 'Player 2',
      score: 0,
      activePowerUp: null,
      hasBarrier: false,
      isFrozen: false,
      radius: P2_DEFAULT_RADIUS,
      targetRadius: P2_DEFAULT_RADIUS,
    }));

    setElapsedSeconds(0);
    setRallyHits(0);
    setGameKey((prev) => prev + 1);
    setGameState('playing');

    if (!settings.audioMuted) {
      soundEngine.startMusic();
    }
  }, [settings.mode, settings.audioMuted, settings.p1PaddleSize]);

  // Pause Match
  const handlePause = useCallback(() => {
    if (gameState === 'playing') {
      setGameState('paused');
      soundEngine.stopMusic();
    }
  }, [gameState]);

  // Resume Match
  const handleResume = useCallback(() => {
    if (gameState === 'paused') {
      setGameState('playing');
      if (!settings.audioMuted) {
        soundEngine.startMusic();
      }
    }
  }, [gameState, settings.audioMuted]);

  // Restart Current Match
  const handleRestart = useCallback(() => {
    handleStartGame();
  }, [handleStartGame]);

  // Quit to Title Menu
  const handleQuitToMenu = useCallback(() => {
    soundEngine.stopMusic();
    setGameState('title');
  }, []);

  // Toggle Mute Audio
  const handleToggleMute = useCallback(() => {
    setSettings((prev) => {
      const nextMuted = !prev.audioMuted;
      soundEngine.setMuted(nextMuted);
      if (nextMuted) {
        soundEngine.stopMusic();
      } else if (gameState === 'playing') {
        soundEngine.startMusic();
      }
      return { ...prev, audioMuted: nextMuted };
    });
  }, [gameState]);

  // Callback when score updates in canvas
  const handleUpdateScore = useCallback((p1Score: number, p2Score: number) => {
    setP1((prev) => ({ ...prev, score: p1Score }));
    setP2((prev) => ({ ...prev, score: p2Score }));
  }, []);

  // Callback when match concludes
  const handleMatchFinished = useCallback((stats: MatchStats) => {
    setFinalStats(stats);
    setGameState('gameover');
    soundEngine.stopMusic();

    if (stats.winner === 'p1' || (settings.mode === '2p' && stats.winner === 'p2')) {
      soundEngine.playVictoryFanfare();
    }
  }, [settings.mode]);

  // Global Key listeners for game shell hotkeys
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyM') {
        handleToggleMute();
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        if (gameState === 'playing') {
          handlePause();
        } else if (gameState === 'paused') {
          handleResume();
        }
      } else if (e.code === 'KeyR' && (gameState === 'playing' || gameState === 'paused')) {
        handleRestart();
      } else if ((e.code === 'Enter' || e.code === 'Space') && gameState === 'title') {
        handleStartGame();
      } else if (e.code === 'Enter' && gameState === 'gameover') {
        handleStartGame();
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [gameState, handleToggleMute, handlePause, handleResume, handleRestart, handleStartGame]);

  // Timer loop for HUD when playing
  useEffect(() => {
    if (gameState !== 'playing') return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [gameState]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 text-white font-sans">
      {/* Title Screen View */}
      {gameState === 'title' && (
        <TitleScreen
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onStartGame={handleStartGame}
          onOpenShare={() => setIsShareOpen(true)}
        />
      )}

      {/* Playing & Active Match View */}
      {gameState !== 'title' && (
        <div className="relative w-full h-full flex flex-col items-center justify-center">
          {/* In-Game HUD overlay */}
          <GameHUD
            p1={p1}
            p2={p2}
            settings={settings}
            elapsedSeconds={elapsedSeconds}
            rallyHits={rallyHits}
            onPause={handlePause}
            onRestart={handleRestart}
            onToggleMute={handleToggleMute}
          />

          {/* High-Performance Canvas Arena */}
          <div className="w-full h-full p-2 md:p-6 flex items-center justify-center">
            <GameCanvas
              key={gameKey}
              settings={settings}
              p1={p1}
              p2={p2}
              onUpdateScore={handleUpdateScore}
              onMatchFinished={handleMatchFinished}
              onRallyHit={() => setRallyHits((prev) => prev + 1)}
              isPaused={gameState === 'paused'}
            />
          </div>
        </div>
      )}

      {/* Paused Modal Overlay */}
      {gameState === 'paused' && (
        <PauseModal
          settings={settings}
          onResume={handleResume}
          onRestart={handleRestart}
          onQuitToMenu={handleQuitToMenu}
          onOpenShare={() => setIsShareOpen(true)}
          onUpdateSettings={handleUpdateSettings}
        />
      )}

      {/* Game Over Modal Overlay */}
      {gameState === 'gameover' && finalStats && (
        <GameOverModal
          stats={finalStats}
          settings={settings}
          p1Name={p1.name}
          p2Name={p2.name}
          p1Score={p1.score}
          p2Score={p2.score}
          onPlayAgain={handleStartGame}
          onMainMenu={handleQuitToMenu}
          onOpenShare={() => setIsShareOpen(true)}
        />
      )}

      {/* Share & Android Install Modal */}
      <ShareModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
      />
    </div>
  );
}
