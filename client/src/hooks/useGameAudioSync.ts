import { useEffect, useRef } from 'react';
import type { BattleVictorySummary, GameRoomState } from '@four-zones/shared';
import { soundEngine, type AmbienceState } from '../audio/soundEngine.ts';

interface UseGameAudioSyncParams {
  room: GameRoomState | null;
  hasLivingBoss: boolean;
  duelQueueLength: number;
  pendingVictory: BattleVictorySummary | null;
  fanfareActive: boolean;
  triggerVictoryHornOnce: (victoryId: string) => void;
  currentTerrain: string | undefined;
  overlandWeather: string | undefined;
  overlandTime: string | undefined;
}

/**
 * Keeps background music and biome/dungeon ambience cleanly synchronized
 * with the current room phase, dungeon (including The Black Spire of Mor-Kael),
 * combat clash state, weather, and time of day.
 */
export function useGameAudioSync({
  room,
  hasLivingBoss,
  duelQueueLength,
  pendingVictory,
  fanfareActive,
  triggerVictoryHornOnce,
  currentTerrain,
  overlandWeather,
  overlandTime,
}: UseGameAudioSyncParams): void {
  const phase = room?.phase;
  const dungeonId = room?.dungeon?.dungeonId;
  const activeCombatMusicRef = useRef<'COMBAT' | 'BOSS' | 'MORKAEL_COMBAT'>('COMBAT');

  useEffect(() => {
    if (!phase || phase === 'LOBBY') {
      soundEngine.setMusicState('NONE');
      soundEngine.setAmbienceState('NONE');
      return;
    }

    // Hold ALL background music silent while the Victory Horn is ringing or Victory Summary is open
    if (fanfareActive) {
      soundEngine.setMusicState('NONE');
      soundEngine.setAmbienceState('NONE');
      return;
    }

    const inMorKael = dungeonId === 'mor_kael';

    // Still showing a combat clash (including Final Blow!) or in active COMBAT: lock active battle music!
    if (duelQueueLength > 0 || phase === 'COMBAT') {
      if (phase === 'COMBAT') {
        activeCombatMusicRef.current = inMorKael
          ? 'MORKAEL_COMBAT'
          : hasLivingBoss
            ? 'BOSS'
            : 'COMBAT';
      }
      soundEngine.setMusicState(activeCombatMusicRef.current);
      soundEngine.setAmbienceState(inMorKael ? 'MORKAEL' : 'SANCTUM');
      return;
    }

    // Fallback: if Victory Summary opened without a Final Blow clash (e.g. Bleed/Poison kill), play horn now
    if (pendingVictory) {
      triggerVictoryHornOnce(pendingVictory.id);
      soundEngine.setMusicState('NONE');
      soundEngine.setAmbienceState('NONE');
      return;
    }

    if (phase === 'OVERLAND' || phase === 'TOWN') {
      const isDark = overlandTime === 'NIGHT' || currentTerrain === 'WITCHMOOR';
      soundEngine.setExploreMood(isDark);
      soundEngine.setMusicState('EXPLORE');
      let overlandAmbience: AmbienceState = 'MEADOW';
      if (overlandWeather === 'STORM') {
        overlandAmbience = 'STORM';
      } else if (
        currentTerrain === 'WITCHMOOR' ||
        overlandWeather === 'MIST' ||
        overlandTime === 'NIGHT'
      ) {
        overlandAmbience = 'BLEAKMOOR';
      } else if (currentTerrain === 'SWAMP') {
        overlandAmbience = 'SWAMP';
      } else if (currentTerrain === 'FOREST') {
        overlandAmbience = 'FOREST';
      } else if (currentTerrain === 'RIVER' || currentTerrain === 'LAKE') {
        overlandAmbience = 'RIVER';
      } else if (currentTerrain === 'SEA') {
        overlandAmbience = 'SEA';
      } else if (
        currentTerrain === 'MOUNTAIN' ||
        currentTerrain === 'BARREN' ||
        currentTerrain === 'VOLCANO'
      ) {
        overlandAmbience = 'MOUNTAIN';
      }
      soundEngine.setAmbienceState(overlandAmbience);
    } else if (phase === 'EXPLORE' || phase === 'LOOT_DRAFT') {
      soundEngine.setExploreMood(false);
      soundEngine.setMusicState(inMorKael ? 'MORKAEL_EXPLORE' : 'EXPLORE');
      soundEngine.setAmbienceState(inMorKael ? 'MORKAEL' : 'DUNGEON');
    } else if (phase === 'VICTORY') {
      soundEngine.setMusicState('NONE');
      soundEngine.setAmbienceState('NONE');
    }
  }, [
    phase,
    dungeonId,
    hasLivingBoss,
    duelQueueLength,
    pendingVictory,
    fanfareActive,
    triggerVictoryHornOnce,
    currentTerrain,
    overlandWeather,
    overlandTime,
  ]);
}
