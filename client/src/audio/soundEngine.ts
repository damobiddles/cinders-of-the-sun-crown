import type { CombatEvent } from '@four-zones/shared';

export type MusicState = 'NONE' | 'EXPLORE' | 'COMBAT' | 'BOSS';
export type AmbienceState = 'NONE' | 'DUNGEON' | 'SANCTUM';

const MUSIC_URLS: Record<Exclude<MusicState, 'NONE'>, string> = {
  EXPLORE: '/assets/audio/music-explore.mp3',
  COMBAT: '/assets/audio/music-combat.mp3',
  BOSS: '/assets/audio/music-boss.mp3',
};

const AMBIENCE_URLS: Record<Exclude<AmbienceState, 'NONE'>, string> = {
  DUNGEON: '/assets/audio/amb-dungeon.mp3',
  SANCTUM: '/assets/audio/amb-sanctum.mp3',
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicEnabled = true;
  private ambienceEnabled = true;
  private unlocked = false;

  private currentMusicState: MusicState = 'NONE';
  private combatTrackIdx = 0;
  private currentAmbienceState: AmbienceState = 'NONE';
  private musicAudio: HTMLAudioElement | null = null;
  private ambienceAudio: HTMLAudioElement | null = null;
  private activeSfxAudio: HTMLAudioElement | null = null;
  private fanfareAudio: HTMLAudioElement | null = null;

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
    this.ensureContext();
    this.syncMusic();
    this.syncAmbience();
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
    if (muted && this.fanfareAudio) {
      this.fanfareAudio.pause();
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

  setMusicState(state: MusicState): void {
    if (this.currentMusicState === state) return;
    if (state === 'COMBAT') {
      this.combatTrackIdx = (this.combatTrackIdx + 1) % 3;
    }
    this.currentMusicState = state;
    this.syncMusic();
  }

  setAmbienceState(state: AmbienceState): void {
    if (this.currentAmbienceState === state) return;
    this.currentAmbienceState = state;
    this.syncAmbience();
  }

  private syncMusic(): void {
    if (this.muted || !this.musicEnabled || this.currentMusicState === 'NONE' || !this.unlocked) {
      if (this.musicAudio) {
        this.musicAudio.pause();
      }
      return;
    }
    const combatTracks = [
      '/assets/audio/music-combat-1.mp3',
      '/assets/audio/music-combat-2.mp3',
      '/assets/audio/music-combat-3.mp3',
    ];
    const url =
      this.currentMusicState === 'COMBAT'
        ? combatTracks[this.combatTrackIdx % combatTracks.length]
        : MUSIC_URLS[this.currentMusicState];
    if (!this.musicAudio || !this.musicAudio.src.endsWith(url)) {
      if (this.musicAudio) this.musicAudio.pause();
      this.musicAudio = new Audio(url);
      this.musicAudio.loop = true;
      this.musicAudio.volume = 0.26;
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
    if (this.activeSfxAudio) {
      this.activeSfxAudio.pause();
      this.activeSfxAudio.currentTime = 0;
    }
    const audio = new Audio(url);
    audio.volume = volume;
    this.activeSfxAudio = audio;
    void audio.play().catch(() => {});
  }

  playWarHorn(): void {
    this.playClip('/assets/audio/sfx-warhorn.mp3', 0.48);
  }

  playVictory(onEnded?: () => void): void {
    if (this.muted || !this.unlocked) {
      onEnded?.();
      return;
    }
    // Pause background music so the full victory fanfare shines uninterrupted
    this.setMusicState('NONE');
    if (this.fanfareAudio) {
      this.fanfareAudio.pause();
      this.fanfareAudio.currentTime = 0;
    }
    const audio = new Audio('/assets/audio/sfx-victory.mp3');
    audio.volume = 0.6;
    this.fanfareAudio = audio;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      if (this.fanfareAudio === audio) {
        this.fanfareAudio = null;
      }
      onEnded?.();
    };
    audio.addEventListener('ended', finish, { once: true });
    audio.addEventListener('error', finish, { once: true });
    void audio.play().catch(finish);
  }

  playLoot(): void {
    this.playClip('/assets/audio/sfx-loot.mp3', 0.5);
  }

  playGhostVoice(url: string): void {
    if (this.muted || !this.unlocked) return;
    const ctx = this.ensureContext();
    const audio = new Audio(url);
    audio.volume = 0.72;
    if (ctx) {
      try {
        const src = ctx.createMediaElementSource(audio);
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1150;
        filter.Q.value = 0.7;

        const dry = ctx.createGain();
        dry.gain.value = 0.85;

        const delay = ctx.createDelay();
        delay.delayTime.value = 0.16;
        const wet = ctx.createGain();
        wet.gain.value = 0.38;

        src.connect(filter);
        filter.connect(dry);
        dry.connect(ctx.destination);
        filter.connect(delay);
        delay.connect(wet);
        wet.connect(ctx.destination);
      } catch {
        // Fallback to direct playback if media element source fails
      }
    }
    void audio.play().catch(() => {});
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

  playCombatEvent(evt: CombatEvent): void {
    if (this.muted) return;

    const isDuelClash =
      (evt.actorSide === 'HERO' || evt.actorSide === 'ENEMY') &&
      Boolean(evt.targetId) &&
      evt.vfxKind !== 'HEAL_PRAYER' &&
      evt.vfxKind !== 'MOVE' &&
      evt.vfxKind !== 'RECOVERY';

    // Duel Clash audio (dice clatter + sword clash + pain) syncs cleanly inside DuelClashOverlay
    if (isDuelClash) return;

    if (evt.d20Roll !== undefined || evt.effortRoll !== undefined) {
      this.playDiceRoll();
    }

    const delayMs = evt.d20Roll !== undefined ? 450 : 20;

    setTimeout(() => {
      if (evt.vfxKind === 'HAZARD' || evt.vfxKind === 'DYING') {
        this.playTensionGong();
        return;
      }

      if (evt.vfxKind === 'HEAL_PRAYER' || evt.vfxKind === 'RECOVERY') {
        this.playClip('/assets/audio/sfx-heal-prayer.mp3', 0.5);
        return;
      }

      if (evt.actorSide === 'ENEMY') {
        this.playClip(this.getMonsterSfxUrl(evt.actorName), 0.5);
        if (evt.isHit) {
          setTimeout(() => this.playClip('/assets/audio/sfx-hero-hurt.mp3', 0.4), 180);
        }
        return;
      }

      if (evt.isCrit) {
        this.playClip('/assets/audio/sfx-warcry.mp3', 0.55);
        return;
      }

      if (evt.vfxKind === 'RANGED_SPELL') {
        this.playClip('/assets/audio/sfx-spell-arcane.mp3', 0.5);
      } else if (evt.vfxKind === 'PRAYER') {
        this.playClip('/assets/audio/sfx-prayer-smite.mp3', 0.48);
      } else if (evt.vfxKind === 'MELEE' || evt.vfxKind === 'BALLISTIC') {
        this.playClip('/assets/audio/sfx-melee.mp3', 0.52);
      }
    }, delayMs);
  }

  private getMonsterSfxUrl(name: string): string {
    const lower = name.toLowerCase();
    if (lower.includes('griselda') || lower.includes('blood-jar') || lower.includes('crone')) {
      return '/assets/audio/sfx-witch-laugh.mp3';
    }
    if (lower.includes('boggart')) {
      return '/assets/audio/sfx-boggart-screech.mp3';
    }
    if (lower.includes('shear-sister')) {
      return '/assets/audio/sfx-witch-whisper.mp3';
    }
    if (lower.includes('valkor') || lower.includes('skarr') || lower.includes('kragos') || lower.includes('ignis')) {
      return '/assets/audio/sfx-boss-roar.mp3';
    }
    if (lower.includes('wolf') || lower.includes('winterfang') || lower.includes('boar')) {
      return '/assets/audio/sfx-wolf-snarl.mp3';
    }
    if (lower.includes('wraith') || lower.includes('necromancer') || lower.includes('raven')) {
      return '/assets/audio/sfx-wraith-shriek.mp3';
    }
    if (lower.includes('ghoul') || lower.includes('bog lurker')) {
      return '/assets/audio/sfx-ghoul-mire.mp3';
    }
    if (lower.includes('troll') || lower.includes('orc') || lower.includes('berserker')) {
      return '/assets/audio/sfx-troll-roar.mp3';
    }
    if (lower.includes('gargoyle') || lower.includes('golem')) {
      return '/assets/audio/sfx-gargoyle.mp3';
    }
    if (lower.includes('spider') || lower.includes('venom')) {
      return '/assets/audio/sfx-spider-hiss.mp3';
    }
    if (lower.includes('sapper') || lower.includes('pyromancer')) {
      return '/assets/audio/sfx-blast-impact.mp3';
    }
    if (lower.includes('shaman') || lower.includes('hag')) {
      return '/assets/audio/sfx-hex-curse.mp3';
    }
    if (lower.includes('goblin')) {
      return '/assets/audio/sfx-goblin-atk.mp3';
    }
    if (lower.includes('bone') || lower.includes('risen') || lower.includes('skeleton')) {
      return '/assets/audio/sfx-skeleton.mp3';
    }
    return '/assets/audio/sfx-spell-dark.mp3';
  }

  playClashImpact(evt: CombatEvent, targetHeroPortraitId?: string): void {
    if (this.muted) return;

    if (!evt.isHit) {
      // Crisp parry / glancing steel on a miss
      this.playClip('/assets/audio/sfx-sword-clash.mp3', 0.34);
      return;
    }

    if (evt.isFinalBlow) {
      // Heavy steel clash + warcry on the killing blow; full Victory Fanfare plays when Battle Victory opens
      this.playClip('/assets/audio/sfx-sword-clash.mp3', 0.62);
      setTimeout(() => this.playClip('/assets/audio/sfx-warcry.mp3', 0.55), 180);
      return;
    }

    if (evt.actorSide === 'ENEMY') {
      this.playClip(this.getMonsterSfxUrl(evt.actorName), 0.54);
    } else if (evt.isCrit) {
      this.playClip('/assets/audio/sfx-sword-clash.mp3', 0.62);
      setTimeout(() => this.playClip('/assets/audio/sfx-warcry.mp3', 0.52), 140);
    } else if (evt.vfxKind === 'RANGED_SPELL') {
      this.playClip('/assets/audio/sfx-spell-arcane.mp3', 0.5);
    } else if (evt.vfxKind === 'PRAYER') {
      this.playClip('/assets/audio/sfx-prayer-smite.mp3', 0.48);
    } else {
      this.playClip('/assets/audio/sfx-sword-clash.mp3', 0.55);
    }

    // Target pain sound synced to impact shake
    if (evt.actorSide === 'ENEMY') {
      const femaleIds = new Set([
        'warrior-1',
        'warrior-3',
        'ranger-0',
        'ranger-1',
        'ranger-3',
        'cleric-1',
        'cleric-3',
        'cleric-default',
        'mage-default',
      ]);
      const hurtClip =
        targetHeroPortraitId && femaleIds.has(targetHeroPortraitId)
          ? '/assets/audio/sfx-hurt-female.mp3'
          : '/assets/audio/sfx-hurt-male.mp3';
      setTimeout(() => this.playClip(hurtClip, 0.52), 160);
    } else {
      setTimeout(() => this.playClip('/assets/audio/sfx-goblin-hurt.mp3', 0.46), 160);
    }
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
