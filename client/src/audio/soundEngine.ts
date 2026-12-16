import type { CombatEvent, LootRarity } from '@four-zones/shared';

export type MusicState = 'NONE' | 'EXPLORE' | 'COMBAT' | 'BOSS' | 'MORKAEL_EXPLORE' | 'MORKAEL_COMBAT';
export type AmbienceState =
  | 'NONE'
  | 'DUNGEON'
  | 'SANCTUM'
  | 'MORKAEL'
  | 'FOREST'
  | 'MEADOW'
  | 'SWAMP'
  | 'RIVER'
  | 'SEA'
  | 'MOUNTAIN'
  | 'BLEAKMOOR'
  | 'STORM';

const EXPLORE_TRACKS = [
  '/assets/audio/music/music-explore-1.mp3',
  '/assets/audio/music/music-explore-2.mp3',
  '/assets/audio/music/music-explore.mp3',
  '/assets/audio/music/music-explore-5.mp3', // The Dark Corners of Passion - Edward Joe Myers
  '/assets/audio/music/music-explore-3.mp3', // Nocturnal Breathing (Night / Bleakmoor)
] as const;

const MORKAEL_EXPLORE_TRACKS = [
  '/assets/audio/music/music-morkael-explore-1.mp3',
  '/assets/audio/music/music-morkael-explore-2.mp3',
  '/assets/audio/music/music-morkael-explore-3.mp3',
] as const;

const MORKAEL_COMBAT_TRACKS = [
  '/assets/audio/music/music-morkael-combat-1.mp3',
  '/assets/audio/music/music-morkael-combat-2.mp3',
  '/assets/audio/music/music-morkael-combat-3.mp3',
] as const;

const MORKAEL_STINGERS = [
  '/assets/audio/sfx/morkael/stinger-ghost-voice.mp3',
  '/assets/audio/sfx/morkael/stinger-wendigo.mp3',
  '/assets/audio/sfx/morkael/stinger-metal-scrape.mp3',
  '/assets/audio/sfx/morkael/stinger-creepy-voices.mp3',
  '/assets/audio/sfx/morkael/stinger-creaky-strings.mp3',
  '/assets/audio/sfx/morkael/stinger-distant-clink.mp3',
] as const;

const DARK_EXPLORE_TRACK_IDX = 4; // Nocturnal Breathing (Night / Bleakmoor)

const MUSIC_URLS: Record<Exclude<MusicState, 'NONE'>, string> = {
  EXPLORE: EXPLORE_TRACKS[0],
  COMBAT: '/assets/audio/music/music-combat.mp3',
  BOSS: '/assets/audio/music/music-boss.mp3',
  MORKAEL_EXPLORE: MORKAEL_EXPLORE_TRACKS[0],
  MORKAEL_COMBAT: MORKAEL_COMBAT_TRACKS[0],
};

const AMBIENCE_URLS: Record<Exclude<AmbienceState, 'NONE'>, string> = {
  DUNGEON: '/assets/audio/ambience/amb-dungeon.mp3',
  SANCTUM: '/assets/audio/ambience/amb-sanctum.mp3',
  MORKAEL: '/assets/audio/ambience/amb-morkael.mp3',
  FOREST: '/assets/audio/ambience/amb-forest.mp3',
  MEADOW: '/assets/audio/ambience/amb-meadow.mp3',
  SWAMP: '/assets/audio/ambience/amb-swamp.mp3',
  RIVER: '/assets/audio/ambience/amb-river.mp3',
  SEA: '/assets/audio/ambience/amb-sea.mp3',
  MOUNTAIN: '/assets/audio/ambience/amb-mountain.mp3',
  BLEAKMOOR: '/assets/audio/ambience/amb-bleakmoor.mp3',
  STORM: '/assets/audio/ambience/amb-storm.mp3',
};

export const TAVERN_PLAYLIST = [
  { url: '/assets/audio/music/music-tavern-1.mp3', title: 'Celtics in Disguise' },
  { url: '/assets/audio/music/music-tavern-2.mp3', title: 'A Space for Reflection' },
  { url: '/assets/audio/music/music-tavern-3.mp3', title: 'Moonlit' },
  { url: '/assets/audio/music/music-tavern-4.mp3', title: 'Omfamnad' },
] as const;

const CROOKED_RAVEN_VOICE_CLIPS: string[] = [
  '/assets/audio/voices/crooked-raven/voice-diana-1.mp3',
  '/assets/audio/voices/crooked-raven/voice-diana-2.mp3',
  '/assets/audio/voices/crooked-raven/voice-dwight.mp3',
  '/assets/audio/voices/crooked-raven/voice-helen-2.mp3',
  '/assets/audio/voices/crooked-raven/voice-jeremy.mp3',
  '/assets/audio/voices/crooked-raven/voice-marie-1.mp3',
  '/assets/audio/voices/crooked-raven/voice-marie-2.mp3',
  '/assets/audio/voices/crooked-raven/voice-mia.mp3',
  '/assets/audio/voices/crooked-raven/voice-sean-1.mp3',
  '/assets/audio/voices/crooked-raven/voice-sean-2.mp3',
];

const WICK_VOICE_CLIPS: string[] = [
  '/assets/audio/voices/wick/wick-benjamin.mp3',
  '/assets/audio/voices/wick/wick-helen.mp3',
];

