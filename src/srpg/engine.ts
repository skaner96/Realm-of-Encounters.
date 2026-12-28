import { getEffectivePower, getEffectiveRange, getSkillTemplate } from './skills.ts';
import { GRID_SIZE } from './stages.ts';
import type {
  BattleUnit,
  CombatForecast,
  SkillInstance,
  TerrainType,
  UnitClass,
} from './types.ts';

export const TERRAIN_META: Record<
  TerrainType,
  { label: string; defBonusPct: number; moveCost: number; cavalryCost: number; healPct: number; bg: string }
> = {
  grass: { label: 'Đồng cỏ', defBonusPct: 0, moveCost: 1, cavalryCost: 1, healPct: 0, bg: '#3e5e36' },
  forest: { label: 'Rừng rậm', defBonusPct: 20, moveCost: 1, cavalryCost: 2, healPct: 0, bg: '#26472c' },
  hill: { label: 'Đồi cao', defBonusPct: 15, moveCost: 2, cavalryCost: 2, healPct: 0, bg: '#695b3c' },
  fort: { label: 'Pháo đài', defBonusPct: 30, moveCost: 1, cavalryCost: 1, healPct: 12, bg: '#5a5f66' },
  water: { label: 'Sông sâu', defBonusPct: 0, moveCost: 99, cavalryCost: 99, healPct: 0, bg: '#1e4a6b' },
  bridge: { label: 'Cầu đá', defBonusPct: 0, moveCost: 1, cavalryCost: 1, healPct: 0, bg: '#73654e' },
};

export const CLASS_LABEL: Record<UnitClass, string> = {
  infantry: 'Kiếm',
  lancer: 'Giáo',
  cavalry: 'Kỵ',
  mage: 'Pháp',
  cleric: 'Mục',
  boss: 'Long Vương',
};

// Classic Langrisser Triangle: Kiếm > Giáo > Kỵ > Kiếm
export function getTriangleRelation(attacker: UnitClass, defender: UnitClass): 'up' | 'down' | 'neutral' {
  if (attacker === 'infantry' && defender === 'lancer') return 'up';
  if (attacker === 'lancer' && defender === 'cavalry') return 'up';
  if (attacker === 'cavalry' && defender === 'infantry') return 'up';

  if (attacker === 'lancer' && defender === 'infantry') return 'down';
  if (attacker === 'cavalry' && defender === 'lancer') return 'down';
  if (attacker === 'infantry' && defender === 'cavalry') return 'down';

  return 'neutral';
}

export function manhattan(r1: number, c1: number, r2: number, c2: number): number {
  return Math.abs(r1 - r2) + Math.abs(c1 - c2);
}

export function getEffectiveMove(unit: BattleUnit): number {
  let mv = unit.move;
  if (unit.buffs.moveTurns > 0) mv += 2;
  if (unit.buffs.slowTurns > 0) mv = Math.max(1, mv - 1);
  return mv;
}

export function getReachableTiles(
  unit: BattleUnit,
  units: BattleUnit[],
  grid: TerrainType[][]
): Set<string> {
  const maxMove = getEffectiveMove(unit);
  const visited = new Map<string, number>();
  const reachable = new Set<string>();
  const queue: { r: number; c: number; spent: number }[] = [{ r: unit.row, c: unit.col, spent: 0 }];
  visited.set(`${unit.row},${unit.col}`, 0);

  const enemyOccupied = new Set<string>();
  const allyOccupied = new Set<string>();
  for (const u of units) {
    if (u.hp <= 0 || u.id === unit.id) continue;
    if (u.faction === unit.faction) allyOccupied.add(`${u.row},${u.col}`);
    else enemyOccupied.add(`${u.row},${u.col}`);
  }

  const dirs = [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
  ];

  while (queue.length > 0) {
    queue.sort((a, b) => a.spent - b.spent);
    const cur = queue.shift()!;
    const curKey = `${cur.r},${cur.c}`;
    if (!allyOccupied.has(curKey)) reachable.add(curKey);

    for (const [dr, dc] of dirs) {
      const nr = cur.r + dr;
      const nc = cur.c + dc;
      if (nr < 0 || nr >= GRID_SIZE || nc < 0 || nc >= GRID_SIZE) continue;
      const key = `${nr},${nc}`;
      if (enemyOccupied.has(key)) continue;

      const t = grid[nr][nc];
      const cost = unit.unitClass === 'cavalry' ? TERRAIN_META[t].cavalryCost : TERRAIN_META[t].moveCost;
      if (cost >= 99) continue;

      const nextSpent = cur.spent + cost;
      if (nextSpent > maxMove) continue;
      const prev = visited.get(key);
      if (prev === undefined || nextSpent < prev) {
        visited.set(key, nextSpent);
        queue.push({ r: nr, c: nc, spent: nextSpent });
      }
    }
  }

  return reachable;
}

