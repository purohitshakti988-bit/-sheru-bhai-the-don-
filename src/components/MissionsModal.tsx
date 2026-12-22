import React from 'react';
import { X, Play, CheckCircle2, Coins, Clock } from 'lucide-react';
import { MISSIONS } from '../game/content';

interface MissionsModalProps {
  completedMissions: number[];
  onSelectMission: (missionId: number) => void;
  onClose: () => void;
}

export const MissionsModal: React.FC<MissionsModalProps> = ({
  completedMissions,
  onSelectMission,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/72 p-4">
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col rounded-xl bg-[#18110c] border border-[#f5b727]/45 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <p className="font-hindi text-xs font-semibold text-[#f5b727]">10 मज़ेदार और धमाकेदार मिशन</p>
            <h2 className="font-display text-3xl font-bold tracking-wide text-[#fff8ee]">
              MISSIONS
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 text-[#e7d4b3] hover:bg-white/10 cursor-pointer"
            aria-label="Close Missions"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 overflow-y-auto p-5">
          {MISSIONS.map((m) => {
            const done = completedMissions.includes(m.id);
            return (
              <div
                key={m.id}
                className="flex flex-col justify-between gap-3 rounded-lg bg-[#231912] border border-white/10 p-4 hover:border-[#f5b727]/60 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#cbb593]">
                    <span>
                      Mission {m.id} · {m.hindiTitle}
                    </span>
                    {done && (
                      <span className="flex items-center gap-1 text-[#4ade80] font-semibold">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Done
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#fff8ee] mt-1">
                    {m.title}
                  </h3>
                  <p className="text-sm text-[#e0ccb0]/85 mt-1 leading-snug">
                    {m.description}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/10">
                  <div className="flex items-center gap-3 text-xs tabular-nums text-[#f5b727]">
                    <span className="flex items-center gap-1">
                      <Coins className="h-3.5 w-3.5" />
                      +{m.rewardCoins}
                    </span>
                    {m.timeLimitSec && (
                      <span className="flex items-center gap-1 text-[#d6c2a2]">
                        <Clock className="h-3.5 w-3.5" />
                        {m.timeLimitSec}s
                      </span>
                    )}
                    {m.requiredVehicle && (
                      <span className="text-[#93c5fd] capitalize">
                        {m.requiredVehicle}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectMission(m.id)}
                    className="flex items-center gap-1.5 rounded-md bg-[#f5b727] px-3.5 py-1.5 text-xs font-bold text-[#181109] hover:bg-[#fbbf24] cursor-pointer whitespace-nowrap"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    {done ? 'Replay' : 'Play'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