export type TavernVoicePool = 'CROOKED_RAVEN' | 'WICK' | 'NONE';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicEnabled = true;
  private ambienceEnabled = true;
  private unlocked = false;

  private currentMusicState: MusicState = 'NONE';
  private combatTrackIdx = 0;
  private exploreTrackIdx = 0;
  private darkExploreMood = false;
  private currentAmbienceState: AmbienceState = 'NONE';
  private musicAudio: HTMLAudioElement | null = null;
  private ambienceAudio: HTMLAudioElement | null = null;
  private activeSfxPool: HTMLAudioElement[] = [];
  private musicDuckTimer: ReturnType<typeof setTimeout> | null = null;
  private musicBaseVolume = 0.26;
  private fanfareAudio: HTMLAudioElement | null = null;
  private fanfareSource: AudioBufferSourceNode | null = null;
  private fanfareBuffer: AudioBuffer | null = null;
  private fanfareLoading = false;
  private fanfarePlaying = false;
  private fanfareEndCallbacks: Array<() => void> = [];
  private deathWhispersAudio: HTMLAudioElement | null = null;

  // The Crooked Raven — Ambient Tavern Lounge audio channels
  private tavernActive = false;
  private tavernVolume = 0.55;
  private tavernChatterMuted = false;
  private tavernTrackIdx = 0;
  private tavernMusicAudio: HTMLAudioElement | null = null;
  private tavernWallaAudio: HTMLAudioElement | null = null;
  private tavernVoiceAudio: HTMLAudioElement | null = null;
  private tavernVoiceTimer: ReturnType<typeof setTimeout> | null = null;
  private lastTavernVoiceIdx = -1;
  private tavernTrackListeners = new Set<(title: string) => void>();
  private lifecycleBound = false;
  private backgroundSuspended = false;
  private lastPotionSfxAt = 0;

  private bindPageLifecycle(): void {
    if (this.lifecycleBound || typeof document === 'undefined') return;
    this.lifecycleBound = true;
    const pauseAllForBackground = () => {
      if (this.backgroundSuspended) return;
      this.backgroundSuspended = true;
      this.musicAudio?.pause();
      this.ambienceAudio?.pause();
      this.tavernMusicAudio?.pause();
      this.tavernWallaAudio?.pause();
      this.tavernVoiceAudio?.pause();
      this.deathWhispersAudio?.pause();
      this.fanfareAudio?.pause();
      for (const sfx of this.activeSfxPool) sfx.pause();
      if (this.ctx && this.ctx.state === 'running') {
        void this.ctx.suspend().catch(() => {});
      }
    };
    const resumeFromBackground = () => {
      if (!this.backgroundSuspended) return;
      this.backgroundSuspended = false;
      if (this.muted || !this.unlocked) return;
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      if (this.tavernActive) {
        if (this.tavernMusicAudio) void this.tavernMusicAudio.play().catch(() => {});
        if (this.tavernWallaAudio) void this.tavernWallaAudio.play().catch(() => {});
      } else {
        this.syncMusic();
        this.syncAmbience();
      }
    };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pauseAllForBackground();
      else resumeFromBackground();
    });
    window.addEventListener('pagehide', pauseAllForBackground);
    window.addEventListener('freeze', pauseAllForBackground);
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  unlock(): void {
    this.unlocked = true;
    this.bindPageLifecycle();
    this.ensureContext();
    this.preloadVictoryBuffer();
    this.syncMusic();
    this.syncAmbience();
  }

  private preloadVictoryBuffer(): void {
    if (this.fanfareBuffer || this.fanfareLoading) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.fanfareLoading = true;
    void fetch('/assets/audio/sfx/sfx-victory-full.mp3')
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('fetch failed'))))
      .then((buf) => ctx.decodeAudioData(buf))
      .then((decoded) => {
        this.fanfareBuffer = decoded;
      })
      .catch(() => {})
      .finally(() => {
        this.fanfareLoading = false;
      });
  }

  isMuted(): boolean {
    return this.muted;
  }

  isMusicOn(): boolean {
    return this.musicEnabled && !this.muted;
  }

  isAmbienceOn(): boolean {
    return this.ambienceEnabled && !this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      for (const sfx of this.activeSfxPool) {
        sfx.pause();
      }
      this.activeSfxPool = [];
      if (this.fanfareAudio) this.fanfareAudio.pause();
      if (this.deathWhispersAudio) this.deathWhispersAudio.pause();
      if (this.fanfareSource) {
        try {
          this.fanfareSource.stop();
        } catch {
          // already stopped
        }
        this.fanfareSource = null;
      }
      this.fanfarePlaying = false;
      const cbs = this.fanfareEndCallbacks.splice(0);
      cbs.forEach((cb) => cb());
    }
    if (this.tavernActive) {
      this.applyTavernVolumes();
    }
    this.syncMusic();
    this.syncAmbience();
  }

  toggleMusic(): boolean {
    this.musicEnabled = !this.musicEnabled;
    if (this.musicEnabled && this.muted) this.muted = false;
    this.syncMusic();
    return this.isMusicOn();
  }

  toggleAmbience(): boolean {
    this.ambienceEnabled = !this.ambienceEnabled;
    if (this.ambienceEnabled && this.muted) this.muted = false;
    this.syncAmbience();
    return this.isAmbienceOn();
  }

  private morKaelTrackIdx = 0;
  private morKaelStingerTimer: ReturnType<typeof setTimeout> | null = null;

  private scheduleMorKaelStinger(): void {
    if (this.morKaelStingerTimer) clearTimeout(this.morKaelStingerTimer);
    if (this.currentAmbienceState !== 'MORKAEL') return;
    const delayMs = 20000 + Math.floor(Math.random() * 16000);
    this.morKaelStingerTimer = setTimeout(() => {
      this.morKaelStingerTimer = null;
      if (this.currentAmbienceState !== 'MORKAEL') return;
      if (!this.muted && this.ambienceEnabled && this.unlocked && !this.tavernActive) {
        const url = MORKAEL_STINGERS[Math.floor(Math.random() * MORKAEL_STINGERS.length)];
        const stinger = new Audio(url);
        stinger.volume = 0.22;
        void stinger.play().catch(() => {});
      }
      this.scheduleMorKaelStinger();
    }, delayMs);
  }

  setMusicState(state: MusicState): void {
    if (this.currentMusicState === state) return;
    if (state === 'COMBAT' || state === 'MORKAEL_COMBAT') {
      this.combatTrackIdx = (this.combatTrackIdx + 1) % 4;
    } else if (state === 'MORKAEL_EXPLORE') {
      this.morKaelTrackIdx = (this.morKaelTrackIdx + 1) % MORKAEL_EXPLORE_TRACKS.length;
    } else if (state === 'EXPLORE' && !this.darkExploreMood) {
      this.exploreTrackIdx = (this.exploreTrackIdx + 1) % (EXPLORE_TRACKS.length - 1);
    }
    this.currentMusicState = state;
    this.syncMusic();
  }

  setExploreMood(isDark: boolean): void {
    if (this.darkExploreMood === isDark) return;
    this.darkExploreMood = isDark;
    if (this.currentMusicState === 'EXPLORE') {
      this.syncMusic();
    }
  }

  setAmbienceState(state: AmbienceState): void {
    if (this.currentAmbienceState === state) return;
    this.currentAmbienceState = state;
    if (state === 'MORKAEL') {
      this.scheduleMorKaelStinger();
    } else if (this.morKaelStingerTimer) {
      clearTimeout(this.morKaelStingerTimer);
      this.morKaelStingerTimer = null;
    }
    this.syncAmbience();
  }

  private syncMusic(): void {
    if (this.tavernActive || this.muted || !this.musicEnabled || this.currentMusicState === 'NONE' || !this.unlocked) {
      if (this.musicAudio) {
        this.musicAudio.pause();
      }
      return;
    }
    const combatTracks = [
      '/assets/audio/music/music-combat-1.mp3',
      '/assets/audio/music/music-combat-2.mp3',
      '/assets/audio/music/music-combat-3.mp3',
      '/assets/audio/music/music-combat-4.mp3', // Point of Exit - Experia
    ];
    const url =
      this.currentMusicState === 'COMBAT'
        ? combatTracks[this.combatTrackIdx % combatTracks.length]
        : this.currentMusicState === 'MORKAEL_COMBAT'
          ? MORKAEL_COMBAT_TRACKS[this.combatTrackIdx % MORKAEL_COMBAT_TRACKS.length]
          : this.currentMusicState === 'MORKAEL_EXPLORE'
            ? MORKAEL_EXPLORE_TRACKS[this.morKaelTrackIdx % MORKAEL_EXPLORE_TRACKS.length]
            : this.currentMusicState === 'EXPLORE'
              ? this.darkExploreMood
                ? EXPLORE_TRACKS[DARK_EXPLORE_TRACK_IDX]
                : EXPLORE_TRACKS[this.exploreTrackIdx % EXPLORE_TRACKS.length]
              : MUSIC_URLS[this.currentMusicState];
    if (!this.musicAudio || !this.musicAudio.src.endsWith(url)) {
      if (this.musicAudio) {
        this.musicAudio.pause();
        this.musicAudio.onended = null;
      }
      this.musicAudio = new Audio(url);
      this.musicAudio.volume = 0.26;
      if (this.currentMusicState === 'EXPLORE' && !this.darkExploreMood) {
        this.musicAudio.loop = false;
        this.musicAudio.onended = () => {
          if (this.currentMusicState !== 'EXPLORE' || this.tavernActive || this.muted) return;
          this.exploreTrackIdx = (this.exploreTrackIdx + 1) % EXPLORE_TRACKS.length;
          this.syncMusic();
        };
      } else if (this.currentMusicState === 'MORKAEL_EXPLORE') {
        this.musicAudio.loop = false;
        this.musicAudio.onended = () => {
          if (this.currentMusicState !== 'MORKAEL_EXPLORE' || this.tavernActive || this.muted) return;
          this.morKaelTrackIdx = (this.morKaelTrackIdx + 1) % MORKAEL_EXPLORE_TRACKS.length;
          this.syncMusic();
        };
      } else {
        this.musicAudio.loop = true;
      }
    }
    void this.musicAudio.play().catch(() => {});
  }

  private syncAmbience(): void {
    if (
      this.muted ||
      !this.ambienceEnabled ||
      this.currentAmbienceState === 'NONE' ||
      !this.unlocked
    ) {
      if (this.ambienceAudio) {
        this.ambienceAudio.pause();
      }
      return;
    }
    const url = AMBIENCE_URLS[this.currentAmbienceState];
    if (!this.ambienceAudio || !this.ambienceAudio.src.endsWith(url)) {
      if (this.ambienceAudio) this.ambienceAudio.pause();
      this.ambienceAudio = new Audio(url);
      this.ambienceAudio.loop = true;
      this.ambienceAudio.volume = 0.22;
    }
    void this.ambienceAudio.play().catch(() => {});
  }

  private playClip(url: string, volume = 0.5): void {
    if (this.muted || !this.unlocked) return;
    // Polyphonic SFX pool (up to 6 overlapping channels) so clashes, roars & hurt sounds never cut each other off!
    if (this.activeSfxPool.length >= 6) {
      const oldest = this.activeSfxPool.shift();
      if (oldest) {
        oldest.pause();
        oldest.currentTime = 0;
      }
    }
    const audio = new Audio(url);
    audio.volume = Math.max(0, Math.min(1, volume));
    const cleanup = () => {
      const idx = this.activeSfxPool.indexOf(audio);
      if (idx !== -1) this.activeSfxPool.splice(idx, 1);
    };
    audio.addEventListener('ended', cleanup, { once: true });
    audio.addEventListener('error', cleanup, { once: true });
    this.activeSfxPool.push(audio);
    void audio.play().catch(cleanup);
  }

  /** Smoothly dip combat music briefly so Crits, Hero Coins & heavy impacts punch through cleanly */
  duckMusic(durationMs = 900, duckVolume = 0.1): void {
    if (this.muted || !this.musicAudio || this.musicAudio.paused) return;
    if (this.musicDuckTimer) {
      clearTimeout(this.musicDuckTimer);
      this.musicDuckTimer = null;
    }
    this.musicAudio.volume = Math.min(this.musicBaseVolume, duckVolume);
    this.musicDuckTimer = setTimeout(() => {
      this.musicDuckTimer = null;
      if (this.musicAudio && !this.muted) {
        this.musicAudio.volume = this.musicBaseVolume;
      }
    }, durationMs);
  }

  playWarHorn(): void {
    if (this.muted || !this.unlocked) return;
    // Dedicated uninterruptible channel so combat SFX never cuts off the battle-start war horn
    const audio = new Audio('/assets/audio/sfx/sfx-warhorn.mp3');
    audio.volume = 0.48;
    void audio.play().catch(() => {});
  }

  playVictory(onEnded?: () => void): void {
    if (this.muted || !this.unlocked) {
      onEnded?.();
      return;
    }
    // Pause background music so the full 4.05s victory fanfare shines uninterrupted
    this.setMusicState('NONE');
    this.setAmbienceState('NONE');

    // NEVER cut off or restart a victory horn that is already playing!
    if (this.fanfarePlaying) {
      if (onEnded) this.fanfareEndCallbacks.push(onEnded);
      return;
    }

    this.fanfarePlaying = true;
    if (onEnded) this.fanfareEndCallbacks.push(onEnded);

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      this.fanfarePlaying = false;
      this.fanfareSource = null;
      this.fanfareAudio = null;
      const cbs = this.fanfareEndCallbacks.splice(0);
      cbs.forEach((cb) => cb());
    };

    // Prefer pre-decoded Web Audio buffer (zero Safari/Chrome stall or buffering cut-out!)
    const ctx = this.ensureContext();
    if (ctx && this.fanfareBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.fanfareBuffer;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.68, ctx.currentTime);
      src.connect(gain);
      gain.connect(ctx.destination);
      this.fanfareSource = src;
      src.onended = finish;
      src.start(0);
      return;
    }

    // Fallback to HTMLAudioElement if buffer hasn't decoded yet (and preload for next time)
    this.preloadVictoryBuffer();
    const audio = new Audio('/assets/audio/sfx/sfx-victory-full.mp3');
    audio.volume = 0.65;
    this.fanfareAudio = audio;
    audio.addEventListener('ended', finish, { once: true });
    audio.addEventListener('error', finish, { once: true });
    void audio.play().catch(finish);
  }

  playLoot(): void {
    this.playClip('/assets/audio/sfx/sfx-loot.mp3', 0.5);
  }

  /** Rarity-tiered drop feedback: subtle clink -> bright chime -> harp glissando -> choir + bass boom! */
  playLootReveal(highestRarity: LootRarity): void {
    if (this.muted || !this.unlocked) return;
    if (highestRarity === 'GOLD') {
      this.duckMusic(1400, 0.08);
      this.playCritBassDrop();
      this.playClip('/assets/audio/sfx/sfx-choir.mp3', 0.6);
      setTimeout(() => this.playClip('/assets/audio/sfx/sfx-hero-coin.mp3', 0.52), 220);
    } else if (highestRarity === 'PURPLE') {
      this.duckMusic(1000, 0.11);
      this.playClip('/assets/audio/sfx/sfx-hero-coin.mp3', 0.54);
    } else if (highestRarity === 'BLUE') {
      this.playClip('/assets/audio/sfx/sfx-loot.mp3', 0.54);
    } else {
      this.playClip('/assets/audio/sfx/sfx-loot.mp3', 0.4);
    }
  }

  /** Crisp anvil ring + steel clang when tempering, reforging, or infusing gear at the Town Forge */
  playForgeHammer(): void {
    if (this.muted || !this.unlocked) return;
    this.playClip('/assets/audio/sfx/sfx-sword-clash.mp3', 0.48);
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1480, now);
    osc.frequency.exponentialRampToValueAtTime(1240, now + 0.45);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  playPotion(): void {
    const now = Date.now();
    if (now - this.lastPotionSfxAt < 380) return;
    this.lastPotionSfxAt = now;
    this.playClip('/assets/audio/sfx/sfx-potion.mp3', 0.52);
  }

  /** Plays Helen's comforting Wick voiceline when a defeated party wakes up back in Wick */
  playWickDefeatVoice(): void {
    if (this.muted || !this.unlocked || this.backgroundSuspended) return;
    if (this.tavernVoiceAudio) {
      this.tavernVoiceAudio.pause();
      this.tavernVoiceAudio = null;
    }
    const audio = new Audio('/assets/audio/voices/wick/wick-helen.mp3');
    audio.volume = 0.72;
    audio.onended = () => {
      if (this.tavernVoiceAudio === audio) this.tavernVoiceAudio = null;
    };
    this.tavernVoiceAudio = audio;
    void audio.play().catch(() => {});
  }

  playEquip(): void {
    this.playClip('/assets/audio/sfx/sfx-equip.mp3', 0.48);
  }

  playCarriage(): void {
    this.playClip('/assets/audio/sfx/sfx-carriage.mp3', 0.56);
  }

  playWerewolf(): void {
    this.playClip('/assets/audio/sfx/sfx-werewolf.mp3', 0.55);
  }

  playTransform(): void {
    this.playClip('/assets/audio/sfx/sfx-transform.mp3', 0.58);
  }

  playChoir(): void {
    this.playClip('/assets/audio/sfx/sfx-choir.mp3', 0.54);
  }

  playDemonLaugh(): void {
    this.playClip('/assets/audio/sfx/sfx-demon-laugh.mp3', 0.52);
  }

  playSinisterOmen(): void {
    this.playClip('/assets/audio/sfx/sfx-sinister-omen.mp3', 0.5);
  }

  /** Crisp cathedral bell chime for Cleric Radiant strikes vs Undead & Consecrate Combos */
  playRadiantBell(): void {
    if (this.muted || !this.unlocked || this.backgroundSuspended) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [587.33, 880, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(i === 0 ? 0.14 : 0.06, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.68);
    });
  }

  /** Heavy resonant thud + metallic ring for Co-Op Combo Detonations (Shatter / Consecrate / Hunted) */
  playComboDetonate(): void {
    if (this.muted || !this.unlocked || this.backgroundSuspended) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(145, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.22);
    subGain.gain.setValueAtTime(0.24, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.26);
    this.playRadiantBell();
  }

  playIceSpell(): void {
    this.playClip('/assets/audio/sfx/sfx-ice-spell.mp3', 0.52);
  }

  playZoneMove(): void {
    this.playClip('/assets/audio/sfx/sfx-move-step.mp3', 0.42);
  }

  playHeroCoin(): void {
    this.duckMusic(1100, 0.11);
    this.playClip('/assets/audio/sfx/sfx-hero-coin.mp3', 0.54);
  }

  /** Crisp subtle unsheathe / lock-on click when arming a combat ability */
  playAbilityArm(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.055);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  /** Warm two-note chime when control transitions to your character's turn */
  playTurnStart(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25].forEach((freq, idx) => {
      const t = now + idx * 0.095;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  /** Synthesized bowstring twang + arrow whistle for ballistic ranged attacks */
  playBowShot(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1) Taut bowstring twang
    const twang = ctx.createOscillator();
    const tGain = ctx.createGain();
    twang.type = 'sawtooth';
    twang.frequency.setValueAtTime(190, now);
    twang.frequency.exponentialRampToValueAtTime(92, now + 0.14);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(900, now);
    tGain.gain.setValueAtTime(0.18, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    twang.connect(lp);
    lp.connect(tGain);
    tGain.connect(ctx.destination);
    twang.start(now);
    twang.stop(now + 0.17);

    // 2) Crisp arrow air-whistle
    const bufLen = Math.floor(ctx.sampleRate * 0.18);
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufLen) * Math.PI);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2600, now + 0.03);
    bp.frequency.exponentialRampToValueAtTime(1100, now + 0.2);
    bp.Q.setValueAtTime(4.2, now + 0.03);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.22, now + 0.03);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    src.connect(bp);
    bp.connect(nGain);
    nGain.connect(ctx.destination);
    src.start(now + 0.03);
  }

  /** Deep sub-bass cinematic punch layered onto Crits and Final Blows */
  playCritBassDrop(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.42);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.46);
  }

  /** Low ominous thump when a Zone AoE / Knockback / Pull triggers */
  playZoneWarning(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(88, now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 0.35);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  /** Eerie binaural horror whispers loop for the dramatic d12 Fate Roll */
  startDeathAtmosphere(): void {
    if (this.muted || !this.unlocked) return;
    if (this.musicAudio) this.musicAudio.pause();
    if (this.ambienceAudio) this.ambienceAudio.pause();
    if (!this.deathWhispersAudio) {
      this.deathWhispersAudio = new Audio('/assets/audio/ambience/amb-death-whispers.mp3');
      this.deathWhispersAudio.loop = true;
      this.deathWhispersAudio.volume = 0.44;
    }
    void this.deathWhispersAudio.play().catch(() => {});
  }

  stopDeathAtmosphere(): void {
    if (this.deathWhispersAudio) {
      this.deathWhispersAudio.pause();
      this.deathWhispersAudio.currentTime = 0;
      this.deathWhispersAudio = null;
    }
    this.syncMusic();
    this.syncAmbience();
  }

  /** Deep sub-bass cinematic lub-dub heartbeat synced to the decelerating d12 Fate Die */
  playHeartbeat(intensity = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const gainScale = Math.min(0.42, 0.24 * intensity);

    const pulse = (offset: number, startHz: number, endHz: number, amp: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startHz, now + offset);
      osc.frequency.exponentialRampToValueAtTime(endHz, now + offset + 0.14);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(amp, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.19);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.21);
    };

    // Lub ... dub
    pulse(0, 62, 34, gainScale);
    pulse(0.18, 52, 28, gainScale * 0.78);
  }

  /** Pure, natural voice playback — zero ghost/reverb filter */
  playGhostVoice(url: string, volume = 0.62): void {
    if (this.muted || !this.unlocked) return;
    // Stop any currently playing ambient or patron voice line so voices never overlap
    if (this.tavernVoiceTimer) {
      clearTimeout(this.tavernVoiceTimer);
      this.tavernVoiceTimer = null;
    }
    if (this.tavernVoiceAudio) {
      this.tavernVoiceAudio.pause();
      this.tavernVoiceAudio.onended = null;
      this.tavernVoiceAudio.onerror = null;
      this.tavernVoiceAudio = null;
    }
    const audio = new Audio(url);
    audio.volume = Math.max(0, Math.min(1, volume));
    audio.onended = () => {
      if (this.tavernVoiceAudio === audio) this.tavernVoiceAudio = null;
      if (this.tavernActive && this.tavernVoicePool !== 'NONE') {
        this.scheduleNextTavernVoice(false);
      }
    };
    audio.onerror = () => {
      if (this.tavernVoiceAudio === audio) this.tavernVoiceAudio = null;
      if (this.tavernActive && this.tavernVoicePool !== 'NONE') {
        this.scheduleNextTavernVoice(false);
      }
    };
    this.tavernVoiceAudio = audio;
    void audio.play().catch(() => {
      if (this.tavernVoiceAudio === audio) this.tavernVoiceAudio = null;
      if (this.tavernActive && this.tavernVoicePool !== 'NONE') {
        this.scheduleNextTavernVoice(false);
      }
    });
  }

  getTavernTrackTitle(): string {
    return TAVERN_PLAYLIST[this.tavernTrackIdx]?.title ?? 'Celtics in Disguise';
  }

  onTavernTrackChange(cb: (title: string) => void): () => void {
    this.tavernTrackListeners.add(cb);
    return () => this.tavernTrackListeners.delete(cb);
  }

  private emitTavernTrack(): void {
    const title = this.getTavernTrackTitle();
    for (const cb of this.tavernTrackListeners) cb(title);
  }

  private applyTavernVolumes(): void {
    const master = this.muted ? 0 : this.tavernVolume;
    if (this.tavernMusicAudio) this.tavernMusicAudio.volume = Math.min(1, master * 0.42);
    if (this.tavernWallaAudio) this.tavernWallaAudio.volume = Math.min(1, master * 0.34);
    if (this.tavernVoiceAudio) {
      this.tavernVoiceAudio.volume = this.tavernChatterMuted ? 0 : Math.min(1, master * 0.78);
    }
  }

  private playCurrentTavernTrack(): void {
    if (!this.tavernActive) return;
    if (this.tavernMusicAudio) {
      this.tavernMusicAudio.pause();
      this.tavernMusicAudio.onended = null;
    }
    const track = TAVERN_PLAYLIST[this.tavernTrackIdx];
    const audio = new Audio(track.url);
    audio.volume = this.muted ? 0 : Math.min(1, this.tavernVolume * 0.42);
    audio.onended = () => {
      if (!this.tavernActive) return;
      this.tavernTrackIdx = (this.tavernTrackIdx + 1) % TAVERN_PLAYLIST.length;
      this.playCurrentTavernTrack();
    };
    this.tavernMusicAudio = audio;
    this.emitTavernTrack();
    void audio.play().catch(() => {});
  }

  private tavernVoicePool: TavernVoicePool = 'CROOKED_RAVEN';

  private scheduleNextTavernVoice(initial = false): void {
    if (!this.tavernActive || this.tavernVoicePool === 'NONE') return;
    const pool = this.tavernVoicePool === 'WICK' ? WICK_VOICE_CLIPS : CROOKED_RAVEN_VOICE_CLIPS;
    if (pool.length === 0) return;
    if (this.tavernVoiceTimer) clearTimeout(this.tavernVoiceTimer);
    // Wick: quick warm greeting (~1.2s) then relaxed 18-30s chatter; Crooked Raven: 4-8s then 12-22s
    const delayMs =
      this.tavernVoicePool === 'WICK'
        ? initial
          ? 1200
          : 18000 + Math.floor(Math.random() * 12000)
        : initial
          ? 4000 + Math.floor(Math.random() * 4000)
          : 12000 + Math.floor(Math.random() * 10000);
    this.tavernVoiceTimer = setTimeout(() => {
      this.tavernVoiceTimer = null;
      if (!this.tavernActive || this.tavernVoicePool === 'NONE') return;
      if (!this.muted && !this.tavernChatterMuted && this.unlocked) {
        let idx = Math.floor(Math.random() * pool.length);
        if (pool.length > 1 && idx === this.lastTavernVoiceIdx) {
          idx = (idx + 1) % pool.length;
        }
        this.lastTavernVoiceIdx = idx;
        const audio = new Audio(pool[idx]);
        audio.volume = Math.min(1, this.tavernVolume * 0.78);
        audio.onended = () => {
          if (this.tavernVoiceAudio === audio) this.tavernVoiceAudio = null;
          this.scheduleNextTavernVoice(false);
        };
        audio.onerror = () => {
          if (this.tavernVoiceAudio === audio) this.tavernVoiceAudio = null;
          this.scheduleNextTavernVoice(false);
        };
        this.tavernVoiceAudio = audio;
        void audio.play().catch(() => {
          this.scheduleNextTavernVoice(false);
        });
      } else {
        this.scheduleNextTavernVoice(false);
      }
    }, delayMs);
  }

  startTavernLounge(volume = 0.55, voicePool: TavernVoicePool = 'CROOKED_RAVEN'): void {
    if (this.tavernActive) return;
    this.tavernActive = true;
    this.tavernVolume = volume;
    this.tavernVoicePool = voicePool;
    this.lastTavernVoiceIdx = -1;
    this.unlocked = true;
    // Pause regular overland/dungeon audio cleanly
    if (this.musicAudio) this.musicAudio.pause();
    if (this.ambienceAudio) this.ambienceAudio.pause();

    // Rotating 4-track tavern music (starts with Celtics in Disguise)
    this.playCurrentTavernTrack();

    // Optional soft tavern walla layer (gracefully silent if file not yet added)
    const walla = new Audio('/assets/audio/ambience/amb-tavern-walla.mp3');
    walla.loop = true;
    walla.volume = this.muted ? 0 : Math.min(1, this.tavernVolume * 0.34);
    walla.onerror = () => {
      if (this.tavernWallaAudio === walla) this.tavernWallaAudio = null;
    };
    this.tavernWallaAudio = walla;
    void walla.play().catch(() => {});

    // Start the selected tavern's exclusive voiceline rotation
    if (voicePool !== 'NONE') {
      this.scheduleNextTavernVoice(true);
    }
  }

  stopTavernLounge(): void {
    if (!this.tavernActive) return;
    this.tavernActive = false;
    if (this.tavernVoiceTimer) {
      clearTimeout(this.tavernVoiceTimer);
      this.tavernVoiceTimer = null;
    }
    if (this.tavernMusicAudio) {
      this.tavernMusicAudio.pause();
      this.tavernMusicAudio.onended = null;
      this.tavernMusicAudio = null;
    }
    if (this.tavernWallaAudio) {
      this.tavernWallaAudio.pause();
      this.tavernWallaAudio = null;
    }
    if (this.tavernVoiceAudio) {
      this.tavernVoiceAudio.pause();
      this.tavernVoiceAudio = null;
    }
    this.syncMusic();
    this.syncAmbience();
  }

  setTavernVolume(volume: number): void {
    this.tavernVolume = Math.max(0, Math.min(1, volume));
    this.applyTavernVolumes();
  }

  setTavernChatterMuted(muted: boolean): void {
    this.tavernChatterMuted = muted;
    this.applyTavernVolumes();
  }

  nextTavernTrack(): string {
    this.tavernTrackIdx = (this.tavernTrackIdx + 1) % TAVERN_PLAYLIST.length;
    if (this.tavernActive) {
      this.playCurrentTavernTrack();
    }
    return this.getTavernTrackTitle();
  }

  playDiceRoll(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Pre-generate a short crisp white-noise buffer for bone/wood impact clicks
    const bufLen = Math.floor(ctx.sampleRate * 0.04);
    const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.22));
    }

    // 9 tactile bounces that tumble fast then decelerate to a final settle clack
    const offsets = [0.0, 0.075, 0.145, 0.225, 0.315, 0.42, 0.545, 0.69, 0.85];
    const volumes = [0.34, 0.28, 0.32, 0.26, 0.24, 0.2, 0.17, 0.14, 0.22];

    offsets.forEach((off, idx) => {
      const t = now + off;
      const vol = volumes[idx];

      // 1) Crisp high-frequency clack (bandpass noise)
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1900 + (idx % 4) * 520 + Math.random() * 260, t);
      bp.Q.setValueAtTime(2.6, t);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(vol, t);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.036);
      src.connect(bp);
      bp.connect(nGain);
      nGain.connect(ctx.destination);
      src.start(t);

      // 2) Woody resonant body tap
      const osc = ctx.createOscillator();
      const oGain = ctx.createGain();
      osc.type = 'triangle';
      const pitch = idx === offsets.length - 1 ? 620 : 820 + (idx % 3) * 190 + Math.random() * 90;
      osc.frequency.setValueAtTime(pitch, t);
      osc.frequency.exponentialRampToValueAtTime(220, t + 0.028);
      oGain.gain.setValueAtTime(vol * 0.42, t);
      oGain.gain.exponentialRampToValueAtTime(0.001, t + 0.032);
      osc.connect(oGain);
      oGain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.035);
    });
  }

  playCombatEvent(evt: CombatEvent, options?: { skipDuelCheck?: boolean; targetHeroPortraitId?: string }): void {
    if (this.muted) return;

    if (evt.vfxKind === 'MOVE') {
      this.playZoneMove();
      return;
    }

    const isDuelClash =
      !options?.skipDuelCheck &&
      (evt.actorSide === 'HERO' || evt.actorSide === 'ENEMY') &&
      Boolean(evt.targetId || evt.targetIds?.[0]) &&
      evt.vfxKind !== 'HEAL_PRAYER' &&
      evt.vfxKind !== 'RECOVERY' &&
      evt.vfxKind !== 'HAZARD';

    // Duel Clash audio (dice clatter + impact + pain) syncs cleanly inside DuelClashOverlay
    if (isDuelClash) return;

    if (options?.skipDuelCheck && (evt.actorSide === 'HERO' || evt.actorSide === 'ENEMY') && (evt.targetId || evt.targetIds?.[0])) {
      this.playClashImpact(evt, options.targetHeroPortraitId);
      return;
    }

    if (evt.d20Roll !== undefined || evt.effortRoll !== undefined) {
      this.playDiceRoll();
    }

    const delayMs = evt.d20Roll !== undefined ? 450 : 20;

    setTimeout(() => {
      if (evt.vfxKind === 'HAZARD' || evt.vfxKind === 'DYING') {
        this.playTensionGong();
        return;
      }

      if (evt.spellLost) {
        const isPrayer = evt.vfxKind === 'PRAYER' || evt.vfxKind === 'HEAL_PRAYER';
        this.playSpellFizzle(isPrayer ? 'PRAYER' : 'SPELL');
        return;
      }

      if (evt.vfxKind === 'HEAL_PRAYER' || evt.vfxKind === 'RECOVERY') {
        this.playClip('/assets/audio/sfx/sfx-heal-prayer.mp3', 0.5);
        return;
      }

      if (evt.actorSide === 'ENEMY') {
        this.playClip(this.getMonsterSfxUrl(evt.actorName), 0.5);
        if (evt.isHit) {
          setTimeout(() => this.playClip('/assets/audio/sfx/sfx-hero-hurt.mp3', 0.4), 180);
        }
        return;
      }

      if (evt.isCrit) {
        this.playClip(
          Math.random() < 0.5 ? '/assets/audio/sfx/sfx-warcry.mp3' : '/assets/audio/sfx/sfx-knight-yell.mp3',
          0.55
        );
        return;
      }

      if (evt.vfxKind === 'RANGED_SPELL') {
        const isFrost = /\b(frost|ice|blizzard|chill|glacial|freeze|cold)\b/i.test(evt.summary);
        this.playClip(isFrost ? '/assets/audio/sfx/sfx-ice-spell.mp3' : '/assets/audio/sfx/sfx-spell-arcane.mp3', 0.5);
      } else if (evt.vfxKind === 'PRAYER') {
        this.playClip('/assets/audio/sfx/sfx-prayer-smite.mp3', 0.48);
      } else if (evt.vfxKind === 'MELEE' || evt.vfxKind === 'BALLISTIC') {
        this.playClip('/assets/audio/sfx/sfx-melee.mp3', 0.52);
      }
    }, delayMs);
  }

  private getMonsterSfxUrl(name: string): string {
    const lower = name.toLowerCase();
    if (lower.includes('griselda') || lower.includes('blood-jar') || lower.includes('crone')) {
      return '/assets/audio/sfx/sfx-witch-laugh.mp3';
    }
    if (lower.includes('boggart')) {
      return '/assets/audio/sfx/sfx-boggart-screech.mp3';
    }
    if (lower.includes('shear-sister')) {
      return '/assets/audio/sfx/sfx-witch-whisper.mp3';
    }
    if (lower.includes('werewolf') || lower.includes('lycan') || lower.includes('stalker')) {
      return '/assets/audio/sfx/sfx-werewolf.mp3';
    }
    if (lower.includes('vampire') || lower.includes('aristocrat') || lower.includes('demon') || lower.includes('fiend')) {
      return '/assets/audio/sfx/sfx-demon-laugh.mp3';
    }
    if (lower.includes('bear') || lower.includes('grimfang') || lower.includes('boar')) {
      return '/assets/audio/sfx/sfx-bear.mp3';
    }
    if (lower.includes('drake') || lower.includes('dragon') || lower.includes('wyrm') || lower.includes('ogre')) {
      return '/assets/audio/sfx/sfx-drake-roar.mp3';
    }
    if (lower.includes('belcher') || lower.includes('plague')) {
      return '/assets/audio/sfx/sfx-dark-impact.mp3';
    }
    if (lower.includes('valkor') || lower.includes('skarr') || lower.includes('kragos') || lower.includes('ignis')) {
      return '/assets/audio/sfx/sfx-boss-roar.mp3';
    }
    if (lower.includes('wolf') || lower.includes('winterfang')) {
      return '/assets/audio/sfx/sfx-wolf-snarl.mp3';
    }
    if (lower.includes('wraith') || lower.includes('necromancer') || lower.includes('raven')) {
      return '/assets/audio/sfx/sfx-wraith-shriek.mp3';
    }
    if (lower.includes('ghoul') || lower.includes('bog lurker')) {
      return '/assets/audio/sfx/sfx-ghoul-mire.mp3';
    }
    if (lower.includes('troll') || lower.includes('orc') || lower.includes('berserker')) {
      return '/assets/audio/sfx/sfx-troll-roar.mp3';
    }
    if (lower.includes('gargoyle') || lower.includes('golem')) {
      return '/assets/audio/sfx/sfx-gargoyle.mp3';
    }
    if (lower.includes('spider') || lower.includes('venom')) {
      return '/assets/audio/sfx/sfx-spider-hiss.mp3';
    }
    if (lower.includes('sapper') || lower.includes('pyromancer')) {
      return '/assets/audio/sfx/sfx-blast-impact.mp3';
    }
    if (lower.includes('shaman') || lower.includes('hag')) {
      return '/assets/audio/sfx/sfx-hex-curse.mp3';
    }
    if (lower.includes('goblin')) {
      return '/assets/audio/sfx/sfx-goblin-atk.mp3';
    }
    if (lower.includes('bone') || lower.includes('risen') || lower.includes('skeleton')) {
      return '/assets/audio/sfx/sfx-skeleton.mp3';
    }
    return '/assets/audio/sfx/sfx-spell-dark.mp3';
  }

  playClashImpact(evt: CombatEvent, targetHeroPortraitId?: string): void {
    if (this.muted) return;

    if (!evt.isHit) {
      // Crisp blade-swing / miss whoosh (distinct from a solid hit!)
      if (evt.vfxKind === 'BALLISTIC') {
        this.playBowShot();
      } else {
        this.playClip('/assets/audio/sfx/sfx-blade-whoosh.mp3', 0.44);
      }
      return;
    }

    const isMultiTarget = Boolean(evt.targetIds && evt.targetIds.length > 1);

    if (evt.isFinalBlow) {
      // Heavy bass drop + steel clash + warcry on the killing blow; full Victory Fanfare plays via onFinalBlowImpact
      this.duckMusic(1100, 0.08);
      this.playCritBassDrop();
      if (evt.vfxKind === 'BALLISTIC') {
        this.playBowShot();
      } else {
        this.playClip('/assets/audio/sfx/sfx-sword-clash.mp3', 0.62);
      }
      setTimeout(() => this.playClip('/assets/audio/sfx/sfx-warcry.mp3', 0.55), 160);
      return;
    }

    if (evt.actorSide === 'ENEMY') {
      this.playClip(this.getMonsterSfxUrl(evt.actorName), 0.54);
      if (isMultiTarget) {
        this.duckMusic(850, 0.11);
        this.playZoneWarning();
        setTimeout(() => this.playClip('/assets/audio/sfx/sfx-dark-impact.mp3', 0.48), 90);
      }
    } else if (evt.isCrit) {
      this.duckMusic(950, 0.1);
      this.playCritBassDrop();
      if (evt.vfxKind === 'BALLISTIC') {
        this.playBowShot();
      } else {
        this.playClip('/assets/audio/sfx/sfx-sword-clash.mp3', 0.62);
      }
      const yell = Math.random() < 0.5 ? '/assets/audio/sfx/sfx-warcry.mp3' : '/assets/audio/sfx/sfx-knight-yell.mp3';
      setTimeout(() => this.playClip(yell, 0.52), 140);
    } else if (evt.vfxKind === 'BALLISTIC') {
      this.playBowShot();
    } else if (evt.vfxKind === 'RANGED_SPELL') {
      const isFrost = /\b(frost|ice|blizzard|chill|glacial|freeze|cold)\b/i.test(evt.summary);
      this.playClip(isFrost ? '/assets/audio/sfx/sfx-ice-spell.mp3' : '/assets/audio/sfx/sfx-spell-arcane.mp3', 0.52);
      if (isMultiTarget) {
        setTimeout(() => this.playClip('/assets/audio/sfx/sfx-dark-impact.mp3', 0.42), 110);
      }
    } else if (evt.vfxKind === 'PRAYER') {
      this.playClip('/assets/audio/sfx/sfx-prayer-smite.mp3', 0.5);
    } else {
      this.playClip('/assets/audio/sfx/sfx-sword-clash.mp3', 0.56);
    }

    // Target pain sound synced to impact shake (randomized variations from Sounds of Pain)
    if (evt.actorSide === 'ENEMY') {
      const femaleIds = new Set([
        'warrior-1',
        'warrior-3',
        'warrior-5',
        'ranger-0',
        'ranger-1',
        'ranger-3',
        'ranger-5',
        'cleric-1',
        'cleric-3',
        'cleric-5',
        'cleric-default',
        'mage-5',
        'mage-default',
      ]);
      const isFemale = Boolean(targetHeroPortraitId && femaleIds.has(targetHeroPortraitId));
      const hurtClip = isFemale
        ? Math.random() < 0.5
          ? '/assets/audio/sfx/sfx-hurt-female.mp3'
          : '/assets/audio/sfx/sfx-hurt-female-2.mp3'
        : Math.random() < 0.5
          ? '/assets/audio/sfx/sfx-hurt-male.mp3'
          : '/assets/audio/sfx/sfx-hurt-male-2.mp3';
      setTimeout(() => this.playClip(hurtClip, 0.52), 160);
    } else {
      setTimeout(() => this.playClip('/assets/audio/sfx/sfx-goblin-hurt.mp3', 0.46), 160);
    }
  }

  playSpellFizzle(kind: 'SPELL' | 'PRAYER'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === 'PRAYER' ? 'triangle' : 'sawtooth';
    const startFreq = kind === 'PRAYER' ? 392 : 520;
    const endFreq = kind === 'PRAYER' ? 146 : 95;
    osc.frequency.setValueAtTime(startFreq, t);
    osc.frequency.exponentialRampToValueAtTime(endFreq, t + 0.42);
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(t);
    osc.stop(t + 0.46);
  }

  playBarkCue(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Soft parchment-flicker noise burst (short, airy, non-intrusive)
    const sampleCount = Math.floor(ctx.sampleRate * 0.09);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      const env = Math.sin((i / sampleCount) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.45;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1650, t);
    filter.Q.setValueAtTime(1.4, t);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.08, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.onended = () => {
      noise.disconnect();
      filter.disconnect();
      noiseGain.disconnect();
    };
    noise.start(t);

    // Subtle warm muted chime undertone
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(523.25, t + 0.02);
    osc.frequency.exponentialRampToValueAtTime(659.25, t + 0.14);
    oscGain.gain.setValueAtTime(0.001, t);
    oscGain.gain.linearRampToValueAtTime(0.045, t + 0.03);
    oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.onended = () => {
      osc.disconnect();
      oscGain.disconnect();
    };
    osc.start(t);
    osc.stop(t + 0.24);
  }

  playHeavyImpactThump(intensity: 'HEAVY' | 'MASSIVE' = 'HEAVY'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const isMassive = intensity === 'MASSIVE';

    // Deep sub-bass impact thump (Hades-style hit weight)
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(isMassive ? 98 : 84, t);
    sub.frequency.exponentialRampToValueAtTime(32, t + (isMassive ? 0.24 : 0.17));
    subGain.gain.setValueAtTime(isMassive ? 0.32 : 0.22, t);
    subGain.gain.exponentialRampToValueAtTime(0.001, t + (isMassive ? 0.26 : 0.19));
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.onended = () => {
      sub.disconnect();
      subGain.disconnect();
    };
    sub.start(t);
    sub.stop(t + (isMassive ? 0.28 : 0.21));

    // Crisp transient crack right on the hit-stop frame
    const crackLen = Math.floor(ctx.sampleRate * 0.045);
    const buf = ctx.createBuffer(1, crackLen, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < crackLen; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / crackLen, 2.2);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isMassive ? 1400 : 1050, t);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(isMassive ? 0.22 : 0.15, t);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.onended = () => {
      noise.disconnect();
      filter.disconnect();
      nGain.disconnect();
    };
    noise.start(t);
  }

  playTensionGong(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 1.1);
    gain.gain.setValueAtTime(0.22, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 1.25);
  }
}

export const soundEngine = new SoundEngine();