export function getTargetableCoords(
  originRow: number,
  originCol: number,
  range: number
): Set<string> {
  const res = new Set<string>();
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const d = manhattan(originRow, originCol, r, c);
      if (d <= range) {
        res.add(`${r},${c}`);
      }
    }
  }
  return res;
}

export function getAoeCoords(
  centerRow: number,
  centerCol: number,
  aoe: 'single' | 'cross' | 'square3' | 'ally_aoe' | 'self'
): [number, number][] {
  if (aoe === 'single' || aoe === 'self') return [[centerRow, centerCol]];
  const list: [number, number][] = [];
  if (aoe === 'cross') {
    const offsets = [
      [0, 0],
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const [dr, dc] of offsets) {
      const nr = centerRow + dr;
      const nc = centerCol + dc;
      if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) list.push([nr, nc]);
    }
    return list;
  }
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const nr = centerRow + dr;
      const nc = centerCol + dc;
      if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) list.push([nr, nc]);
    }
  }
  return list;
}

function sumAffix(skills: SkillInstance[], key: string): number {
  let total = 0;
  for (const s of skills) {
    if (s.affix?.key === key) total += s.affix.value;
  }
  return total;
}

function hasPassive(unit: BattleUnit, effectTag: string): number {
  let best = 0;
  for (const s of unit.skills) {
    const tpl = getSkillTemplate(s.templateId);
    if (tpl.category === 'passive' && tpl.effectTag === effectTag) {
      best += getEffectivePower(s);
    }
  }
  return best;
}

export function computeDamage(
  attacker: BattleUnit,
  defender: BattleUnit,
  skill: SkillInstance | null,
  grid: TerrainType[][],
  allUnits: BattleUnit[],
  isCounter = false
): { damage: number; advantage: 'up' | 'down' | 'neutral'; terrainDefPct: number; lifestealPct: number } {
  const tpl = skill ? getSkillTemplate(skill.templateId) : null;
  const skillPower = skill ? getEffectivePower(skill) : 1.0;

  let atk = attacker.atk * (1 + sumAffix(attacker.skills, 'atkPct') / 100);
  if (attacker.buffs.atkTurns > 0) atk *= 1.3;

  // Solo passive check
  const soloBonus = hasPassive(attacker, 'solo_fury');
  if (soloBonus > 0) {
    const hasAdjacentAlly = allUnits.some(
      (u) =>
        u.hp > 0 &&
        u.id !== attacker.id &&
        u.faction === attacker.faction &&
        manhattan(u.row, u.col, attacker.row, attacker.col) === 1
    );
    if (!hasAdjacentAlly) atk *= 1 + soloBonus;
  }

  let def = defender.def * (1 + sumAffix(defender.skills, 'defPct') / 100);
  if (defender.buffs.defTurns > 0) def *= 1.35;
  if (defender.buffs.armorBreakTurns > 0) def *= 0.8;

  const defTerrain = grid[defender.row][defender.col];
  let terrainDefPct = TERRAIN_META[defTerrain].defBonusPct;
  const fortWall = hasPassive(defender, 'fort_wall');
  if (fortWall > 0 && (defTerrain === 'forest' || defTerrain === 'fort')) {
    terrainDefPct += Math.round(fortWall * 100);
  }
  def *= 1 + terrainDefPct / 100;

  const advantage = getTriangleRelation(attacker.unitClass, defender.unitClass);
  let advMult = 1.0;
  if (advantage === 'up') {
    advMult = 1.3 + hasPassive(attacker, 'hunter') + sumAffix(attacker.skills, 'advantagePct') / 100;
  } else if (advantage === 'down') {
    advMult = 0.78;
  }

  // Mage penalty if forced to melee range 1
  const dist = manhattan(attacker.row, attacker.col, defender.row, defender.col);
  const meleePenalty = attacker.unitClass === 'mage' && dist === 1 && !tpl ? 0.78 : 1.0;

  let counterMult = 1.0;
  if (isCounter) {
    counterMult = 0.72 + hasPassive(attacker, 'counter_plus');
  }

  const raw = Math.max(8, atk * 1.48 - def * 0.78);
  const damage = Math.max(6, Math.round(raw * skillPower * advMult * meleePenalty * counterMult));

  let lifestealPct = sumAffix(attacker.skills, 'lifesteal');
  if (tpl?.effectTag === 'lifesteal_40') lifestealPct += 40;

  return { damage, advantage, terrainDefPct, lifestealPct };
}

