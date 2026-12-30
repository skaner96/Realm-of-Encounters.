import { createSkillInstance, getSkillTemplate, RARITY_META } from './skills.ts';
import { INITIAL_HEROES } from './stages.ts';
import type { HeroSave, PlayerSave, SkillInstance } from './types.ts';
import {
  CURRENT_SRPG_SCHEMA_VERSION,
  safeLocalStorageSet,
  sanitizeLightweightUrl,
  SRPG_SAVE_KEY,
} from '../utils/localStorageGuard.ts';

const SAVE_KEY = SRPG_SAVE_KEY;

export function heroLevelStats(hero: HeroSave) {
  const mult = 1 + (hero.level - 1) * 0.13;
  return {
    hp: Math.round(hero.baseHp * mult),
    atk: Math.round(hero.baseAtk * mult),
    def: Math.round(hero.baseDef * mult),
    move: hero.baseMove,
    range: hero.baseRange,
  };
}

export function calculateHeroPower(hero: HeroSave, vault: SkillInstance[]): number {
  const st = heroLevelStats(hero);
  let score = st.hp * 0.45 + st.atk * 2.2 + st.def * 1.8;
  for (const uid of hero.equippedSkillUids) {
    if (!uid) continue;
    const sk = vault.find((v) => v.uid === uid);
    if (!sk) continue;
    const tpl = getSkillTemplate(sk.templateId);
    score += RARITY_META[tpl.rarity].rank * 35 + (sk.level - 1) * 18 + (sk.affix ? 16 : 0);
  }
  return Math.round(score);
}

export function calculateSquadPower(save: PlayerSave): number {
  return save.heroes.reduce((sum, h) => sum + calculateHeroPower(h, save.vault), 0);
}

export function countSSRSkills(save: PlayerSave): number {
  return save.vault.filter((s) => getSkillTemplate(s.templateId).rarity === 'ssr').length;
}

export function createInitialSave(): PlayerSave {
  const id =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `cmd-${Math.random().toString(36).slice(2, 10)}`;

  // Each hero starts with 1 basic starter skill; 3 remaining slots are open for loot & gacha!
  const s1 = createSkillInstance('heavy_slash', 'starter');
  const s2 = createSkillInstance('pierce_thrust', 'starter');
  const s3 = createSkillInstance('wind_stride', 'starter');
  const s4 = createSkillInstance('cross_fire', 'starter', true); // Fun rare AoE spell to start!
  const bonusHeal = createSkillInstance('first_aid', 'starter');

  const heroes: HeroSave[] = INITIAL_HEROES.map((h, i) => ({
    ...h,
    equippedSkillUids: [
      i === 0 ? s1.uid : i === 1 ? s2.uid : i === 2 ? s3.uid : s4.uid,
      i === 3 ? bonusHeal.uid : null,
      null,
      null,
    ],
  }));

  return {
    schemaVersion: CURRENT_SRPG_SCHEMA_VERSION,
    playerId: id,
    playerName: `Chỉ huy ${id.slice(0, 4).toUpperCase()}`,
    gold: 600,
    gems: 1100, // Enough for a 10-pull (900 gems) right away if player wants!
    tickets: 5,
    pityCounter: 0,
    totalPulls: 0,
    clearedStageIds: [],
    bestEndlessFloor: 0,
    heroes,
    vault: [s1, s2, s3, s4, bonusHeal],
  };
}

export function loadPlayerSave(): PlayerSave {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PlayerSave;
      const versionOk =
        parsed?.schemaVersion === undefined ||
        parsed?.schemaVersion === CURRENT_SRPG_SCHEMA_VERSION;
      if (
        parsed &&
        versionOk &&
        Array.isArray(parsed.heroes) &&
        Array.isArray(parsed.vault) &&
        parsed.heroes.length === 4
      ) {
        const syncedHeroes = parsed.heroes.map((h) => {
          const def = INITIAL_HEROES.find((ih) => ih.id === h.id);
          return def
            ? { ...h, portraitUrl: def.portraitUrl }
            : { ...h, portraitUrl: sanitizeLightweightUrl(h.portraitUrl) ?? null };
        });
        return {
          ...parsed,
          schemaVersion: CURRENT_SRPG_SCHEMA_VERSION,
          heroes: syncedHeroes,
        };
      }
      localStorage.removeItem(SAVE_KEY);
    }
  } catch {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // ignore storage errors
    }
  }
  const fresh = createInitialSave();
  savePlayerSave(fresh);
  return fresh;
}

export function savePlayerSave(save: PlayerSave): void {
  const lightHeroes = Array.isArray(save.heroes)
    ? save.heroes.map((h) => ({
        ...h,
        portraitUrl: sanitizeLightweightUrl(h.portraitUrl) ?? null,
      }))
    : [];
  safeLocalStorageSet(SAVE_KEY, {
    ...save,
    schemaVersion: CURRENT_SRPG_SCHEMA_VERSION,
    heroes: lightHeroes,
  });
}

export function heroUpgradeCost(level: number): number {
  return 160 + (level - 1) * 140;
}
