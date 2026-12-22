import React from 'react';
import {
  Coins,
  Heart,
  Pause,
  Volume2,
  VolumeX,
  Car,
  Clock,
  Trophy,
  RotateCcw,
  Home,
  ChevronRight,
} from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface GameHUDProps {
  hud: HudSnapshot;
  showTouchHint: boolean;
  onPause: () => void;
  onResume: () => void;
  onToggleMute: () => void;
  onRestart: () => void;
  onNextMission: () => void;
  onHome: () => void;
  onVehicleToggle: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  showTouchHint,
  onPause,
  onResume,
  onToggleMute,
  onRestart,
  onNextMission,
  onHome,
  onVehicleToggle,
}) => {
  const hpPct = Math.max(0, Math.min(100, (hud.health / Math.max(1, hud.maxHealth)) * 100));
  const mapRange = 55;
  const mapSize = 104;
  const mapCenter = mapSize / 2;

  return (
    <>
      {/* Playing HUD */}
      {hud.screen === 'playing' && (
        <div className="pointer-events-none fixed inset-0 z-20 p-3 sm:p-5 flex flex-col justify-between">
          {/* Top bar */}
          <div className="flex items-start justify-between gap-3">
            {/* Top-left: Health, Coins, Score */}
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-3 rounded-lg bg-[#16100b]/88 border border-[#f5b727]/35 px-3.5 py-2">
                {/* Health Bar */}
                <div className="flex items-center gap-2">
                  <Heart className="h-4 w-4 text-[#ef4444] fill-[#ef4444] shrink-0" />
                  <div className="h-2.5 w-24 sm:w-28 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-150"
                      style={{
                        width: `${hpPct}%`,
                        backgroundColor: hpPct > 45 ? '#22c55e' : hpPct > 22 ? '#f59e0b' : '#ef4444',
                      }}
                    />
                  </div>
                  <span className="text-xs font-bold tabular-nums text-[#fff8ee] w-7">
                    {hud.health}
                  </span>
                </div>

                <span className="text-white/25" aria-hidden="true">|</span>

                {/* Coins */}
                <div className="flex items-center gap-1 text-sm font-bold tabular-nums text-[#f5b727]">
                  <Coins className="h-4 w-4" />
                  {hud.coins}
                </div>

                <span className="text-white/25" aria-hidden="true">|</span>

                {/* Score */}
                <div className="flex items-center gap-1 text-sm font-bold tabular-nums text-[#fff8ee]">
                  <Trophy className="h-3.5 w-3.5 text-[#fb923c]" />
                  {hud.score}
                </div>
              </div>

              {/* Compact Radar Minimap (hidden on ultra-small heights if dialogue active) */}
              {!hud.activeDialogue && (
                <div
                  className="relative hidden sm:block rounded-full bg-[#16100b]/82 border border-[#f5b727]/40 overflow-hidden"
                  style={{ width: mapSize, height: mapSize }}
                  aria-label="City Minimap"
                >
                  {/* Crosshair roads */}
                  <div className="absolute inset-x-0 top-1/2 h-px bg-white/15" />
                  <div className="absolute inset-y-0 left-1/2 w-px bg-white/15" />
                  {hud.minimapEntities.map((ent, i) => {
                    const rx = ((ent.x - hud.playerX) / mapRange) * mapCenter;
                    const rz = ((ent.z - hud.playerZ) / mapRange) * mapCenter;
                    if (Math.hypot(rx, rz) > mapCenter - 5) return null;
                    const color =
                      ent.kind === 'target'
                        ? '#facc15'
                        : ent.kind === 'enemy'
                          ? '#ef4444'
                          : ent.kind === 'vehicle'
                            ? '#38bdf8'
                            : ent.kind === 'chai'
                              ? '#fb923c'
                              : '#fde68a';
                    const sz = ent.kind === 'target' ? 8 : ent.kind === 'enemy' ? 7 : 5;
                    return (
                      <div
                        key={i}
                        className="absolute rounded-full"
                        style={{
                          width: sz,
                          height: sz,
                          left: mapCenter + rx - sz / 2,
                          top: mapCenter + rz - sz / 2,
                          backgroundColor: color,
                        }}
                      />
                    );
                  })}
                  {/* Player arrow */}
                  <div
                    className="absolute h-3 w-3 bg-[#f5b727] border border-[#16100b] rounded-sm"
                    style={{
                      left: mapCenter - 6,
                      top: mapCenter - 6,
                      transform: `rotate(${hud.playerYaw}rad)`,
                    }}
                  />
                </div>
              )}
            </div>

            {/* Top-right: Active Mission + Controls */}
            <div className="flex items-start gap-2">
              <div className="rounded-lg bg-[#16100b]/88 border border-[#f5b727]/35 px-3.5 py-2 text-right max-w-[210px] sm:max-w-[260px]">
                <div className="text-[11px] font-medium text-[#f5b727] truncate">
                  Mission {hud.missionId} · {hud.missionHindiTitle}
                </div>
                <div className="font-display text-base font-bold tracking-wide text-[#fff8ee] truncate">
                  {hud.missionTitle}
                </div>
                <div className="mt-0.5 flex items-center justify-end gap-2.5 text-xs tabular-nums text-[#e7d4b3]">
                  <span>
                    {hud.objectiveLabel}: <strong className="text-[#facc15]">{hud.progress}/{hud.target}</strong>
                  </span>
                  {hud.timeLeft !== null && (
                    <span className={`flex items-center gap-0.5 font-bold ${hud.timeLeft <= 15 ? 'text-[#f87171]' : 'text-[#fff8ee]'}`}>
                      <Clock className="h-3 w-3" />
                      {hud.timeLeft}s
                    </span>
                  )}
                </div>
              </div>

              <div className="pointer-events-auto flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={onPause}
                  className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#16100b]/88 border border-[#f5b727]/35 text-[#fff8ee] hover:bg-[#2a1f16] cursor-pointer"
                  aria-label="Pause"
                >
                  <Pause className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onToggleMute}
                  className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#16100b]/88 border border-[#f5b727]/35 text-[#fff8ee] hover:bg-[#2a1f16] cursor-pointer"
                  aria-label={hud.muted ? 'Unmute' : 'Mute'}
                >
                  {hud.muted ? <VolumeX className="h-4 w-4 text-[#f87171]" /> : <Volume2 className="h-4 w-4 text-[#f5b727]" />}
                </button>
              </div>
            </div>
          </div>

          {/* Center-top funny reaction toast (static crisp text, zero pill clutter) */}
          {hud.activeReaction && !hud.activeDialogue && (
            <div className="self-center mb-auto mt-3 rounded-lg bg-[#16100b]/90 border border-[#f5b727]/50 px-4 py-1.5 font-hindi text-base font-bold text-[#fde047] shadow-lg">
              {hud.activeReaction}
            </div>
          )}

          {/* Bottom contextual prompts (hidden when dialogue or mobile joystick is active) */}
          <div className="flex flex-col items-center gap-2 mb-1">
            {hud.combo > 1 && (
              <div className="font-display text-lg font-bold text-[#fb923c] tracking-wider" style={{ textShadow: '0 2px 10px rgba(0,0,0,0.85)' }}>
                COMBO ×{hud.combo}
              </div>
            )}

            {hud.nearVehicle && !hud.inVehicle && !hud.activeDialogue && (
              <button
                type="button"
                onClick={onVehicleToggle}
                className="pointer-events-auto flex items-center gap-2 rounded-lg bg-[#f5b727] px-4 py-2 text-sm font-bold text-[#181109] shadow-lg cursor-pointer"
              >
                <Car className="h-4 w-4" />
                Enter {hud.nearVehicleLabel} (E)
              </button>
            )}

            {hud.inVehicle && !hud.activeDialogue && (
              <div className="flex items-center gap-3 rounded-lg bg-[#16100b]/88 border border-[#f5b727]/35 px-4 py-1.5 text-sm font-bold tabular-nums text-[#fff8ee]">
                <span className="text-[#f5b727]">{hud.speedKmh} km/h</span>
                <span className="text-white/25">·</span>
                <span className="text-xs font-medium text-[#e7d4b3]">H · Horn · E · Exit</span>
              </div>
            )}

            {!showTouchHint && !hud.inVehicle && !hud.nearVehicle && !hud.activeDialogue && (
              <div className="hidden md:flex items-center gap-3 text-xs text-[#fff8ee]/80 bg-[#16100b]/70 px-3.5 py-1 rounded-md">
                <span>WASD Move</span>
                <span>·</span>
                <span>F Punch</span>
                <span>·</span>
                <span>Space Jump</span>
                <span>·</span>
                <span>Q Dance</span>
                <span>·</span>
                <span>E Drive</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Pause Overlay */}
      {hud.screen === 'paused' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/72 p-4">
          <div className="w-full max-w-sm rounded-xl bg-[#18110c] border border-[#f5b727]/45 p-6 text-center shadow-2xl">
            <p className="font-hindi text-sm text-[#f5b727]">थोड़ा आराम, फिर धमाल!</p>
            <h2 className="font-display text-4xl font-bold tracking-wider text-[#fff8ee] mt-1">
              PAUSED
            </h2>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onResume}
                className="w-full rounded-lg bg-[#f5b727] py-3 font-display text-lg font-bold tracking-wider text-[#181109] hover:bg-[#fbbf24] cursor-pointer"
              >
                RESUME
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#241911] border border-white/15 py-2.5 text-sm font-semibold text-[#fff8ee] hover:bg-[#312217] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                Restart Mission
              </button>
              <button
                type="button"
                onClick={onHome}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#241911] border border-white/15 py-2.5 text-sm font-semibold text-[#e7d4b3] hover:bg-[#312217] cursor-pointer"
              >
                <Home className="h-4 w-4" />
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mission Victory Overlay */}
      {hud.screen === 'victory' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/72 p-4">
          <div className="w-full max-w-md rounded-xl bg-[#18110c] border border-[#f5b727]/60 p-6 sm:p-8 text-center shadow-2xl">
            <p className="font-hindi text-base font-bold text-[#f5b727]">शाबाश बॉस! मिशन सुपरहिट!</p>
            <h2 className="font-display text-4xl sm:text-5xl font-bold tracking-wide text-[#fff8ee] mt-1">
              MISSION COMPLETE
            </h2>
            <p className="mt-1 text-sm text-[#e7d4b3]">
              Mission {hud.missionId} · {hud.missionTitle}
            </p>

            <div className="mt-6 grid grid-cols-3 gap-3 border-y border-white/10 py-4 tabular-nums">
              <div>
                <div className="text-xs text-[#cbb593]">Coins</div>
                <div className="font-display text-2xl font-bold text-[#f5b727]">
                  +{hud.lastMissionRewardCoins}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#cbb593]">Score</div>
                <div className="font-display text-2xl font-bold text-[#fff8ee]">
                  {hud.lastMissionRewardScore}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#cbb593]">Time Bonus</div>
                <div className="font-display text-2xl font-bold text-[#4ade80]">
                  +{hud.lastMissionTimeBonus}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              {hud.missionId < 10 ? (
                <button
                  type="button"
                  onClick={onNextMission}
                  className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#f5b727] py-3.5 font-display text-xl font-bold tracking-wider text-[#181109] hover:bg-[#fbbf24] cursor-pointer"
                >
                  NEXT MISSION
                  <ChevronRight className="h-5 w-5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onHome}
                  className="w-full rounded-lg bg-[#f5b727] py-3.5 font-display text-xl font-bold tracking-wider text-[#181109] hover:bg-[#fbbf24] cursor-pointer"
                >
                  KING OF SHERU NAGAR!
                </button>
              )}
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={onRestart}
                  className="flex-1 rounded-lg bg-[#241911] border border-white/15 py-2.5 text-sm font-semibold text-[#fff8ee] hover:bg-[#312217] cursor-pointer"
                >
                  Replay
                </button>
                <button
                  type="button"
                  onClick={onHome}
                  className="flex-1 rounded-lg bg-[#241911] border border-white/15 py-2.5 text-sm font-semibold text-[#e7d4b3] hover:bg-[#312217] cursor-pointer"
                >
                  Main Menu
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Overlay */}
      {hud.screen === 'gameover' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/76 p-4">
          <div className="w-full max-w-sm rounded-xl bg-[#18110c] border border-[#ef4444]/60 p-6 text-center shadow-2xl">
            <p className="font-hindi text-base font-bold text-[#f87171]">अरे रे! चश्मा गिर गया!</p>
            <h2 className="font-display text-4xl font-bold tracking-wide text-[#fff8ee] mt-1">
              TRY AGAIN
            </h2>
            <p className="mt-2 text-sm text-[#e7d4b3]">{hud.failReason}</p>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onRestart}
                className="w-full rounded-lg bg-[#f5b727] py-3 font-display text-lg font-bold tracking-wider text-[#181109] hover:bg-[#fbbf24] cursor-pointer"
              >
                RETRY MISSION
              </button>
              <button
                type="button"
                onClick={onHome}
                className="w-full rounded-lg bg-[#241911] border border-white/15 py-2.5 text-sm font-semibold text-[#e7d4b3] hover:bg-[#312217] cursor-pointer"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