export function buildForecast(
  attacker: BattleUnit,
  defender: BattleUnit,
  skill: SkillInstance | null,
  grid: TerrainType[][],
  allUnits: BattleUnit[]
): CombatForecast {
  const tpl = skill ? getSkillTemplate(skill.templateId) : null;
  if (tpl && tpl.category === 'support') {
    const aoeTargets =
      tpl.aoe === 'ally_aoe'
        ? getAoeCoords(defender.row, defender.col, 'ally_aoe').filter(([r, c]) =>
            allUnits.some((u) => u.hp > 0 && u.faction === attacker.faction && u.row === r && u.col === c)
          ).length
        : 1;
    const healAmount = tpl.effectTag === 'heal' ? Math.round(defender.maxHp * getEffectivePower(skill!)) : 0;
    return {
      attackerName: attacker.name,
      defenderName: defender.name,
      skillName: tpl.name,
      damage: 0,
      counterDamage: 0,
      canCounter: false,
      advantage: 'neutral',
      terrainDefPct: 0,
      isHeal: true,
      healAmount,
      aoeCount: aoeTargets,
    };
  }

  const primary = computeDamage(attacker, defender, skill, grid, allUnits, false);
  const dist = manhattan(attacker.row, attacker.col, defender.row, defender.col);
  const isAoe = tpl && (tpl.aoe === 'cross' || tpl.aoe === 'square3');
  const canCounter = !isAoe && defender.hp > primary.damage && dist <= defender.range;
  const counterDamage = canCounter
    ? computeDamage(defender, attacker, null, grid, allUnits, true).damage
    : 0;

  const aoeCount = tpl
    ? getAoeCoords(defender.row, defender.col, tpl.aoe).filter(([r, c]) =>
        allUnits.some((u) => u.hp > 0 && u.faction !== attacker.faction && u.row === r && u.col === c)
      ).length
    : 1;

  return {
    attackerName: attacker.name,
    defenderName: defender.name,
    skillName: tpl?.name || null,
    damage: primary.damage,
    counterDamage,
    canCounter,
    advantage: primary.advantage,
    terrainDefPct: primary.terrainDefPct,
    isHeal: false,
    healAmount: 0,
    aoeCount,
  };
}

export interface AiAction {
  moveRow: number;
  moveCol: number;
  targetId: string | null;
  skill: SkillInstance | null;
}

export function chooseEnemyAiAction(
  enemy: BattleUnit,
  allUnits: BattleUnit[],
  grid: TerrainType[][]
): AiAction {
  const players = allUnits.filter((u) => u.hp > 0 && u.faction === 'player');
  const allies = allUnits.filter((u) => u.hp > 0 && u.faction === 'enemy');
  if (players.length === 0) {
    return { moveRow: enemy.row, moveCol: enemy.col, targetId: null, skill: null };
  }

  const reachable = getReachableTiles(enemy, allUnits, grid);
  const usableSkills = enemy.skills.filter((s) => {
    const tpl = getSkillTemplate(s.templateId);
    return tpl.category !== 'passive' && (enemy.cooldowns[s.uid] || 0) <= 0;
  });

  let bestScore = -Infinity;
  let bestAction: AiAction = { moveRow: enemy.row, moveCol: enemy.col, targetId: null, skill: null };

  for (const key of reachable) {
    const [mr, mc] = key.split(',').map(Number);
    const terrainDef = TERRAIN_META[grid[mr][mc]].defBonusPct;

    // Option 1: attack/skill from (mr, mc)
    const testSelf = { ...enemy, row: mr, col: mc };
    const options: (SkillInstance | null)[] = [null, ...usableSkills];

    for (const sk of options) {
      const tpl = sk ? getSkillTemplate(sk.templateId) : null;
      const range = sk ? getEffectiveRange(sk) : enemy.range;

      if (tpl && tpl.category === 'support') {
        for (const ally of allies) {
          if (manhattan(mr, mc, ally.row, ally.col) <= range) {
            const needHeal = tpl.effectTag === 'heal' && ally.hp < ally.maxHp * 0.72;
            const needBuff = tpl.effectTag !== 'heal' && ally.buffs.atkTurns === 0 && ally.buffs.defTurns === 0;
            if (needHeal || needBuff) {
              const score = needHeal ? 95 + (1 - ally.hp / ally.maxHp) * 80 : 62;
              if (score > bestScore) {
                bestScore = score;
                bestAction = { moveRow: mr, moveCol: mc, targetId: ally.id, skill: sk };
              }
            }
          }
        }
        continue;
      }

      for (const p of players) {
        if (manhattan(mr, mc, p.row, p.col) <= range) {
          const fc = buildForecast(testSelf, p, sk, grid, allUnits);
          let score = fc.damage * 1.15 - fc.counterDamage * 0.5 + terrainDef * 0.6;
          if (fc.damage >= p.hp) score += 160;
          if (fc.advantage === 'up') score += 35;
          if (fc.advantage === 'down') score -= 22;
          if (fc.aoeCount > 1) score += (fc.aoeCount - 1) * 55;
          if (score > bestScore) {
            bestScore = score;
            bestAction = { moveRow: mr, moveCol: mc, targetId: p.id, skill: sk };
          }
        }
      }
    }

    // Option 2: move closer toward nearest player
    const nearestDist = Math.min(...players.map((p) => manhattan(mr, mc, p.row, p.col)));
    const advanceScore = -nearestDist * 10 + terrainDef * 0.25;
    if (advanceScore > bestScore) {
      bestScore = advanceScore;
      bestAction = { moveRow: mr, moveCol: mc, targetId: null, skill: null };
    }
  }

  return bestAction;
}
