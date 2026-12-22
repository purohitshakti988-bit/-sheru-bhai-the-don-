export type ScreenMode =
  | 'menu'
  | 'intro'
  | 'playing'
  | 'paused'
  | 'missions'
  | 'character'
  | 'settings'
  | 'victory'
  | 'gameover'
  | 'exited';

export type CharacterId = 'sheru' | 'chintu' | 'babu';

export type OutfitId = 'black_don' | 'royal_bandhgala' | 'golden_disco' | 'street_leather';

export type SunglassesId = 'aviator' | 'classic_black' | 'gold_trim';

export type Expression =
  | 'confident'
  | 'funny'
  | 'angry'
  | 'shocked'
  | 'laughing'
  | 'cool';

export type CharAnim =
  | 'idle'
  | 'walk'
  | 'run'
  | 'punch'
  | 'dance'
  | 'jump'
  | 'hurt'
  | 'talk'
  | 'victory'
  | 'drive';

export type VehicleType = 'suv' | 'auto' | 'bike';

export interface CharacterPreset {
  id: CharacterId;
  name: string;
  hindiName: string;
  tagline: string;
  speedMult: number;
  punchMult: number;
  maxHealth: number;
  voicePitch: number;
  voiceRate: number;
  skinColor: string;
  hairColor: string;
  mustacheStyle: 'don' | 'stubble' | 'handlebar';
  defaultOutfit: OutfitId;
  defaultGlasses: SunglassesId;
}

export interface OutfitPreset {
  id: OutfitId;
  name: string;
  hindiName: string;
  jacketColor: string;
  shirtColor: string;
  pantsColor: string;
  shoeColor: string;
  cost: number;
}

export interface SunglassesPreset {
  id: SunglassesId;
  name: string;
  frameColor: string;
  lensColor: string;
}

export interface DialogueLine {
  speaker: string;
  hindiSpeaker: string;
  speakerRole: 'sheru' | 'chintu' | 'babu' | 'chaiwala' | 'goon' | 'boss' | 'crowd';
  textHindi: string;
  textHinglish: string;
  expression: Expression;
  anim: CharAnim;
  durationMs?: number;
}

export type MissionObjectiveType =
  | 'coins'
  | 'checkpoints'
  | 'defeat'
  | 'drive_checkpoints'
  | 'dance_spots'
  | 'crates_and_defeat'
  | 'boss';

export interface Vec2 {
  x: number;
  z: number;
}

export interface MissionDef {
  id: number;
  title: string;
  hindiTitle: string;
  description: string;
  objectiveLabel: string;
  type: MissionObjectiveType;
  targetCount: number;
  rewardCoins: number;
  rewardScore: number;
  timeLimitSec?: number;
  requiredVehicle?: VehicleType;
  spawnPos: Vec2;
  spawnYaw: number;
  targetPoints: Vec2[];
  enemyCount: number;
  crateCount?: number;
  coinPositions: Vec2[];
  introDialogues: DialogueLine[];
  midDialogue: DialogueLine;
  outroDialogues: DialogueLine[];
}

export type SubtitleMode = 'both' | 'hindi' | 'off';
export type TouchMode = 'auto' | 'on' | 'off';
export type GraphicsQuality = 'high' | 'balanced';

export interface GameSettings {
  musicVolume: number;
  sfxVolume: number;
  voiceEnabled: boolean;
  subtitleMode: SubtitleMode;
  touchMode: TouchMode;
  graphics: GraphicsQuality;
}

export interface CharacterCustomization {
  characterId: CharacterId;
  outfitId: OutfitId;
  sunglassesId: SunglassesId;
  accentColor: string;
}

export interface SaveData {
  coins: number;
  highScore: number;
  unlockedMission: number;
  completedMissions: number[];
  unlockedOutfits: OutfitId[];
  customization: CharacterCustomization;
  settings: GameSettings;
  customDialogues: string[];
  introSeen: boolean;
}

export interface MinimapEntity {
  x: number;
  z: number;
  kind: 'coin' | 'target' | 'enemy' | 'vehicle' | 'chai' | 'crate';
}

export interface HudSnapshot {
  screen: ScreenMode;
  health: number;
  maxHealth: number;
  coins: number;
  sessionCoins: number;
  score: number;
  combo: number;
  missionId: number;
  missionTitle: string;
  missionHindiTitle: string;
  objectiveLabel: string;
  progress: number;
  target: number;
  timeLeft: number | null;
  inVehicle: boolean;
  vehicleType: VehicleType | null;
  speedKmh: number;
  nearVehicle: VehicleType | null;
  nearVehicleLabel: string;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  activeDialogue: DialogueLine | null;
  dialogueIndex: number;
  dialogueTotal: number;
  activeReaction: string | null;
  minimapEntities: MinimapEntity[];
  isDancing: boolean;
  muted: boolean;
  lastMissionRewardCoins: number;
  lastMissionRewardScore: number;
  lastMissionTimeBonus: number;
  failReason: string;
}
