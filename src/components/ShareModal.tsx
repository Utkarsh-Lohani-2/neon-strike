import React, { useState } from 'react';
import { X, Copy, Check, Share2, Smartphone, QrCode } from 'lucide-react';
import { soundEngine } from '../game/audio';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({ isOpen, onClose }) => {
  const [copied, setCopied] = useState(false);
  const [showQR, setShowQR] = useState(false);

  if (!isOpen) return null;

  const appUrl = typeof window !== 'undefined' ? window.location.origin : 'https://ais-pre-2ee5jg37kgclu6kjve4qj2-399768591806.asia-northeast1.run.app';
  // Use public QR service to generate high resolution QR code SVG/PNG
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(appUrl)}&bgcolor=0f172a&color=22d3ee`;

  const handleCopyLink = async () => {
    soundEngine.playButtonClick();
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback
    }
  };

  const handleNativeShare = async () => {
    soundEngine.playButtonClick();
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Neon Strike: Cyber Air Hockey',
          text: 'Play Neon Strike Cyber Air Hockey! Challenge me or play vs AI on desktop and Android!',
          url: appUrl,
        });
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          handleCopyLink();
        }
      }
    } else {
      handleCopyLink();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-xs select-none">
      <div className="w-full max-w-md bg-slate-900 border border-slate-700/80 rounded-2xl p-6 shadow-2xl shadow-cyan-950/60 text-white flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-cyan-400" />
            <h3 className="text-lg font-bold tracking-tight text-slate-100">
              Share & Install Android App
            </h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Close share dialog"
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="py-4 space-y-4">
          <p className="text-xs text-slate-300 leading-relaxed">
            Share <span className="text-cyan-300 font-semibold">Neon Strike</span> with your friends to play 2-player head-to-head or install directly on Android phones as a native fullscreen app!
          </p>

          {/* Share Action Buttons */}
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={handleNativeShare}
              className="py-3 px-3 rounded-xl font-semibold text-xs uppercase tracking-wider bg-cyan-500 hover:bg-cyan-400 text-slate-950 flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_15px_rgba(6,182,212,0.4)] transition-all"
            >
              <Share2 className="w-4 h-4" />
              <span>Share App</span>
            </button>

            <button
              onClick={handleCopyLink}
              className="py-3 px-3 rounded-xl font-semibold text-xs uppercase tracking-wider bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied!' : 'Copy Link'}</span>
            </button>
          </div>

          {/* App Link Box */}
          <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-lg flex items-center justify-between gap-2">
            <span className="text-xs font-mono text-slate-300 truncate select-all">
              {appUrl}
            </span>
            <button
              onClick={() => setShowQR(!showQR)}
              className="p-1.5 rounded-md bg-slate-800 text-slate-300 hover:text-cyan-300 hover:bg-slate-700 cursor-pointer shrink-0 transition-colors"
              title="Show QR Code for Phone Camera"
            >
              <QrCode className="w-4 h-4" />
            </button>
          </div>

          {/* QR Code view */}
          {showQR && (
            <div className="flex flex-col items-center justify-center p-4 bg-slate-950 rounded-xl border border-slate-800 animate-in fade-in zoom-in-95 duration-200">
              <img
                src={qrUrl}
                alt="Scan to open Neon Strike on Android"
                className="w-44 h-44 rounded-lg shadow-md"
                referrerPolicy="no-referrer"
              />
              <span className="text-[11px] font-mono text-cyan-400/90 mt-2">
                Scan with Android Camera
              </span>
            </div>
          )}

          {/* Android Installation Instructions */}
          <div className="p-3 bg-slate-800/40 border border-slate-700/50 rounded-xl space-y-1.5 text-[11px] text-slate-300">
            <div className="font-semibold text-cyan-300 flex items-center gap-1.5">
              <span>Install on Android:</span>
            </div>
            <ol className="list-decimal list-inside space-y-1 text-slate-400">
              <li>Open link in Chrome on your Android phone.</li>
              <li>Tap the <strong className="text-slate-200">"Install App"</strong> button or Chrome menu (⋮).</li>
              <li>Select <strong className="text-slate-200">"Add to Home screen"</strong>.</li>
              <li>Launch from your home screen for pure 60FPS fullscreen play!</li>
            </ol>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-2">
          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-xl text-xs font-medium bg-slate-800/80 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
