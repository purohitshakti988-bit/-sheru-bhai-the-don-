import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CharAnim,
  CharacterCustomization,
  DialogueLine,
  Expression,
  GameSettings,
  HudSnapshot,
  MinimapEntity,
  MissionDef,
  ScreenMode,
  VehicleType,
} from './types';
import {
  FUNNY_REACTIONS,
  INTRO_CUTSCENE,
  MISSIONS,
  getCharacterPreset,
} from './content';
import { createCityTextures, CityTextures } from './textures';
import { buildIndianCity, CityAABB, CityBuildResult } from './city';
import {
  animateCharacterRig,
  CharacterRig,
  createCharacterRig,
  createVehicleRig,
  VehicleRig,
} from './models';
import { audioEngine } from './audio';
import { triggerHaptic } from '../mobile/nativeBridge';

// Reusable scratch vectors (zero GC in render loop)
const _vec3 = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();
const _lookCurr = new THREE.Vector3();

interface CoinEntity {
  mesh: THREE.Group;
  x: number;
  z: number;
  collected: boolean;
  phase: number;
}

interface ChaiEntity {
  mesh: THREE.Group;
  x: number;
  z: number;
  collected: boolean;
}

interface CrateEntity {
  mesh: THREE.Mesh;
  x: number;
  z: number;
  broken: boolean;
}

interface TargetBeacon {
  mesh: THREE.Group;
  x: number;
  z: number;
  done: boolean;
}

interface EnemyEntity {
  rig: CharacterRig;
  x: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  hp: number;
  maxHp: number;
  isBoss: boolean;
  knocked: boolean;
  knockTimer: number;
  hitFlash: number;
  attackCooldown: number;
  homeX: number;
  homeZ: number;
}

interface VehicleState {
  rig: VehicleRig;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  steerVisual: number;
  tilt: number;
}

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface InputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  joyX: number;
  joyY: number;
  sprint: boolean;
}

