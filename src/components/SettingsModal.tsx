import React, { useState } from 'react';
import { X, Plus, Trash2, Volume2 } from 'lucide-react';
import { GameSettings, GraphicsQuality, SubtitleMode, TouchMode } from '../game/types';

interface SettingsModalProps {
  settings: GameSettings;
  customDialogues: string[];
  onSave: (settings: GameSettings, customDialogues: string[]) => void;
  onTestVoice: (line: string) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  customDialogues,
  onSave,
  onTestVoice,
  onClose,
}) => {
  const [draft, setDraft] = useState<GameSettings>({ ...settings });
  const [lines, setLines] = useState<string[]>([...customDialogues]);
  const [newLine, setNewLine] = useState('');

  const addLine = () => {
    const trimmed = newLine.trim();
    if (!trimmed) return;
    const next = [...lines, trimmed];
    setLines(next);
    setNewLine('');
    onSave(draft, next);
  };

  const removeLine = (idx: number) => {
    const next = lines.filter((_, i) => i !== idx);
    setLines(next);
    onSave(draft, next);
  };

  const updateDraft = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    const next = { ...draft, [key]: value };
    setDraft(next);
    onSave(next, lines);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/72 p-4">
      <div className="flex max-h-[88vh] w-full max-w-xl flex-col rounded-xl bg-[#18110c] border border-[#f5b727]/45 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <p className="font-hindi text-xs font-semibold text-[#f5b727]">आवाज़, कंट्रोल और अपने डायलॉग</p>
            <h2 className="font-display text-3xl font-bold tracking-wide text-[#fff8ee]">
              SETTINGS
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 text-[#e7d4b3] hover:bg-white/10 cursor-pointer"
            aria-label="Close Settings"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-col gap-5 overflow-y-auto p-6">
          {/* Audio Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <div className="flex justify-between text-xs font-semibold text-[#e7d4b3]">
                <span>Music Volume</span>
                <span className="tabular-nums text-[#f5b727]">{Math.round(draft.musicVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={draft.musicVolume}
                onChange={(e) => updateDraft('musicVolume', parseFloat(e.target.value))}
                className="accent-[#f5b727]"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <div className="flex justify-between text-xs font-semibold text-[#e7d4b3]">
                <span>Sound Effects</span>
                <span className="tabular-nums text-[#f5b727]">{Math.round(draft.sfxVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={draft.sfxVolume}
                onChange={(e) => updateDraft('sfxVolume', parseFloat(e.target.value))}
                className="accent-[#f5b727]"
              />
            </label>
          </div>

          {/* Hindi Voice Acting Toggle */}
          <div className="flex items-center justify-between border-t border-white/10 pt-4">
            <div>
              <div className="text-sm font-semibold text-[#fff8ee]">Hindi Voice Acting</div>
              <div className="text-xs text-[#cbb593]">Play dialogues aloud with character voice</div>
            </div>
            <button
              type="button"
              onClick={() => updateDraft('voiceEnabled', !draft.voiceEnabled)}
              className={`rounded-md px-4 py-1.5 text-xs font-bold cursor-pointer ${
                draft.voiceEnabled
                  ? 'bg-[#f5b727] text-[#181109]'
                  : 'bg-[#2a1f16] border border-white/20 text-[#d6c2a2]'
              }`}
            >
              {draft.voiceEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Subtitles */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold text-[#e7d4b3]">Subtitles</span>
            <div className="flex gap-2">
              {(
                [
                  ['both', 'Hindi + Hinglish'],
                  ['hindi', 'Hindi Only'],
                  ['off', 'Off'],
                ] as Array<[SubtitleMode, string]>
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => updateDraft('subtitleMode', mode)}
                  className={`flex-1 rounded-md border py-2 text-xs font-semibold cursor-pointer ${
                    draft.subtitleMode === mode
                      ? 'bg-[#f5b727]/20 border-[#f5b727] text-[#fff8ee]'
                      : 'bg-[#231912] border-white/10 text-[#d6c2a2]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Touch Controls & Graphics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-[#e7d4b3]">Mobile Touch Controls</span>
              <div className="flex gap-1.5">
                {(['auto', 'on', 'off'] as TouchMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => updateDraft('touchMode', m)}
                    className={`flex-1 rounded-md border py-1.5 text-xs font-semibold uppercase cursor-pointer ${
                      draft.touchMode === m
                        ? 'bg-[#f5b727]/20 border-[#f5b727] text-[#fff8ee]'
                        : 'bg-[#231912] border-white/10 text-[#d6c2a2]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-[#e7d4b3]">Graphics Quality</span>
              <div className="flex gap-1.5">
                {(['high', 'balanced'] as GraphicsQuality[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => updateDraft('graphics', q)}
                    className={`flex-1 rounded-md border py-1.5 text-xs font-semibold capitalize cursor-pointer ${
                      draft.graphics === q
                        ? 'bg-[#f5b727]/20 border-[#f5b727] text-[#fff8ee]'
                        : 'bg-[#231912] border-white/10 text-[#d6c2a2]'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Custom User Sheru Bhai Dialogues */}
          <div className="border-t border-white/10 pt-4">
            <h3 className="text-sm font-semibold text-[#fff8ee]">Your Own Sheru Bhai Dialogues</h3>
            <p className="text-xs text-[#cbb593] mt-0.5 mb-2.5">
              Add your original Hindi lines below. They play in-game with voice acting & reactions.
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={newLine}
                onChange={(e) => setNewLine(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') addLine();
                }}
                placeholder="यहाँ अपना शेरू भाई डायलॉग लिखें..."
                className="flex-1 rounded-md bg-[#231912] border border-white/20 px-3 py-2 font-hindi text-sm text-[#fff8ee] placeholder:text-[#a89375] focus:border-[#f5b727] focus:outline-none"
              />
              <button
                type="button"
                onClick={addLine}
                className="flex items-center gap-1 rounded-md bg-[#f5b727] px-3.5 py-2 text-xs font-bold text-[#181109] hover:bg-[#fbbf24] cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Add
              </button>
            </div>

            {lines.length > 0 && (
              <div className="mt-3 flex flex-col gap-1.5 max-h-36 overflow-y-auto">
                {lines.map((line, idx) => (
                  <div
                    key={`${idx}-${line.slice(0, 8)}`}
                    className="flex items-center justify-between gap-2 rounded-md bg-[#231912] px-3 py-2 text-sm font-hindi text-[#fff8ee]"
                  >
                    <span className="truncate">{line}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onTestVoice(line)}
                        className="p-1 text-[#f5b727] hover:bg-white/10 rounded cursor-pointer"
                        aria-label="Play dialogue"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeLine(idx)}
                        className="p-1 text-[#f87171] hover:bg-white/10 rounded cursor-pointer"
                        aria-label="Delete dialogue"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-lg bg-[#f5b727] py-3 font-display text-lg font-bold tracking-wider text-[#181109] hover:bg-[#fbbf24] cursor-pointer"
          >
            SAVE & CLOSE
          </button>
        </div>
      </div>
    </div>
  );
};
