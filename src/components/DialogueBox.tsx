import React from 'react';
import { ChevronRight, FastForward, Volume2 } from 'lucide-react';
import { DialogueLine, SubtitleMode } from '../game/types';

interface DialogueBoxProps {
  line: DialogueLine;
  index: number;
  total: number;
  subtitleMode: SubtitleMode;
  isIntro?: boolean;
  onNext: () => void;
  onSkip: () => void;
}

const ROLE_COLORS: Record<DialogueLine['speakerRole'], string> = {
  sheru: '#f5b727',
  chintu: '#fb923c',
  babu: '#38bdf8',
  chaiwala: '#4ade80',
  goon: '#f87171',
  boss: '#ef4444',
  crowd: '#f472b6',
};

const EXPRESSION_LABELS: Record<DialogueLine['expression'], string> = {
  confident: 'Confident · दमदार',
  funny: 'Comedy · मज़ेदार',
  angry: 'Fierce · गुस्से में',
  shocked: 'Shocked · हैरान',
  laughing: 'Laughing · हँसते हुए',
  cool: 'Swag · कूल',
};

export const DialogueBox: React.FC<DialogueBoxProps> = ({
  line,
  index,
  total,
  subtitleMode,
  isIntro = false,
  onNext,
  onSkip,
}) => {
  if (subtitleMode === 'off' && !isIntro) return null;
  const accent = ROLE_COLORS[line.speakerRole] ?? '#f5b727';

  return (
    <div className="pointer-events-auto fixed inset-x-0 bottom-4 sm:bottom-6 z-40 flex justify-center px-4">
      <div className="w-full max-w-2xl rounded-xl bg-[#16100b]/95 border border-[#f5b727]/45 p-4 sm:p-5 shadow-2xl">
        <div className="flex items-center justify-between gap-3 mb-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md font-display text-sm font-bold text-[#140e08]"
              style={{ backgroundColor: accent }}
            >
              {line.speaker.slice(0, 1)}
            </span>
            <div className="flex flex-wrap items-baseline gap-x-2 min-w-0">
              <span className="font-hindi text-base font-bold text-[#fff8ee] truncate">
                {line.hindiSpeaker}
              </span>
              <span className="text-xs text-[#d6c2a2] whitespace-nowrap">
                {line.speaker}
              </span>
              <span className="text-xs text-[#a89375] hidden sm:inline whitespace-nowrap">
                · {EXPRESSION_LABELS[line.expression]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 text-xs text-[#d6c2a2]">
            <Volume2 className="h-3.5 w-3.5 text-[#f5b727]" />
            <span className="tabular-nums">
              {index + 1}/{total}
            </span>
          </div>
        </div>

        <p className="font-hindi text-lg sm:text-xl font-semibold leading-snug text-[#fff8ee]">
          {line.textHindi}
        </p>

        {subtitleMode === 'both' && (
          <p className="mt-1.5 text-sm text-[#e7d4b3]/85 leading-snug">
            {line.textHinglish}
          </p>
        )}

        <div className="mt-3.5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onSkip}
            className="flex items-center gap-1.5 rounded-md border border-[#fff8ee]/20 px-3 py-1.5 text-xs font-medium text-[#e5cfa9] hover:bg-white/10 cursor-pointer whitespace-nowrap"
          >
            <FastForward className="h-3.5 w-3.5" />
            Skip
          </button>
          <button
            type="button"
            onClick={onNext}
            className="flex items-center gap-1 rounded-md bg-[#f5b727] px-4 py-1.5 text-xs font-bold text-[#1a120a] hover:bg-[#fbbf24] cursor-pointer whitespace-nowrap"
          >
            {index + 1 < total ? 'Next' : isIntro ? 'Start Game' : 'Got It'}
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
