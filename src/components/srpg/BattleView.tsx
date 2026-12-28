import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  FastForward,
  Gem,
  Package,
  Shield,
  Sparkles,
  Swords,
  Ticket,
  Trophy,
} from 'lucide-react';
import { sfxAttack, sfxHeal, sfxLoot, sfxSSRReveal, sfxStep } from '../../srpg/audio.ts';
import {
  buildForecast,
  chooseEnemyAiAction,
  CLASS_LABEL,
  computeDamage,
  getAoeCoords,
  getReachableTiles,
  getTargetableCoords,
  manhattan,
  TERRAIN_META,
} from '../../srpg/engine.ts';
import {
  createSkillInstance,
  getEffectiveCooldown,
  getEffectivePower,
  getEffectiveRange,
  getSkillTemplate,
  RARITY_META,
  rollRandomSkill,
} from '../../srpg/skills.ts';
import { BOSS_DRAGON_SPRITE, ENEMY_RAIDER_SPRITE, GRID_SIZE } from '../../srpg/stages.ts';
import { heroLevelStats } from '../../srpg/storage.ts';
import type {
  BattleUnit,
  FloatingText,
  HeroSave,
  LootItem,
  SkillInstance,
  StageDefinition,
  TerrainType,
} from '../../srpg/types.ts';
import { CLASS_ACCENT, ClassIcon, HeroAvatar } from './UnitVisuals.tsx';

interface BattleRewards {
  victory: boolean;
  gold: number;
  gems: number;
  tickets: number;
  droppedSkills: SkillInstance[];
  nextPity: number;
  xpPerHero: number;
}

interface BattleViewProps {
  stage: StageDefinition;
  heroes: HeroSave[];
  vault: SkillInstance[];
  pityCounter: number;
  muted: boolean;
  onExit: () => void;
  onComplete: (rewards: BattleRewards) => void;
}

function buildInitialUnits(stage: StageDefinition, heroes: HeroSave[], vault: SkillInstance[]): BattleUnit[] {
  const players: BattleUnit[] = heroes.map((h, idx) => {
    const st = heroLevelStats(h);
    const [row, col] = stage.playerSpawns[idx] || [6, idx + 2];
    const skills = h.equippedSkillUids
      .map((uid) => (uid ? vault.find((v) => v.uid === uid) : null))
      .filter((s): s is SkillInstance => Boolean(s));
    return {
      id: h.id,
      templateId: h.id,
      name: h.name,
      faction: 'player',
      unitClass: h.unitClass,
      portraitUrl: h.portraitUrl,
      row,
      col,
      hp: st.hp,
      maxHp: st.hp,
      atk: st.atk,
      def: st.def,
      move: st.move,
      range: st.range,
      level: h.level,
      skills,
      cooldowns: {},
      acted: false,
      moved: false,
      buffs: { atkTurns: 0, defTurns: 0, moveTurns: 0, slowTurns: 0, armorBreakTurns: 0 },
    };
  });

  const enemies: BattleUnit[] = stage.enemies.map((e) => ({
    id: e.id,
    templateId: e.id,
    name: e.name,
    faction: 'enemy',
    unitClass: e.unitClass,
    isBoss: e.isBoss,
    portraitUrl: e.isBoss ? BOSS_DRAGON_SPRITE : ENEMY_RAIDER_SPRITE,
    row: e.row,
    col: e.col,
    hp: e.hp,
    maxHp: e.hp,
    atk: e.atk,
    def: e.def,
    move: e.move,
    range: e.range,
    level: e.level,
    skills: e.skillTemplateIds.map((tid) => createSkillInstance(tid, 'drop')),
    cooldowns: {},
    acted: false,
    moved: false,
    buffs: { atkTurns: 0, defTurns: 0, moveTurns: 0, slowTurns: 0, armorBreakTurns: 0 },
  }));

  return [...players, ...enemies];
}

const TerrainDecor: React.FC<{ type: TerrainType }> = ({ type }) => {
  if (type === 'forest') {
    return (
      <svg viewBox="0 0 40 40" className="absolute inset-0 w-full h-full opacity-40 pointer-events-none" aria-hidden="true">
        <path d="M12 24 L17 11 L22 24 Z" fill="#132917" />
        <path d="M21 26 L27 10 L33 26 Z" fill="#17331c" />
        <rect x="16" y="24" width="2" height="5" fill="#2c1d12" />
        <rect x="26" y="26" width="2" height="5" fill="#2c1d12" />
      </svg>
    );
  }
  if (type === 'fort') {
    return (
      <svg viewBox="0 0 40 40" className="absolute inset-0 w-full h-full opacity-45 pointer-events-none" aria-hidden="true">
        <rect x="6" y="14" width="28" height="20" rx="2" fill="#3a3f46" stroke="#858c96" strokeWidth="1.5" />
        <path d="M6 14 V9 H12 V14 H17 V9 H23 V14 H28 V9 H34 V14" fill="#4f5661" stroke="#9aa2ad" strokeWidth="1" />
        <rect x="16" y="23" width="8" height="11" rx="3" fill="#1d2229" />
      </svg>
    );
  }
  if (type === 'hill') {
    return (
      <svg viewBox="0 0 40 40" className="absolute inset-0 w-full h-full opacity-35 pointer-events-none" aria-hidden="true">
        <path d="M4 32 L16 14 L25 26 L30 19 L38 32 Z" fill="#463c24" />
      </svg>
    );
  }
  if (type === 'water') {
    return (
      <svg viewBox="0 0 40 40" className="absolute inset-0 w-full h-full opacity-45 pointer-events-none" aria-hidden="true">
        <path d="M4 14 Q12 10 20 14 T36 14" stroke="#6ec5f0" strokeWidth="2" fill="none" />
        <path d="M4 26 Q12 22 20 26 T36 26" stroke="#6ec5f0" strokeWidth="2" fill="none" />
      </svg>
    );
  }
  if (type === 'bridge') {
    return (
      <svg viewBox="0 0 40 40" className="absolute inset-0 w-full h-full opacity-45 pointer-events-none" aria-hidden="true">
        <line x1="2" y1="8" x2="38" y2="8" stroke="#c8b38c" strokeWidth="2" />
        <line x1="2" y1="16" x2="38" y2="16" stroke="#473b29" strokeWidth="1.5" />
        <line x1="2" y1="24" x2="38" y2="24" stroke="#473b29" strokeWidth="1.5" />
        <line x1="2" y1="32" x2="38" y2="32" stroke="#c8b38c" strokeWidth="2" />
      </svg>
    );
  }
  return null;
};

