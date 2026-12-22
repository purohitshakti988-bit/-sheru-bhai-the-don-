/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { SheruGameEngine } from './game/engine';
import {
  loadSaveData,
  persistSaveData,
  getCharacterPreset,
} from './game/content';
import {
  CharAnim,
  CharacterCustomization,
  GameSettings,
  HudSnapshot,
  OutfitId,
  SaveData,
} from './game/types';
import { audioEngine } from './game/audio';
import { MainMenu } from './components/MainMenu';
import { MissionsModal } from './components/MissionsModal';
import { CharacterModal } from './components/CharacterModal';
import { SettingsModal } from './components/SettingsModal';
import { DialogueBox } from './components/DialogueBox';
import { GameHUD } from './components/GameHUD';
import { TouchControls } from './components/TouchControls';
import { OfflineIndicator } from './components/PWAInstallButton';
import {
  attachNativeLifecycle,
  exitNativeApp,
  hideNativeSplash,
  initNativeFullscreen,
  isNativePlatform,
} from './mobile/nativeBridge';

const INITIAL_HUD: HudSnapshot = {
  screen: 'menu',
  health: 100,
  maxHealth: 100,
  coins: 100,
  sessionCoins: 0,
  score: 0,
  combo: 0,
  missionId: 1,
  missionTitle: 'Welcome to Sheru Nagar',
  missionHindiTitle: 'शेरू नगर में स्वागत',
  objectiveLabel: 'Welcome Coins',
  progress: 0,
  target: 8,
  timeLeft: null,
  inVehicle: false,
  vehicleType: null,
  speedKmh: 0,
  nearVehicle: null,
  nearVehicleLabel: '',
  playerX: 0,
  playerZ: 31,
  playerYaw: Math.PI,
  activeDialogue: null,
  dialogueIndex: 0,
  dialogueTotal: 0,
  activeReaction: null,
  minimapEntities: [],
  isDancing: false,
  muted: false,
  lastMissionRewardCoins: 0,
  lastMissionRewardScore: 0,
  lastMissionTimeBonus: 0,
  failReason: '',
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SheruGameEngine | null>(null);

  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const saveRef = useRef<SaveData>(save);
  saveRef.current = save;

  const [hud, setHud] = useState<HudSnapshot>({ ...INITIAL_HUD, coins: save.coins });
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    const checkTouch = () => {
      const hasTouch =
        window.matchMedia('(pointer: coarse)').matches ||
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        isNativePlatform();
      setIsTouchDevice(hasTouch);
    };
    checkTouch();
    window.addEventListener('resize', checkTouch);
    return () => window.removeEventListener('resize', checkTouch);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    void initNativeFullscreen();

    const initial = saveRef.current;
    const engine = new SheruGameEngine(
      container,
      initial.customization,
      initial.settings,
      initial.coins,
      initial.customDialogues,
      (snapshot) => {
        setHud(snapshot);
      },
      (coinsEarned, score, missionId) => {
        setSave((prev) => {
          const nextCompleted = prev.completedMissions.includes(missionId)
            ? prev.completedMissions
            : [...prev.completedMissions, missionId];
          const next: SaveData = {
            ...prev,
            coins: prev.coins + coinsEarned,
            highScore: Math.max(prev.highScore, score),
            completedMissions: nextCompleted,
            introSeen: true,
          };
          persistSaveData(next);
          return next;
        });
      }
    );
    engineRef.current = engine;

    // Hide Capacitor native splash smoothly once WebGL scene mounts
    window.setTimeout(() => {
      void hideNativeSplash();
    }, 350);

    // Wire Android hardware back button & background audio pause/resume
    const detachNative = attachNativeLifecycle({
      onBackButton: () => {
        const eng = engineRef.current;
        if (!eng) return;
        const curr = eng.getScreen();
        if (curr === 'playing') {
          eng.setScreen('paused');
        } else if (curr === 'paused') {
          eng.setScreen('playing');
        } else if (curr === 'missions' || curr === 'character' || curr === 'settings' || curr === 'exited' || curr === 'victory' || curr === 'gameover' || curr === 'intro') {
          eng.setScreen('menu');
        } else if (curr === 'menu') {
          exitNativeApp();
        }
      },
      onAppStateChange: (isActive) => {
        if (!isActive) {
          audioEngine.setMuted(true);
          engineRef.current?.setBackgroundPaused(true);
        } else {
          audioEngine.setMuted(false);
        }
      },
    });

    return () => {
      detachNative();
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const showTouchControls =
    hud.screen === 'playing' &&
    !hud.activeDialogue &&
    (save.settings.touchMode === 'on' ||
      (save.settings.touchMode === 'auto' && isTouchDevice));

  const handlePlay = () => {
    audioEngine.unlock();
    audioEngine.playClick();
    const nextMission =
      save.completedMissions.length < 10
        ? Math.min(10, Math.max(1, save.completedMissions.length + 1))
        : 1;
    if (!save.introSeen) {
      setSave((prev) => {
        const next = { ...prev, introSeen: true };
        persistSaveData(next);
        return next;
      });
      engineRef.current?.startIntroThenMission(1);
    } else {
      engineRef.current?.startMission(nextMission);
    }
  };

  const handleSelectMission = (missionId: number) => {
    audioEngine.unlock();
    audioEngine.playClick();
    if (missionId === 1 && !save.introSeen) {
      setSave((prev) => {
        const next = { ...prev, introSeen: true };
        persistSaveData(next);
        return next;
      });
      engineRef.current?.startIntroThenMission(1);
    } else {
      engineRef.current?.startMission(missionId);
    }
  };

  const handleChangeCustomization = (cust: CharacterCustomization) => {
    audioEngine.unlock();
    audioEngine.playClick();
    setSave((prev) => {
      const next = { ...prev, customization: cust };
      persistSaveData(next);
      return next;
    });
    engineRef.current?.applyCustomization(cust);
  };

  const handleUnlockOutfit = (outfitId: OutfitId, cost: number) => {
    audioEngine.unlock();
    if (save.coins < cost) return;
    audioEngine.playCoin();
    const nextCoins = save.coins - cost;
    const nextCust = { ...save.customization, outfitId };
    setSave((prev) => {
      const next: SaveData = {
        ...prev,
        coins: nextCoins,
        unlockedOutfits: Array.from(new Set([...prev.unlockedOutfits, outfitId])),
        customization: nextCust,
      };
      persistSaveData(next);
      return next;
    });
    engineRef.current?.syncCoins(nextCoins);
    engineRef.current?.applyCustomization(nextCust);
  };

  const handleSaveSettings = (settings: GameSettings, customDialogues: string[]) => {
    setSave((prev) => {
      const next = { ...prev, settings, customDialogues };
      persistSaveData(next);
      return next;
    });
    engineRef.current?.applySettings(settings, customDialogues);
  };

  const handleTestVoice = (text: string) => {
    audioEngine.unlock();
    const preset = getCharacterPreset(save.customization.characterId);
    audioEngine.speakDialogue(
      {
        speaker: preset.name,
        hindiSpeaker: preset.hindiName,
        speakerRole: preset.id,
        textHindi: text,
        textHinglish: text,
        expression: 'cool',
        anim: 'talk',
      },
      preset.voicePitch,
      preset.voiceRate
    );
  };

  const handleExit = () => {
    audioEngine.unlock();
    audioEngine.playClick();
    if (isNativePlatform()) {
      exitNativeApp();
    } else {
      engineRef.current?.setScreen('exited');
    }
  };

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#120d0a]">
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={mountRef} className="fixed inset-0 h-full w-full" />

      {/* Main Menu */}
      {hud.screen === 'menu' && (
        <MainMenu
          coins={save.coins}
          highScore={save.highScore}
          completedCount={save.completedMissions.length}
          onPlay={handlePlay}
          onMissions={() => {
            audioEngine.unlock();
            audioEngine.playClick();
            engineRef.current?.setScreen('missions');
          }}
          onCharacter={() => {
            audioEngine.unlock();
            audioEngine.playClick();
            engineRef.current?.setScreen('character');
          }}
          onSettings={() => {
            audioEngine.unlock();
            audioEngine.playClick();
            engineRef.current?.setScreen('settings');
          }}
          onExit={handleExit}
        />
      )}

      {/* Missions Modal */}
      {hud.screen === 'missions' && (
        <MissionsModal
          completedMissions={save.completedMissions}
          onSelectMission={handleSelectMission}
          onClose={() => engineRef.current?.setScreen('menu')}
        />
      )}

      {/* Character Selection & Customization */}
      {hud.screen === 'character' && (
        <CharacterModal
          coins={save.coins}
          customization={save.customization}
          unlockedOutfits={save.unlockedOutfits}
          onChangeCustomization={handleChangeCustomization}
          onUnlockOutfit={handleUnlockOutfit}
          onPreviewAnim={(anim: CharAnim) => engineRef.current?.triggerPreviewAnim(anim)}
          onClose={() => engineRef.current?.setScreen('menu')}
        />
      )}

      {/* Settings & Custom Dialogue Manager */}
      {hud.screen === 'settings' && (
        <SettingsModal
          settings={save.settings}
          customDialogues={save.customDialogues}
          onSave={handleSaveSettings}
          onTestVoice={handleTestVoice}
          onClose={() => engineRef.current?.setScreen('menu')}
        />
      )}

      {/* Exit Farewell Screen (web) */}
      {hud.screen === 'exited' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 p-4">
          <div className="w-full max-w-sm rounded-xl bg-[#18110c] border border-[#f5b727]/50 p-7 text-center shadow-2xl">
            <p className="font-hindi text-lg font-bold text-[#f5b727]">फिर मिलेंगे बॉस!</p>
            <h2 className="font-display text-4xl font-bold text-[#fff8ee] mt-1">
              SEE YOU SOON
            </h2>
            <p className="mt-2 text-sm text-[#e7d4b3]">
              Sheru Nagar is waiting for your next grand entry.
            </p>
            <button
              type="button"
              onClick={() => engineRef.current?.setScreen('menu')}
              className="mt-6 w-full rounded-lg bg-[#f5b727] py-3 font-display text-lg font-bold tracking-wider text-[#181109] hover:bg-[#fbbf24] cursor-pointer"
            >
              BACK TO MENU
            </button>
          </div>
        </div>
      )}

      {/* Active Gameplay HUD / Pause / Victory / Retry */}
      <GameHUD
        hud={hud}
        showTouchHint={showTouchControls}
        onPause={() => engineRef.current?.setScreen('paused')}
        onResume={() => engineRef.current?.setScreen('playing')}
        onToggleMute={() => engineRef.current?.toggleMute()}
        onRestart={() => engineRef.current?.startMission(hud.missionId)}
        onNextMission={() => engineRef.current?.startMission(Math.min(10, hud.missionId + 1))}
        onHome={() => engineRef.current?.setScreen('menu')}
        onVehicleToggle={() => engineRef.current?.actionVehicleToggle()}
      />

      {/* Cinematic Intro / Mission Dialogue Subtitles */}
      {(hud.screen === 'intro' || hud.screen === 'playing') && hud.activeDialogue && (
        <DialogueBox
          line={hud.activeDialogue}
          index={hud.dialogueIndex}
          total={hud.dialogueTotal}
          subtitleMode={save.settings.subtitleMode}
          isIntro={hud.screen === 'intro'}
          onNext={() => engineRef.current?.nextDialogue()}
          onSkip={() => engineRef.current?.skipDialogue()}
        />
      )}

      {/* Android Mobile Touch Controls */}
      {showTouchControls && (
        <TouchControls
          inVehicle={hud.inVehicle}
          canEnterVehicle={!!hud.nearVehicle}
          onJoystick={(x, y) => engineRef.current?.setJoystick(x, y)}
          onPunch={() => engineRef.current?.actionPunch()}
          onJump={() => engineRef.current?.actionJump()}
          onDance={() => engineRef.current?.actionDance()}
          onVehicleToggle={() => engineRef.current?.actionVehicleToggle()}
          onHorn={() => engineRef.current?.actionHorn()}
        />
      )}

      {/* Subtle Offline Status */}
      <OfflineIndicator />
    </main>
  );
}