export class SheruGameEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onMissionSaved: (coinsEarned: number, score: number, missionId: number) => void;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private textures: CityTextures;
  private city: CityBuildResult;

  private playerRig: CharacterRig;
  private customization: CharacterCustomization;
  private settings: GameSettings;
  private customDialogues: string[] = [];

  private vehicles: VehicleState[] = [];
  private activeVehicle: VehicleState | null = null;
  private nearVehicle: VehicleState | null = null;

  private missionGroup: THREE.Group;
  private coins: CoinEntity[] = [];
  private chaiPickups: ChaiEntity[] = [];
  private crates: CrateEntity[] = [];
  private beacons: TargetBeacon[] = [];
  private enemies: EnemyEntity[] = [];
  private ambientNpcs: Array<{ rig: CharacterRig; baseX: number; baseZ: number; phase: number; cheering: number }> = [];
  private particles: Particle[] = [];

  private screen: ScreenMode = 'menu';
  private activeMission: MissionDef = MISSIONS[0];
  private missionProgress = 0;
  private timeLeft: number | null = null;
  private midDialogueShown = false;

  private playerX = 0;
  private playerY = 0;
  private playerZ = 31;
  private playerVy = 0;
  private playerYaw = Math.PI;
  private playerSpeed = 0;
  private playerHp = 100;
  private playerMaxHp = 100;
  private playerAnim: CharAnim = 'idle';
  private playerExpr: Expression = 'cool';
  private punchTimer = 0;
  private danceTimer = 0;
  private hurtTimer = 0;
  private previewAnim: CharAnim = 'idle';
  private previewAnimTimer = 0;

  private totalCoins = 100;
  private sessionCoins = 0;
  private score = 0;
  private combo = 0;
  private comboTimer = 0;
  private idleDialogueTimer = 0;
  private reactionText: string | null = null;
  private reactionTimer = 0;

  private lastRewardCoins = 0;
  private lastRewardScore = 0;
  private lastTimeBonus = 0;
  private failReason = '';

  // Dialogue queue
  private dialogueQueue: DialogueLine[] = [];
  private dialogueIdx = 0;
  private dialogueTimer = 0;
  private afterDialogueAction: (() => void) | null = null;

  private input: InputState = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    joyX: 0,
    joyY: 0,
    sprint: false,
  };

  private frameId = 0;
  private disposed = false;
  private elapsed = 0;
  private lastTime = 0;
  private hudEmitAccum = 0;
  private resizeObserver: ResizeObserver | null = null;

  // Shared particle geometry/material pool
  private sparkGeo = new THREE.OctahedronGeometry(0.16, 0);
  private coinGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.12, 16);
  private coinMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    emissive: '#b45309',
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.92,
  });

  constructor(
    container: HTMLElement,
    customization: CharacterCustomization,
    settings: GameSettings,
    initialCoins: number,
    customDialogues: string[],
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onMissionSaved: (coinsEarned: number, score: number, missionId: number) => void
  ) {
    this.container = container;
    this.customization = { ...customization };
    this.settings = { ...settings };
    this.totalCoins = initialCoins;
    this.customDialogues = [...customDialogues];
    this.onHudUpdate = onHudUpdate;
    this.onMissionSaved = onMissionSaved;

    // Detect software WebGL via renderer string
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && settings.graphics === 'high',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    const targetDpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, settings.graphics === 'high' ? 1.75 : 1.25);
    this.renderer.setPixelRatio(targetDpr);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(this.renderer.domElement);

    // Handle WebGL context loss gracefully
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    this.scene = new THREE.Scene();
    const skyColor = new THREE.Color('#f2c896');
    this.scene.background = skyColor;
    this.scene.fog = new THREE.Fog('#f2c896', 58, 175);

    // Studio RoomEnvironment reflection map on every device
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Camera
    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(58, aspect, 0.25, 290);
    this.camera.position.set(0, 5.5, 42);
    _lookCurr.set(0, 1.8, 30);

    // Balanced Golden-Hour Indian City Lighting Rig
    const hemi = new THREE.HemisphereLight('#b6dcff', '#c98a52', 0.95);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fff0cc', 2.25);
    sun.position.set(42, 68, 34);
    sun.castShadow = !this.isSoftwareGl;
    if (!this.isSoftwareGl) {
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.near = 10;
      sun.shadow.camera.far = 165;
      const d = 62;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.bias = -0.0005;
      sun.shadow.normalBias = 0.025;
    }
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight('#93c5fd', 0.65);
    rim.position.set(-40, 24, -45);
    this.scene.add(rim);

    // Procedural Textures & City
    this.textures = createCityTextures(this.renderer);
    this.city = buildIndianCity(this.textures);
    this.scene.add(this.city.group);

    this.missionGroup = new THREE.Group();
    this.scene.add(this.missionGroup);

    // Player rig
    this.playerRig = createCharacterRig(this.customization, this.textures.shadow);
    this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
    this.playerRig.root.rotation.y = this.playerYaw;
    this.scene.add(this.playerRig.root);

    // Spawn city vehicles (SUV, Auto-Rickshaw, Sports Bike)
    this.spawnVehicles();

    // Friendly bustling ambient citizens cheering/hanging near plaza & chai stall
    this.spawnAmbientNpcs();

    // Spawn decorative coins for the live menu backdrop
    this.spawnChaiPickups();

    // Pre-warm shaders on real GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Input listeners
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    audioEngine.setSettings(settings.musicVolume, settings.sfxVolume, settings.voiceEnabled);

    this.lastTime = performance.now();
    this.emitHud();
    this.tick();
  }

  private spawnVehicles(): void {
    const configs: Array<{ type: VehicleType; x: number; z: number; yaw: number }> = [
      { type: 'suv', x: -5.4, z: 31, yaw: Math.PI * 0.85 },
      { type: 'auto', x: 5.8, z: 29, yaw: Math.PI * 1.12 },
      { type: 'bike', x: 10.5, z: 40, yaw: Math.PI * 0.5 },
      { type: 'auto', x: -38, z: -6, yaw: 0 },
      { type: 'suv', x: 38, z: 18, yaw: Math.PI },
    ];
    configs.forEach((c) => {
      const rig = createVehicleRig(c.type, this.textures.shadow);
      rig.root.position.set(c.x, 0, c.z);
      rig.root.rotation.y = c.yaw;
      this.scene.add(rig.root);
      this.vehicles.push({
        rig,
        x: c.x,
        z: c.z,
        yaw: c.yaw,
        speed: 0,
        steerVisual: 0,
        tilt: 0,
      });
    });
  }

  private spawnAmbientNpcs(): void {
    const colors = ['#0284c7', '#16a34a', '#d97706', '#9333ea', '#e11d48'];
    const spots: Array<[number, number]> = [
      [11, 14.5], // Chai stall attendant
      [-9, 10],
      [9.5, -4],
      [-10.5, -4],
      [12, 26],
    ];
    spots.forEach(([x, z], i) => {
      const rig = createCharacterRig(this.customization, this.textures.shadow, true, false, colors[i % colors.length]);
      rig.sunglasses.visible = false;
      rig.chain.visible = false;
      rig.root.position.set(x, 0, z);
      rig.root.rotation.y = Math.atan2(-x, -z);
      this.scene.add(rig.root);
      this.ambientNpcs.push({ rig, baseX: x, baseZ: z, phase: i * 1.3, cheering: 0 });
    });
  }

  private spawnChaiPickups(): void {
    this.chaiPickups.forEach((c) => this.scene.remove(c.mesh));
    this.chaiPickups = [];
    const spots: Array<[number, number]> = [
      [13.5, 11.8],
      [-16, -2],
      [0, -28],
      [34, 24],
    ];
    const cupMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.5 });
    const teaMat = new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.25 });
    const ringMat = new THREE.MeshBasicMaterial({ color: '#fb923c', side: THREE.DoubleSide, transparent: true, opacity: 0.65 });
    spots.forEach(([x, z]) => {
      const g = new THREE.Group();
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.56, 12), cupMat);
      cup.position.y = 0.85;
      const top = new THREE.Mesh(new THREE.CircleGeometry(0.28, 12), teaMat);
      top.rotation.x = -Math.PI / 2;
      top.position.y = 1.14;
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 20), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.08;
      g.add(cup, top, ring);
      g.position.set(x, 0, z);
      this.scene.add(g);
      this.chaiPickups.push({ mesh: g, x, z, collected: false });
    });
  }

  private clearMissionObjects(): void {
    while (this.missionGroup.children.length > 0) {
      this.missionGroup.remove(this.missionGroup.children[0]);
    }
    this.coins = [];
    this.crates = [];
    this.beacons = [];
    this.enemies = [];
  }

  public syncCoins(coins: number): void {
    this.totalCoins = coins;
    this.emitHud();
  }

  public getScreen(): ScreenMode {
    return this.screen;
  }

  public setBackgroundPaused(isPaused: boolean): void {
    if (isPaused) {
      audioEngine.updateEngineSound(false, 0);
      audioEngine.stopSpeech();
      if (this.screen === 'playing') {
        this.screen = 'paused';
        this.emitHud();
      }
    }
  }

  public setScreen(screen: ScreenMode): void {
    this.screen = screen;
    if (screen === 'menu') {
      this.exitVehicleIfInside();
      this.playerX = 0;
      this.playerZ = 31;
      this.playerY = 0;
      this.playerYaw = 0;
      this.playerAnim = 'idle';
      this.playerExpr = 'cool';
      this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
      this.playerRig.root.rotation.y = this.playerYaw;
      this.dialogueQueue = [];
      audioEngine.stopSpeech();
      audioEngine.updateEngineSound(false, 0);
    } else if (screen === 'character') {
      this.exitVehicleIfInside();
      this.playerX = 0;
      this.playerZ = 31;
      this.playerYaw = 0;
      this.previewAnim = 'idle';
      this.playerRig.root.position.set(0, 0, 31);
      this.playerRig.root.rotation.y = 0;
    } else if (screen === 'paused') {
      audioEngine.updateEngineSound(false, 0);
    }
    this.emitHud();
  }

  public startIntroThenMission(missionId = 1): void {
    audioEngine.unlock();
    this.activeMission = MISSIONS.find((m) => m.id === missionId) ?? MISSIONS[0];
    this.setupMissionEntities(this.activeMission);
    this.screen = 'intro';
    this.playerX = 0;
    this.playerZ = 36;
    this.playerYaw = Math.PI;
    this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
    this.playerRig.root.rotation.y = this.playerYaw;

    this.playDialogueQueue(INTRO_CUTSCENE, () => {
      this.startMission(missionId, true);
    });
    this.emitHud();
  }

  public startMission(missionId: number, skipIntroIfFirst = false): void {
    audioEngine.unlock();
    const m = MISSIONS.find((def) => def.id === missionId) ?? MISSIONS[0];
    this.activeMission = m;
    this.setupMissionEntities(m);

    const preset = getCharacterPreset(this.customization.characterId);
    this.playerMaxHp = preset.maxHealth;
    this.playerHp = preset.maxHealth;
    this.sessionCoins = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.missionProgress = 0;
    this.midDialogueShown = false;
    this.timeLeft = m.timeLimitSec ?? null;
    this.failReason = '';

    this.exitVehicleIfInside();
    this.playerX = m.spawnPos.x;
    this.playerZ = m.spawnPos.z;
    this.playerY = 0;
    this.playerVy = 0;
    this.playerYaw = m.spawnYaw;
    this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
    this.playerRig.root.rotation.y = this.playerYaw;

    // Position the required vehicle conveniently right beside Sheru Bhai for driving missions!
    if (m.requiredVehicle) {
      const v = this.vehicles.find((vs) => vs.rig.type === m.requiredVehicle) ?? this.vehicles[0];
      v.x = m.spawnPos.x + Math.sin(m.spawnYaw + Math.PI / 2) * 3.4;
      v.z = m.spawnPos.z + Math.cos(m.spawnYaw + Math.PI / 2) * 3.4;
      v.yaw = m.spawnYaw;
      v.speed = 0;
      v.rig.root.position.set(v.x, 0, v.z);
      v.rig.root.rotation.y = v.yaw;
      // Auto-seat player into mission vehicle smoothly on driving missions
      if (m.type === 'drive_checkpoints') {
        this.enterVehicle(v, true);
      }
    }

    this.screen = 'playing';
    this.spawnChaiPickups();

    if (!skipIntroIfFirst && m.introDialogues.length > 0) {
      this.playDialogueQueue(m.introDialogues);
    } else if (m.introDialogues.length > 0) {
      this.playDialogueQueue(m.introDialogues);
    }

    this.emitHud();
  }

  private setupMissionEntities(m: MissionDef): void {
    this.clearMissionObjects();

    // Floating spinning golden coins
    m.coinPositions.forEach((pos, idx) => {
      const g = new THREE.Group();
      const disc = new THREE.Mesh(this.coinGeo, this.coinMat);
      disc.rotation.x = Math.PI / 2;
      disc.position.y = 1.15;
      g.add(disc);
      g.position.set(pos.x, 0, pos.z);
      this.missionGroup.add(g);
      this.coins.push({ mesh: g, x: pos.x, z: pos.z, collected: false, phase: idx * 0.7 });
    });

    // Mission beacons (checkpoints / dance rings)
    if (m.type === 'checkpoints' || m.type === 'drive_checkpoints' || m.type === 'dance_spots') {
      const ringColor = m.type === 'dance_spots' ? '#ec4899' : '#facc15';
      const ringMat = new THREE.MeshBasicMaterial({ color: ringColor, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
      const beamMat = new THREE.MeshBasicMaterial({ color: ringColor, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide });
      const rSize = m.type === 'drive_checkpoints' ? 3.2 : 2.3;
      m.targetPoints.forEach((pt) => {
        const g = new THREE.Group();
        const ring = new THREE.Mesh(new THREE.RingGeometry(rSize * 0.7, rSize, 28), ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.14;
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(rSize * 0.65, rSize * 0.65, 8, 16, 1, true), beamMat);
        beam.position.y = 4;
        g.add(ring, beam);
        g.position.set(pt.x, 0, pt.z);
        this.missionGroup.add(g);
        this.beacons.push({ mesh: g, x: pt.x, z: pt.z, done: false });
      });
    }

    // Comic contraband crates
    if (m.crateCount && m.crateCount > 0) {
      const crateMat = new THREE.MeshStandardMaterial({ map: this.textures.crate, roughness: 0.75 });
      const crateCoords: Array<[number, number]> = [
        [-8, 14],
        [8, 14],
        [-8, -12],
        [8, -12],
      ];
      for (let i = 0; i < m.crateCount; i++) {
        const [cx, cz] = crateCoords[i % crateCoords.length];
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.7, 1.7), crateMat);
        mesh.position.set(cx, 0.85, cz);
        mesh.castShadow = true;
        this.missionGroup.add(mesh);
        this.crates.push({ mesh, x: cx, z: cz, broken: false });
      }
    }

    // Enemies / Boss
    const goonColors = ['#991b1b', '#6b21a8', '#0e7490', '#be123c', '#3f6212'];
    for (let i = 0; i < m.enemyCount; i++) {
      const isBoss = m.type === 'boss' && i === 0;
      const pt = m.targetPoints[i] ?? { x: (i - 1) * 8, z: -6 - i * 4 };
      const rig = createCharacterRig(
        this.customization,
        this.textures.shadow,
        true,
        isBoss,
        isBoss ? '#7f1d1d' : goonColors[i % goonColors.length]
      );
      rig.root.position.set(pt.x, 0, pt.z);
      this.missionGroup.add(rig.root);
      this.enemies.push({
        rig,
        x: pt.x,
        z: pt.z,
        vx: 0,
        vz: 0,
        yaw: 0,
        hp: isBoss ? 140 : 45,
        maxHp: isBoss ? 140 : 45,
        isBoss,
        knocked: false,
        knockTimer: 0,
        hitFlash: 0,
        attackCooldown: 1.0 + Math.random() * 0.8,
        homeX: pt.x,
        homeZ: pt.z,
      });
    }
  }

  public applyCustomization(cust: CharacterCustomization): void {
    this.customization = { ...cust };
    this.playerRig.applyCustomization(this.customization);
    const preset = getCharacterPreset(cust.characterId);
    this.playerMaxHp = preset.maxHealth;
    this.playerHp = Math.min(this.playerHp, this.playerMaxHp);
    this.emitHud();
  }

  public triggerPreviewAnim(anim: CharAnim): void {
    audioEngine.unlock();
    this.previewAnim = anim;
    this.previewAnimTimer = 2.6;
    if (anim === 'dance') {
      this.playerExpr = 'laughing';
      audioEngine.playComicBoing();
      this.showReaction(this.pickReaction('dance'));
    } else if (anim === 'punch') {
      this.playerExpr = 'angry';
      audioEngine.playPunch();
      this.showReaction(this.pickReaction('punch'));
    } else if (anim === 'talk') {
      this.playerExpr = 'confident';
      const line: DialogueLine = {
        speaker: getCharacterPreset(this.customization.characterId).name,
        hindiSpeaker: getCharacterPreset(this.customization.characterId).hindiName,
        speakerRole: this.customization.characterId,
        textHindi: this.customDialogues[0] || 'चश्मा सीधा, स्वैग ऑन! अब पूरा शहर हमारा है!',
        textHinglish: this.customDialogues[0] || 'Chashma seedha, swag on! Ab poora shehar hamara hai!',
        expression: 'cool',
        anim: 'talk',
      };
      audioEngine.speakDialogue(line, getCharacterPreset(this.customization.characterId).voicePitch, getCharacterPreset(this.customization.characterId).voiceRate);
    } else {
      this.playerExpr = 'cool';
    }
  }

  public applySettings(settings: GameSettings, customDialogues: string[]): void {
    this.settings = { ...settings };
    this.customDialogues = [...customDialogues];
    audioEngine.setSettings(settings.musicVolume, settings.sfxVolume, settings.voiceEnabled);
    if (!this.isSoftwareGl) {
      const targetDpr = Math.min(window.devicePixelRatio || 1, settings.graphics === 'high' ? 1.75 : 1.25);
      this.renderer.setPixelRatio(targetDpr);
    }
    this.emitHud();
  }

  public toggleMute(): void {
    audioEngine.unlock();
    audioEngine.setMuted(!audioEngine.isMuted());
    this.emitHud();
  }

  public setJoystick(x: number, y: number): void {
    this.input.joyX = THREE.MathUtils.clamp(x, -1, 1);
    this.input.joyY = THREE.MathUtils.clamp(y, -1, 1);
  }

  public actionPunch(): void {
    audioEngine.unlock();
    if (this.screen !== 'playing') return;
    if (this.activeVehicle) {
      this.actionHorn();
      return;
    }
    if (this.punchTimer > 0.08) return;
    this.punchTimer = 0.34;
    this.danceTimer = 0;
    this.playerAnim = 'punch';
    this.playerExpr = 'angry';
    audioEngine.playPunch();
    void triggerHaptic('medium');

    const preset = getCharacterPreset(this.customization.characterId);
    const dmg = 26 * preset.punchMult;
    const hitX = this.playerX + Math.sin(this.playerYaw) * 2.0;
    const hitZ = this.playerZ + Math.cos(this.playerYaw) * 2.0;

    let hitSomething = false;
    this.enemies.forEach((e) => {
      if (e.knocked) return;
      const dist = Math.hypot(e.x - hitX, e.z - hitZ);
      if (dist < 2.5) {
        hitSomething = true;
        e.hp -= dmg;
        e.hitFlash = 0.25;
        const pushDirX = e.x - this.playerX;
        const pushDirZ = e.z - this.playerZ;
        const len = Math.max(0.01, Math.hypot(pushDirX, pushDirZ));
        e.vx = (pushDirX / len) * 10;
        e.vz = (pushDirZ / len) * 10;
        this.spawnBurst(e.x, 1.4, e.z, '#facc15', 8);
        audioEngine.playComicBoing();
        if (e.hp <= 0) {
          e.knocked = true;
          e.knockTimer = 0;
          e.rig.starsGroup.visible = true;
          this.combo++;
          this.comboTimer = 4;
          this.score += (e.isBoss ? 500 : 120) * Math.min(4, this.combo);
          this.sessionCoins += e.isBoss ? 80 : 15;
          this.showReaction(this.pickReaction('punch'));
          if (
            this.activeMission.type === 'defeat' ||
            this.activeMission.type === 'crates_and_defeat' ||
            this.activeMission.type === 'boss'
          ) {
            this.advanceMissionProgress();
          }
        }
      }
    });

    // Smash crates!
    this.crates.forEach((c) => {
      if (c.broken) return;
      if (Math.hypot(c.x - hitX, c.z - hitZ) < 2.6) {
        hitSomething = true;
        c.broken = true;
        c.mesh.visible = false;
        this.spawnBurst(c.x, 1.0, c.z, '#f59e0b', 14);
        audioEngine.playComicBoing();
        this.score += 90;
        this.sessionCoins += 12;
        if (this.activeMission.type === 'crates_and_defeat') {
          this.advanceMissionProgress();
        }
      }
    });

    if (hitSomething) {
      this.ambientNpcs.forEach((n) => (n.cheering = 1.6));
    }
    this.emitHud();
  }

  public actionJump(): void {
    audioEngine.unlock();
    if (this.screen !== 'playing' || this.activeVehicle) return;
    if (this.playerY <= 0.05) {
      this.playerVy = 8.4;
      audioEngine.playJump();
      void triggerHaptic('light');
    }
  }

  public actionDance(): void {
    audioEngine.unlock();
    if (this.screen !== 'playing' || this.activeVehicle) return;
    this.danceTimer = 2.5;
    this.playerAnim = 'dance';
    this.playerExpr = 'laughing';
    audioEngine.playComicBoing();
    this.showReaction(this.pickReaction('dance'));
    this.ambientNpcs.forEach((n) => (n.cheering = 2.5));

    // Check dance spot missions!
    if (this.activeMission.type === 'dance_spots') {
      this.beacons.forEach((b) => {
        if (b.done) return;
        if (Math.hypot(b.x - this.playerX, b.z - this.playerZ) < 3.6) {
          b.done = true;
          b.mesh.visible = false;
          this.spawnBurst(b.x, 1.5, b.z, '#ec4899', 18);
          audioEngine.playCheckpoint();
          this.score += 200;
          this.sessionCoins += 25;
          this.advanceMissionProgress();
        }
      });
    }
    this.emitHud();
  }

  public actionVehicleToggle(): void {
    audioEngine.unlock();
    if (this.screen !== 'playing') return;
    if (this.activeVehicle) {
      this.exitVehicleIfInside();
      this.emitHud();
      return;
    }
    if (this.nearVehicle) {
      this.enterVehicle(this.nearVehicle);
      this.emitHud();
    }
  }

  public actionHorn(): void {
    audioEngine.unlock();
    if (this.screen !== 'playing') return;
    audioEngine.playHorn();
    this.showReaction(this.pickReaction('horn'));
    this.ambientNpcs.forEach((n) => {
      if (Math.hypot(n.baseX - this.playerX, n.baseZ - this.playerZ) < 18) {
        n.cheering = 1.5;
      }
    });
  }

  private enterVehicle(v: VehicleState, silent = false): void {
    this.activeVehicle = v;
    this.playerRig.root.visible = false;
    if (!silent) {
      audioEngine.playHorn();
      this.showReaction(this.pickReaction('carEnter'));
    }
  }

  private exitVehicleIfInside(): void {
    if (!this.activeVehicle) return;
    const v = this.activeVehicle;
    this.playerX = v.x - Math.cos(v.yaw) * 2.2;
    this.playerZ = v.z + Math.sin(v.yaw) * 2.2;
    this.playerY = 0;
    this.playerYaw = v.yaw;
    v.speed = 0;
    this.activeVehicle = null;
    this.playerRig.root.visible = true;
    this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
    audioEngine.updateEngineSound(false, 0);
  }

  public nextDialogue(): void {
    audioEngine.unlock();
    if (this.dialogueQueue.length === 0) return;
    this.dialogueIdx++;
    if (this.dialogueIdx >= this.dialogueQueue.length) {
      this.dialogueQueue = [];
      audioEngine.stopSpeech();
      const cb = this.afterDialogueAction;
      this.afterDialogueAction = null;
      if (cb) cb();
    } else {
      const line = this.dialogueQueue[this.dialogueIdx];
      this.dialogueTimer = (line.durationMs ?? 4000) / 1000;
      const preset = getCharacterPreset(this.customization.characterId);
      audioEngine.speakDialogue(line, preset.voicePitch, preset.voiceRate);
    }
    this.emitHud();
  }

  public skipDialogue(): void {
    audioEngine.unlock();
    this.dialogueQueue = [];
    audioEngine.stopSpeech();
    const cb = this.afterDialogueAction;
    this.afterDialogueAction = null;
    if (cb) cb();
    this.emitHud();
  }

  private playDialogueQueue(lines: DialogueLine[], onComplete?: () => void): void {
    if (!lines.length) {
      if (onComplete) onComplete();
      return;
    }
    this.dialogueQueue = lines;
    this.dialogueIdx = 0;
    this.afterDialogueAction = onComplete ?? null;
    this.dialogueTimer = (lines[0].durationMs ?? 4200) / 1000;
    const preset = getCharacterPreset(this.customization.characterId);
    audioEngine.speakDialogue(lines[0], preset.voicePitch, preset.voiceRate);
  }

  private pickReaction(kind: keyof typeof FUNNY_REACTIONS): string {
    // Mix in user's own custom Sheru Bhai dialogues when available!
    if (this.customDialogues.length > 0 && Math.random() < 0.35) {
      return this.customDialogues[Math.floor(Math.random() * this.customDialogues.length)];
    }
    const list = FUNNY_REACTIONS[kind];
    return list[Math.floor(Math.random() * list.length)];
  }

  private showReaction(text: string): void {
    this.reactionText = text;
    this.reactionTimer = 2.8;
  }

  private advanceMissionProgress(): void {
    this.missionProgress++;
    const m = this.activeMission;
    if (!this.midDialogueShown && this.missionProgress >= Math.ceil(m.targetCount / 2) && this.missionProgress < m.targetCount) {
      this.midDialogueShown = true;
      this.playDialogueQueue([m.midDialogue]);
    }
    if (this.missionProgress >= m.targetCount) {
      this.completeMission();
    }
  }

  private completeMission(): void {
    const m = this.activeMission;
    const timeBonus = this.timeLeft ? Math.round(this.timeLeft * 8) : 0;
    const totalCoinsEarned = m.rewardCoins + this.sessionCoins;
    const totalScoreEarned = m.rewardScore + timeBonus;
    this.score += totalScoreEarned;
    this.totalCoins += totalCoinsEarned;
    this.sessionCoins = 0;
    this.lastRewardCoins = totalCoinsEarned;
    this.lastRewardScore = this.score;
    this.lastTimeBonus = timeBonus;

    this.exitVehicleIfInside();
    this.playerAnim = 'victory';
    this.playerExpr = 'cool';
    audioEngine.playVictory();
    void triggerHaptic('success');
    this.spawnBurst(this.playerX, 2.2, this.playerZ, '#facc15', 26);
    this.spawnBurst(this.playerX, 2.2, this.playerZ, '#f97316', 18);
    this.onMissionSaved(totalCoinsEarned, this.score, m.id);

    this.playDialogueQueue(m.outroDialogues, () => {
      this.screen = 'victory';
      this.emitHud();
    });
    this.emitHud();
  }

  private failMission(reason: string): void {
    this.failReason = reason;
    this.exitVehicleIfInside();
    audioEngine.playHurt();
    this.screen = 'gameover';
    this.emitHud();
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: string, count: number): void {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.sparkGeo, mat);
      m.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      const sp = 2.5 + Math.random() * 5;
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vx: Math.cos(a) * sp,
        vy: 3.5 + Math.random() * 4.5,
        vz: Math.sin(a) * sp,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.35,
      });
    }
  }

  private resolveCollisions(x: number, z: number, radius: number): { x: number; z: number } {
    let rx = THREE.MathUtils.clamp(x, -this.city.worldRadius, this.city.worldRadius);
    let rz = THREE.MathUtils.clamp(z, -this.city.worldRadius, this.city.worldRadius);
    const cols: CityAABB[] = this.city.colliders;
    for (let i = 0; i < cols.length; i++) {
      const b = cols[i];
      const closestX = THREE.MathUtils.clamp(rx, b.minX, b.maxX);
      const closestZ = THREE.MathUtils.clamp(rz, b.minZ, b.maxZ);
      const dx = rx - closestX;
      const dz = rz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq) || 0.001;
        const overlap = radius - dist;
        rx += (dx / dist) * overlap;
        rz += (dz / dist) * overlap;
      }
    }
    return { x: rx, z: rz };
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (code === 'KeyW' || code === 'ArrowUp') this.input.forward = true;
    if (code === 'KeyS' || code === 'ArrowDown') this.input.backward = true;
    if (code === 'KeyA' || code === 'ArrowLeft') this.input.left = true;
    if (code === 'KeyD' || code === 'ArrowRight') this.input.right = true;
    if (code === 'ShiftLeft' || code === 'ShiftRight') this.input.sprint = true;

    if (this.dialogueQueue.length > 0 && (code === 'Enter' || code === 'Space')) {
      e.preventDefault();
      this.nextDialogue();
      return;
    }

    if (code === 'Space') {
      e.preventDefault();
      this.actionJump();
    } else if (code === 'KeyF' || code === 'KeyJ') {
      this.actionPunch();
    } else if (code === 'KeyQ' || code === 'KeyB') {
      this.actionDance();
    } else if (code === 'KeyE') {
      this.actionVehicleToggle();
    } else if (code === 'KeyH') {
      this.actionHorn();
    } else if (code === 'Escape' || code === 'KeyP') {
      if (this.screen === 'playing') this.setScreen('paused');
      else if (this.screen === 'paused') this.setScreen('playing');
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    const code = e.code;
    if (code === 'KeyW' || code === 'ArrowUp') this.input.forward = false;
    if (code === 'KeyS' || code === 'ArrowDown') this.input.backward = false;
    if (code === 'KeyA' || code === 'ArrowLeft') this.input.left = false;
    if (code === 'KeyD' || code === 'ArrowRight') this.input.right = false;
    if (code === 'ShiftLeft' || code === 'ShiftRight') this.input.sprint = false;
  };

  private handleResize(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    this.update(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = window.requestAnimationFrame(this.tick);
    }
  };

  private update(dt: number): void {
    // Active dialogue auto-advance timer
    if (this.dialogueQueue.length > 0 && this.screen === 'intro') {
      this.dialogueTimer -= dt;
      if (this.dialogueTimer <= 0) this.nextDialogue();
    } else if (this.dialogueQueue.length > 0 && this.screen === 'playing') {
      this.dialogueTimer -= dt;
      if (this.dialogueTimer <= 0) this.nextDialogue();
    }

    if (this.reactionTimer > 0) {
      this.reactionTimer -= dt;
      if (this.reactionTimer <= 0) this.reactionText = null;
    }
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // Animate particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.vy -= 14 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.scale.setScalar(Math.max(0.01, 1 - p.life / p.maxLife));
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }

    // Animate ambient NPCs
    this.ambientNpcs.forEach((n) => {
      if (n.cheering > 0) {
        n.cheering -= dt;
        animateCharacterRig(n.rig, 'dance', 'laughing', this.elapsed + n.phase);
      } else {
        animateCharacterRig(n.rig, 'idle', 'confident', this.elapsed + n.phase);
      }
    });

    // Spin coins & beacons
    this.coins.forEach((c) => {
      if (c.collected) return;
      c.mesh.rotation.y = this.elapsed * 2.8 + c.phase;
      c.mesh.position.y = Math.sin(this.elapsed * 3 + c.phase) * 0.16;
    });
    this.chaiPickups.forEach((c) => {
      if (c.collected) return;
      c.mesh.rotation.y = this.elapsed * 1.4;
      c.mesh.position.y = Math.sin(this.elapsed * 2.5) * 0.1;
    });
    this.beacons.forEach((b) => {
      if (b.done) return;
      b.mesh.rotation.y = this.elapsed * 1.8;
    });

    // Screen-specific choreography & simulation
    if (this.screen === 'menu' || this.screen === 'missions' || this.screen === 'settings' || this.screen === 'exited') {
      animateCharacterRig(this.playerRig, 'idle', 'cool', this.elapsed);
      const angle = this.elapsed * 0.22;
      _camGoal.set(Math.sin(angle) * 11.5, 4.4 + Math.sin(angle * 0.7) * 0.5, 31 + Math.cos(angle) * 11.5);
      _lookGoal.set(0, 1.9, 29.5);
      this.camera.position.lerp(_camGoal, 1 - Math.exp(-3 * dt));
      _lookCurr.lerp(_lookGoal, 1 - Math.exp(-4 * dt));
      this.camera.lookAt(_lookCurr);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 54, 4, dt);
      this.camera.updateProjectionMatrix();
      return;
    }

    if (this.screen === 'character') {
      if (this.previewAnimTimer > 0) {
        this.previewAnimTimer -= dt;
        if (this.previewAnimTimer <= 0) {
          this.previewAnim = 'idle';
          this.playerExpr = 'cool';
        }
      }
      const talkNow = this.previewAnim === 'talk';
      animateCharacterRig(this.playerRig, this.previewAnim, this.playerExpr, this.elapsed, talkNow);
      this.playerRig.root.rotation.y = Math.sin(this.elapsed * 0.6) * 0.35;
      _camGoal.set(0.85, 1.65, 35.1);
      _lookGoal.set(0, 1.28, 31);
      this.camera.position.lerp(_camGoal, 1 - Math.exp(-6 * dt));
      _lookCurr.lerp(_lookGoal, 1 - Math.exp(-6 * dt));
      this.camera.lookAt(_lookCurr);
      return;
    }

    if (this.screen === 'intro') {
      const line = this.dialogueQueue[this.dialogueIdx];
      const anim: CharAnim = line?.anim ?? 'talk';
      const expr: Expression = line?.expression ?? 'confident';
      animateCharacterRig(this.playerRig, anim, expr, this.elapsed, true);
      // Dramatic Bollywood city-entry camera sweep
      const p = Math.min(1, this.dialogueIdx / Math.max(1, this.dialogueQueue.length - 1));
      _camGoal.set(Math.sin(this.elapsed * 0.4) * (5 - p * 2.5), 5.5 - p * 3.0, 48 - p * 17.5);
      _lookGoal.set(0, 1.9, 31 - p * 2);
      this.camera.position.lerp(_camGoal, 1 - Math.exp(-2.6 * dt));
      _lookCurr.lerp(_lookGoal, 1 - Math.exp(-3 * dt));
      this.camera.lookAt(_lookCurr);
      return;
    }

    if (this.screen === 'victory' || this.screen === 'gameover') {
      animateCharacterRig(this.playerRig, this.screen === 'victory' ? 'victory' : 'hurt', this.screen === 'victory' ? 'cool' : 'shocked', this.elapsed);
      const a = this.elapsed * 0.6;
      _camGoal.set(this.playerX + Math.sin(a) * 5.2, 2.5, this.playerZ + Math.cos(a) * 5.2);
      _lookGoal.set(this.playerX, 1.4, this.playerZ);
      this.camera.position.lerp(_camGoal, 1 - Math.exp(-4 * dt));
      _lookCurr.lerp(_lookGoal, 1 - Math.exp(-4 * dt));
      this.camera.lookAt(_lookCurr);
      return;
    }

    if (this.screen !== 'playing') return;

    // Timer countdown
    if (this.timeLeft !== null) {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.timeLeft <= 0) {
        this.failMission('Time ran out! Try again, Boss!');
        return;
      }
    }

    // Gather normalized movement vector (keyboard + touch joystick)
    let moveX = this.input.joyX;
    let moveZ = this.input.joyY;
    if (this.input.forward) moveZ -= 1;
    if (this.input.backward) moveZ += 1;
    if (this.input.left) moveX -= 1;
    if (this.input.right) moveX += 1;
    const mag = Math.hypot(moveX, moveZ);
    if (mag > 1) {
      moveX /= mag;
      moveZ /= mag;
    }

    if (this.activeVehicle) {
      const v = this.activeVehicle;
      const throttle = -moveZ;
      const steer = -moveX;

      if (Math.abs(throttle) > 0.08) {
        v.speed += throttle * v.rig.accel * dt;
      } else {
        v.speed *= Math.exp(-3.2 * dt);
      }
      v.speed = THREE.MathUtils.clamp(v.speed, -v.rig.maxSpeed * 0.45, v.rig.maxSpeed);

      if (Math.abs(v.speed) > 0.4) {
        const dirSign = v.speed >= 0 ? 1 : -1;
        v.yaw += steer * v.rig.turnSpeed * dirSign * Math.min(1, Math.abs(v.speed) / 8) * dt;
      }
      const nx = v.x + Math.sin(v.yaw) * v.speed * dt;
      const nz = v.z + Math.cos(v.yaw) * v.speed * dt;
      const resolved = this.resolveCollisions(nx, nz, v.rig.halfWidth + 0.5);
      v.x = resolved.x;
      v.z = resolved.z;

      v.tilt = THREE.MathUtils.damp(v.tilt, -steer * Math.min(1, Math.abs(v.speed) / 14) * 0.14, 8, dt);
      v.rig.root.position.set(v.x, 0, v.z);
      v.rig.root.rotation.y = v.yaw;
      v.rig.body.rotation.z = v.tilt;
      v.rig.wheels.forEach((w) => (w.rotation.x += v.speed * dt * 2.2));

      this.playerX = v.x;
      this.playerZ = v.z;
      this.playerYaw = v.yaw;
      this.playerSpeed = Math.abs(v.speed);
      audioEngine.updateEngineSound(true, v.speed / v.rig.maxSpeed);

      // Chase camera behind vehicle with dynamic FOV speed boost!
      const backDist = v.rig.type === 'suv' ? 10.5 : 8.2;
      _camGoal.set(
        v.x - Math.sin(v.yaw) * backDist,
        v.rig.type === 'suv' ? 5.1 : 4.2,
        v.z - Math.cos(v.yaw) * backDist
      );
      _lookGoal.set(v.x + Math.sin(v.yaw) * 4, 1.4, v.z + Math.cos(v.yaw) * 4);
      this.camera.position.lerp(_camGoal, 1 - Math.exp(-6.5 * dt));
      _lookCurr.lerp(_lookGoal, 1 - Math.exp(-8 * dt));
      this.camera.lookAt(_lookCurr);
      const targetFov = 58 + Math.min(14, (Math.abs(v.speed) / v.rig.maxSpeed) * 14);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 5, dt);
      this.camera.updateProjectionMatrix();

      // Knocking goons while driving fast!
      if (Math.abs(v.speed) > 9) {
        this.enemies.forEach((e) => {
          if (e.knocked) return;
          if (Math.hypot(e.x - v.x, e.z - v.z) < 2.6) {
            e.hp = 0;
            e.knocked = true;
            e.rig.starsGroup.visible = true;
            audioEngine.playComicBoing();
            this.spawnBurst(e.x, 1.2, e.z, '#facc15', 10);
            this.score += 150;
            if (
              this.activeMission.type === 'defeat' ||
              this.activeMission.type === 'crates_and_defeat' ||
              this.activeMission.type === 'boss'
            ) {
              this.advanceMissionProgress();
            }
          }
        });
      }
    } else {
      // On-foot third-person movement!
      audioEngine.updateEngineSound(false, 0);
      const preset = getCharacterPreset(this.customization.characterId);
      const speedBase = (this.input.sprint ? 12.2 : 8.4) * preset.speedMult;

      if (this.punchTimer > 0) this.punchTimer -= dt;
      if (this.danceTimer > 0) this.danceTimer -= dt;
      if (this.hurtTimer > 0) this.hurtTimer -= dt;

      if (mag > 0.08 && this.punchTimer <= 0.1) {
        this.danceTimer = 0;
        const targetYaw = Math.atan2(moveX, moveZ);
        let diff = targetYaw - this.playerYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerYaw += diff * Math.min(1, dt * 11);

        const moveLen = Math.min(1, mag);
        const nx = this.playerX + moveX * speedBase * dt;
        const nz = this.playerZ + moveZ * speedBase * dt;
        const resolved = this.resolveCollisions(nx, nz, 0.65);
        this.playerX = resolved.x;
        this.playerZ = resolved.z;
        this.playerSpeed = speedBase * moveLen;
        this.idleDialogueTimer = 0;
      } else {
        this.playerSpeed = 0;
        this.idleDialogueTimer += dt;
        if (this.idleDialogueTimer > 14) {
          this.idleDialogueTimer = 0;
          this.showReaction(this.pickReaction('idle'));
        }
      }

      // Gravity & jump
      if (this.playerY > 0 || this.playerVy > 0) {
        this.playerVy -= 22 * dt;
        this.playerY += this.playerVy * dt;
        if (this.playerY <= 0) {
          this.playerY = 0;
          this.playerVy = 0;
        }
      }

      // Pick animation
      if (this.hurtTimer > 0) this.playerAnim = 'hurt';
      else if (this.punchTimer > 0) this.playerAnim = 'punch';
      else if (this.danceTimer > 0) this.playerAnim = 'dance';
      else if (this.playerY > 0.15) this.playerAnim = 'jump';
      else if (this.playerSpeed > 9.2) this.playerAnim = 'run';
      else if (this.playerSpeed > 0.6) this.playerAnim = 'walk';
      else if (this.dialogueQueue.length > 0) this.playerAnim = this.dialogueQueue[this.dialogueIdx]?.anim ?? 'talk';
      else this.playerAnim = 'idle';

      const exprNow: Expression =
        this.dialogueQueue.length > 0
          ? this.dialogueQueue[this.dialogueIdx]?.expression ?? 'confident'
          : this.danceTimer > 0
            ? 'laughing'
            : this.punchTimer > 0
              ? 'angry'
              : this.hurtTimer > 0
                ? 'shocked'
                : 'cool';

      this.playerRig.root.position.set(this.playerX, this.playerY, this.playerZ);
      this.playerRig.root.rotation.y = this.playerYaw;
      animateCharacterRig(this.playerRig, this.playerAnim, exprNow, this.elapsed, this.dialogueQueue.length > 0);

      // Smooth elevated chase camera
      _camGoal.set(this.playerX, 6.2 + this.playerY * 0.4, this.playerZ + 11.2);
      _lookGoal.set(this.playerX, 1.55 + this.playerY * 0.35, this.playerZ);
      this.camera.position.lerp(_camGoal, 1 - Math.exp(-5.5 * dt));
      _lookCurr.lerp(_lookGoal, 1 - Math.exp(-8 * dt));
      this.camera.lookAt(_lookCurr);
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 58, 5, dt);
      this.camera.updateProjectionMatrix();
    }

    // Detect nearby vehicle for contextual prompt
    this.nearVehicle = null;
    if (!this.activeVehicle) {
      let bestDist = 4.2;
      for (const v of this.vehicles) {
        const d = Math.hypot(v.x - this.playerX, v.z - this.playerZ);
        if (d < bestDist) {
          bestDist = d;
          this.nearVehicle = v;
        }
      }
    }

    // Collect coins
    const pickupRad = this.activeVehicle ? 2.8 : 1.7;
    this.coins.forEach((c) => {
      if (c.collected) return;
      if (Math.hypot(c.x - this.playerX, c.z - this.playerZ) < pickupRad) {
        c.collected = true;
        c.mesh.visible = false;
        this.sessionCoins += 10;
        this.score += 50;
        audioEngine.playCoin();
        void triggerHaptic('light');
        this.spawnBurst(c.x, 1.1, c.z, '#facc15', 7);
        if (Math.random() < 0.38) this.showReaction(this.pickReaction('coin'));
        if (this.activeMission.type === 'coins') {
          this.advanceMissionProgress();
        }
      }
    });

    // Chai health pickups
    this.chaiPickups.forEach((c) => {
      if (c.collected) return;
      if (Math.hypot(c.x - this.playerX, c.z - this.playerZ) < pickupRad && this.playerHp < this.playerMaxHp) {
        c.collected = true;
        c.mesh.visible = false;
        this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 35);
        audioEngine.playHeal();
        this.spawnBurst(c.x, 1.2, c.z, '#fb923c', 10);
        this.showReaction(this.pickReaction('heal'));
      }
    });

    // Checkpoint / drive checkpoint completion
    if (this.activeMission.type === 'checkpoints' || this.activeMission.type === 'drive_checkpoints') {
      const hitRad = this.activeVehicle ? 4.2 : 2.8;
      this.beacons.forEach((b) => {
        if (b.done) return;
        if (Math.hypot(b.x - this.playerX, b.z - this.playerZ) < hitRad) {
          b.done = true;
          b.mesh.visible = false;
          audioEngine.playCheckpoint();
          this.spawnBurst(b.x, 1.5, b.z, '#facc15', 16);
          this.score += 180;
          this.sessionCoins += 20;
          this.advanceMissionProgress();
        }
      });
    }

    // Enemy comedic AI
    this.enemies.forEach((e) => {
      if (e.knocked) {
        e.knockTimer += dt;
        e.rig.starsGroup.rotation.y = this.elapsed * 5;
        e.rig.bodyPivot.rotation.x = THREE.MathUtils.damp(e.rig.bodyPivot.rotation.x, -Math.PI / 2.2, 6, dt);
        e.rig.root.position.set(e.x, 0, e.z);
        return;
      }
      e.x += e.vx * dt;
      e.z += e.vz * dt;
      e.vx *= Math.exp(-7 * dt);
      e.vz *= Math.exp(-7 * dt);

      const dx = this.playerX - e.x;
      const dz = this.playerZ - e.z;
      const dist = Math.hypot(dx, dz);
      const chaseRange = e.isBoss ? 28 : 19;

      if (dist < chaseRange && dist > 1.9) {
        const sp = e.isBoss ? 4.4 : 3.4;
        e.yaw = Math.atan2(dx, dz);
        const res = this.resolveCollisions(e.x + (dx / dist) * sp * dt, e.z + (dz / dist) * sp * dt, 0.6);
        e.x = res.x;
        e.z = res.z;
        animateCharacterRig(e.rig, 'run', 'angry', this.elapsed + e.homeX);
      } else if (dist <= 2.1 && !this.activeVehicle) {
        e.yaw = Math.atan2(dx, dz);
        e.attackCooldown -= dt;
        animateCharacterRig(e.rig, 'punch', 'angry', this.elapsed);
        if (e.attackCooldown <= 0) {
          e.attackCooldown = e.isBoss ? 1.15 : 1.5;
          this.playerHp = Math.max(0, this.playerHp - (e.isBoss ? 14 : 8));
          this.hurtTimer = 0.35;
          audioEngine.playHurt();
          void triggerHaptic('heavy');
          this.showReaction(this.pickReaction('hurt'));
          if (this.playerHp <= 0) {
            this.failMission('Knockout! Have some hot masala chai and try again!');
          }
        }
      } else {
        animateCharacterRig(e.rig, 'idle', 'angry', this.elapsed + e.homeZ);
      }

      e.rig.root.position.set(e.x, 0, e.z);
      e.rig.root.rotation.y = e.yaw;
    });

    // Throttled React HUD sync
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.09) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private emitHud(): void {
    const entities: MinimapEntity[] = [];
    this.coins.forEach((c) => {
      if (!c.collected) entities.push({ x: c.x, z: c.z, kind: 'coin' });
    });
    this.beacons.forEach((b) => {
      if (!b.done) entities.push({ x: b.x, z: b.z, kind: 'target' });
    });
    this.enemies.forEach((e) => {
      if (!e.knocked) entities.push({ x: e.x, z: e.z, kind: 'enemy' });
    });
    this.crates.forEach((c) => {
      if (!c.broken) entities.push({ x: c.x, z: c.z, kind: 'crate' });
    });
    this.chaiPickups.forEach((c) => {
      if (!c.collected) entities.push({ x: c.x, z: c.z, kind: 'chai' });
    });
    this.vehicles.forEach((v) => {
      if (v !== this.activeVehicle) entities.push({ x: v.x, z: v.z, kind: 'vehicle' });
    });

    const activeDialogue = this.dialogueQueue[this.dialogueIdx] ?? null;

    this.onHudUpdate({
      screen: this.screen,
      health: Math.round(this.playerHp),
      maxHealth: Math.round(this.playerMaxHp),
      coins: this.totalCoins + this.sessionCoins,
      sessionCoins: this.sessionCoins,
      score: this.score,
      combo: this.combo,
      missionId: this.activeMission.id,
      missionTitle: this.activeMission.title,
      missionHindiTitle: this.activeMission.hindiTitle,
      objectiveLabel: this.activeMission.objectiveLabel,
      progress: this.missionProgress,
      target: this.activeMission.targetCount,
      timeLeft: this.timeLeft !== null ? Math.ceil(this.timeLeft) : null,
      inVehicle: !!this.activeVehicle,
      vehicleType: this.activeVehicle?.rig.type ?? null,
      speedKmh: this.activeVehicle ? Math.round(Math.abs(this.activeVehicle.speed) * 3.6) : Math.round(this.playerSpeed * 2.2),
      nearVehicle: this.nearVehicle?.rig.type ?? null,
      nearVehicleLabel: this.nearVehicle?.rig.label ?? '',
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerYaw: this.playerYaw,
      activeDialogue,
      dialogueIndex: this.dialogueIdx,
      dialogueTotal: this.dialogueQueue.length,
      activeReaction: this.reactionText,
      minimapEntities: entities,
      isDancing: this.danceTimer > 0,
      muted: audioEngine.isMuted(),
      lastMissionRewardCoins: this.lastRewardCoins,
      lastMissionRewardScore: this.lastRewardScore,
      lastMissionTimeBonus: this.lastTimeBonus,
      failReason: this.failReason,
    });
  }

  public dispose(): void {
    this.disposed = true;
    window.cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.resizeObserver?.disconnect();
    audioEngine.updateEngineSound(false, 0);
    audioEngine.stopSpeech();
    this.city.dispose();
    this.textures.dispose();
    this.sparkGeo.dispose();
    this.coinGeo.dispose();
    this.coinMat.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
    // Keep unused _vec3 reference cleanly satisfied
    void _vec3;
  }
}