export const BattleView: React.FC<BattleViewProps> = ({
  stage,
  heroes,
  vault,
  pityCounter,
  muted,
  onExit,
  onComplete,
}) => {
  const [units, setUnits] = useState<BattleUnit[]>(() => buildInitialUnits(stage, heroes, vault));
  const [lootItems, setLootItems] = useState<LootItem[]>([]);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [turnNumber, setTurnNumber] = useState(1);
  const [phase, setPhase] = useState<'player' | 'enemy'>('player');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedSkillUid, setSelectedSkillUid] = useState<string | null>(null);
  const [hoverTargetId, setHoverTargetId] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<'victory' | 'defeat' | null>(null);
  const [battleLog, setBattleLog] = useState<string>('Chọn tướng để di chuyển và tung kỹ năng.');
  const [collectedSkills, setCollectedSkills] = useState<SkillInstance[]>([]);
  const [bonusGems, setBonusGems] = useState(0);
  const [bonusTickets, setBonusTickets] = useState(0);
  const pityRef = useRef(pityCounter);
  const completedRef = useRef(false);
  const aiBusyRef = useRef(false);
  const unitsRef = useRef(units);
  unitsRef.current = units;

  const pushFloat = useCallback((row: number, col: number, text: string, color: string) => {
    const id = `ft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setFloatingTexts((prev) => [...prev.slice(-8), { id, row, col, text, color }]);
    window.setTimeout(() => {
      setFloatingTexts((prev) => prev.filter((f) => f.id !== id));
    }, 1250);
  }, []);

  const selectedUnit = useMemo(
    () => units.find((u) => u.id === selectedId && u.hp > 0) || null,
    [units, selectedId]
  );

  const selectedSkill = useMemo(() => {
    if (!selectedUnit || !selectedSkillUid) return null;
    return selectedUnit.skills.find((s) => s.uid === selectedSkillUid) || null;
  }, [selectedUnit, selectedSkillUid]);

  const reachableTiles = useMemo(() => {
    if (phase !== 'player' || !selectedUnit || selectedUnit.faction !== 'player' || selectedUnit.moved || selectedUnit.acted) {
      return new Set<string>();
    }
    return getReachableTiles(selectedUnit, units, stage.grid);
  }, [phase, selectedUnit, units, stage.grid]);

  const targetTiles = useMemo(() => {
    if (phase !== 'player' || !selectedUnit || selectedUnit.faction !== 'player' || selectedUnit.acted) {
      return new Set<string>();
    }
    const range = selectedSkill ? getEffectiveRange(selectedSkill) : selectedUnit.range;
    return getTargetableCoords(selectedUnit.row, selectedUnit.col, range);
  }, [phase, selectedUnit, selectedSkill]);

  const activeSkills = useMemo(() => {
    if (!selectedUnit) return [];
    return selectedUnit.skills.filter((s) => getSkillTemplate(s.templateId).category !== 'passive');
  }, [selectedUnit]);

  const passiveSkills = useMemo(() => {
    if (!selectedUnit) return [];
    return selectedUnit.skills.filter((s) => getSkillTemplate(s.templateId).category === 'passive');
  }, [selectedUnit]);

  const hoverTarget = useMemo(
    () => units.find((u) => u.id === hoverTargetId && u.hp > 0) || null,
    [units, hoverTargetId]
  );

  const forecast = useMemo(() => {
    if (!selectedUnit || !hoverTarget || selectedUnit.acted) return null;
    const tpl = selectedSkill ? getSkillTemplate(selectedSkill.templateId) : null;
    const range = selectedSkill ? getEffectiveRange(selectedSkill) : selectedUnit.range;
    if (manhattan(selectedUnit.row, selectedUnit.col, hoverTarget.row, hoverTarget.col) > range) return null;
    if (tpl?.category === 'support' && hoverTarget.faction !== selectedUnit.faction) return null;
    if ((!tpl || tpl.category !== 'support') && hoverTarget.faction === selectedUnit.faction) return null;
    return buildForecast(selectedUnit, hoverTarget, selectedSkill, stage.grid, units);
  }, [selectedUnit, hoverTarget, selectedSkill, stage.grid, units]);

  // Spawn loot drop when enemy is killed
  const spawnDropForEnemy = useCallback(
    (enemy: BattleUnit, killer: BattleUnit) => {
      const luckBonus = killer.skills.reduce((acc, s) => {
        const tpl = getSkillTemplate(s.templateId);
        return tpl.effectTag === 'loot_luck' ? acc + getEffectivePower(s) : acc;
      }, 0);

      // Boss always drops a skill tome; regular monsters drop 65% of the time!
      const dropRoll = Math.random();
      if (enemy.isBoss || dropRoll < 0.68) {
        const minRarity = enemy.isBoss ? stage.rewards.guaranteedDropRarity || 'rare' : undefined;
        const boost = (enemy.isBoss ? 0.35 : 0.08) + luckBonus;
        const { skill, nextPity } = rollRandomSkill('drop', pityRef.current, minRarity, boost);
        pityRef.current = nextPity;
        const tpl = getSkillTemplate(skill.templateId);
        setLootItems((prev) => [
          ...prev,
          { id: `loot-${Date.now()}-${Math.random()}`, row: enemy.row, col: enemy.col, kind: 'skill', skill, collected: false },
        ]);
        setCollectedSkills((prev) => [...prev, skill]);
        pushFloat(enemy.row, enemy.col, `Rớt: ${tpl.name}`, tpl.rarity === 'ssr' ? '#fde047' : '#a5f3fc');
        if (tpl.rarity === 'ssr') sfxSSRReveal(muted);
        else sfxLoot(muted);
      } else if (dropRoll < 0.88) {
        const amount = 25 + stage.id * 8;
        setBonusGems((g) => g + amount);
        setLootItems((prev) => [
          ...prev,
          { id: `loot-${Date.now()}-${Math.random()}`, row: enemy.row, col: enemy.col, kind: 'gems', amount, collected: false },
        ]);
        pushFloat(enemy.row, enemy.col, `+${amount} Linh Thạch`, '#7dd3fc');
      } else {
        setBonusTickets((t) => t + 1);
        setLootItems((prev) => [
          ...prev,
          { id: `loot-${Date.now()}-${Math.random()}`, row: enemy.row, col: enemy.col, kind: 'ticket', amount: 1, collected: false },
        ]);
        pushFloat(enemy.row, enemy.col, '+1 Vé Quay', '#fcd34d');
      }
    },
    [muted, pushFloat, stage.id, stage.rewards.guaranteedDropRarity]
  );

  const checkBattleEnd = useCallback(
    (nextUnits: BattleUnit[]) => {
      if (completedRef.current) return false;
      const alivePlayers = nextUnits.filter((u) => u.faction === 'player' && u.hp > 0);
      const aliveEnemies = nextUnits.filter((u) => u.faction === 'enemy' && u.hp > 0);
      if (aliveEnemies.length === 0) {
        completedRef.current = true;
        // Guarantee a stage clear reward skill if none dropped yet
        let finalSkills = [...collectedSkills];
        if (stage.rewards.guaranteedDropRarity) {
          const hasHigh = finalSkills.some(
            (s) => RARITY_META[getSkillTemplate(s.templateId).rarity].rank >= RARITY_META[stage.rewards.guaranteedDropRarity!].rank
          );
          if (!hasHigh) {
            const bonus = rollRandomSkill('drop', pityRef.current, stage.rewards.guaranteedDropRarity, 0.25);
            pityRef.current = bonus.nextPity;
            finalSkills = [...finalSkills, bonus.skill];
            setCollectedSkills(finalSkills);
          }
        }
        setOutcome('victory');
        sfxSSRReveal(muted);
        return true;
      }
      if (alivePlayers.length === 0) {
        completedRef.current = true;
        setOutcome('defeat');
        return true;
      }
      return false;
    },
    [collectedSkills, muted, stage.rewards.guaranteedDropRarity]
  );

  // Execute an attack or support skill
  const executeAction = useCallback(
    (actorId: string, targetId: string, skill: SkillInstance | null) => {
      const snapshot = unitsRef.current.map((u) => ({
        ...u,
        cooldowns: { ...u.cooldowns },
        buffs: { ...u.buffs },
      }));
      const actor = snapshot.find((u) => u.id === actorId && u.hp > 0);
      const target = snapshot.find((u) => u.id === targetId && u.hp > 0);
      if (!actor || !target) return;

      const tpl = skill ? getSkillTemplate(skill.templateId) : null;

      // Support / Heal / Buff
      if (tpl && tpl.category === 'support') {
        sfxHeal(muted);
        const coords =
          tpl.aoe === 'ally_aoe' ? getAoeCoords(target.row, target.col, 'ally_aoe') : [[target.row, target.col]];
        for (const [r, c] of coords) {
          const ally = snapshot.find((u) => u.hp > 0 && u.faction === actor.faction && u.row === r && u.col === c);
          if (!ally) continue;
          if (tpl.effectTag === 'heal') {
            const heal = Math.round(ally.maxHp * getEffectivePower(skill!));
            ally.hp = Math.min(ally.maxHp, ally.hp + heal);
            pushFloat(ally.row, ally.col, `+${heal}`, '#6ee7b7');
            if (tpl.id === 'eternal_blessing') ally.buffs.atkTurns = 2;
          } else if (tpl.effectTag === 'buff_atk') {
            ally.buffs.atkTurns = 2;
            pushFloat(ally.row, ally.col, '+ATK', '#fda4af');
          } else if (tpl.effectTag === 'buff_def') {
            ally.buffs.defTurns = 2;
            pushFloat(ally.row, ally.col, '+DEF', '#93c5fd');
          } else if (tpl.effectTag === 'buff_move') {
            ally.buffs.moveTurns = 2;
            pushFloat(ally.row, ally.col, '+2 Ô', '#7dd3fc');
          }
        }
        setBattleLog(`${actor.name} thi triển ${tpl.name}!`);
      } else {
        // Offensive attack or magic AoE
        sfxAttack(muted, tpl?.category === 'magic');
        const coords = tpl ? getAoeCoords(target.row, target.col, tpl.aoe) : [[target.row, target.col]];
        const isAoe = tpl && (tpl.aoe === 'cross' || tpl.aoe === 'square3');
        let killedAny = false;
        let totalDealt = 0;

        for (const [r, c] of coords) {
          const foe = snapshot.find((u) => u.hp > 0 && u.faction !== actor.faction && u.row === r && u.col === c);
          if (!foe) continue;
          const res = computeDamage(actor, foe, skill, stage.grid, snapshot, false);
          foe.hp = Math.max(0, foe.hp - res.damage);
          totalDealt += res.damage;
          pushFloat(
            foe.row,
            foe.col,
            `-${res.damage}${res.advantage === 'up' ? '!' : ''}`,
            res.advantage === 'up' ? '#fde047' : '#fca5a5'
          );

          if (tpl?.effectTag === 'armor_break') foe.buffs.armorBreakTurns = 2;
          if (tpl?.effectTag === 'slow') foe.buffs.slowTurns = 2;

          if (res.lifestealPct > 0) {
            const heal = Math.round((res.damage * res.lifestealPct) / 100);
            if (heal > 0) {
              actor.hp = Math.min(actor.maxHp, actor.hp + heal);
              pushFloat(actor.row, actor.col, `+${heal}`, '#6ee7b7');
            }
          }

          if (foe.hp <= 0) {
            killedAny = true;
            if (foe.faction === 'enemy') {
              spawnDropForEnemy(foe, actor);
            }
          } else if (!isAoe && foe.id === target.id && manhattan(actor.row, actor.col, foe.row, foe.col) <= foe.range) {
            // Counter-attack
            const counter = computeDamage(foe, actor, null, stage.grid, snapshot, true);
            actor.hp = Math.max(0, actor.hp - counter.damage);
            pushFloat(actor.row, actor.col, `-${counter.damage}`, '#f97316');
          }
        }

        // Soul siphon passive
        if (killedAny && actor.hp > 0) {
          const siphon = actor.skills.find((s) => getSkillTemplate(s.templateId).effectTag === 'soul_siphon');
          if (siphon) {
            const heal = Math.round(actor.maxHp * getEffectivePower(siphon));
            actor.hp = Math.min(actor.maxHp, actor.hp + heal);
            pushFloat(actor.row, actor.col, `+${heal}`, '#d8b4fe');
          }
        }

        setBattleLog(
          `${actor.name} dùng ${tpl ? tpl.name : 'Đánh thường'} gây ${totalDealt} sát thương!`
        );
      }

      if (skill && tpl && tpl.category !== 'passive') {
        actor.cooldowns[skill.uid] = getEffectiveCooldown(skill, actor.skills);
      }
      actor.acted = true;
      actor.moved = true;

      setUnits(snapshot);
      setSelectedSkillUid(null);
      setHoverTargetId(null);
      if (actor.faction === 'player') {
        setSelectedId(null);
      }
      checkBattleEnd(snapshot);
    },
    [checkBattleEnd, muted, pushFloat, spawnDropForEnemy, stage.grid]
  );

  // Start a faction turn: tick cooldowns, buffs, and fort healing
  const startTurn = useCallback(
    (faction: 'player' | 'enemy') => {
      setUnits((prev) =>
        prev.map((u) => {
          if (u.hp <= 0) return u;
          if (u.faction !== faction) return { ...u, acted: false, moved: false };
          const nextCd: Record<string, number> = {};
          for (const [k, v] of Object.entries(u.cooldowns)) {
            if (v > 1) nextCd[k] = v - 1;
          }
          const terrainHeal = TERRAIN_META[stage.grid[u.row][u.col]].healPct;
          const healed = terrainHeal > 0 && u.hp < u.maxHp ? Math.round((u.maxHp * terrainHeal) / 100) : 0;
          if (healed > 0) pushFloat(u.row, u.col, `+${healed}`, '#6ee7b7');
          return {
            ...u,
            hp: Math.min(u.maxHp, u.hp + healed),
            acted: false,
            moved: false,
            cooldowns: nextCd,
            buffs: {
              atkTurns: Math.max(0, u.buffs.atkTurns - 1),
              defTurns: Math.max(0, u.buffs.defTurns - 1),
              moveTurns: Math.max(0, u.buffs.moveTurns - 1),
              slowTurns: Math.max(0, u.buffs.slowTurns - 1),
              armorBreakTurns: Math.max(0, u.buffs.armorBreakTurns - 1),
            },
          };
        })
      );
      setPhase(faction);
      setSelectedId(null);
      setSelectedSkillUid(null);
      setHoverTargetId(null);
      if (faction === 'player') {
        setTurnNumber((t) => t + 1);
        setBattleLog('Lượt của bạn — hãy di chuyển và tung kỹ năng.');
      } else {
        setBattleLog('Lượt địch đang hành động...');
      }
    },
    [pushFloat, stage.grid]
  );

  // Enemy AI turn runner
  useEffect(() => {
    if (phase !== 'enemy' || outcome || aiBusyRef.current) return;
    aiBusyRef.current = true;

    let cancelled = false;
    const runEnemyTurn = async () => {
      const enemyIds = unitsRef.current
        .filter((u) => u.faction === 'enemy' && u.hp > 0)
        .map((u) => u.id);

      for (const eid of enemyIds) {
        if (cancelled || completedRef.current) break;
        await new Promise((r) => setTimeout(r, 420));
        if (cancelled || completedRef.current) break;
        const enemy = unitsRef.current.find((u) => u.id === eid && u.hp > 0);
        if (!enemy) continue;

        const action = chooseEnemyAiAction(enemy, unitsRef.current, stage.grid);
        if (action.moveRow !== enemy.row || action.moveCol !== enemy.col) {
          sfxStep(muted);
          setUnits((prev) =>
            prev.map((u) =>
              u.id === eid ? { ...u, row: action.moveRow, col: action.moveCol, moved: true } : u
            )
          );
          await new Promise((r) => setTimeout(r, 260));
        }

        if (cancelled || completedRef.current) break;
        if (action.targetId) {
          executeAction(eid, action.targetId, action.skill);
          await new Promise((r) => setTimeout(r, 340));
        } else {
          setUnits((prev) => prev.map((u) => (u.id === eid ? { ...u, acted: true } : u)));
        }
      }

      aiBusyRef.current = false;
      if (!cancelled && !completedRef.current) {
        startTurn('player');
      }
    };

    runEnemyTurn();
    return () => {
      cancelled = true;
      aiBusyRef.current = false;
    };
  }, [executeAction, muted, outcome, phase, stage.grid, startTurn]);

  const handleCellClick = (row: number, col: number) => {
    if (phase !== 'player' || outcome) return;
    const clickedUnit = units.find((u) => u.hp > 0 && u.row === row && u.col === col) || null;
    const selTpl = selectedSkill ? getSkillTemplate(selectedSkill.templateId) : null;

    // 1. If a player unit is selected and not acted, check if clicking a valid target
    if (selectedUnit && selectedUnit.faction === 'player' && !selectedUnit.acted) {
      const range = selectedSkill ? getEffectiveRange(selectedSkill) : selectedUnit.range;
      const inRange = manhattan(selectedUnit.row, selectedUnit.col, row, col) <= range;

      if (selTpl?.category === 'support' && clickedUnit?.faction === 'player' && inRange) {
        executeAction(selectedUnit.id, clickedUnit.id, selectedSkill);
        return;
      }

      if ((!selTpl || selTpl.category !== 'support') && clickedUnit?.faction === 'enemy' && inRange) {
        executeAction(selectedUnit.id, clickedUnit.id, selectedSkill);
        return;
      }
    }

    // 2. Move selected player unit to empty reachable tile
    if (
      selectedUnit &&
      selectedUnit.faction === 'player' &&
      !selectedUnit.moved &&
      !clickedUnit &&
      reachableTiles.has(`${row},${col}`)
    ) {
      sfxStep(muted);
      setUnits((prev) =>
        prev.map((u) => (u.id === selectedUnit.id ? { ...u, row, col, moved: true } : u))
      );
      setLootItems((prev) =>
        prev.map((item) => {
          if (!item.collected && item.row === row && item.col === col) {
            sfxLoot(muted);
            return { ...item, collected: true };
          }
          return item;
        })
      );
      setBattleLog(`${selectedUnit.name} đã tiến vào ${TERRAIN_META[stage.grid[row][col]].label}.`);
      return;
    }

    // 3. Select friendly unit
    if (clickedUnit && clickedUnit.faction === 'player' && !clickedUnit.acted) {
      setSelectedId(clickedUnit.id);
      setSelectedSkillUid(null);
      setHoverTargetId(null);
      const tInfo = TERRAIN_META[stage.grid[row][col]];
      setBattleLog(`${clickedUnit.name} (${CLASS_LABEL[clickedUnit.unitClass]}) · ${tInfo.label} (+${tInfo.defBonusPct}% DEF)`);
      return;
    }

    // 4. Inspect enemy
    if (clickedUnit && clickedUnit.faction === 'enemy') {
      if (selectedUnit && !selectedUnit.acted) {
        setHoverTargetId(clickedUnit.id);
      } else {
        setBattleLog(`${clickedUnit.name} (${CLASS_LABEL[clickedUnit.unitClass]}) · HP ${clickedUnit.hp}/${clickedUnit.maxHp}`);
      }
    }
  };

  const handleWaitUnit = () => {
    if (!selectedUnit) return;
    setUnits((prev) => prev.map((u) => (u.id === selectedUnit.id ? { ...u, acted: true, moved: true } : u)));
    setSelectedId(null);
    setSelectedSkillUid(null);
    setHoverTargetId(null);
  };

  const allPlayersActed = useMemo(
    () => units.filter((u) => u.faction === 'player' && u.hp > 0).every((u) => u.acted),
    [units]
  );

  // Auto-end turn hint if all heroes acted
  useEffect(() => {
    if (phase === 'player' && !outcome && allPlayersActed) {
      const t = window.setTimeout(() => startTurn('enemy'), 380);
      return () => window.clearTimeout(t);
    }
  }, [allPlayersActed, outcome, phase, startTurn]);

  const finishBattleAndClaim = () => {
    if (outcome === 'victory') {
      onComplete({
        victory: true,
        gold: stage.rewards.gold,
        gems: stage.rewards.gems + bonusGems,
        tickets: stage.rewards.tickets + bonusTickets,
        droppedSkills: collectedSkills,
        nextPity: pityRef.current,
        xpPerHero: 120 + stage.id * 45,
      });
    } else {
      onComplete({
        victory: false,
        gold: Math.round(stage.rewards.gold * 0.25),
        gems: bonusGems,
        tickets: bonusTickets,
        droppedSkills: collectedSkills,
        nextPity: pityRef.current,
        xpPerHero: 40,
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* Compact Top Battle Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#3a4a6b] bg-[#131d31]/92 px-4 py-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#3d4f73] px-3 text-xs font-medium text-[#dce4f2] hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Rút lui</span>
          </button>
          <div className="min-w-0">
            <div className="text-sm font-bold text-[#f5efe2] truncate">{stage.name}</div>
            <div className="flex items-center gap-2 text-xs text-[#b4c2d8] tabular-nums">
              <span>Lượt {turnNumber}</span>
              <span aria-hidden="true">·</span>
              <span className={phase === 'player' ? 'text-amber-300 font-semibold' : 'text-rose-300 font-semibold'}>
                {phase === 'player' ? 'Lượt Của Bạn' : 'Lượt Địch'}
              </span>
              {collectedSkills.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-sky-300 font-semibold">{collectedSkills.length} Sách nhặt được</span>
                </>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={phase !== 'player' || Boolean(outcome)}
          onClick={() => startTurn('enemy')}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 text-xs font-bold text-[#151821] hover:bg-amber-400 disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FastForward className="w-4 h-4" />
          <span>Kết thúc lượt</span>
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-12 items-start">
        {/* 8x8 Tactical Grid */}
        <div className="lg:col-span-8 space-y-2.5">
          <div className="rounded-2xl border border-[#7c6135]/70 bg-[#1a2233] p-2 sm:p-3 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.75)]">
            <div
              className="relative grid w-full aspect-square max-w-[600px] mx-auto overflow-hidden rounded-lg border border-[#3e4c69]"
              style={{
                gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
                gridTemplateRows: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
              }}
            >
              {stage.grid.map((rowArr, row) =>
                rowArr.map((terrain, col) => {
                  const key = `${row},${col}`;
                  const unit = units.find((u) => u.hp > 0 && u.row === row && u.col === col) || null;
                  const loot = lootItems.find((l) => !l.collected && l.row === row && l.col === col) || null;
                  const isReachable = reachableTiles.has(key);
                  const isTargetable = targetTiles.has(key);
                  const isSelected = selectedUnit?.row === row && selectedUnit?.col === col;
                  const selTpl = selectedSkill ? getSkillTemplate(selectedSkill.templateId) : null;
                  const isSupport = selTpl?.category === 'support';
                  const isAttackHighlight =
                    isTargetable &&
                    selectedUnit &&
                    !selectedUnit.acted &&
                    (isSupport ? unit?.faction === 'player' : unit?.faction === 'enemy');

                  const ftHere = floatingTexts.filter((f) => f.row === row && f.col === col);

                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleCellClick(row, col)}
                      onMouseEnter={() => {
                        if (unit && selectedUnit && !selectedUnit.acted) setHoverTargetId(unit.id);
                      }}
                      className={`relative flex items-center justify-center border border-black/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:z-30 cursor-pointer transition-colors`}
                      style={{ backgroundColor: TERRAIN_META[terrain].bg }}
                    >
                      <TerrainDecor type={terrain} />

                      {/* Movement overlay (Blue) */}
                      {isReachable && !isSelected && (
                        <span className="pointer-events-none absolute inset-0 bg-sky-400/32 border border-sky-300/60" />
                      )}

                      {/* Attack / Support range overlay */}
                      {isTargetable && !isReachable && !isAttackHighlight && (
                        <span
                          className={`pointer-events-none absolute inset-0 ${
                            isSupport ? 'bg-emerald-400/18' : 'bg-rose-400/16'
                          }`}
                        />
                      )}

                      {/* Valid target highlight */}
                      {isAttackHighlight && (
                        <span
                          className={`pointer-events-none absolute inset-0 border-2 ${
                            isSupport ? 'border-emerald-300 bg-emerald-400/25' : 'border-rose-400 bg-rose-500/30'
                          }`}
                        />
                      )}

                      {/* Loot chest on tile */}
                      {loot && !unit && (
                        <span className="relative z-10 flex h-[62%] w-[62%] items-center justify-center rounded-lg border border-amber-300 bg-amber-600/90 text-[#14171c] shadow-lg animate-win-pulse">
                          <Package className="w-[65%] h-[65%]" />
                        </span>
                      )}

                      {/* Full-body Chibi Unit Sprite on Terrain */}
                      {unit && (
                        <div
                          className={`relative z-20 flex flex-col items-center justify-end w-full h-full transition-transform ${
                            isSelected ? 'scale-110 z-30' : ''
                          } ${unit.acted && unit.faction === 'player' ? 'opacity-55 grayscale-[45%]' : ''}`}
                        >
                          {/* Grounded contact shadow & faction ring */}
                          <span
                            className={`pointer-events-none absolute bottom-1.5 h-[22%] w-[70%] rounded-full blur-[0.5px] ${
                              isSelected
                                ? 'bg-amber-400/55 ring-2 ring-amber-300'
                                : unit.faction === 'player'
                                ? 'bg-black/45 ring-1 ring-sky-300/80'
                                : unit.isBoss
                                ? 'bg-black/55 ring-2 ring-amber-400/90'
                                : 'bg-black/45 ring-1 ring-rose-400/85'
                            }`}
                          />

                          {unit.portraitUrl ? (
                            <img
                              src={unit.portraitUrl}
                              alt={unit.name}
                              referrerPolicy="no-referrer"
                              className={`relative z-10 mb-1.5 h-[94%] w-[94%] object-contain object-bottom drop-shadow-[0_4px_5px_rgba(0,0,0,0.65)] ${
                                !unit.acted ? 'animate-chibi-idle' : ''
                              }`}
                            />
                          ) : (
                            <span
                              className={`relative z-10 mb-2 flex h-[68%] w-[68%] items-center justify-center rounded-full ${CLASS_ACCENT[unit.unitClass]}`}
                            >
                              <ClassIcon unitClass={unit.unitClass} className="w-[64%] h-[64%]" />
                            </span>
                          )}

                          {/* Tiny class corner icon */}
                          <span
                            className={`absolute top-0.5 right-0.5 z-20 flex h-4 w-4 items-center justify-center rounded-full border border-black/60 shadow ${CLASS_ACCENT[unit.unitClass]}`}
                          >
                            <ClassIcon unitClass={unit.unitClass} className="w-2.5 h-2.5" />
                          </span>

                          {/* HP Bar */}
                          <div className="absolute bottom-0.5 left-1 right-1 z-20 h-1.5 rounded-full bg-black/80 overflow-hidden border border-black/40">
                            <div
                              className={`h-full transition-all ${
                                unit.faction === 'player' ? 'bg-emerald-400' : unit.isBoss ? 'bg-amber-400' : 'bg-rose-400'
                              }`}
                              style={{ width: `${Math.max(4, (unit.hp / unit.maxHp) * 100)}%` }}
                            />
                          </div>
                        </div>
                      )}

                      {/* Floating text popups */}
                      {ftHere.map((ft) => (
                        <span
                          key={ft.id}
                          style={{ color: ft.color }}
                          className="pointer-events-none absolute -top-2 z-40 whitespace-nowrap text-xs font-extrabold drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] animate-float-reaction"
                        >
                          {ft.text}
                        </span>
                      ))}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Battle Status Line & Triangle Guide */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#c1cfe4]">
            <span>{battleLog}</span>
            <span className="text-[#99acc7]">Kiếm &gt; Giáo &gt; Kỵ &gt; Kiếm · Pháo đài +30% DEF</span>
          </div>
        </div>

        {/* Right Panel: Selected Hero, 4 Random Skills, Forecast */}
        <aside className="lg:col-span-4 space-y-4">
          {selectedUnit ? (
            <div className="rounded-2xl border border-[#3a4a6b] bg-[#131d31]/94 p-4 space-y-4">
              <div className="flex items-center gap-3.5 border-b border-[#293652] pb-3.5">
                <HeroAvatar
                  portraitUrl={selectedUnit.portraitUrl}
                  name={selectedUnit.name}
                  unitClass={selectedUnit.unitClass}
                  className="w-14 h-14"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-[#f7f2e7] truncate">{selectedUnit.name}</h2>
                    <span className="text-xs text-amber-300 font-semibold">Lv.{selectedUnit.level}</span>
                  </div>
                  <div className="text-xs text-[#b4c2d8] tabular-nums">
                    {CLASS_LABEL[selectedUnit.unitClass]} · HP {selectedUnit.hp}/{selectedUnit.maxHp}
                  </div>
                  <div className="text-xs text-[#9cb0ce] tabular-nums mt-0.5">
                    ATK {selectedUnit.atk} · DEF {selectedUnit.def} · Di {selectedUnit.move} · Tầm {selectedUnit.range}
                  </div>
                </div>
              </div>

              {/* Active Random Skills */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-[#c9d6eb]">
                  <span>Kỹ năng ngẫu nhiên trang bị</span>
                  <button
                    type="button"
                    onClick={() => setSelectedSkillUid(null)}
                    className={`underline cursor-pointer ${
                      !selectedSkillUid ? 'text-amber-300' : 'text-[#9cb0ce] hover:text-white'
                    }`}
                  >
                    Đánh thường
                  </button>
                </div>

                {activeSkills.length === 0 ? (
                  <p className="text-xs text-[#9cb0ce]">Chưa gắn kỹ năng chủ động — hãy đánh quái hoặc quay máy quay!</p>
                ) : (
                  <div className="space-y-1.5">
                    {activeSkills.map((sk) => {
                      const tpl = getSkillTemplate(sk.templateId);
                      const rm = RARITY_META[tpl.rarity];
                      const cd = selectedUnit.cooldowns[sk.uid] || 0;
                      const isSel = selectedSkillUid === sk.uid;
                      return (
                        <button
                          key={sk.uid}
                          type="button"
                          disabled={cd > 0 || selectedUnit.acted}
                          onClick={() => setSelectedSkillUid(isSel ? null : sk.uid)}
                          className={`w-full text-left rounded-xl border p-2.5 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                            isSel
                              ? 'border-amber-300 bg-amber-500/20'
                              : `${rm.border} bg-[#0d1524] hover:bg-[#19263e]`
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className={`text-xs font-bold ${rm.color}`}>
                              {tpl.name} <span className="font-mono text-[11px] opacity-80">Lv.{sk.level}</span>
                            </span>
                            <span className="text-[11px] font-mono text-[#b4c2d8] tabular-nums">
                              {cd > 0 ? `Hồi ${cd} lượt` : `Tầm ${getEffectiveRange(sk)}`}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#b9c7dc] mt-0.5 leading-snug">{tpl.description}</div>
                          {sk.affix && (
                            <div className="text-[11px] font-semibold text-amber-300 mt-0.5">{sk.affix.label}</div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {passiveSkills.length > 0 && (
                  <div className="pt-2 border-t border-[#24324c] space-y-1">
                    <span className="text-[11px] font-semibold text-[#9cb0ce]">Nội tại kích hoạt:</span>
                    {passiveSkills.map((sk) => {
                      const tpl = getSkillTemplate(sk.templateId);
                      return (
                        <div key={sk.uid} className="text-[11px] text-[#d6e0f0]">
                          <strong className={RARITY_META[tpl.rarity].color}>{tpl.name}:</strong> {tpl.description}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={selectedUnit.acted}
                onClick={handleWaitUnit}
                className="w-full min-h-[40px] rounded-xl border border-[#3e5074] text-xs font-semibold text-[#e2e9f5] hover:bg-white/10 disabled:opacity-40 cursor-pointer"
              >
                Chờ lượt (kết thúc hành động)
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#3a4a6b] bg-[#131d31]/90 p-5 text-center space-y-2">
              <Swords className="w-7 h-7 mx-auto text-amber-300" />
              <p className="text-sm font-semibold text-[#f5efe2]">Chọn một tướng phe ta</p>
              <p className="text-xs text-[#b4c2d8] leading-relaxed">
                Ô xanh lam để di chuyển · Ô đỏ để tấn công · Hạ quái sẽ rớt trực tiếp <strong className="text-amber-300">Sách Kỹ Năng ngẫu nhiên</strong>!
              </p>
            </div>
          )}

          {/* Live Combat Forecast Card */}
          {forecast && (
            <div className="rounded-2xl border border-amber-400/55 bg-[#1b2234]/95 p-4 space-y-2.5 shadow-xl">
              <div className="flex items-center justify-between gap-2 text-xs font-bold">
                <span className="text-amber-300">
                  {forecast.isHeal ? 'Dự báo hồi phục' : 'Dự báo giao chiến'}
                </span>
                {!forecast.isHeal && forecast.advantage === 'up' && (
                  <span className="inline-flex items-center gap-1 text-emerald-300">
                    <ArrowUp className="w-3.5 h-3.5" /> Khắc chế +30%
                  </span>
                )}
                {!forecast.isHeal && forecast.advantage === 'down' && (
                  <span className="inline-flex items-center gap-1 text-rose-300">
                    <ArrowDown className="w-3.5 h-3.5" /> Bị khắc
                  </span>
                )}
              </div>
              <div className="text-xs text-[#d6e0f0]">
                {forecast.attackerName} → {forecast.defenderName}
                {forecast.skillName ? ` (${forecast.skillName})` : ''}
              </div>
              {forecast.isHeal ? (
                <div className="text-base font-mono font-bold text-emerald-300 tabular-nums">
                  +{forecast.healAmount} HP {forecast.aoeCount > 1 ? `(${forecast.aoeCount} đồng minh)` : ''}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-1 text-xs tabular-nums">
                  <div className="rounded-lg bg-[#0d1422] p-2.5">
                    <div className="text-[#9cb0ce]">Gây sát thương</div>
                    <div className="font-mono text-lg font-bold text-amber-300">-{forecast.damage}</div>
                    {forecast.aoeCount > 1 && (
                      <div className="text-[11px] text-sky-300">Trúng {forecast.aoeCount} mục tiêu</div>
                    )}
                  </div>
                  <div className="rounded-lg bg-[#0d1422] p-2.5">
                    <div className="text-[#9cb0ce]">Phản đòn</div>
                    <div className="font-mono text-lg font-bold text-rose-300">
                      {forecast.canCounter ? `-${forecast.counterDamage}` : 'Không'}
                    </div>
                    {forecast.terrainDefPct > 0 && (
                      <div className="text-[11px] text-[#9cb0ce]">Địa hình +{forecast.terrainDefPct}% DEF</div>
                    )}
                  </div>
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  if (selectedUnit && hoverTarget) {
                    executeAction(selectedUnit.id, hoverTarget.id, selectedSkill);
                  }
                }}
                className="w-full min-h-[42px] rounded-xl bg-amber-500 text-xs font-bold text-[#151821] hover:bg-amber-400 cursor-pointer"
              >
                {forecast.isHeal ? 'Xác nhận thi triển' : 'Xác nhận tấn công'}
              </button>
            </div>
          )}

          {/* Legend */}
          <div className="rounded-2xl border border-[#2d3b59] bg-[#0f1726]/85 p-3.5 text-[11px] text-[#b4c2d8] space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-[#e3e9f5]">
              <Shield className="w-3.5 h-3.5 text-amber-300" />
              <span>Địa hình chiến thuật</span>
            </div>
            <p>Rừng +20% DEF · Đồi +15% DEF · Pháo đài +30% DEF & hồi 12% HP đầu lượt.</p>
          </div>
        </aside>
      </div>

      {/* Victory / Defeat Loot Modal */}
      {outcome && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-2xl border border-amber-400/50 bg-[#121c2f] p-6 space-y-5 shadow-2xl">
            <div className="text-center space-y-1.5">
              <Trophy
                className={`w-10 h-10 mx-auto ${
                  outcome === 'victory' ? 'text-amber-300' : 'text-rose-400'
                }`}
              />
              <h2 className="text-2xl font-bold text-[#f7f2e7]">
                {outcome === 'victory' ? 'Chiến thắng vang dội!' : 'Đội hình đã thất thủ'}
              </h2>
              <p className="text-sm text-[#c1cfe4]">{stage.name}</p>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center text-xs tabular-nums">
              <div className="rounded-xl border border-[#2e3d5c] bg-[#0c1423] p-3">
                <div className="text-[#9cb0ce]">Vàng</div>
                <div className="font-mono text-base font-bold text-amber-300 mt-0.5">
                  +{outcome === 'victory' ? stage.rewards.gold : Math.round(stage.rewards.gold * 0.25)}
                </div>
              </div>
              <div className="rounded-xl border border-[#2e3d5c] bg-[#0c1423] p-3">
                <div className="text-[#9cb0ce] inline-flex items-center gap-1"><Gem className="w-3 h-3 text-sky-300" />Linh Thạch</div>
                <div className="font-mono text-base font-bold text-sky-300 mt-0.5">
                  +{(outcome === 'victory' ? stage.rewards.gems : 0) + bonusGems}
                </div>
              </div>
              <div className="rounded-xl border border-[#2e3d5c] bg-[#0c1423] p-3">
                <div className="text-[#9cb0ce] inline-flex items-center gap-1"><Ticket className="w-3 h-3 text-amber-300" />Vé Quay</div>
                <div className="font-mono text-base font-bold text-amber-200 mt-0.5">
                  +{(outcome === 'victory' ? stage.rewards.tickets : 0) + bonusTickets}
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#f5efe2]">
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>Sách Kỹ Năng ngẫu nhiên thu thập ({collectedSkills.length})</span>
              </div>
              {collectedSkills.length === 0 ? (
                <p className="text-xs text-[#9cb0ce]">Chưa rớt Sách Kỹ Năng ở trận này — thử gắn nội tại Thợ Săn Bảo Vật hoặc quay Máy Quay nhé!</p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {collectedSkills.map((sk) => {
                    const tpl = getSkillTemplate(sk.templateId);
                    const rm = RARITY_META[tpl.rarity];
                    return (
                      <div key={sk.uid} className={`rounded-xl border p-3 ${rm.border} ${rm.bg}`}>
                        <div className="flex items-center justify-between gap-2 text-xs font-bold">
                          <span className={rm.color}>{tpl.name}</span>
                          <span className="text-[10px] opacity-85">{rm.label}</span>
                        </div>
                        <p className="text-[11px] text-[#e1e8f2] mt-1 leading-snug">{tpl.description}</p>
                        {sk.affix && (
                          <div className="text-[11px] font-semibold text-amber-300 mt-1">
                            Phụ: {sk.affix.label}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={finishBattleAndClaim}
              className="w-full min-h-[48px] rounded-xl bg-amber-500 text-sm font-bold text-[#151821] hover:bg-amber-400 cursor-pointer"
            >
              Nhận chiến lợi phẩm & Quay về
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
