import React from 'react';
import { X, Coins, Lock, Music, Flame, MessageSquare } from 'lucide-react';
import { ACCENT_SWATCHES, CHARACTERS, OUTFITS, SUNGLASSES } from '../game/content';
import { CharAnim, CharacterCustomization, OutfitId } from '../game/types';

interface CharacterModalProps {
  coins: number;
  customization: CharacterCustomization;
  unlockedOutfits: OutfitId[];
  onChangeCustomization: (next: CharacterCustomization) => void;
  onUnlockOutfit: (outfitId: OutfitId, cost: number) => void;
  onPreviewAnim: (anim: CharAnim) => void;
  onClose: () => void;
}

export const CharacterModal: React.FC<CharacterModalProps> = ({
  coins,
  customization,
  unlockedOutfits,
  onChangeCustomization,
  onUnlockOutfit,
  onPreviewAnim,
  onClose,
}) => {
  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-end p-4 sm:p-6">
      {/* Side panel anchored to right so live 3D Sheru Bhai stands clearly on left/center */}
      <div className="pointer-events-auto flex max-h-[90vh] w-full max-w-md flex-col rounded-xl bg-[#18110c]/95 border border-[#f5b727]/45 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div>
            <p className="font-hindi text-xs font-semibold text-[#f5b727]">हीरो और स्टाइल चुनें</p>
            <h2 className="font-display text-2xl font-bold tracking-wide text-[#fff8ee]">
              CHARACTER
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 text-sm font-bold tabular-nums text-[#f5b727]">
              <Coins className="h-4 w-4" />
              {coins}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 text-[#e7d4b3] hover:bg-white/10 cursor-pointer"
              aria-label="Close Character"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-5 overflow-y-auto p-5">
          {/* Preview Animations */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onPreviewAnim('talk')}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-md bg-[#261b13] border border-[#f5b727]/40 py-2 text-xs font-semibold text-[#fff8ee] hover:bg-[#35261a] cursor-pointer"
            >
              <MessageSquare className="h-3.5 w-3.5 text-[#f5b727]" />
              Dialogue
            </button>
            <button
              type="button"
              onClick={() => onPreviewAnim('dance')}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-md bg-[#261b13] border border-[#ec4899]/45 py-2 text-xs font-semibold text-[#fff8ee] hover:bg-[#35261a] cursor-pointer"
            >
              <Music className="h-3.5 w-3.5 text-[#f472b6]" />
              Dance
            </button>
            <button
              type="button"
              onClick={() => onPreviewAnim('punch')}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-md bg-[#261b13] border border-[#ef4444]/45 py-2 text-xs font-semibold text-[#fff8ee] hover:bg-[#35261a] cursor-pointer"
            >
              <Flame className="h-3.5 w-3.5 text-[#f87171]" />
              Punch
            </button>
          </div>

          {/* Character Roster */}
          <section>
            <h3 className="text-xs font-semibold text-[#d6c2a2] mb-2">Hero</h3>
            <div className="flex flex-col gap-2">
              {CHARACTERS.map((c) => {
                const active = customization.characterId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() =>
                      onChangeCustomization({
                        ...customization,
                        characterId: c.id,
                      })
                    }
                    className={`w-full rounded-lg border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#f5b727]/18 border-[#f5b727] text-[#fff8ee]'
                        : 'bg-[#231912] border-white/10 text-[#e7d4b3] hover:border-white/30'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-display text-lg font-bold">{c.name}</span>
                      <span className="font-hindi text-xs text-[#f5b727]">{c.hindiName}</span>
                    </div>
                    <p className="text-xs text-[#d6c2a2]/85 mt-0.5">{c.tagline}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Outfits */}
          <section>
            <h3 className="text-xs font-semibold text-[#d6c2a2] mb-2">Outfit</h3>
            <div className="grid grid-cols-2 gap-2">
              {OUTFITS.map((o) => {
                const unlocked = unlockedOutfits.includes(o.id);
                const active = customization.outfitId === o.id;
                const canAfford = coins >= o.cost;
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => {
                      if (unlocked) {
                        onChangeCustomization({ ...customization, outfitId: o.id });
                      } else if (canAfford) {
                        onUnlockOutfit(o.id, o.cost);
                      }
                    }}
                    className={`flex flex-col gap-1 rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#f5b727]/18 border-[#f5b727]'
                        : 'bg-[#231912] border-white/10 hover:border-white/30'
                    } ${!unlocked && !canAfford ? 'opacity-55 cursor-not-allowed' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="h-4 w-4 rounded-sm border border-white/30"
                        style={{ backgroundColor: o.jacketColor }}
                      />
                      {!unlocked && (
                        <span className="flex items-center gap-1 text-xs font-bold text-[#f5b727] tabular-nums">
                          <Lock className="h-3 w-3" />
                          {o.cost}
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-bold text-[#fff8ee] leading-tight mt-0.5">
                      {o.name}
                    </span>
                    <span className="font-hindi text-[11px] text-[#d6c2a2]">{o.hindiName}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Sunglasses */}
          <section>
            <h3 className="text-xs font-semibold text-[#d6c2a2] mb-2">Sunglasses</h3>
            <div className="flex gap-2">
              {SUNGLASSES.map((g) => {
                const active = customization.sunglassesId === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() =>
                      onChangeCustomization({ ...customization, sunglassesId: g.id })
                    }
                    className={`flex-1 rounded-lg border px-2 py-2 text-xs font-semibold cursor-pointer ${
                      active
                        ? 'bg-[#f5b727]/20 border-[#f5b727] text-[#fff8ee]'
                        : 'bg-[#231912] border-white/10 text-[#e7d4b3] hover:border-white/30'
                    }`}
                  >
                    {g.name.replace(' Shades', '')}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Accent Gold Chain Color */}
          <section>
            <h3 className="text-xs font-semibold text-[#d6c2a2] mb-2">Chain & Trim Accent</h3>
            <div className="flex items-center gap-2.5">
              {ACCENT_SWATCHES.map((sw) => {
                const active = customization.accentColor === sw.color;
                return (
                  <button
                    key={sw.color}
                    type="button"
                    onClick={() =>
                      onChangeCustomization({ ...customization, accentColor: sw.color })
                    }
                    className={`h-9 w-9 rounded-full border-2 cursor-pointer transition-transform ${
                      active ? 'border-white scale-110' : 'border-white/25'
                    }`}
                    style={{ backgroundColor: sw.color }}
                    aria-label={sw.name}
                    title={sw.name}
                  />
                );
              })}
            </div>
          </section>

          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-lg bg-[#f5b727] py-3 font-display text-lg font-bold tracking-wider text-[#181109] hover:bg-[#fbbf24] cursor-pointer"
          >
            DONE
          </button>
        </div>
      </div>
    </div>
  );
};
