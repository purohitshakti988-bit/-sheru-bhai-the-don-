import React from 'react';
import { Play, Map, SlidersHorizontal, User, LogOut, Coins, Trophy } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface MainMenuProps {
  coins: number;
  highScore: number;
  completedCount: number;
  onPlay: () => void;
  onMissions: () => void;
  onSettings: () => void;
  onCharacter: () => void;
  onExit: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  coins,
  highScore,
  completedCount,
  onPlay,
  onMissions,
  onSettings,
  onCharacter,
  onExit,
}) => {
  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-8 lg:p-12">
      {/* Top gradient scrim for crisp legibility over bright sunlit city */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#120d0a]/85 via-[#120d0a]/40 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#120d0a]/85 to-transparent" />

      {/* Top metadata bar */}
      <div className="relative z-10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="font-hindi text-xs sm:text-sm tracking-wide text-[#f7e7c8]">
            शेरू नगर · Open-World Action Comedy
          </div>
          <PWAInstallButton />
        </div>
        <div className="flex items-center gap-5 text-sm font-semibold tabular-nums text-[#fff5df]">
          <span className="flex items-center gap-1.5">
            <Coins className="h-4 w-4 text-[#f5b727]" />
            {coins.toLocaleString()}
          </span>
          <span className="flex items-center gap-1.5">
            <Trophy className="h-4 w-4 text-[#f97316]" />
            {highScore.toLocaleString()}
          </span>
          <span className="hidden sm:inline text-[#e7d4b3]">
            {completedCount}/10 Missions
          </span>
        </div>
      </div>

      {/* Main poster title + exact 5 menu buttons anchored cleanly to the left so Sheru Bhai stays visible on center-right */}
      <div className="relative z-10 flex max-w-md flex-col gap-6 my-auto py-4">
        <div className="flex flex-col gap-1.5">
          <p className="font-hindi text-base sm:text-lg font-semibold text-[#f5b727]">
            शेरू भाई – द डॉन
          </p>
          <h1
            className="font-display text-5xl sm:text-6xl lg:text-7xl font-bold leading-[0.94] tracking-tight text-[#fff8ee]"
            style={{ textWrap: 'balance', textShadow: '0 4px 20px rgba(0,0,0,0.65)' }}
          >
            SHERU BHAI
            <span className="block text-[#f5b727]">THE DON</span>
          </h1>
          <p className="mt-2 max-w-sm text-sm sm:text-base text-[#f1e1c6]/90">
            Style, comedy, SUV drifts, and full Hindi voice acting across 10 missions.
          </p>
        </div>

        <nav className="pointer-events-auto flex flex-col gap-2.5 w-full max-w-[260px]" aria-label="Main Menu">
          <button
            type="button"
            onClick={onPlay}
            className="group flex items-center justify-between gap-3 rounded-lg bg-[#f5b727] px-6 py-3.5 text-[#181109] font-display text-xl font-bold tracking-wider transition-transform hover:translate-x-1 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff8ee] cursor-pointer whitespace-nowrap"
          >
            <span className="flex items-center gap-3">
              <Play className="h-5 w-5 fill-current" />
              PLAY
            </span>
            <span className="font-hindi text-xs font-semibold opacity-80">खेलें</span>
          </button>

          <button
            type="button"
            onClick={onMissions}
            className="flex items-center justify-between gap-3 rounded-lg bg-[#1c140e]/92 border border-[#f5b727]/35 px-6 py-3 text-[#fff8ee] font-display text-lg font-semibold tracking-wider transition-colors hover:bg-[#2a1e15] hover:border-[#f5b727] focus-visible:outline-2 focus-visible:outline-[#f5b727] cursor-pointer whitespace-nowrap"
          >
            <span className="flex items-center gap-3">
              <Map className="h-4.5 w-4.5 text-[#f5b727]" />
              MISSIONS
            </span>
            <span className="font-hindi text-xs text-[#e5cfa9]">मिशन</span>
          </button>

          <button
            type="button"
            onClick={onCharacter}
            className="flex items-center justify-between gap-3 rounded-lg bg-[#1c140e]/92 border border-[#f5b727]/35 px-6 py-3 text-[#fff8ee] font-display text-lg font-semibold tracking-wider transition-colors hover:bg-[#2a1e15] hover:border-[#f5b727] focus-visible:outline-2 focus-visible:outline-[#f5b727] cursor-pointer whitespace-nowrap"
          >
            <span className="flex items-center gap-3">
              <User className="h-4.5 w-4.5 text-[#f5b727]" />
              CHARACTER
            </span>
            <span className="font-hindi text-xs text-[#e5cfa9]">स्टाइल</span>
          </button>

          <button
            type="button"
            onClick={onSettings}
            className="flex items-center justify-between gap-3 rounded-lg bg-[#1c140e]/92 border border-[#f5b727]/35 px-6 py-3 text-[#fff8ee] font-display text-lg font-semibold tracking-wider transition-colors hover:bg-[#2a1e15] hover:border-[#f5b727] focus-visible:outline-2 focus-visible:outline-[#f5b727] cursor-pointer whitespace-nowrap"
          >
            <span className="flex items-center gap-3">
              <SlidersHorizontal className="h-4.5 w-4.5 text-[#f5b727]" />
              SETTINGS
            </span>
            <span className="font-hindi text-xs text-[#e5cfa9]">सेटिंग्स</span>
          </button>

          <button
            type="button"
            onClick={onExit}
            className="flex items-center justify-between gap-3 rounded-lg bg-[#1c140e]/75 border border-[#fff8ee]/15 px-6 py-2.5 text-[#e6d5b8] font-display text-base font-medium tracking-wider transition-colors hover:bg-[#3a1616]/90 hover:border-[#ef4444]/60 hover:text-white focus-visible:outline-2 focus-visible:outline-[#ef4444] cursor-pointer whitespace-nowrap"
          >
            <span className="flex items-center gap-3">
              <LogOut className="h-4 w-4" />
              EXIT
            </span>
            <span className="font-hindi text-xs opacity-75">बाहर</span>
          </button>
        </nav>
      </div>

      {/* Quiet controls legend along bottom */}
      <div className="relative z-10 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#e9d8bc]/80">
        <span>WASD / Arrows · Move</span>
        <span aria-hidden="true">·</span>
        <span>F · Punch</span>
        <span aria-hidden="true">·</span>
        <span>Q · Dance</span>
        <span aria-hidden="true">·</span>
        <span>E · Drive Vehicle</span>
        <span aria-hidden="true">·</span>
        <span>H · Horn</span>
        <span aria-hidden="true">·</span>
        <span>Touch Controls Ready</span>
      </div>
    </div>
  );
};
