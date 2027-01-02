import { requestQueuedImage } from './assetLoader.ts';
import {
  BLACKSMITH_DOOR_X,
  BLACKSMITH_DOOR_Y,
  BLACKSMITH_X,
  BLACKSMITH_Y,
  CITADEL_GATE_Y,
  GATE_HALF_H,
  GRAVEYARD_GATE_Y,
} from './citadelRenderer.ts';
import {
  FARM_EXIT_GATE_X,
  FARM_EXIT_GATE_Y,
  FARM_GATE_CITADEL_X,
  FARM_GATE_HALF_W,
  FARM_PIER_X,
  FARM_PIER_Y,
  getFarmRiverCenterX,
  getFarmRiverHalfWidth,
} from './farmRenderer.ts';
import {
  MINE_PORTAL_X,
  MINE_PORTAL_Y,
  SMITHY_EXIT_GATE_X,
  SMITHY_EXIT_GATE_Y,
  SMITHY_GATE_CITADEL_X,
  SMITHY_GATE_HALF_W,
  SMITHY_LIGHTS,
} from './smithyRenderer.ts';
import { BONE_TIER_META } from './forge.ts';
import { ANGEL_SWORD_VISUAL_ID, drawLayeredHero } from './gear.ts';
import { drawBonePile2D, drawSkeleton2D } from './graveyardRenderer.ts';
import {
  drawStrawDummy2D,
  TRAINING_EXIT_GATE_X,
  TRAINING_EXIT_GATE_Y,
  TRAINING_GATE_CITADEL_Y,
  TRAINING_GATE_HALF_H,
} from './trainingRenderer.ts';
import {
  drawCitadelResidentSprite,
  drawFarmGatekeeperSprite,
  drawGateGuardSprite,
  drawPatrolSoldierSprite,
  drawSmithyGatekeeperSprite,
  drawSmithyMinerSprite,
  drawNpcSpeechBubble,
} from './npcs.ts';
import { getSkillTemplate, RARITY_INFO } from './skills.ts';
import {
  drawDynamicMonster2D,
  drawDynamicProp2D,
  drawDynamicSprite2D,
  getDynamicSprite,
  getDynamicVisualImageSrc,
  shouldRemoveBgForVisual,
} from './dynamicRenderer.ts';
import {
  drawCustomNpcPartsCanvasLayer,
  getNpcSvgCanvasSprite,
  getPlayerSvgCanvasSprite,
} from './npcBridge.ts';
import {
  DEFAULT_APPEARANCE_FEMALE,
  DEFAULT_APPEARANCE_MALE,
  type AreaEffect,
  type BossTelegraph,
  type CharacterAppearance,
  type CharacterGender,
  type DroppedSkillOrb,
  type DynamicTileSpec,
  type EditorPlacedItem,
  type EquipSlotKey,
  type EquipmentItem,
  type FloatingText,
  type GameZone,
  type GraveProp,
  type GroundDecal,
  type MonsterCorpse,
  type MonsterState,
  type Particle,
  type PillarObstacle,
  type PlayerClone,
  type PlayerState,
  type Projectile,
  type SkillId,
  type SlashArc,
  type SummonedMinion,
  type WorldNpc,
} from './types.ts';
import { popHoldFade, vfxSprites, type SkillKind } from './vfxAssets.ts';

const EMPTY_GEAR: Record<EquipSlotKey, EquipmentItem | null> = {
  leftHand: null,
  rightHand: null,
  armor: null,
  helmet: null,
  cape: null,
  ring: null,
};

export interface FirstPersonSceneState {
  zone?: GameZone;
  gateOpen?: number;
  viewW: number;
  viewH: number;
  worldW: number;
  worldH: number;
  elapsed: number;
  fpYaw: number;
  fpPitchOffset: number;
  fpRoll: number;
  fpBobPhase: number;
  fpMoveSpeedNorm: number;
  shakeMag: number;
  screenFlash: number;
  screenFlashColor: string;
  skyDarken: number;
  heroJumpZ: number;
  heroCastTimer: number;
  heroCastColor: string;
  swordSwingTimer: number;
  swordSwingColor: string;
  player: PlayerState;
  playerAppearance?: CharacterAppearance;
  playerGender?: CharacterGender;
  playerName?: string;
  equippedGear?: Record<EquipSlotKey, EquipmentItem | null>;
  graveProps?: GraveProp[];
  customPropItems?: { prop: GraveProp; item: EditorPlacedItem }[];
  dynamicTiles?: DynamicTileSpec[];
  customCellSize?: number;
  boneAuraActive?: boolean;
  pillars: PillarObstacle[];
  braziers: { x: number; y: number }[];
  monsters: MonsterState[];
  npcs?: WorldNpc[];
  bossTelegraphs?: BossTelegraph[];
  corpses?: MonsterCorpse[];
  clones?: PlayerClone[];
  minions?: SummonedMinion[];
  drops: DroppedSkillOrb[];
  slashes: SlashArc[];
  projectiles: Projectile[];
  areas: AreaEffect[];
  decals: GroundDecal[];
  particles: Particle[];
  texts: FloatingText[];
  skillDragTarget?: {
    slotIndex: number;
    skillId: SkillId;
    kind: SkillKind;
    worldX: number;
    worldY: number;
    radius: number;
    range: number;
    color: string;
    cancelled: boolean;
  } | null;
  getMonsterSprite: (m: MonsterState, isAttackPose: boolean) => { img: HTMLImageElement; ready: boolean };
  getHeroSprite?: (pose: 'idle' | 'run' | 'windup' | 'strike' | 'cast') => HTMLImageElement | null;
}

const NEAR_PLANE = 18;
const EYE_HEIGHT = 64;

interface ProjPoint {
  sx: number;
  sy: number;
  depth: number;
  lateral: number;
  scale: number;
}

function worldToCam(
  wx: number,
  wy: number,
  px: number,
  py: number,
  cosY: number,
  sinY: number
): { depth: number; lateral: number } {
  const dx = wx - px;
  const dy = wy - py;
  // Forward vector = (cosY, sinY), Right vector = (-sinY, cosY) in screen Y-down world
  const depth = dx * cosY + dy * sinY;
  const lateral = -dx * sinY + dy * cosY;
  return { depth, lateral };
}

function projectPoint(
  wx: number,
  wy: number,
  wz: number,
  px: number,
  py: number,
  eyeH: number,
  cosY: number,
  sinY: number,
  cx: number,
  horizonY: number,
  focal: number
): ProjPoint | null {
  const { depth, lateral } = worldToCam(wx, wy, px, py, cosY, sinY);
  if (depth < NEAR_PLANE) return null;
  const scale = focal / depth;
  return {
    sx: cx + lateral * scale,
    sy: horizonY + (eyeH - wz) * scale,
    depth,
    lateral,
    scale,
  };
}

function clipSegmentToNear(
  a: { depth: number; lateral: number },
  b: { depth: number; lateral: number },
  near: number
): [{ depth: number; lateral: number }, { depth: number; lateral: number }] | null {
  const da = a.depth - near;
  const db = b.depth - near;
  if (da < 0 && db < 0) return null;
  if (da >= 0 && db >= 0) return [a, b];
  const t = da / (da - db);
  const clipped = {
    depth: near,
    lateral: a.lateral + (b.lateral - a.lateral) * t,
  };
  return da < 0 ? [clipped, b] : [a, clipped];
}

function drawWallQuad(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  wallHeight: number,
  px: number,
  py: number,
  eyeH: number,
  cosY: number,
  sinY: number,
  cx: number,
  horizonY: number,
  focal: number,
  baseR: number,
  baseG: number,
  baseB: number,
  withBattlement: boolean
) {
  const c1 = worldToCam(x1, y1, px, py, cosY, sinY);
  const c2 = worldToCam(x2, y2, px, py, cosY, sinY);
  const clipped = clipSegmentToNear(c1, c2, NEAR_PLANE);
  if (!clipped) return;
  const [p1, p2] = clipped;
  const s1 = focal / p1.depth;
  const s2 = focal / p2.depth;

  const sx1 = cx + p1.lateral * s1;
  const sx2 = cx + p2.lateral * s2;
  const b1 = horizonY + eyeH * s1;
  const b2 = horizonY + eyeH * s2;
  const t1 = horizonY + (eyeH - wallHeight) * s1;
  const t2 = horizonY + (eyeH - wallHeight) * s2;

  const avgDepth = (p1.depth + p2.depth) * 0.5;
  const fog = Math.max(0.18, Math.min(1, 1 - avgDepth / 1550));
  const r = Math.round(24 + (baseR - 24) * fog);
  const g = Math.round(26 + (baseG - 26) * fog);
  const b = Math.round(34 + (baseB - 34) * fog);

  // Mossy stone curbing base
  ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
  ctx.beginPath();
  ctx.moveTo(sx1, t1);
  ctx.lineTo(sx2, t2);
  ctx.lineTo(sx2, b2);
  ctx.lineTo(sx1, b1);
  ctx.closePath();
  ctx.fill();

  // Horizontal masonry courses for cemetery curb
  ctx.strokeStyle = `rgba(10, 14, 16, ${0.46 * fog})`;
  ctx.lineWidth = 1.2;
  const midY1 = t1 + (b1 - t1) * 0.55;
  const midY2 = t2 + (b2 - t2) * 0.55;
  ctx.beginPath();
  ctx.moveTo(sx1, midY1);
  ctx.lineTo(sx2, midY2);
  ctx.stroke();

  // Top stone coping highlight
  ctx.strokeStyle = `rgba(148, 163, 184, ${0.26 * fog})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(sx1, t1);
  ctx.lineTo(sx2, t2);
  ctx.stroke();

  // Wrought Iron Fence bars rising above the stone curb
  const fenceTop1 = horizonY + (eyeH - (wallHeight + 52)) * s1;
  const fenceTop2 = horizonY + (eyeH - (wallHeight + 52)) * s2;
  const rail1 = horizonY + (eyeH - (wallHeight + 40)) * s1;
  const rail2 = horizonY + (eyeH - (wallHeight + 40)) * s2;
  ctx.strokeStyle = `rgba(30, 38, 48, ${0.9 * fog})`;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(sx1, rail1);
  ctx.lineTo(sx2, rail2);
  ctx.stroke();

  const barCount = 5;
  for (let bi = 0; bi < barCount; bi++) {
    const f = (bi + 0.5) / barCount;
    const bx = sx1 + (sx2 - sx1) * f;
    const byBot = t1 + (t2 - t1) * f;
    const byTop = fenceTop1 + (fenceTop2 - fenceTop1) * f;
    ctx.strokeStyle = `rgba(22, 28, 36, ${0.92 * fog})`;
    ctx.lineWidth = Math.max(1.5, 2.8 * (s1 + (s2 - s1) * f));
    ctx.beginPath();
    ctx.moveTo(bx, byBot);
    ctx.lineTo(bx, byTop);
    ctx.stroke();
  }

  if (withBattlement) {
    // Corner stone pillar post
    const postTop1 = horizonY + (eyeH - (wallHeight + 60)) * s1;
    const postTop2 = horizonY + (eyeH - (wallHeight + 60)) * s2;
    ctx.fillStyle = `rgb(${Math.max(18, r - 4)}, ${Math.max(22, g - 2)}, ${Math.max(24, b - 2)})`;
    ctx.beginPath();
    ctx.moveTo(sx1, b1);
    ctx.lineTo(sx1, postTop1);
    ctx.lineTo(sx1 + (sx2 - sx1) * 0.16, postTop1 + (postTop2 - postTop1) * 0.16);
    ctx.lineTo(sx1 + (sx2 - sx1) * 0.16, b1 + (b2 - b1) * 0.16);
    ctx.closePath();
    ctx.fill();
  }
}

type Pt3 = [number, number, number];

function drawPoly3D(
  ctx: CanvasRenderingContext2D,
  pts: Pt3[],
  px: number,
  py: number,
  eyeH: number,
  cosY: number,
  sinY: number,
  cx: number,
  horizonY: number,
  focal: number,
  fillStyle?: string,
  strokeStyle?: string,
  lineWidth = 1.5
) {
  const camPts = pts.map(([wx, wy, wz]) => {
    const c = worldToCam(wx, wy, px, py, cosY, sinY);
    return { depth: c.depth, lateral: c.lateral, wz };
  });

  // Sutherland-Hodgman clip against depth >= NEAR_PLANE
  const clipped: { depth: number; lateral: number; wz: number }[] = [];
  for (let i = 0; i < camPts.length; i++) {
    const a = camPts[i];
    const b = camPts[(i + 1) % camPts.length];
    const da = a.depth - NEAR_PLANE;
    const db = b.depth - NEAR_PLANE;
    if (da >= 0 && db >= 0) {
      clipped.push(b);
    } else if (da >= 0 && db < 0) {
      const t = da / (da - db);
      clipped.push({
        depth: NEAR_PLANE,
        lateral: a.lateral + (b.lateral - a.lateral) * t,
        wz: a.wz + (b.wz - a.wz) * t,
      });
    } else if (da < 0 && db >= 0) {
      const t = da / (da - db);
      clipped.push({
        depth: NEAR_PLANE,
        lateral: a.lateral + (b.lateral - a.lateral) * t,
        wz: a.wz + (b.wz - a.wz) * t,
      });
      clipped.push(b);
    }
  }
  if (clipped.length < 3) return;

  ctx.beginPath();
  for (let i = 0; i < clipped.length; i++) {
    const p = clipped[i];
    const s = focal / p.depth;
    const sx = cx + p.lateral * s;
    const sy = horizonY + (eyeH - p.wz) * s;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawFortressWallSegment3D(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  wallH: number,
  merlonCount: number,
  px: number,
  py: number,
  eyeH: number,
  cosY: number,
  sinY: number,
  cx: number,
  horizonY: number,
  focal: number,
  warmStone: boolean,
  elapsed: number,
  withTorch: boolean
) {
  const baseCol = warmStone ? '#4c4138' : '#353e49';
  const darkCol = warmStone ? '#2d241e' : '#1f252e';
  const trimCol = warmStone ? '#6b5c4f' : '#526070';
  const lineCol = warmStone ? 'rgba(24, 16, 10, 0.55)' : 'rgba(10, 14, 20, 0.6)';

  // Main fortified stone wall face
  drawPoly3D(
    ctx,
    [
      [x1, y1, 0],
      [x2, y2, 0],
      [x2, y2, wallH],
      [x1, y1, wallH],
    ],
    px,
    py,
    eyeH,
    cosY,
    sinY,
    cx,
    horizonY,
    focal,
    baseCol,
    lineCol,
    1.4
  );

  // Lower stone plinth / buttress band
  drawPoly3D(
    ctx,
    [
      [x1, y1, 0],
      [x2, y2, 0],
      [x2, y2, wallH * 0.24],
      [x1, y1, wallH * 0.24],
    ],
    px,
    py,
    eyeH,
    cosY,
    sinY,
    cx,
    horizonY,
    focal,
    darkCol
  );

  // Top parapet coping band
  drawPoly3D(
    ctx,
    [
      [x1, y1, wallH - 12],
      [x2, y2, wallH - 12],
      [x2, y2, wallH],
      [x1, y1, wallH],
    ],
    px,
    py,
    eyeH,
    cosY,
    sinY,
    cx,
    horizonY,
    focal,
    trimCol,
    lineCol,
    1.1
  );

  // Crenellated merlons (chiến lũy răng cưa)
  const merlonH = 22;
  for (let i = 0; i < merlonCount; i++) {
    const f0 = (i + 0.14) / merlonCount;
    const f1 = (i + 0.72) / merlonCount;
    const mx1 = x1 + (x2 - x1) * f0;
    const my1 = y1 + (y2 - y1) * f0;
    const mx2 = x1 + (x2 - x1) * f1;
    const my2 = y1 + (y2 - y1) * f1;
    drawPoly3D(
      ctx,
      [
        [mx1, my1, wallH],
        [mx2, my2, wallH],
        [mx2, my2, wallH + merlonH],
        [mx1, my1, wallH + merlonH],
      ],
      px,
      py,
      eyeH,
      cosY,
      sinY,
      cx,
      horizonY,
      focal,
      trimCol,
      lineCol,
      1.2
    );
  }

  // Optional glowing wall torch mounted midway along wall segment
  if (withTorch) {
    const tx = (x1 + x2) * 0.5;
    const ty = (y1 + y2) * 0.5;
    const pr = projectPoint(tx, ty, wallH * 0.62, px, py, eyeH, cosY, sinY, cx, horizonY, focal);
    if (pr && pr.depth < 1300) {
      const s = pr.scale;
      const pulse = 0.88 + Math.sin(elapsed * 7 + tx * 0.1 + ty * 0.1) * 0.12;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glow = ctx.createRadialGradient(pr.sx, pr.sy, 2 * s, pr.sx, pr.sy, 32 * s * pulse);
      glow.addColorStop(0, 'rgba(254, 240, 138, 0.88)');
      glow.addColorStop(0.4, 'rgba(249, 115, 22, 0.42)');
      glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(pr.sx, pr.sy, 32 * s * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawFortressWatchtower3D(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  halfW: number,
  bodyH: number,
  roofPeakH: number,
  px: number,
  py: number,
  eyeH: number,
  cosY: number,
  sinY: number,
  cx: number,
  horizonY: number,
  focal: number,
  warmStone: boolean,
  elapsed: number,
  hasBanner: boolean
) {
  const xMin = centerX - halfW;
  const xMax = centerX + halfW;
  const yMin = centerY - halfW;
  const yMax = centerY + halfW;

  const frontCol = warmStone ? '#574a3f' : '#3d4754';
  const sideCol = warmStone ? '#3f352d' : '#2a323d';
  const battCol = warmStone ? '#6e5e50' : '#536273';
  const roofFront = warmStone ? '#6b2020' : '#4b1c24';
  const roofSide = warmStone ? '#4a1414' : '#321118';
  const edgeCol = 'rgba(10, 12, 16, 0.65)';

  // Draw back/visible faces in simple painter order relative to camera
  const faces: { cx: number; cy: number; p: Pt3[]; col: string; isFrontFace?: boolean }[] = [
    {
      cx: xMax,
      cy: centerY,
      p: [
        [xMax, yMin, 0],
        [xMax, yMax, 0],
        [xMax, yMax, bodyH],
        [xMax, yMin, bodyH],
      ],
      col: frontCol,
      isFrontFace: true,
    },
    {
      cx: xMin,
      cy: centerY,
      p: [
        [xMin, yMax, 0],
        [xMin, yMin, 0],
        [xMin, yMin, bodyH],
        [xMin, yMax, bodyH],
      ],
      col: frontCol,
      isFrontFace: true,
    },
    {
      cx: centerX,
      cy: yMin,
      p: [
        [xMin, yMin, 0],
        [xMax, yMin, 0],
        [xMax, yMin, bodyH],
        [xMin, yMin, bodyH],
      ],
      col: sideCol,
    },
    {
      cx: centerX,
      cy: yMax,
      p: [
        [xMax, yMax, 0],
        [xMin, yMax, 0],
        [xMin, yMax, bodyH],
        [xMax, yMax, bodyH],
      ],
      col: sideCol,
    },
  ];

  faces.sort((a, b) => {
    const da = (a.cx - px) * (a.cx - px) + (a.cy - py) * (a.cy - py);
    const db = (b.cx - px) * (b.cx - px) + (b.cy - py) * (b.cy - py);
    return db - da;
  });

  for (const f of faces) {
    drawPoly3D(ctx, f.p, px, py, eyeH, cosY, sinY, cx, horizonY, focal, f.col, edgeCol, 1.5);
  }

  // Overhanging parapet collar around watchtower top
  const cW = halfW + 6;
  const colFaces: Pt3[][] = [
    [
      [centerX + cW, centerY - cW, bodyH - 16],
      [centerX + cW, centerY + cW, bodyH - 16],
      [centerX + cW, centerY + cW, bodyH + 14],
      [centerX + cW, centerY - cW, bodyH + 14],
    ],
    [
      [centerX - cW, centerY + cW, bodyH - 16],
      [centerX - cW, centerY - cW, bodyH - 16],
      [centerX - cW, centerY - cW, bodyH + 14],
      [centerX - cW, centerY + cW, bodyH + 14],
    ],
    [
      [centerX - cW, centerY - cW, bodyH - 16],
      [centerX + cW, centerY - cW, bodyH - 16],
      [centerX + cW, centerY - cW, bodyH + 14],
      [centerX - cW, centerY - cW, bodyH + 14],
    ],
    [
      [centerX + cW, centerY + cW, bodyH - 16],
      [centerX - cW, centerY + cW, bodyH - 16],
      [centerX - cW, centerY + cW, bodyH + 14],
      [centerX + cW, centerY + cW, bodyH + 14],
    ],
  ];
  for (const cf of colFaces) {
    drawPoly3D(ctx, cf, px, py, eyeH, cosY, sinY, cx, horizonY, focal, battCol, edgeCol, 1.2);
  }

  // Warm lit arched watchtower window facing the player side
  const winX = px >= centerX ? xMax + 1 : xMin - 1;
  drawPoly3D(
    ctx,
    [
      [winX, centerY - 10, bodyH * 0.56],
      [winX, centerY + 10, bodyH * 0.56],
      [winX, centerY + 10, bodyH * 0.74],
      [winX, centerY - 10, bodyH * 0.74],
    ],
    px,
    py,
    eyeH,
    cosY,
    sinY,
    cx,
    horizonY,
    focal,
    '#fbbf24',
    '#1c1208',
    1.5
  );

  // Hanging crimson & gold Citadel banner on front face
  if (hasBanner) {
    const bX = px >= centerX ? xMax + 2 : xMin - 2;
    drawPoly3D(
      ctx,
      [
        [bX, centerY - 13, bodyH * 0.48],
        [bX, centerY + 13, bodyH * 0.48],
        [bX, centerY + 13, bodyH * 0.16],
        [bX, centerY, bodyH * 0.1],
        [bX, centerY - 13, bodyH * 0.16],
      ],
      px,
      py,
      eyeH,
      cosY,
      sinY,
      cx,
      horizonY,
      focal,
      '#991b1b',
      '#f59e0b',
      1.6
    );
  }

  // Steeply pitched 4-sided pointed turret roof
  const rW = halfW + 10;
  const peak: Pt3 = [centerX, centerY, roofPeakH];
  const roofTris: { cx: number; cy: number; pts: Pt3[]; col: string }[] = [
    {
      cx: centerX + rW,
      cy: centerY,
      pts: [[centerX + rW, centerY - rW, bodyH + 12], [centerX + rW, centerY + rW, bodyH + 12], peak],
      col: roofFront,
    },
    {
      cx: centerX - rW,
      cy: centerY,
      pts: [[centerX - rW, centerY + rW, bodyH + 12], [centerX - rW, centerY - rW, bodyH + 12], peak],
      col: roofFront,
    },
    {
      cx: centerX,
      cy: centerY - rW,
      pts: [[centerX - rW, centerY - rW, bodyH + 12], [centerX + rW, centerY - rW, bodyH + 12], peak],
      col: roofSide,
    },
    {
      cx: centerX,
      cy: centerY + rW,
      pts: [[centerX + rW, centerY + rW, bodyH + 12], [centerX - rW, centerY + rW, bodyH + 12], peak],
      col: roofSide,
    },
  ];
  roofTris.sort((a, b) => {
    const da = (a.cx - px) * (a.cx - px) + (a.cy - py) * (a.cy - py);
    const db = (b.cx - px) * (b.cx - px) + (b.cy - py) * (b.cy - py);
    return db - da;
  });
  for (const rt of roofTris) {
    drawPoly3D(ctx, rt.pts, px, py, eyeH, cosY, sinY, cx, horizonY, focal, rt.col, edgeCol, 1.4);
  }

  // Golden spire finial + fluttering pennant flag at peak
  const peakPr = projectPoint(centerX, centerY, roofPeakH, px, py, eyeH, cosY, sinY, cx, horizonY, focal);
  const flagTopPr = projectPoint(centerX, centerY, roofPeakH + 34, px, py, eyeH, cosY, sinY, cx, horizonY, focal);
  if (peakPr && flagTopPr) {
    const wave = Math.sin(elapsed * 4.5 + centerY * 0.02) * 6 * peakPr.scale;
    ctx.save();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = Math.max(1.5, 3 * peakPr.scale);
    ctx.beginPath();
    ctx.moveTo(peakPr.sx, peakPr.sy);
    ctx.lineTo(flagTopPr.sx, flagTopPr.sy);
    ctx.stroke();

    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(flagTopPr.sx, flagTopPr.sy);
    ctx.lineTo(flagTopPr.sx + 26 * peakPr.scale, flagTopPr.sy + 6 * peakPr.scale + wave * 0.4);
    ctx.lineTo(flagTopPr.sx, flagTopPr.sy + 14 * peakPr.scale);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

export interface FirstPersonAnchors {
  scale: number;
  handX: number;
  handY: number;
  swordTipX: number;
  swordTipY: number;
  leftHandX: number;
  leftHandY: number;
  crosshairX: number;
  crosshairY: number;
  swingRot: number;
  swingScale: number;
  swingX: number;
  swingY: number;
  bobX: number;
  bobY: number;
}

export function getFirstPersonAnchors(
  viewW: number,
  viewH: number,
  bobX: number,
  bobY: number,
  player: PlayerState,
  elapsed: number,
  heroCastTimer: number
): FirstPersonAnchors {
  const scale = Math.max(0.72, Math.min(1.18, Math.min(viewW, viewH) / 720));
  let swingX = 0;
  let swingY = 0;
  let swingRot = -0.34;
  let swingScale = 1;

  if (player.attackTimer > 0 && player.attackDuration > 0) {
    const prog = 1 - player.attackTimer / player.attackDuration;
    const ease = Math.sin(Math.min(1, prog * 1.15) * Math.PI);
    if (player.activeAttackStep === 0) {
      swingX = -ease * 270 * scale;
      swingY = ease * 78 * scale;
      swingRot = -0.34 - ease * 1.55;
      swingScale = 1 + ease * 0.16;
    } else if (player.activeAttackStep === 1) {
      swingX = (prog < 0.3 ? 1 : -1) * ease * 180 * scale - 90 * scale * ease;
      swingY = -ease * 30 * scale;
      swingRot = -1.65 + ease * 2.05;
      swingScale = 1 + ease * 0.14;
    } else {
      swingX = -135 * scale * ease;
      swingY = -120 * scale * Math.sin(Math.min(1, prog * 2) * Math.PI * 0.5) + ease * 220 * scale;
      swingRot = 0.15 - ease * 1.38;
      swingScale = 1 + ease * 0.28;
    }
  } else if (heroCastTimer > 0) {
    const ct = Math.min(1, heroCastTimer / 0.52);
    swingY = -28 * scale * ct;
    swingRot = -0.18 + Math.sin(elapsed * 18) * 0.04;
  }

  const idleBreath = Math.sin(elapsed * 2.6) * 6 * scale;
  const handX = viewW * 0.78 + bobX * 1.1 + swingX;
  const handY = viewH * 0.94 + bobY * 1.2 + idleBreath + swingY;

  // Blade tip in local viewmodel space is at (2, -406) relative to hilt/hand
  const cosR = Math.cos(swingRot);
  const sinR = Math.sin(swingRot);
  const totalScale = scale * swingScale;
  const bladeLocalX = 2 * totalScale;
  const bladeLocalY = -406 * totalScale;
  const swordTipX = handX + (bladeLocalX * cosR - bladeLocalY * sinR);
  const swordTipY = handY + (bladeLocalX * sinR + bladeLocalY * cosR);

  const leftHandX = viewW * 0.24 - bobX * 0.8;
  const leftHandY = viewH * 0.74 + bobY * 0.7;

  return {
    scale,
    handX,
    handY,
    swordTipX,
    swordTipY,
    leftHandX,
    leftHandY,
    crosshairX: viewW * 0.5,
    crosshairY: viewH * 0.49,
    swingRot,
    swingScale,
    swingX,
    swingY,
    bobX,
    bobY,
  };
}

export function renderFirstPersonScene(
  ctx: CanvasRenderingContext2D,
  state: FirstPersonSceneState
) {
  const { viewW, viewH, worldW, worldH, player, elapsed, fpYaw } = state;
  const cx = viewW * 0.5;
  const bobY = Math.sin(state.fpBobPhase) * 7.5 * state.fpMoveSpeedNorm;
  const bobX = Math.cos(state.fpBobPhase * 0.5) * 4.5 * state.fpMoveSpeedNorm;
  const anchors = getFirstPersonAnchors(
    viewW,
    viewH,
    bobX,
    bobY,
    player,
    elapsed,
    state.heroCastTimer
  );
  const eyeH = EYE_HEIGHT + state.heroJumpZ * 0.65 + bobY * 0.35;
  const horizonY = viewH * 0.46 + state.fpPitchOffset - state.heroJumpZ * 0.15 + bobY * 0.9;
  const focal = Math.min(viewW, viewH * 1.45) * 0.68;

  const cosY = Math.cos(fpYaw);
  const sinY = Math.sin(fpYaw);

  const sxShake = (Math.random() - 0.5) * state.shakeMag * 2.2;
  const syShake = (Math.random() - 0.5) * state.shakeMag * 2.2;

  ctx.save();
  ctx.translate(cx + sxShake, viewH * 0.5 + syShake);
  ctx.rotate(state.fpRoll);
  ctx.translate(-cx, -viewH * 0.5);

  const inCitadel = state.zone === 'citadel';
  const inFarm = state.zone === 'farm';
  const inSmithy = state.zone === 'smithy';
  const inTraining = state.zone === 'training';

  // 1. Sky / Cavern Ceiling Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 12);
  if (inCitadel) {
    skyGrad.addColorStop(0, '#141016');
    skyGrad.addColorStop(0.48, '#281d18');
    skyGrad.addColorStop(0.84, '#47311f');
    skyGrad.addColorStop(1, '#5c3f26');
  } else if (inTraining) {
    skyGrad.addColorStop(0, '#1c1410');
    skyGrad.addColorStop(0.48, '#362214');
    skyGrad.addColorStop(0.84, '#59361d');
    skyGrad.addColorStop(1, '#784925');
  } else if (inFarm) {
    skyGrad.addColorStop(0, '#0284c7');
    skyGrad.addColorStop(0.55, '#38bdf8');
    skyGrad.addColorStop(0.88, '#7dd3fc');
    skyGrad.addColorStop(1, '#bae6fd');
  } else if (inSmithy) {
    skyGrad.addColorStop(0, '#070609');
    skyGrad.addColorStop(0.48, '#120e12');
    skyGrad.addColorStop(0.85, '#1d1614');
    skyGrad.addColorStop(1, '#261b15');
  } else {
    skyGrad.addColorStop(0, '#090d14');
    skyGrad.addColorStop(0.54, '#111a22');
    skyGrad.addColorStop(0.86, '#1a272d');
    skyGrad.addColorStop(1, '#233136');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-60, -60, viewW + 120, Math.max(0, horizonY + 80));

  // Pale Eerie Moon (or bright daytime Sun in Farm; hidden underground in Smithy cave)
  if (!inSmithy) {
    const moonAngle = Math.atan2(-0.6, 0.8) - fpYaw;
    const normMoon = Math.atan2(Math.sin(moonAngle), Math.cos(moonAngle));
    if (Math.abs(normMoon) < 1.3) {
      const moonX = cx + Math.tan(normMoon) * focal * 0.9;
      const moonY = horizonY - viewH * 0.24;
      const moonHalo = ctx.createRadialGradient(moonX, moonY, 16, moonX, moonY, 136);
      if (inCitadel) {
        moonHalo.addColorStop(0, 'rgba(254, 243, 199, 0.9)');
        moonHalo.addColorStop(0.35, 'rgba(245, 158, 11, 0.28)');
        moonHalo.addColorStop(1, 'rgba(245, 158, 11, 0)');
      } else if (inFarm) {
        moonHalo.addColorStop(0, 'rgba(254, 249, 195, 0.95)');
        moonHalo.addColorStop(0.35, 'rgba(253, 224, 71, 0.35)');
        moonHalo.addColorStop(1, 'rgba(253, 224, 71, 0)');
      } else {
        moonHalo.addColorStop(0, 'rgba(226, 232, 240, 0.85)');
        moonHalo.addColorStop(0.32, 'rgba(34, 211, 238, 0.24)');
        moonHalo.addColorStop(0.68, 'rgba(168, 85, 247, 0.14)');
        moonHalo.addColorStop(1, 'rgba(34, 211, 238, 0)');
      }
      ctx.fillStyle = moonHalo;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 136, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = inFarm ? '#fef08a' : inCitadel ? '#fef3c7' : '#e2e8f0';
      ctx.beginPath();
      ctx.arc(moonX, moonY, 32, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Distant parallax silhouettes along the horizon / cavern stalactites
  if (inFarm) {
    // High alpine mountain range silhouette across the northern horizon
    ctx.fillStyle = '#475569';
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 - fpYaw;
      const na = Math.atan2(Math.sin(a), Math.cos(a));
      if (Math.abs(na) > 1.35) continue;
      const sx = cx + Math.tan(na) * focal * 0.95;
      const peakH = 54 + ((i * 37) % 68);
      ctx.beginPath();
      ctx.moveTo(sx - 110, horizonY + 8);
      ctx.lineTo(sx, horizonY - peakH);
      ctx.lineTo(sx + 110, horizonY + 8);
      ctx.closePath();
      ctx.fill();
    }
  } else if (inSmithy) {
    // Hanging cavern ceiling stalactites & occasional small flying bats
    ctx.fillStyle = '#0e0b10';
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 - fpYaw;
      const na = Math.atan2(Math.sin(a), Math.cos(a));
      if (Math.abs(na) > 1.35) continue;
      const sx = cx + Math.tan(na) * focal * 0.95;
      const dropH = 38 + ((i * 43) % 72);
      ctx.beginPath();
      ctx.moveTo(sx - 44, 0);
      ctx.lineTo(sx, dropH);
      ctx.lineTo(sx + 44, 0);
      ctx.closePath();
      ctx.fill();
    }
    const batCycle = elapsed % 11;
    if (batCycle < 4.5) {
      const prog = batCycle / 4.5;
      for (let b = 0; b < 4; b++) {
        const bx = -40 + prog * (viewW + 80) - b * 36;
        const by = horizonY * 0.36 + Math.sin(elapsed * 4 + b * 1.4) * 16 + b * 12;
        const wing = Math.sin(elapsed * 16 + b * 1.9) * 8;
        ctx.strokeStyle = 'rgba(28, 22, 34, 0.9)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(bx - 10, by - wing);
        ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
        ctx.quadraticCurveTo(bx + 4, by - 5, bx + 10, by - wing);
        ctx.stroke();
      }
    }
  } else if (!inCitadel && !inTraining) {
    ctx.fillStyle = '#0e1419';
    ctx.strokeStyle = '#0e1419';
    const treeSilCount = 24;
    for (let i = 0; i < treeSilCount; i++) {
      const a = (i / treeSilCount) * Math.PI * 2 - fpYaw;
      const na = Math.atan2(Math.sin(a), Math.cos(a));
      if (Math.abs(na) > 1.35) continue;
      const sx = cx + Math.tan(na) * focal * 0.95;
      const h = 44 + ((i * 53) % 64);
      const trunkW = 8 + (i % 3) * 4;
      ctx.fillRect(sx - trunkW / 2, horizonY - h, trunkW, h + 14);
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(sx, horizonY - h * 0.72);
      ctx.lineTo(sx - 22 - (i % 3) * 8, horizonY - h - 18);
      ctx.moveTo(sx, horizonY - h * 0.8);
      ctx.lineTo(sx + 20 + (i % 4) * 6, horizonY - h - 24);
      ctx.stroke();
    }
  }

  // Subtle stars rotating with yaw (hidden during bright daytime Farm and underground Smithy)
  if (!inFarm && !inSmithy) {
    for (let i = 0; i < 42; i++) {
      const starA = ((i * 1.73) % (Math.PI * 2)) - fpYaw;
      const na = Math.atan2(Math.sin(starA), Math.cos(starA));
      if (Math.abs(na) > 1.25) continue;
      const sx = cx + Math.tan(na) * focal;
      const sy = (i * 71) % Math.max(80, Math.round(horizonY - 24));
      ctx.fillStyle = `rgba(226, 232, 240, ${0.2 + 0.32 * Math.abs(Math.sin(elapsed * 1.4 + i))})`;
      ctx.fillRect(sx, sy, 2, 2);
    }
  }

  // 2. Floor Base Gradient
  const floorGrad = ctx.createLinearGradient(0, horizonY, 0, viewH + 60);
  if (inCitadel) {
    floorGrad.addColorStop(0, '#2a1d14');
    floorGrad.addColorStop(0.32, '#3d2a1b');
    floorGrad.addColorStop(1, '#291b12');
  } else if (inTraining) {
    floorGrad.addColorStop(0, '#3a2414');
    floorGrad.addColorStop(0.35, '#5b391e');
    floorGrad.addColorStop(1, '#442a16');
  } else if (inFarm) {
    floorGrad.addColorStop(0, '#3f7634');
    floorGrad.addColorStop(0.35, '#4b863c');
    floorGrad.addColorStop(1, '#3b6e2f');
  } else if (inSmithy) {
    floorGrad.addColorStop(0, '#181416');
    floorGrad.addColorStop(0.35, '#241d1c');
    floorGrad.addColorStop(1, '#141013');
  } else {
    floorGrad.addColorStop(0, '#141b19');
    floorGrad.addColorStop(0.28, '#1f2822');
    floorGrad.addColorStop(1, '#151c19');
  }
  ctx.fillStyle = floorGrad;
  ctx.fillRect(-60, horizonY - 2, viewW + 120, viewH - horizonY + 80);

  // Perspective floor lines
  ctx.strokeStyle = inCitadel
    ? 'rgba(24, 14, 8, 0.45)'
    : inTraining
      ? 'rgba(42, 20, 8, 0.42)'
      : inFarm
        ? 'rgba(34, 84, 34, 0.25)'
        : inSmithy
          ? 'rgba(251, 146, 60, 0.08)'
          : 'rgba(12, 18, 16, 0.52)';
  ctx.lineWidth = 1.4;
  const gridStep = 100;
  for (let gx = 0; gx <= worldW; gx += gridStep) {
    const c1 = worldToCam(gx, 0, player.x, player.y, cosY, sinY);
    const c2 = worldToCam(gx, worldH, player.x, player.y, cosY, sinY);
    const cl = clipSegmentToNear(c1, c2, NEAR_PLANE);
    if (!cl) continue;
    ctx.beginPath();
    ctx.moveTo(cx + (cl[0].lateral * focal) / cl[0].depth, horizonY + (eyeH * focal) / cl[0].depth);
    ctx.lineTo(cx + (cl[1].lateral * focal) / cl[1].depth, horizonY + (eyeH * focal) / cl[1].depth);
    ctx.stroke();
  }
  for (let gy = 0; gy <= worldH; gy += gridStep) {
    const c1 = worldToCam(0, gy, player.x, player.y, cosY, sinY);
    const c2 = worldToCam(worldW, gy, player.x, player.y, cosY, sinY);
    const cl = clipSegmentToNear(c1, c2, NEAR_PLANE);
    if (!cl) continue;
    ctx.beginPath();
    ctx.moveTo(cx + (cl[0].lateral * focal) / cl[0].depth, horizonY + (eyeH * focal) / cl[0].depth);
    ctx.lineTo(cx + (cl[1].lateral * focal) / cl[1].depth, horizonY + (eyeH * focal) / cl[1].depth);
    ctx.stroke();
  }

  // Central haunted graveyard rune ring projected onto the floor
  const drawFloorCircle = (
    wx: number,
    wy: number,
    radius: number,
    strokeStyle: string,
    lineWidth: number,
    fillStyle?: string,
    segments = 32
  ) => {
    const pts: { sx: number; sy: number }[] = [];
    let anyVisible = false;
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      const vx = wx + Math.cos(a) * radius;
      const vy = wy + Math.sin(a) * radius;
      const pr = projectPoint(vx, vy, 0, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal);
      if (pr) {
        anyVisible = true;
        pts.push({ sx: pr.sx, sy: pr.sy });
      }
    }
    if (!anyVisible || pts.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].sx, pts[0].sy);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].sx, pts[i].sy);
    ctx.closePath();
    if (fillStyle) {
      ctx.fillStyle = fillStyle;
      ctx.fill();
    }
    if (strokeStyle) {
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
  };

  const drawFloorRect = (
    rx: number,
    ry: number,
    angle: number,
    length: number,
    width: number,
    strokeStyle: string,
    lineWidth: number,
    fillStyle?: string
  ) => {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const hw = width * 0.5;
    const corners: [number, number][] = [
      [rx - sin * hw, ry + cos * hw],
      [rx + cos * length - sin * hw, ry + sin * length + cos * hw],
      [rx + cos * length + sin * hw, ry + sin * length - cos * hw],
      [rx + sin * hw, ry - cos * hw],
    ];
    const camCorners = corners.map(([wx, wy]) => worldToCam(wx, wy, player.x, player.y, cosY, sinY));
    // Sutherland-Hodgman clip against depth >= NEAR_PLANE
    const clipped: { depth: number; lateral: number }[] = [];
    for (let i = 0; i < camCorners.length; i++) {
      const a = camCorners[i];
      const b = camCorners[(i + 1) % camCorners.length];
      const da = a.depth - NEAR_PLANE;
      const db = b.depth - NEAR_PLANE;
      if (da >= 0 && db >= 0) {
        clipped.push(b);
      } else if (da >= 0 && db < 0) {
        const t = da / (da - db);
        clipped.push({ depth: NEAR_PLANE, lateral: a.lateral + (b.lateral - a.lateral) * t });
      } else if (da < 0 && db >= 0) {
        const t = da / (da - db);
        clipped.push({ depth: NEAR_PLANE, lateral: a.lateral + (b.lateral - a.lateral) * t });
        clipped.push(b);
      }
    }
    if (clipped.length < 3) return;
    ctx.beginPath();
    clipped.forEach((pt, idx) => {
      const s = focal / pt.depth;
      const sx = cx + pt.lateral * s;
      const sy = horizonY + eyeH * s;
      if (idx === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    ctx.closePath();
    if (fillStyle) {
      ctx.fillStyle = fillStyle;
      ctx.fill();
    }
    if (strokeStyle) {
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
  };

  if (inCitadel) {
    // Goddess Statue healing aura circles projected on the courtyard floor
    const pulse = 0.85 + 0.15 * Math.sin(elapsed * 2.6);
    drawFloorCircle(
      760,
      500,
      135,
      `rgba(74, 222, 128, ${0.55 * pulse})`,
      2.6,
      `rgba(250, 204, 21, ${0.12 * pulse})`,
      40
    );
    drawFloorCircle(
      760,
      500,
      82,
      `rgba(253, 224, 71, ${0.5 * pulse})`,
      1.8,
      `rgba(74, 222, 128, ${0.14 * pulse})`,
      28
    );
    // Crimson-gold Blacksmith entrance trigger rug
    drawFloorCircle(
      BLACKSMITH_DOOR_X,
      BLACKSMITH_DOOR_Y,
      56,
      'rgba(251, 191, 36, 0.72)',
      2.2,
      'rgba(185, 28, 28, 0.34)',
      24
    );
  } else if (inFarm) {
    // River water segments & fishing pier in 1st person
    for (let ry = 400; ry < worldH - 220; ry += 260) {
      const rcx = getFarmRiverCenterX(ry + 130);
      const rhw = getFarmRiverHalfWidth(ry + 130);
      drawFloorRect(
        rcx - rhw,
        ry,
        Math.PI * 0.5,
        270,
        rhw * 2,
        'rgba(125, 211, 252, 0.45)',
        1.6,
        'rgba(14, 165, 233, 0.65)'
      );
    }
    // Wooden fishing pier
    drawFloorRect(
      2955,
      FARM_PIER_Y,
      0,
      260,
      56,
      '#451a03',
      2,
      '#92542b'
    );
    // Tilled farming plot patches
    for (let col = 0; col < 3; col++) {
      for (let row = 0; row < 2; row++) {
        drawFloorRect(
          520 + col * 620,
          1440 + row * 280,
          0,
          480,
          190,
          'rgba(92, 61, 36, 0.65)',
          1.5,
          'rgba(108, 72, 42, 0.55)'
        );
      }
    }
  } else if (inSmithy) {
    // Central minecart gravel strip & iron rails along x = 900
    drawFloorRect(900, 120, Math.PI * 0.5, worldH - 160, 118, 'rgba(68, 56, 48, 0.45)', 1.2, 'rgba(44, 36, 33, 0.68)');
    drawFloorRect(882, 130, Math.PI * 0.5, worldH - 180, 5, 'rgba(148, 163, 184, 0.55)', 1, '#94a3b8');
    drawFloorRect(918, 130, Math.PI * 0.5, worldH - 180, 5, 'rgba(148, 163, 184, 0.55)', 1, '#94a3b8');
    for (let ry = 150; ry < worldH - 70; ry += 64) {
      drawFloorRect(872, ry, 0, 56, 8, 'rgba(30, 18, 10, 0.6)', 1, '#4a2e1b');
    }
    // Warm flickering floor pools from cavern lanterns & torches
    for (let i = 0; i < SMITHY_LIGHTS.length; i++) {
      const l = SMITHY_LIGHTS[i];
      const flick = 0.85 + Math.sin(elapsed * 6.4 + i * 1.9) * 0.12;
      drawFloorCircle(
        l.x,
        l.y,
        l.radius * 0.55 * flick,
        'rgba(251, 146, 60, 0.18)',
        1.2,
        'rgba(245, 158, 11, 0.14)',
        18
      );
    }
  } else {
    drawFloorCircle(
      worldW / 2,
      worldH / 2,
      142,
      'rgba(168, 85, 247, 0.34)',
      2.5,
      'rgba(34, 211, 238, 0.08)',
      36
    );
    drawFloorCircle(worldW / 2, worldH / 2, 92, 'rgba(34, 211, 238, 0.22)', 1.5, undefined, 28);
  }

  // Project custom JSON floor tiles in 1st-person
  if (state.dynamicTiles && state.dynamicTiles.length > 0) {
    const cs = Math.max(16, state.customCellSize ?? 80);
    for (const tile of state.dynamicTiles) {
      const tw = (tile.w ?? 1) * cs;
      const th = (tile.h ?? 1) * cs;
      const tx = tile.c * cs + tw * 0.5;
      const ty = tile.r * cs + th * 0.5;
      const distSq = (tx - player.x) * (tx - player.x) + (ty - player.y) * (ty - player.y);
      if (distSq > 950 * 950) continue;
      const baseColor = tile.visual?.color ?? (tile.kind && /water/.test(tile.kind) ? '#2d7fb8' : tile.kind && /lava/.test(tile.kind) ? '#cf3e1c' : tile.kind && /wood/.test(tile.kind) ? '#8c5e3a' : tile.kind && /sand/.test(tile.kind) ? '#d9b574' : '#7b8794');
      drawFloorRect(
        tx - tw * 0.5,
        ty,
        0,
        tw,
        th,
        tile.visual?.secondaryColor ?? 'rgba(255,255,255,0.22)',
        1.1,
        baseColor
      );
    }
  }

  const drawFloorSector = (
    wx: number,
    wy: number,
    angle: number,
    halfAngle: number,
    radius: number,
    strokeStyle: string,
    lineWidth: number,
    fillStyle?: string,
    steps = 16
  ) => {
    const pts: { sx: number; sy: number }[] = [];
    const c0 = projectPoint(wx, wy, 0, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal);
    if (c0) pts.push({ sx: c0.sx, sy: c0.sy });
    for (let i = 0; i <= steps; i++) {
      const a = angle - halfAngle + (i / steps) * (halfAngle * 2);
      const pr = projectPoint(
        wx + Math.cos(a) * radius,
        wy + Math.sin(a) * radius,
        0,
        player.x,
        player.y,
        eyeH,
        cosY,
        sinY,
        cx,
        horizonY,
        focal
      );
      if (pr) pts.push({ sx: pr.sx, sy: pr.sy });
    }
    if (pts.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].sx, pts[0].sy);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].sx, pts[i].sy);
    ctx.closePath();
    if (fillStyle) {
      ctx.fillStyle = fillStyle;
      ctx.fill();
    }
    if (strokeStyle) {
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
  };

  // 3. Perimeter Walls & True Multi-Layered Citadel Fortress Architecture
  if (!inCitadel && !inFarm && !inSmithy && !inTraining) {
    // A. Background Citadel Castle Skyline behind the West Wall (Grand Keep + Twin Inner Towers!)
    const gY = GRAVEYARD_GATE_Y;
    // Inner Flanking Castle Towers
    drawFortressWatchtower3D(ctx, -180, gY - 340, 64, 250, 355, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal, false, elapsed, false);
    drawFortressWatchtower3D(ctx, -180, gY + 340, 64, 250, 355, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal, false, elapsed, false);
    // Grand Central Castle Keep & Tall Spire
    drawPoly3D(
      ctx,
      [
        [-210, gY - 220, 0],
        [-210, gY + 220, 0],
        [-210, gY + 220, 275],
        [-210, gY - 220, 275],
      ],
      player.x,
      player.y,
      eyeH,
      cosY,
      sinY,
      cx,
      horizonY,
      focal,
      '#27303c',
      'rgba(10, 12, 18, 0.7)',
      1.6
    );
    // Warm lit castle windows across the Keep facade
    for (const wy of [gY - 140, gY - 68, gY + 68, gY + 140]) {
      drawPoly3D(
        ctx,
        [
          [-208, wy - 12, 185],
          [-208, wy + 12, 185],
          [-208, wy + 12, 232],
          [-208, wy - 12, 232],
        ],
        player.x,
        player.y,
        eyeH,
        cosY,
        sinY,
        cx,
        horizonY,
        focal,
        '#f59e0b',
        '#1f160c',
        1.2
      );
    }
    // Tall Grand Central Castle Spire rising high above the Gatehouse
    drawFortressWatchtower3D(ctx, -220, gY, 82, 360, 505, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal, false, elapsed, true);

    // B. North, East, and South Cemetery Fence Perimeter
    const wallH = 68;
    const wallSegs = 8;
    const fenceEdges: [number, number, number, number, boolean][] = [
      [0, 0, worldW, 0, true],
      [worldW, 0, worldW, worldH, false],
      [worldW, worldH, 0, worldH, true],
    ];
    for (const [ex1, ey1, ex2, ey2, lit] of fenceEdges) {
      for (let s = 0; s < wallSegs; s++) {
        const f0 = s / wallSegs;
        const f1 = (s + 1) / wallSegs;
        const ax = ex1 + (ex2 - ex1) * f0;
        const ay = ey1 + (ey2 - ey1) * f0;
        const bx = ex1 + (ex2 - ex1) * f1;
        const by = ey1 + (ey2 - ey1) * f1;
        const shade = (s % 2 === 0 ? 1 : -1) * 5 + (lit ? 6 : -3);
        drawWallQuad(
          ctx,
          ax,
          ay,
          bx,
          by,
          wallH,
          player.x,
          player.y,
          eyeH,
          cosY,
          sinY,
          cx,
          horizonY,
          focal,
          40 + shade,
          48 + shade,
          52 + shade,
          s % 2 === 0
        );
      }
    }

    // C. Fortified West Citadel Curtain Wall with Crenellations & Torches (split around Gatehouse)
    const gateTopY = gY - GATE_HALF_H - 18;
    const gateBotY = gY + GATE_HALF_H + 18;
    for (let s = 0; s < 4; s++) {
      const f0 = s / 4;
      const f1 = (s + 1) / 4;
      drawFortressWallSegment3D(
        ctx,
        0,
        gateTopY * f0,
        0,
        gateTopY * f1,
        158,
        5,
        player.x,
        player.y,
        eyeH,
        cosY,
        sinY,
        cx,
        horizonY,
        focal,
        false,
        elapsed,
        s >= 2
      );
      const yA = gateBotY + (worldH - gateBotY) * f0;
      const yB = gateBotY + (worldH - gateBotY) * f1;
      drawFortressWallSegment3D(
        ctx,
        0,
        yA,
        0,
        yB,
        158,
        5,
        player.x,
        player.y,
        eyeH,
        cosY,
        sinY,
        cx,
        horizonY,
        focal,
        false,
        elapsed,
        s <= 1
      );
    }

    // D. Fortified Arched Gatehouse & Swinging Doors between the Twin Watchtowers
    const openAmt = Math.max(0, Math.min(1, state.gateOpen ?? 0));
    // Stone gatehouse lintel & battlements bridging above the gate
    drawPoly3D(
      ctx,
      [
        [10, gY - GATE_HALF_H - 16, 132],
        [10, gY + GATE_HALF_H + 16, 132],
        [10, gY + GATE_HALF_H + 16, 188],
        [10, gY - GATE_HALF_H - 16, 188],
      ],
      player.x,
      player.y,
      eyeH,
      cosY,
      sinY,
      cx,
      horizonY,
      focal,
      '#3f4a57',
      'rgba(10, 14, 20, 0.7)',
      1.6
    );
    // Warm sunlit Citadel courtyard glow inside open archway
    drawPoly3D(
      ctx,
      [
        [2, gY - GATE_HALF_H, 0],
        [2, gY + GATE_HALF_H, 0],
        [2, gY + GATE_HALF_H, 134],
        [2, gY - GATE_HALF_H, 134],
      ],
      player.x,
      player.y,
      eyeH,
      cosY,
      sinY,
      cx,
      horizonY,
      focal,
      openAmt > 0.15 ? 'rgba(251, 191, 36, 0.78)' : '#1e140d',
      '#451a03',
      1.5
    );
    // Double Oak & Iron Gate Doors swinging inward as player approaches
    const doorSwingX = 10 - openAmt * 48;
    const doorGap = openAmt * (GATE_HALF_H * 0.72);
    drawPoly3D(
      ctx,
      [
        [10, gY - GATE_HALF_H, 0],
        [doorSwingX, gY - doorGap, 0],
        [doorSwingX, gY - doorGap, 130],
        [10, gY - GATE_HALF_H, 130],
      ],
      player.x,
      player.y,
      eyeH,
      cosY,
      sinY,
      cx,
      horizonY,
      focal,
      '#6d4326',
      '#1b110b',
      1.8
    );
    drawPoly3D(
      ctx,
      [
        [doorSwingX, gY + doorGap, 0],
        [10, gY + GATE_HALF_H, 0],
        [10, gY + GATE_HALF_H, 130],
        [doorSwingX, gY + doorGap, 130],
      ],
      player.x,
      player.y,
      eyeH,
      cosY,
      sinY,
      cx,
      horizonY,
      focal,
      '#6d4326',
      '#1b110b',
      1.8
    );

    // E. Twin Flanking Gatehouse Watchtowers (projecting forward with pointed roofs & banners!)
    drawFortressWatchtower3D(ctx, 16, gY - 124, 38, 224, 326, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal, false, elapsed, true);
    drawFortressWatchtower3D(ctx, 16, gY + 124, 38, 224, 326, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal, false, elapsed, true);
  } else if (inCitadel) {
    // Inside Citadel: Fortified Stone-and-Timber Ramparts + 4 Corner Watchtowers + East Exit Gatehouse + West Training Gate
    const wallSegs = 6;
    const citEdges: [number, number, number, number][] = [
      [0, 0, worldW, 0],
      [worldW, worldH, 0, worldH],
    ];
    for (const [ex1, ey1, ex2, ey2] of citEdges) {
      for (let s = 0; s < wallSegs; s++) {
        const f0 = s / wallSegs;
        const f1 = (s + 1) / wallSegs;
        drawFortressWallSegment3D(
          ctx,
          ex1 + (ex2 - ex1) * f0,
          ey1 + (ey2 - ey1) * f0,
          ex1 + (ex2 - ex1) * f1,
          ey1 + (ey2 - ey1) * f1,
          144,
          4,
          player.x,
          player.y,
          eyeH,
          cosY,
          sinY,
          cx,
          horizonY,
          focal,
          true,
          elapsed,
          s % 2 === 1
        );
      }
    }

    // West wall split around Training Room Gatehouse
    const wTopY = TRAINING_GATE_CITADEL_Y - TRAINING_GATE_HALF_H - 18;
    const wBotY = TRAINING_GATE_CITADEL_Y + TRAINING_GATE_HALF_H + 18;
    for (let s = 0; s < 3; s++) {
      const f0 = s / 3;
      const f1 = (s + 1) / 3;
      drawFortressWallSegment3D(
        ctx,
        0,
        wTopY * f0,
        0,
        wTopY * f1,
        144,
        4,
        player.x,
        player.y,
        eyeH,
        cosY,
        sinY,
        cx,
        horizonY,
        focal,
        true,
        elapsed,
        s === 2
      );
      drawFortressWallSegment3D(
        ctx,
        0,
        wBotY + (worldH - wBotY) * f0,
        0,
        wBotY + (worldH - wBotY) * f1,
        144,
        4,
        player.x,
        player.y,
        eyeH,
        cosY,
        sinY,
        cx,
        horizonY,
        focal,
        true,
        elapsed,
        s === 0
      );
    }

    // East wall split around Exit Gatehouse
    const cTopY = CITADEL_GATE_Y - GATE_HALF_H - 18;
    const cBotY = CITADEL_GATE_Y + GATE_HALF_H + 18;
    for (let s = 0; s < 3; s++) {
      const f0 = s / 3;
      const f1 = (s + 1) / 3;
      drawFortressWallSegment3D(
        ctx,
        worldW,
        cTopY * f0,
        worldW,
        cTopY * f1,
        144,
        4,
        player.x,
        player.y,
        eyeH,
        cosY,
        sinY,
        cx,
        horizonY,
        focal,
        true,
        elapsed,
        s === 2
      );
      drawFortressWallSegment3D(
        ctx,
        worldW,
        cBotY + (worldH - cBotY) * f0,
        worldW,
        cBotY + (worldH - cBotY) * f1,
        144,
        4,
        player.x,
        player.y,
        eyeH,
        cosY,
        sinY,
        cx,
        horizonY,
        focal,
        true,
        elapsed,
        s === 0
      );
    }

    // 4 Corner Citadel Watchtowers
    drawFortressWatchtower3D(ctx, 28, 28, 42, 205, 295, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal, true, elapsed, false);
    drawFortressWatchtower3D(ctx, worldW - 28, 28, 42, 205, 295, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal, true, elapsed, false);
    drawFortressWatchtower3D(ctx, 28, worldH - 28, 42, 205, 295, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal, true, elapsed, false);
    drawFortressWatchtower3D(ctx, worldW - 28, worldH - 28, 42, 205, 295, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal, true, elapsed, false);

    // East Gatehouse Arch & Exit Portal to Graveyard
    drawPoly3D(
      ctx,
      [
        [worldW - 10, CITADEL_GATE_Y - GATE_HALF_H - 16, 128],
        [worldW - 10, CITADEL_GATE_Y + GATE_HALF_H + 16, 128],
        [worldW - 10, CITADEL_GATE_Y + GATE_HALF_H + 16, 178],
        [worldW - 10, CITADEL_GATE_Y - GATE_HALF_H - 16, 178],
      ],
      player.x,
      player.y,
      eyeH,
      cosY,
      sinY,
      cx,
      horizonY,
      focal,
      '#5c4d41',
      'rgba(18, 12, 8, 0.7)',
      1.5
    );
    drawPoly3D(
      ctx,
      [
        [worldW - 6, CITADEL_GATE_Y - GATE_HALF_H, 0],
        [worldW - 6, CITADEL_GATE_Y + GATE_HALF_H, 0],
        [worldW - 6, CITADEL_GATE_Y + GATE_HALF_H, 128],
        [worldW - 6, CITADEL_GATE_Y - GATE_HALF_H, 128],
      ],
      player.x,
      player.y,
      eyeH,
      cosY,
      sinY,
      cx,
      horizonY,
      focal,
      'rgba(56, 189, 248, 0.52)',
      '#0f172a',
      1.6
    );

    // West Training Room Gatehouse Arch & Warm Amber Portal
    drawPoly3D(
      ctx,
      [
        [10, TRAINING_GATE_CITADEL_Y - TRAINING_GATE_HALF_H - 16, 128],
        [10, TRAINING_GATE_CITADEL_Y + TRAINING_GATE_HALF_H + 16, 128],
        [10, TRAINING_GATE_CITADEL_Y + TRAINING_GATE_HALF_H + 16, 178],
        [10, TRAINING_GATE_CITADEL_Y - TRAINING_GATE_HALF_H - 16, 178],
      ],
      player.x,
      player.y,
      eyeH,
      cosY,
      sinY,
      cx,
      horizonY,
      focal,
      '#78350f',
      'rgba(18, 12, 8, 0.7)',
      1.5
    );
    drawPoly3D(
      ctx,
      [
        [6, TRAINING_GATE_CITADEL_Y - TRAINING_GATE_HALF_H, 0],
        [6, TRAINING_GATE_CITADEL_Y + TRAINING_GATE_HALF_H, 0],
        [6, TRAINING_GATE_CITADEL_Y + TRAINING_GATE_HALF_H, 128],
        [6, TRAINING_GATE_CITADEL_Y - TRAINING_GATE_HALF_H, 128],
      ],
      player.x,
      player.y,
      eyeH,
      cosY,
      sinY,
      cx,
      horizonY,
      focal,
      'rgba(245, 158, 11, 0.45)',
      '#451a03',
      1.6
    );

    // SW Rustic Wooden Farm Gate & "Farm" Wooden Signboard on South Wall of Citadel
    drawPoly3D(
      ctx,
      [
        [FARM_GATE_CITADEL_X - FARM_GATE_HALF_W, worldH - 12, 0],
        [FARM_GATE_CITADEL_X - FARM_GATE_HALF_W + 14, worldH - 12, 0],
        [FARM_GATE_CITADEL_X - FARM_GATE_HALF_W + 14, worldH - 12, 128],
        [FARM_GATE_CITADEL_X - FARM_GATE_HALF_W, worldH - 12, 128],
      ],
      player.x,
      player.y,
      eyeH,
      cosY,
      sinY,
      cx,
      horizonY,
      focal,
      '#78350f',
      '#1c1108',
      1.6
    );
    drawPoly3D(
      ctx,
      [
        [FARM_GATE_CITADEL_X + FARM_GATE_HALF_W - 14, worldH - 12, 0],
        [FARM_GATE_CITADEL_X + FARM_GATE_HALF_W, worldH - 12, 0],
        [FARM_GATE_CITADEL_X + FARM_GATE_HALF_W, worldH - 12, 128],
        [FARM_GATE_CITADEL_X + FARM_GATE_HALF_W - 14, worldH - 12, 128],
      ],
      player.x,
      player.y,
      eyeH,
      cosY,
      sinY,
      cx,
      horizonY,
      focal,
      '#78350f',
      '#1c1108',
      1.6
    );
    drawPoly3D(
      ctx,
      [
        [FARM_GATE_CITADEL_X - FARM_GATE_HALF_W - 6, worldH - 12, 118],
        [FARM_GATE_CITADEL_X + FARM_GATE_HALF_W + 6, worldH - 12, 118],
        [FARM_GATE_CITADEL_X + FARM_GATE_HALF_W + 6, worldH - 12, 146],
        [FARM_GATE_CITADEL_X - FARM_GATE_HALF_W - 6, worldH - 12, 146],
      ],
      player.x,
      player.y,
      eyeH,
      cosY,
      sinY,
      cx,
      horizonY,
      focal,
      '#92542b',
      '#27160b',
      1.6
    );

    // NW Stone-and-Timber Portal to "Thợ Rèn" cave on North Wall of Citadel
    drawPoly3D(
      ctx,
      [
        [SMITHY_GATE_CITADEL_X - SMITHY_GATE_HALF_W, 12, 0],
        [SMITHY_GATE_CITADEL_X + SMITHY_GATE_HALF_W, 12, 0],
        [SMITHY_GATE_CITADEL_X + SMITHY_GATE_HALF_W, 12, 124],
        [SMITHY_GATE_CITADEL_X - SMITHY_GATE_HALF_W, 12, 124],
      ],
      player.x,
      player.y,
      eyeH,
      cosY,
      sinY,
      cx,
      horizonY,
      focal,
      '#1e130c',
      '#78350f',
      1.8
    );
    drawPoly3D(
      ctx,
      [
        [SMITHY_GATE_CITADEL_X - SMITHY_GATE_HALF_W - 12, 14, 0],
        [SMITHY_GATE_CITADEL_X - SMITHY_GATE_HALF_W + 6, 14, 0],
        [SMITHY_GATE_CITADEL_X - SMITHY_GATE_HALF_W + 6, 14, 134],
        [SMITHY_GATE_CITADEL_X - SMITHY_GATE_HALF_W - 12, 14, 134],
      ],
      player.x,
      player.y,
      eyeH,
      cosY,
      sinY,
      cx,
      horizonY,
      focal,
      '#57534e',
      '#1c1917',
      1.5
    );
    drawPoly3D(
      ctx,
      [
        [SMITHY_GATE_CITADEL_X + SMITHY_GATE_HALF_W - 6, 14, 0],
        [SMITHY_GATE_CITADEL_X + SMITHY_GATE_HALF_W + 12, 14, 0],
        [SMITHY_GATE_CITADEL_X + SMITHY_GATE_HALF_W + 12, 14, 134],
        [SMITHY_GATE_CITADEL_X + SMITHY_GATE_HALF_W - 6, 14, 134],
      ],
      player.x,
      player.y,
      eyeH,
      cosY,
      sinY,
      cx,
      horizonY,
      focal,
      '#57534e',
      '#1c1917',
      1.5
    );
    drawPoly3D(
      ctx,
      [
        [SMITHY_GATE_CITADEL_X - SMITHY_GATE_HALF_W - 14, 14, 122],
        [SMITHY_GATE_CITADEL_X + SMITHY_GATE_HALF_W + 14, 14, 122],
        [SMITHY_GATE_CITADEL_X + SMITHY_GATE_HALF_W + 14, 14, 152],
        [SMITHY_GATE_CITADEL_X - SMITHY_GATE_HALF_W - 14, 14, 152],
      ],
      player.x,
      player.y,
      eyeH,
      cosY,
      sinY,
      cx,
      horizonY,
      focal,
      '#78350f',
      '#27160b',
      1.6
    );
  } else if (inSmithy) {
    // Subterranean rock cavern walls + South exit back to Citadel + North Timber-Braced Mine Mouth
    const wallSegs = 6;
    const smithyEdges: [number, number, number, number][] = [
      [140, 120, worldW - 140, 120],
      [worldW - 140, 120, worldW - 140, worldH - 40],
      [worldW - 140, worldH - 40, 140, worldH - 40],
      [140, worldH - 40, 140, 120],
    ];
    for (const [ex1, ey1, ex2, ey2] of smithyEdges) {
      for (let s = 0; s < wallSegs; s++) {
        const f0 = s / wallSegs;
        const f1 = (s + 1) / wallSegs;
        drawPoly3D(
          ctx,
          [
            [ex1 + (ex2 - ex1) * f0, ey1 + (ey2 - ey1) * f0, 0],
            [ex1 + (ex2 - ex1) * f1, ey1 + (ey2 - ey1) * f1, 0],
            [ex1 + (ex2 - ex1) * f1, ey1 + (ey2 - ey1) * f1, 178],
            [ex1 + (ex2 - ex1) * f0, ey1 + (ey2 - ey1) * f0, 178],
          ],
          player.x,
          player.y,
          eyeH,
          cosY,
          sinY,
          cx,
          horizonY,
          focal,
          s % 2 === 0 ? '#272226' : '#1e1a1e',
          '#0d0a0d',
          1.4
        );
      }
    }

    // South Return Portal to Citadel
    drawPoly3D(
      ctx,
      [
        [SMITHY_EXIT_GATE_X - SMITHY_GATE_HALF_W, SMITHY_EXIT_GATE_Y, 0],
        [SMITHY_EXIT_GATE_X + SMITHY_GATE_HALF_W, SMITHY_EXIT_GATE_Y, 0],
        [SMITHY_EXIT_GATE_X + SMITHY_GATE_HALF_W, SMITHY_EXIT_GATE_Y, 128],
        [SMITHY_EXIT_GATE_X - SMITHY_GATE_HALF_W, SMITHY_EXIT_GATE_Y, 128],
      ],
      player.x,
      player.y,
      eyeH,
      cosY,
      sinY,
      cx,
      horizonY,
      focal,
      'rgba(245, 158, 11, 0.34)',
      '#57534e',
      1.8
    );

    // North Timber-Reinforced Mine Entrance ("Hang động thợ mỏ")
    drawPoly3D(
      ctx,
      [
        [MINE_PORTAL_X - 78, MINE_PORTAL_Y, 0],
        [MINE_PORTAL_X + 78, MINE_PORTAL_Y, 0],
        [MINE_PORTAL_X + 78, MINE_PORTAL_Y, 134],
        [MINE_PORTAL_X - 78, MINE_PORTAL_Y, 134],
      ],
      player.x,
      player.y,
      eyeH,
      cosY,
      sinY,
      cx,
      horizonY,
      focal,
      '#09070a',
      '#1c1917',
      1.8
    );
    // Heavy wooden pillars + crossbeam
    drawPoly3D(
      ctx,
      [
        [MINE_PORTAL_X - 92, MINE_PORTAL_Y + 6, 0],
        [MINE_PORTAL_X - 72, MINE_PORTAL_Y + 6, 0],
        [MINE_PORTAL_X - 72, MINE_PORTAL_Y + 6, 148],
        [MINE_PORTAL_X - 92, MINE_PORTAL_Y + 6, 148],
      ],
      player.x,
      player.y,
      eyeH,
      cosY,
      sinY,
      cx,
      horizonY,
      focal,
      '#6b3f1d',
      '#27160b',
      1.6
    );
    drawPoly3D(
      ctx,
      [
        [MINE_PORTAL_X + 72, MINE_PORTAL_Y + 6, 0],
        [MINE_PORTAL_X + 92, MINE_PORTAL_Y + 6, 0],
        [MINE_PORTAL_X + 92, MINE_PORTAL_Y + 6, 148],
        [MINE_PORTAL_X + 72, MINE_PORTAL_Y + 6, 148],
      ],
      player.x,
      player.y,
      eyeH,
      cosY,
      sinY,
      cx,
      horizonY,
      focal,
      '#6b3f1d',
      '#27160b',
      1.6
    );
    drawPoly3D(
      ctx,
      [
        [MINE_PORTAL_X - 100, MINE_PORTAL_Y + 6, 130],
        [MINE_PORTAL_X + 100, MINE_PORTAL_Y + 6, 130],
        [MINE_PORTAL_X + 100, MINE_PORTAL_Y + 6, 160],
        [MINE_PORTAL_X - 100, MINE_PORTAL_Y + 6, 160],
      ],
      player.x,
      player.y,
      eyeH,
      cosY,
      sinY,
      cx,
      horizonY,
      focal,
      '#78350f',
      '#27160b',
      1.8
    );
  } else if (inTraining) {
    // Timber Martial Training Hall Walls + East Return Gate to Citadel
    const wallSegs = 5;
    const trainEdges: [number, number, number, number][] = [
      [0, 0, worldW, 0],
      [worldW, worldH, 0, worldH],
      [0, worldH, 0, 0],
    ];
    for (const [ex1, ey1, ex2, ey2] of trainEdges) {
      for (let s = 0; s < wallSegs; s++) {
        const f0 = s / wallSegs;
        const f1 = (s + 1) / wallSegs;
        drawPoly3D(
          ctx,
          [
            [ex1 + (ex2 - ex1) * f0, ey1 + (ey2 - ey1) * f0, 0],
            [ex1 + (ex2 - ex1) * f1, ey1 + (ey2 - ey1) * f1, 0],
            [ex1 + (ex2 - ex1) * f1, ey1 + (ey2 - ey1) * f1, 138],
            [ex1 + (ex2 - ex1) * f0, ey1 + (ey2 - ey1) * f0, 138],
          ],
          player.x,
          player.y,
          eyeH,
          cosY,
          sinY,
          cx,
          horizonY,
          focal,
          s % 2 === 0 ? '#6b4223' : '#58341b',
          '#27160b',
          1.4
        );
      }
    }
    const eTopY = TRAINING_EXIT_GATE_Y - TRAINING_GATE_HALF_H - 18;
    const eBotY = TRAINING_EXIT_GATE_Y + TRAINING_GATE_HALF_H + 18;
    for (let s = 0; s < 2; s++) {
      const f0 = s / 2;
      const f1 = (s + 1) / 2;
      drawPoly3D(
        ctx,
        [
          [worldW, eTopY * f0, 0],
          [worldW, eTopY * f1, 0],
          [worldW, eTopY * f1, 138],
          [worldW, eTopY * f0, 138],
        ],
        player.x,
        player.y,
        eyeH,
        cosY,
        sinY,
        cx,
        horizonY,
        focal,
        s % 2 === 0 ? '#6b4223' : '#58341b',
        '#27160b',
        1.4
      );
      drawPoly3D(
        ctx,
        [
          [worldW, eBotY + (worldH - eBotY) * f0, 0],
          [worldW, eBotY + (worldH - eBotY) * f1, 0],
          [worldW, eBotY + (worldH - eBotY) * f1, 138],
          [worldW, eBotY + (worldH - eBotY) * f0, 138],
        ],
        player.x,
        player.y,
        eyeH,
        cosY,
        sinY,
        cx,
        horizonY,
        focal,
        s % 2 === 0 ? '#6b4223' : '#58341b',
        '#27160b',
        1.4
      );
    }
    // East Return Portal to Citadel
    drawPoly3D(
      ctx,
      [
        [TRAINING_EXIT_GATE_X, TRAINING_EXIT_GATE_Y - TRAINING_GATE_HALF_H, 0],
        [TRAINING_EXIT_GATE_X, TRAINING_EXIT_GATE_Y + TRAINING_GATE_HALF_H, 0],
        [TRAINING_EXIT_GATE_X, TRAINING_EXIT_GATE_Y + TRAINING_GATE_HALF_H, 128],
        [TRAINING_EXIT_GATE_X, TRAINING_EXIT_GATE_Y - TRAINING_GATE_HALF_H, 128],
      ],
      player.x,
      player.y,
      eyeH,
      cosY,
      sinY,
      cx,
      horizonY,
      focal,
      'rgba(245, 158, 11, 0.45)',
      '#451a03',
      1.8
    );
  }

  // Farm Return Wooden Gate on North Pass (if inside Farm)
  if (inFarm) {
    drawPoly3D(
      ctx,
      [
        [FARM_EXIT_GATE_X - FARM_GATE_HALF_W, FARM_EXIT_GATE_Y, 0],
        [FARM_EXIT_GATE_X + FARM_GATE_HALF_W, FARM_EXIT_GATE_Y, 0],
        [FARM_EXIT_GATE_X + FARM_GATE_HALF_W, FARM_EXIT_GATE_Y, 130],
        [FARM_EXIT_GATE_X - FARM_GATE_HALF_W, FARM_EXIT_GATE_Y, 130],
      ],
      player.x,
      player.y,
      eyeH,
      cosY,
      sinY,
      cx,
      horizonY,
      focal,
      '#854d0e',
      '#27160b',
      1.6
    );
  }

  // Pathway & puddles
  if (!inCitadel && !inFarm && !inSmithy && !inTraining) {
    drawFloorRect(worldW * 0.5 - 126, 0, Math.PI * 0.5, worldH, 252, 'rgba(71, 85, 105, 0.25)', 1.2, 'rgba(51, 65, 72, 0.22)');
    drawFloorRect(0, worldH * 0.5 - 102, 0, worldW, 204, 'rgba(71, 85, 105, 0.25)', 1.2, 'rgba(51, 65, 72, 0.22)');
    drawFloorCircle(565, 360, 44, 'rgba(148, 197, 214, 0.25)', 1.4, 'rgba(74, 114, 134, 0.34)', 18);
    drawFloorCircle(1045, 645, 48, 'rgba(148, 197, 214, 0.25)', 1.4, 'rgba(74, 114, 134, 0.34)', 18);
    drawFloorCircle(980, 295, 36, 'rgba(148, 197, 214, 0.22)', 1.2, 'rgba(74, 114, 134, 0.3)', 16);
  } else if (inCitadel) {
    drawFloorRect(760, 500, 0, worldW - 760, 128, 'rgba(196, 152, 86, 0.28)', 1.4, 'rgba(168, 122, 62, 0.22)');
    drawFloorRect(0, TRAINING_GATE_CITADEL_Y, 0, 500, 96, 'rgba(196, 152, 86, 0.25)', 1.4, 'rgba(168, 122, 62, 0.2)');
  } else if (inTraining) {
    drawFloorCircle(worldW * 0.5, worldH * 0.5, 96, 'rgba(251, 191, 36, 0.45)', 2.2, 'rgba(217, 119, 6, 0.14)', 32);
  }

  // Horizon atmospheric veil
  const fogGrad = ctx.createLinearGradient(0, horizonY - 28, 0, horizonY + 46);
  if (inCitadel || inTraining) {
    fogGrad.addColorStop(0, 'rgba(54, 34, 18, 0)');
    fogGrad.addColorStop(0.5, 'rgba(68, 44, 24, 0.32)');
    fogGrad.addColorStop(1, 'rgba(54, 34, 18, 0)');
  } else if (inFarm) {
    fogGrad.addColorStop(0, 'rgba(186, 230, 253, 0)');
    fogGrad.addColorStop(0.5, 'rgba(186, 230, 253, 0.28)');
    fogGrad.addColorStop(1, 'rgba(74, 130, 56, 0)');
  } else if (inSmithy) {
    fogGrad.addColorStop(0, 'rgba(20, 14, 14, 0)');
    fogGrad.addColorStop(0.5, 'rgba(28, 20, 18, 0.45)');
    fogGrad.addColorStop(1, 'rgba(20, 14, 14, 0)');
  } else {
    fogGrad.addColorStop(0, 'rgba(18, 28, 32, 0)');
    fogGrad.addColorStop(0.5, 'rgba(26, 40, 44, 0.44)');
    fogGrad.addColorStop(1, 'rgba(18, 28, 32, 0)');
  }
  ctx.fillStyle = fogGrad;
  ctx.fillRect(-60, horizonY - 28, viewW + 120, 74);

  // Subtle sky darken during huge ultimates
  if (state.skyDarken > 0.01) {
    ctx.fillStyle = `rgba(8, 6, 18, ${Math.min(0.45, state.skyDarken)})`;
    ctx.fillRect(-60, -60, viewW + 120, viewH + 120);
  }

  // 4. Projected Ground Decals & AoE Indicators
  for (const d of state.decals) {
    const alpha = Math.min(1, d.life / Math.max(0.2, d.maxLife * 0.4));
    drawFloorCircle(
      d.x,
      d.y,
      d.radius * 0.85,
      d.kind === 'frost_mark'
        ? `rgba(125, 211, 252, ${0.42 * alpha})`
        : `rgba(244, 63, 94, ${0.32 * alpha})`,
      2,
      d.kind === 'frost_mark'
        ? `rgba(56, 189, 248, ${0.14 * alpha})`
        : `rgba(15, 10, 14, ${0.32 * alpha})`,
      20
    );
  }

  for (const a of state.areas) {
    if (a.kind === 'blink_line') continue;
    const isWarn = a.delay > 0 && !a.triggered;
    if (!isWarn) continue;
    drawFloorCircle(
      a.x,
      a.y,
      a.radius,
      a.color,
      2.6,
      'rgba(249, 115, 22, 0.16)',
      26
    );
  }

  // Drag-to-aim projected ground target circle or skillshot arrow in first-person view
  if (state.skillDragTarget) {
    const dt = state.skillDragTarget;
    const strokeCol = dt.cancelled ? 'rgba(248, 113, 113, 0.95)' : dt.color;
    const fillCol = dt.cancelled ? 'rgba(239, 68, 68, 0.45)' : `${dt.color}88`;

    if (dt.kind === 'aoe') {
      // 1. Ground impact circle
      drawFloorCircle(
        dt.worldX,
        dt.worldY,
        dt.radius,
        strokeCol,
        3.2,
        dt.cancelled ? 'rgba(239, 68, 68, 0.2)' : `${dt.color}30`,
        28
      );

      // 2. Trajectory guideline arching from weapon tip down to ground circle
      const targetPr = projectPoint(
        dt.worldX,
        dt.worldY,
        0,
        player.x,
        player.y,
        eyeH,
        cosY,
        sinY,
        cx,
        horizonY,
        focal
      );
      if (targetPr) {
        ctx.save();
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.8;
        ctx.setLineDash([10, 8]);
        ctx.lineDashOffset = -elapsed * 48; // animated pulse toward target
        ctx.beginPath();
        ctx.moveTo(anchors.swordTipX, anchors.swordTipY);
        const midX = (anchors.swordTipX + targetPr.sx) * 0.5;
        const midY = Math.min(anchors.swordTipY, targetPr.sy) - 45;
        ctx.quadraticCurveTo(midX, midY, targetPr.sx, targetPr.sy);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.fillStyle = strokeCol;
        ctx.beginPath();
        ctx.arc(targetPr.sx, targetPr.sy, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (dt.kind === 'rect_aoe') {
      const dx = dt.worldX - player.x;
      const dy = dt.worldY - player.y;
      const angle = Math.hypot(dx, dy) > 2 ? Math.atan2(dy, dx) : fpYaw;
      const startX = player.x + Math.cos(angle) * 18;
      const startY = player.y + Math.sin(angle) * 18;
      drawFloorRect(
        startX,
        startY,
        angle,
        dt.range,
        dt.radius * 2,
        strokeCol,
        3,
        dt.cancelled ? 'rgba(239, 68, 68, 0.2)' : `${dt.color}34`
      );
    } else {
      // Dash / Projectile skillshot
      const dx = dt.worldX - player.x;
      const dy = dt.worldY - player.y;
      const dist = Math.hypot(dx, dy);
      const len = Math.max(40, Math.min(dist, dt.range));
      const angle = dist > 0.01 ? Math.atan2(dy, dx) : fpYaw;
      const endX = player.x + Math.cos(angle) * len;
      const endY = player.y + Math.sin(angle) * len;

      // 1. Floor arrow on ground plane
      const c1 = worldToCam(player.x, player.y, player.x, player.y, cosY, sinY);
      const c2 = worldToCam(endX, endY, player.x, player.y, cosY, sinY);
      const cl = clipSegmentToNear(c1, c2, NEAR_PLANE);
      if (cl) {
        const s1 = focal / cl[0].depth;
        const s2 = focal / cl[1].depth;
        const sx1 = cx + cl[0].lateral * s1;
        const sy1 = horizonY + eyeH * s1;
        const sx2 = cx + cl[1].lateral * s2;
        const sy2 = horizonY + eyeH * s2;

        ctx.save();
        ctx.strokeStyle = strokeCol;
        ctx.fillStyle = fillCol;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx1, sy1);
        ctx.lineTo(sx2, sy2);
        ctx.stroke();

        // Projected arrowhead on ground
        const headBack = 22;
        const wing = 14;
        const bx = endX - Math.cos(angle) * headBack;
        const by = endY - Math.sin(angle) * headBack;
        const px = -Math.sin(angle) * wing;
        const py = Math.cos(angle) * wing;
        const tip = projectPoint(endX, endY, 0, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal);
        const w1 = projectPoint(bx + px, by + py, 0, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal);
        const w2 = projectPoint(bx - px, by - py, 0, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal);
        if (tip && w1 && w2) {
          ctx.beginPath();
          ctx.moveTo(tip.sx, tip.sy);
          ctx.lineTo(w1.sx, w1.sy);
          ctx.lineTo(w2.sx, w2.sy);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // 2. Direct aiming tracer originating from weapon tip heading up towards target point
      const targetPr = projectPoint(endX, endY, 24, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal);
      const targetAimX = targetPr ? targetPr.sx : anchors.crosshairX;
      const targetAimY = targetPr ? targetPr.sy : anchors.crosshairY;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const beamGrad = ctx.createLinearGradient(anchors.swordTipX, anchors.swordTipY, targetAimX, targetAimY);
      beamGrad.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
      beamGrad.addColorStop(0.3, strokeCol);
      beamGrad.addColorStop(1, strokeCol);
      ctx.strokeStyle = beamGrad;
      ctx.lineWidth = 4.6;
      ctx.setLineDash([14, 10]);
      ctx.lineDashOffset = -elapsed * 75; // animated pulses traveling up to crosshair
      ctx.beginPath();
      ctx.moveTo(anchors.swordTipX, anchors.swordTipY);
      ctx.lineTo(targetAimX, targetAimY);
      ctx.stroke();

      // White-hot core tracer
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.setLineDash([]);
      // Reticle target ping ring
      ctx.fillStyle = strokeCol;
      ctx.beginPath();
      ctx.arc(targetAimX, targetAimY, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }

  // 5. Depth-Sorted 3D Billboards & Columns
  const drawables: { depth: number; draw: () => void }[] = [];

  // Citadel 3D Landmarks: Goddess Statue of Restoration & Blacksmith Shop
  if (inCitadel) {
    const stPr = projectPoint(760, 500, 0, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal);
    if (stPr && stPr.sx > -260 && stPr.sx < viewW + 260) {
      drawables.push({
        depth: stPr.depth,
        draw: () => {
          const s = stPr.scale;
          ctx.save();
          ctx.translate(stPr.sx, stPr.sy);
          ctx.scale(s, s);
          // Warm healing halo behind marble statue
          const halo = ctx.createRadialGradient(0, -108, 10, 0, -108, 112);
          halo.addColorStop(0, 'rgba(253, 224, 71, 0.52)');
          halo.addColorStop(0.5, 'rgba(74, 222, 128, 0.25)');
          halo.addColorStop(1, 'rgba(74, 222, 128, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(0, -108, 112, 0, Math.PI * 2);
          ctx.fill();
          // Pedestal
          ctx.fillStyle = '#d6d3d1';
          ctx.fillRect(-34, -26, 68, 26);
          ctx.fillStyle = '#e7e5e4';
          ctx.fillRect(-26, -42, 52, 16);
          // Marble robe & silhouette
          ctx.fillStyle = '#f5f5f4';
          ctx.beginPath();
          ctx.moveTo(-22, -42);
          ctx.lineTo(-14, -126);
          ctx.lineTo(14, -126);
          ctx.lineTo(22, -42);
          ctx.closePath();
          ctx.fill();
          // Head & golden halo ring
          ctx.beginPath();
          ctx.arc(0, -142, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, -144, 22, 0, Math.PI * 2);
          ctx.stroke();
          // Label
          ctx.fillStyle = '#fef08a';
          ctx.font = 'bold 14px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Nữ Thần Hồi Phục', 0, -182);
          ctx.restore();
        },
      });
    }

    const bsPr = projectPoint(
      BLACKSMITH_X,
      BLACKSMITH_Y,
      0,
      player.x,
      player.y,
      eyeH,
      cosY,
      sinY,
      cx,
      horizonY,
      focal
    );
    if (bsPr && bsPr.sx > -340 && bsPr.sx < viewW + 340) {
      drawables.push({
        depth: bsPr.depth,
        draw: () => {
          const s = bsPr.scale;
          ctx.save();
          ctx.translate(bsPr.sx, bsPr.sy);
          ctx.scale(s, s);
          // Timber awning facade
          ctx.fillStyle = '#3f2818';
          ctx.fillRect(-98, -118, 196, 118);
          ctx.fillStyle = '#24160d';
          ctx.fillRect(-74, -84, 148, 84);
          // Glowing hearth fire inside shop
          const fire = ctx.createRadialGradient(-26, -34, 6, -26, -34, 58);
          fire.addColorStop(0, 'rgba(253, 224, 71, 0.92)');
          fire.addColorStop(0.5, 'rgba(249, 115, 22, 0.58)');
          fire.addColorStop(1, 'rgba(234, 88, 12, 0)');
          ctx.fillStyle = fire;
          ctx.beginPath();
          ctx.arc(-26, -34, 58, 0, Math.PI * 2);
          ctx.fill();
          // Roof overhang
          ctx.fillStyle = '#5c3318';
          ctx.beginPath();
          ctx.moveTo(-118, -112);
          ctx.lineTo(0, -162);
          ctx.lineTo(118, -112);
          ctx.closePath();
          ctx.fill();
          // Sign label
          ctx.fillStyle = '#fde68a';
          ctx.font = 'bold 16px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Lò Rèn Thợ Rèn', 0, -172);
          ctx.restore();
        },
      });
    }
  }

  // 3D Cavern Torches, Lanterns & Mine Signboard inside Thợ Rèn cave
  if (inSmithy) {
    for (let i = 0; i < SMITHY_LIGHTS.length; i++) {
      const l = SMITHY_LIGHTS[i];
      const pr = projectPoint(l.x, l.y, 0, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal);
      if (!pr || pr.sx < -160 || pr.sx > viewW + 160) continue;
      drawables.push({
        depth: pr.depth,
        draw: () => {
          const s = pr.scale;
          const flick = 0.86 + Math.sin(elapsed * 7.2 + i * 2.1) * 0.14;
          const flameY = l.kind === 'brazier' ? -36 * s : -68 * s;
          ctx.save();
          // Timber or iron post
          ctx.fillStyle = l.kind === 'brazier' ? '#334155' : '#452814';
          ctx.fillRect(pr.sx - 4 * s, pr.sy + flameY, 8 * s, -flameY);
          // Warm glowing flame
          ctx.globalCompositeOperation = 'lighter';
          const fl = ctx.createRadialGradient(pr.sx, pr.sy + flameY, 2 * s, pr.sx, pr.sy + flameY, 34 * s * flick);
          fl.addColorStop(0, '#fef9c3');
          fl.addColorStop(0.35, 'rgba(251, 146, 60, 0.82)');
          fl.addColorStop(1, 'rgba(245, 158, 11, 0)');
          ctx.fillStyle = fl;
          ctx.beginPath();
          ctx.arc(pr.sx, pr.sy + flameY, 34 * s * flick, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        },
      });
    }

    const minePr = projectPoint(MINE_PORTAL_X, MINE_PORTAL_Y + 8, 156, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal);
    if (minePr && minePr.sx > -240 && minePr.sx < viewW + 240 && minePr.depth < 1100) {
      drawables.push({
        depth: minePr.depth - 2,
        draw: () => {
          const s = minePr.scale;
          ctx.save();
          ctx.font = `700 ${Math.max(11, Math.min(18, 14 * s))}px "Be Vietnam Pro", sans-serif`;
          ctx.textAlign = 'center';
          ctx.strokeStyle = 'rgba(10, 8, 6, 0.95)';
          ctx.lineWidth = 3.5;
          ctx.strokeText('Hang động thợ mỏ', minePr.sx, minePr.sy);
          ctx.fillStyle = '#fde68a';
          ctx.fillText('Hang động thợ mỏ', minePr.sx, minePr.sy);
          ctx.restore();
        },
      });
    }
  }

  // Graveyard Props (Tombstones, Dead Trees, Crypts, Boulders + Soul Wisps)
  const customPropMap = new Map<number, EditorPlacedItem>();
  if (state.customPropItems) {
    for (const entry of state.customPropItems) {
      customPropMap.set(entry.prop.id, entry.item);
    }
  }
  if (state.graveProps && state.graveProps.length > 0) {
    for (const prop of state.graveProps) {
      const pr = projectPoint(prop.x, prop.y, 0, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal);
      if (!pr || pr.sx < -280 || pr.sx > viewW + 280) continue;
      const customItem = customPropMap.get(prop.id);
      drawables.push({
        depth: pr.depth,
        draw: () => {
          const s = pr.scale * prop.scale;
          const fog = Math.max(0.28, Math.min(1, 1 - pr.depth / 1450));
          ctx.save();
          ctx.globalAlpha = fog;
          ctx.translate(pr.sx, pr.sy);
          ctx.scale(s, s);

          if (customItem) {
            const vis = customItem.visual;
            const hasDyn = Boolean(
              getDynamicVisualImageSrc(vis) ||
                vis?.color ||
                vis?.secondaryColor ||
                vis?.shape ||
                vis?.style ||
                vis?.pattern ||
                vis?.size !== undefined
            );
            if (hasDyn) {
              drawDynamicProp2D(
                ctx,
                vis,
                vis?.rawId || customItem.name || customItem.k,
                0,
                0,
                elapsed,
                customItem.c * 31 + customItem.r * 17,
                customItem.t
              );
              ctx.restore();
              return;
            }
          }

          if (prop.kind === 'tombstone') {
            ctx.fillStyle = '#292524';
            ctx.beginPath();
            ctx.ellipse(0, 4, 24, 8, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#4b5563';
            ctx.strokeStyle = '#111827';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-22, 0);
            ctx.lineTo(-22, -56);
            if (prop.variant === 0) ctx.quadraticCurveTo(0, -82, 22, -56);
            else if (prop.variant === 1) {
              ctx.lineTo(0, -80);
              ctx.lineTo(22, -56);
            } else {
              ctx.lineTo(-14, -72);
              ctx.lineTo(14, -72);
              ctx.lineTo(22, -56);
            }
            ctx.lineTo(22, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.strokeStyle = '#1f2937';
            ctx.beginPath();
            ctx.moveTo(0, -54);
            ctx.lineTo(0, -18);
            ctx.moveTo(-10, -42);
            ctx.lineTo(10, -42);
            ctx.stroke();
          } else if (prop.kind === 'dead_tree') {
            ctx.fillStyle = '#27272a';
            ctx.strokeStyle = '#090d12';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-16, 0);
            ctx.quadraticCurveTo(-9, -45, -7, -92);
            ctx.lineTo(7, -92);
            ctx.quadraticCurveTo(9, -45, 16, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.strokeStyle = '#27272a';
            ctx.lineCap = 'round';
            const branches: [number, number, number, number, number, number][] = [
              [-5, -68, -36, -104, -52, -132],
              [4, -74, 34, -108, 48, -136],
              [0, -84, -10, -128, -22, -152],
            ];
            for (const [x0, y0, cx1, cy1, x1, y1] of branches) {
              ctx.lineWidth = 6.5;
              ctx.beginPath();
              ctx.moveTo(x0, y0);
              ctx.quadraticCurveTo(cx1, cy1, x1, y1);
              ctx.stroke();
            }
          } else if (prop.kind === 'crypt') {
            ctx.fillStyle = '#374151';
            ctx.strokeStyle = '#111827';
            ctx.lineWidth = 2;
            ctx.fillRect(-36, -78, 72, 78);
            ctx.strokeRect(-36, -78, 72, 78);

            ctx.fillStyle = '#4b5563';
            ctx.beginPath();
            ctx.moveTo(-42, -78);
            ctx.lineTo(0, -112);
            ctx.lineTo(42, -78);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#090d12';
            ctx.beginPath();
            ctx.moveTo(-14, 0);
            ctx.lineTo(-14, -36);
            ctx.arc(0, -36, 14, Math.PI, 0);
            ctx.lineTo(14, 0);
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.fillStyle = '#3f4752';
            ctx.strokeStyle = '#111827';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-24, 0);
            ctx.lineTo(-18, -26);
            ctx.lineTo(4, -34);
            ctx.lineTo(24, -18);
            ctx.lineTo(26, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }

          if (prop.hasWisp) {
            const col = prop.wispColor || '#22d3ee';
            const wx = Math.sin(elapsed * 2.2 + prop.id) * 10;
            const wy = -54 - Math.abs(Math.cos(elapsed * 1.7 + prop.id)) * 14;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const wg = ctx.createRadialGradient(wx, wy, 2, wx, wy, 26);
            wg.addColorStop(0, '#ffffff');
            wg.addColorStop(0.35, col);
            wg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = wg;
            ctx.beginPath();
            ctx.arc(wx, wy, 26, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          ctx.restore();
        },
      });
    }
  } else {
    for (const pillar of state.pillars) {
      const pr = projectPoint(pillar.x, pillar.y, 0, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal);
      if (!pr || pr.sx < -260 || pr.sx > viewW + 260) continue;
      drawables.push({
        depth: pr.depth,
        draw: () => {
          const s = pr.scale;
          const w = Math.max(18, pillar.radius * 1.9 * s);
          const h = 136 * s;
          ctx.save();
          ctx.fillStyle = '#5c4b3c';
          ctx.strokeStyle = '#1f160f';
          ctx.lineWidth = Math.max(1.2, 2 * s);
          ctx.fillRect(pr.sx - w / 2, pr.sy - h, w, h);
          ctx.strokeRect(pr.sx - w / 2, pr.sy - h, w, h);
          // Plinth & capital trim
          ctx.fillStyle = '#78624f';
          ctx.fillRect(pr.sx - w * 0.62, pr.sy - 18 * s, w * 1.24, 18 * s);
          ctx.fillRect(pr.sx - w * 0.62, pr.sy - h - 10 * s, w * 1.24, 14 * s);
          ctx.restore();
        },
      });
    }
  }

  // World NPCs (2 Immortal Iron-Armored Gate Guards & 5 Moving Citadel Residents)
  for (const npc of state.npcs ?? []) {
    const pr = projectPoint(npc.x, npc.y, 0, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal);
    if (!pr || pr.sx < -260 || pr.sx > viewW + 260) continue;
    drawables.push({
      depth: pr.depth,
      draw: () => {
        const s = pr.scale;
        ctx.save();
        try {
          const appRaw = npc.customAppearance;
          const customBuild = appRaw?.bodyBuild;
          const customScale = npc.scale ?? 1.0;

          if (appRaw) {
            const npcImgSrc =
              appRaw.imageBase64 ??
              appRaw.spriteUrl ??
              getDynamicVisualImageSrc(appRaw.visual);
            if (npcImgSrc) {
              ctx.fillStyle = 'rgba(10, 12, 18, 0.48)';
              ctx.beginPath();
              ctx.ellipse(pr.sx, pr.sy, 18 * customScale * s, 8 * customScale * s, 0, 0, Math.PI * 2);
              ctx.fill();
              const drawn = drawDynamicSprite2D(
                ctx,
                npcImgSrc,
                pr.sx,
                pr.sy,
                76 * customScale * s,
                104 * customScale * s,
                {
                  removeBg: shouldRemoveBgForVisual(appRaw.visual),
                  anchor: 'bottom',
                  facing: npc.facing,
                  shadow: false,
                  glowColor: appRaw.visual?.glowColor,
                }
              );
              if (drawn) {
                return;
              }
            }
          }

          const moving = Math.hypot(npc.vx, npc.vy) > 6;
          const svgSprite = getNpcSvgCanvasSprite(npc, moving, npc.walkPhase);
          if (svgSprite && svgSprite.ready) {
            if (npc.kind === 'gate_guard') {
              ctx.strokeStyle = 'rgba(148, 163, 184, 0.48)';
              ctx.lineWidth = Math.max(1.4, 2 * s);
              ctx.beginPath();
              ctx.ellipse(pr.sx, pr.sy, 28 * s, 9 * s, 0, 0, Math.PI * 2);
              ctx.stroke();
            } else if (npc.kind === 'patrol_soldier') {
              ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
              ctx.lineWidth = Math.max(1.4, 2 * s);
              ctx.beginPath();
              ctx.ellipse(pr.sx, pr.sy, 26 * s, 8.5 * s, 0, 0, Math.PI * 2);
              ctx.stroke();
            } else if (npc.kind === 'farm_gatekeeper') {
              ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
              ctx.lineWidth = Math.max(1.4, 2 * s);
              ctx.beginPath();
              ctx.ellipse(pr.sx, pr.sy, 25 * s, 8.5 * s, 0, 0, Math.PI * 2);
              ctx.stroke();
            } else if (npc.kind === 'smithy_gatekeeper') {
              ctx.strokeStyle = 'rgba(251, 146, 60, 0.5)';
              ctx.lineWidth = Math.max(1.4, 2 * s);
              ctx.beginPath();
              ctx.ellipse(pr.sx, pr.sy, 26 * s, 8.8 * s, 0, 0, Math.PI * 2);
              ctx.stroke();
            } else if (npc.kind === 'smithy_worker') {
              ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)';
              ctx.lineWidth = Math.max(1.4, 2 * s);
              ctx.beginPath();
              ctx.ellipse(pr.sx, pr.sy, 23 * s, 8 * s, 0, 0, Math.PI * 2);
              ctx.stroke();
            }

            const bobY = moving
              ? 0
              : Math.sin(elapsed * 2.6 + npc.id) * 1.1;
            const extraScale =
              npc.customAppearance?.scale && svgSprite.appearance.heightPercent > 0
                ? Math.max(0.85, Math.min(1.4, (npc.customAppearance.scale * 100) / svgSprite.appearance.heightPercent))
                : 1;
            const drawW = 104 * s * extraScale;
            const drawH = drawW * 1.28;

            ctx.save();
            try {
              ctx.translate(pr.sx, pr.sy + bobY * s);
              ctx.scale(npc.facing, 1);
              ctx.drawImage(svgSprite.img, -drawW / 2, -drawH * (116 / 128), drawW, drawH);
            } finally {
              ctx.restore();
            }

            if (pr.depth < 720) {
              const hScale =
                Math.max(0.75, Math.min(1.25, svgSprite.appearance.heightPercent / 100)) * extraScale;
              const hatBonus = svgSprite.appearance.hatStyle !== 'none' ? 12 : 0;
              const nameY = pr.sy - (98 * hScale + hatBonus) * s;
              ctx.font = `700 ${Math.max(10, Math.min(14, 11.5 * s * 0.9))}px "Be Vietnam Pro", system-ui, sans-serif`;
              ctx.textAlign = 'center';
              ctx.strokeStyle = 'rgba(10, 14, 22, 0.94)';
              ctx.lineWidth = 3;
              ctx.strokeText(npc.name, pr.sx, nameY);
              ctx.fillStyle =
                svgSprite.appearance.genderAge === 'female'
                  ? '#fbcfe8'
                  : npc.kind === 'gate_guard'
                    ? '#e2e8f0'
                    : npc.kind === 'patrol_soldier'
                      ? '#93c5fd'
                      : npc.kind === 'smithy_gatekeeper' || npc.kind === 'smithy_worker'
                        ? '#fdba74'
                        : '#fde68a';
              ctx.fillText(npc.name, pr.sx, nameY);

              if (npc.dialogueShowTimer > 0 && npc.dialogues.length > 0 && pr.depth < 420) {
                const line = npc.dialogues[npc.dialogueIndex % npc.dialogues.length];
                drawNpcSpeechBubble(
                  ctx,
                  pr.sx,
                  nameY - 14,
                  line,
                  Math.min(1, npc.dialogueShowTimer * 1.8),
                  Math.max(0.85, Math.min(1.1, s * 0.95))
                );
              }
            }
            return;
          }

          const shadowRx = appRaw
            ? (customBuild === 'fat' || customBuild === 'belly'
                ? 24
                : customBuild === 'chubby'
                  ? 21
                  : customBuild === 'child'
                    ? 14
                    : 18) *
              customScale *
              s
            : (npc.kind === 'gate_guard' ? 24 : 20) * s;
          const shadowRy = appRaw
            ? (customBuild === 'fat' || customBuild === 'belly'
                ? 10
                : customBuild === 'child'
                  ? 6
                  : 8) *
              customScale *
              s
            : 8 * s;

          ctx.fillStyle = 'rgba(10, 12, 18, 0.48)';
          ctx.beginPath();
          ctx.ellipse(pr.sx, pr.sy, shadowRx, shadowRy, 0, 0, Math.PI * 2);
          ctx.fill();

          if (appRaw) {
            const gender: CharacterGender = npc.customGender ?? appRaw.gender ?? 'male';
            const baseApp =
              gender === 'female' ? DEFAULT_APPEARANCE_FEMALE : DEFAULT_APPEARANCE_MALE;
            const resolvedApp: CharacterAppearance = {
              hairStyle:
                appRaw.hairStyle && appRaw.hairStyle !== 'side_balding'
                  ? appRaw.hairStyle
                  : baseApp.hairStyle,
              hairColor: appRaw.hairColor ?? baseApp.hairColor,
              faceStyle:
                appRaw.faceStyle && appRaw.faceStyle !== 'wrinkles'
                  ? appRaw.faceStyle
                  : baseApp.faceStyle,
              outfitStyle: appRaw.outfitStyle ?? baseApp.outfitStyle,
              outfitColor: appRaw.outfitColor ?? baseApp.outfitColor,
            };
            const sNpc = s * customScale * 0.98;
            const moving = Math.hypot(npc.vx, npc.vy) > 6;
            const breatheOffset = Math.sin(elapsed * 2.8 + npc.id) * 1.1 * s;

            ctx.save();
            try {
              ctx.translate(pr.sx, pr.sy + breatheOffset);
              ctx.scale(npc.facing * sNpc, sNpc);
              drawCustomNpcPartsCanvasLayer(ctx, npc, 'back', breatheOffset);
              drawLayeredHero({
                ctx,
                equipped: EMPTY_GEAR,
                pose: moving ? 'run' : 'idle',
                walkPhase: npc.walkPhase,
                elapsed: elapsed + (npc.id % 19) * 0.31,
                attackProg: 0,
                activeAttackStep: 0,
                castTimer: 0,
                castColor: '',
                gender,
                appearance: resolvedApp,
                npcHairStyle: appRaw.hairStyle,
                npcFaceStyle: appRaw.faceStyle,
                beardStyle: appRaw.beardStyle,
                hatStyle: appRaw.hatStyle,
                heldItem: appRaw.heldItem,
                bodyBuild: appRaw.bodyBuild,
                accessory: appRaw.accessory,
                accessories: appRaw.accessories,
                bald: appRaw.bald,
                skinColor: appRaw.skinColor,
                accentColor: appRaw.accentColor,
                isNpc: true,
                strictCustomAppearance: true,
              });
              drawCustomNpcPartsCanvasLayer(ctx, npc, 'front', breatheOffset);
            } finally {
              ctx.restore();
            }
          } else if (npc.kind === 'gate_guard') {
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.48)';
            ctx.lineWidth = Math.max(1.4, 2 * s);
            ctx.beginPath();
            ctx.ellipse(pr.sx, pr.sy, 28 * s, 9 * s, 0, 0, Math.PI * 2);
            ctx.stroke();

            ctx.save();
            ctx.translate(pr.sx, pr.sy);
            drawGateGuardSprite(ctx, npc, elapsed, s * 1.18);
            ctx.restore();
          } else if (npc.kind === 'patrol_soldier') {
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
            ctx.lineWidth = Math.max(1.4, 2 * s);
            ctx.beginPath();
            ctx.ellipse(pr.sx, pr.sy, 26 * s, 8.5 * s, 0, 0, Math.PI * 2);
            ctx.stroke();

            ctx.save();
            ctx.translate(pr.sx, pr.sy);
            drawPatrolSoldierSprite(ctx, npc, elapsed, s * 1.14);
            ctx.restore();
          } else if (npc.kind === 'farm_gatekeeper') {
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
            ctx.lineWidth = Math.max(1.4, 2 * s);
            ctx.beginPath();
            ctx.ellipse(pr.sx, pr.sy, 25 * s, 8.5 * s, 0, 0, Math.PI * 2);
            ctx.stroke();

            ctx.save();
            ctx.translate(pr.sx, pr.sy);
            drawFarmGatekeeperSprite(ctx, npc, elapsed, s * 1.14);
            ctx.restore();
          } else if (npc.kind === 'smithy_gatekeeper') {
            ctx.strokeStyle = 'rgba(251, 146, 60, 0.5)';
            ctx.lineWidth = Math.max(1.4, 2 * s);
            ctx.beginPath();
            ctx.ellipse(pr.sx, pr.sy, 26 * s, 8.8 * s, 0, 0, Math.PI * 2);
            ctx.stroke();

            ctx.save();
            ctx.translate(pr.sx, pr.sy);
            drawSmithyGatekeeperSprite(ctx, npc, elapsed, s * 1.16);
            ctx.restore();
          } else if (npc.kind === 'smithy_worker') {
            ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)';
            ctx.lineWidth = Math.max(1.4, 2 * s);
            ctx.beginPath();
            ctx.ellipse(pr.sx, pr.sy, 23 * s, 8 * s, 0, 0, Math.PI * 2);
            ctx.stroke();

            ctx.save();
            ctx.translate(pr.sx, pr.sy);
            drawSmithyMinerSprite(ctx, npc, elapsed, s * 1.12);
            ctx.restore();
          } else {
            ctx.save();
            ctx.translate(pr.sx, pr.sy);
            drawCitadelResidentSprite(ctx, npc, elapsed, s * customScale * 1.12);
            ctx.restore();
          }

          if (pr.depth < 720) {
            let baseOffset = 88;
            if (appRaw) {
              const hasTallHeadwear =
                appRaw.accessory === 'hat' ||
                appRaw.accessory === 'conical_hat' ||
                appRaw.accessory === 'crown' ||
                appRaw.hatStyle === 'merchant_cap' ||
                appRaw.hatStyle === 'hat' ||
                appRaw.hatStyle === 'conical_hat' ||
                appRaw.hatStyle === 'crown' ||
                Boolean(
                  appRaw.accessories?.some((a) => a === 'hat' || a === 'conical_hat' || a === 'crown')
                );
              const buildTopY =
                customBuild === 'child'
                  ? 76
                  : customBuild === 'elder'
                    ? 88
                    : customBuild === 'slim'
                      ? 98
                      : 94;
              baseOffset = (buildTopY + (hasTallHeadwear ? 14 : 0)) * customScale;
            } else if (npc.kind === 'gate_guard' || npc.kind === 'patrol_soldier') {
              baseOffset = 104;
            } else if (npc.kind === 'smithy_gatekeeper') {
              baseOffset = 98;
            } else if (npc.archetype === 'child') {
              baseOffset = 74;
            }
            const nameY = pr.sy - baseOffset * s;
            ctx.font = `700 ${Math.max(10, Math.min(14, 11.5 * s * 0.9))}px "Be Vietnam Pro", system-ui, sans-serif`;
            ctx.textAlign = 'center';
            ctx.strokeStyle = 'rgba(10, 14, 22, 0.94)';
            ctx.lineWidth = 3;
            ctx.strokeText(npc.name, pr.sx, nameY);
            ctx.fillStyle = appRaw
              ? (npc.customGender ?? appRaw.gender ?? 'male') === 'female'
                ? '#fbcfe8'
                : '#fde68a'
              : npc.kind === 'gate_guard'
                ? '#e2e8f0'
                : npc.kind === 'patrol_soldier'
                  ? '#93c5fd'
                  : npc.kind === 'smithy_gatekeeper' || npc.kind === 'smithy_worker'
                    ? '#fdba74'
                    : '#fde68a';
            ctx.fillText(npc.name, pr.sx, nameY);

            if (npc.dialogueShowTimer > 0 && npc.dialogues.length > 0 && pr.depth < 420) {
              const line = npc.dialogues[npc.dialogueIndex % npc.dialogues.length];
              drawNpcSpeechBubble(
                ctx,
                pr.sx,
                nameY - 14,
                line,
                Math.min(1, npc.dialogueShowTimer * 1.8),
                Math.max(0.85, Math.min(1.1, s * 0.95))
              );
            }
          }
        } finally {
          ctx.restore();
        }
      },
    });
  }

  // Dropped Skill & Equipment Orbs
  for (const orb of state.drops) {
    const pr = projectPoint(
      orb.x,
      orb.y,
      0,
      player.x,
      player.y,
      eyeH,
      cosY,
      sinY,
      cx,
      horizonY,
      focal
    );
    if (!pr || pr.sx < -120 || pr.sx > viewW + 120) continue;
    drawables.push({
      depth: pr.depth,
      draw: () => {
        const s = pr.scale;
        const rarity = orb.equip ? orb.equip.rarity : orb.skill ? orb.skill.rarity : 'common';
        const rInfo = RARITY_INFO[rarity];
        const label = orb.equip ? orb.equip.name : orb.skill ? getSkillTemplate(orb.skill.skillId).name : '';
        const bob = (Math.sin(elapsed * 5 + orb.id) * 6 + 22 + orb.z) * s;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const beamGrad = ctx.createLinearGradient(0, pr.sy - 190 * s, 0, pr.sy);
        beamGrad.addColorStop(0, 'rgba(255,255,255,0)');
        beamGrad.addColorStop(1, rInfo.color);
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = beamGrad;
        ctx.fillRect(pr.sx - 9 * s, pr.sy - 190 * s, 18 * s, 190 * s);

        ctx.globalAlpha = 1;
        const glow = ctx.createRadialGradient(pr.sx, pr.sy - bob, 1, pr.sx, pr.sy - bob, 34 * s);
        glow.addColorStop(0, '#ffffff');
        glow.addColorStop(0.35, rInfo.color);
        glow.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(pr.sx, pr.sy - bob, 34 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        let hasCustomSprite = false;
        const groundSrc =
          orb.equip?.groundImage ??
          orb.equip?.image ??
          getDynamicVisualImageSrc(orb.equip?.visual);
        if (groundSrc) {
          const dynSprite = getDynamicSprite(
            groundSrc,
            shouldRemoveBgForVisual(orb.equip?.visual)
          );
          if (dynSprite && dynSprite.width > 0 && dynSprite.height > 0) {
            const maxBox = 52 * s;
            const fitScale = Math.min(maxBox / dynSprite.width, maxBox / dynSprite.height);
            const drawW = dynSprite.width * fitScale;
            const drawH = dynSprite.height * fitScale;
            ctx.save();
            ctx.drawImage(dynSprite.canvas, pr.sx - drawW * 0.5, pr.sy - bob - drawH * 0.5, drawW, drawH);
            ctx.restore();
            hasCustomSprite = true;
          }
        }

        if (pr.depth < 420 && label) {
          const labelY = pr.sy - bob - (hasCustomSprite ? 34 : 26) * s;
          ctx.save();
          ctx.font = `600 ${Math.max(10, Math.min(14, 12 * s * 0.9))}px "Be Vietnam Pro", sans-serif`;
          ctx.textAlign = 'center';
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.95)';
          ctx.lineWidth = 3;
          ctx.strokeText(label, pr.sx, labelY);
          ctx.fillStyle = rInfo.color;
          ctx.fillText(label, pr.sx, labelY);
          ctx.restore();
        }
      },
    });
  }

  // Monster Corpses (10s white bone piles lying on ground)
  for (const c of state.corpses ?? []) {
    const pr = projectPoint(c.x, c.y, 0, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal);
    if (!pr || pr.sx < -260 || pr.sx > viewW + 260) continue;
    drawables.push({
      depth: pr.depth + 2,
      draw: () => {
        ctx.save();
        ctx.translate(pr.sx, pr.sy);
        ctx.scale(pr.scale * 1.25, pr.scale * 1.25);
        drawBonePile2D(ctx, { ...c, x: 0, y: 0 }, elapsed);
        ctx.restore();
      },
    });
  }

  // Player Shadow Clones (50% HP decoys matching hero's equipped gear)
  const activeGear = state.equippedGear ?? EMPTY_GEAR;
  for (const c of state.clones ?? []) {
    const pr = projectPoint(c.x, c.y, 0, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal);
    if (!pr || pr.sx < -260 || pr.sx > viewW + 260) continue;
    drawables.push({
      depth: pr.depth,
      draw: () => {
        const s = pr.scale;
        const fade = c.life < 1.2 ? Math.max(0.25, c.life / 1.2) : 1;
        const speed = Math.hypot(c.vx, c.vy);
        const bob = (speed > 15 ? Math.abs(Math.sin(c.walkPhase)) * 7 : Math.sin(elapsed * 3.2 + c.id) * 2) * s;

        ctx.save();
        ctx.globalAlpha = 0.82 * fade;
        ctx.fillStyle = 'rgba(30, 27, 75, 0.5)';
        ctx.beginPath();
        ctx.ellipse(pr.sx, pr.sy, 24 * s, 8 * s, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(129, 140, 248, 0.88)';
        ctx.lineWidth = Math.max(1.5, 2.5 * s);
        ctx.beginPath();
        ctx.ellipse(pr.sx, pr.sy, 28 * s, 9 * s, 0, 0, Math.PI * 2);
        ctx.stroke();

        const moving = speed > 6;
        const cloneSprite = getPlayerSvgCanvasSprite(
          state.playerAppearance,
          state.playerGender ?? 'male',
          moving,
          c.walkPhase,
          activeGear,
          state.playerName ?? 'Hiệp Sĩ'
        );

        ctx.save();
        if (cloneSprite && cloneSprite.ready) {
          const drawW = 94 * s;
          const drawH = drawW * 1.28;
          ctx.translate(pr.sx, pr.sy + (moving ? 0 : -bob));
          ctx.scale(c.facing * c.squashX, c.squashY);
          ctx.drawImage(cloneSprite.img, -drawW / 2, -drawH * (116 / 128), drawW, drawH);
        } else {
          ctx.translate(pr.sx, pr.sy - bob);
          ctx.scale(c.facing * c.squashX * s * 1.14, c.squashY * s * 1.14);
          drawLayeredHero({
            ctx,
            equipped: activeGear,
            pose: speed > 20 ? 'run' : 'idle',
            walkPhase: c.walkPhase,
            elapsed,
            attackProg: 0,
            activeAttackStep: 0,
            castTimer: 0,
            castColor: '#818cf8',
            hitFlash: c.hitFlash,
            isClone: true,
          });
        }
        ctx.restore();

        if (pr.depth < 650) {
          const barW = Math.max(38, Math.min(82, 56 * s));
          const barH = Math.max(4, Math.min(7, 5 * s));
          const barY = pr.sy - 110 * s;
          ctx.fillStyle = 'rgba(10, 14, 22, 0.85)';
          ctx.fillRect(pr.sx - barW / 2, barY, barW, barH);
          ctx.fillStyle = '#818cf8';
          ctx.fillRect(pr.sx - barW / 2 + 1, barY + 1, Math.max(0, (barW - 2) * Math.max(0, c.hp / Math.max(1, c.maxHp))), Math.max(2, barH - 2));
          ctx.font = `600 ${Math.max(10, Math.min(13, 11 * s * 0.85))}px "Be Vietnam Pro", sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillStyle = '#c7d2fe';
          ctx.fillText(`Phân Thân (${Math.ceil(c.life)}s)`, pr.sx, barY - 4);
        }
        ctx.restore();
      },
    });
  }

  // Allied Summoned Undead Minions (or Floating Spirit Wisps in Citadel safe zone)
  for (const mn of state.minions ?? []) {
    if (mn.recalled) continue;
    const pr = projectPoint(mn.x, mn.y, 0, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal);
    if (!pr || pr.sx < -260 || pr.sx > viewW + 260) continue;
    drawables.push({
      depth: pr.depth,
      draw: () => {
        const s = pr.scale;
        if (state.zone === 'citadel' || state.zone === 'farm' || state.zone === 'smithy') {
          const wispColors =
            mn.tier === 'boss'
              ? { core: '#fef2f2', mid: '#ef4444', glow: 'rgba(239, 68, 68, 0.58)' }
              : mn.tier === 'sub_boss'
              ? { core: '#fefce8', mid: '#facc15', glow: 'rgba(250, 204, 21, 0.58)' }
              : mn.tier === 'elite'
              ? { core: '#f0f9ff', mid: '#38bdf8', glow: 'rgba(56, 189, 248, 0.58)' }
              : { core: '#ffffff', mid: '#e2e8f0', glow: 'rgba(226, 232, 240, 0.52)' };

          const floatZ = (32 + Math.sin(elapsed * 4.2 + mn.id) * 6) * s;
          const pulse = 1 + Math.sin(elapsed * 7 + mn.id * 1.7) * 0.14;
          const baseR = (mn.tier === 'boss' ? 12 : mn.tier === 'sub_boss' ? 10 : 8.5) * s * pulse;

          ctx.save();
          ctx.fillStyle = 'rgba(10, 12, 18, 0.34)';
          ctx.beginPath();
          ctx.ellipse(pr.sx, pr.sy, 10 * s, 4 * s, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.translate(pr.sx, pr.sy - floatZ);
          ctx.globalCompositeOperation = 'lighter';

          const auraGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, baseR * 2.3);
          auraGrad.addColorStop(0, wispColors.glow);
          auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = auraGrad;
          ctx.beginPath();
          ctx.arc(0, 0, baseR * 2.3, 0, Math.PI * 2);
          ctx.fill();

          const flicker = Math.sin(elapsed * 12 + mn.id) * 2.5 * s;
          ctx.fillStyle = wispColors.mid;
          ctx.beginPath();
          ctx.moveTo(0, -baseR * 1.9 + flicker * 0.4);
          ctx.quadraticCurveTo(baseR * 1.15, -baseR * 0.2, 0, baseR * 1.05);
          ctx.quadraticCurveTo(-baseR * 1.15, -baseR * 0.2, 0, -baseR * 1.9 + flicker * 0.4);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = wispColors.core;
          ctx.beginPath();
          ctx.arc(0, 0, baseR * 0.48, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          return;
        }

        const fade = mn.life < 1.5 ? Math.max(0.25, mn.life / 1.5) : 1;
        const moving = Math.hypot(mn.vx, mn.vy) > 12;
        const bob = (moving ? Math.abs(Math.sin(mn.walkPhase)) * 6 : Math.sin(elapsed * 3.5 + mn.id) * 2) * s;

        ctx.save();
        ctx.globalAlpha = 0.88 * fade;
        ctx.strokeStyle =
          (mn.auraBuffTimer ?? 0) > 0 ? 'rgba(248, 113, 113, 0.92)' : 'rgba(16, 185, 129, 0.9)';
        ctx.lineWidth = Math.max(1.5, 2.5 * s);
        ctx.beginPath();
        ctx.ellipse(pr.sx, pr.sy, 26 * mn.scale * s, 9 * mn.scale * s, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.save();
        ctx.translate(pr.sx, pr.sy - bob);
        drawSkeleton2D({
          ctx,
          tier: mn.tier,
          facing: mn.facing,
          walkPhase: mn.walkPhase,
          elapsed,
          aiState: 'chase',
          attackAnimTimer: mn.attackAnimTimer,
          hitFlash: mn.hitFlash,
          frozen: false,
          boneAuraActive: (mn.auraBuffTimer ?? 0) > 0,
          isMinion: true,
          scale: mn.scale * s * 1.18,
        });
        ctx.restore();

        if (pr.depth < 650) {
          const barW = Math.max(36, Math.min(82, 56 * mn.scale * s));
          const barH = Math.max(4, Math.min(7, 5 * s));
          const barY =
            pr.sy - (mn.tier === 'boss' ? 132 : mn.tier === 'sub_boss' ? 112 : 98) * mn.scale * s;
          ctx.fillStyle = 'rgba(10, 14, 22, 0.85)';
          ctx.fillRect(pr.sx - barW / 2, barY, barW, barH);
          ctx.fillStyle = '#10b981';
          ctx.fillRect(pr.sx - barW / 2 + 1, barY + 1, Math.max(0, (barW - 2) * Math.max(0, mn.hp / Math.max(1, mn.maxHp))), Math.max(2, barH - 2));
          ctx.font = `600 ${Math.max(10, Math.min(13, 11 * s * 0.85))}px "Be Vietnam Pro", sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillStyle = '#6ee7b7';
          ctx.fillText(mn.name, pr.sx, barY - 4);
        }
        ctx.restore();
      },
    });
  }

  // 4-Tier Skeleton Monsters (Vector Skeleton Billboards!)
  let alignedMonsterInCrosshair = false;
  for (const m of state.monsters) {
    if (!m.alive) continue;
    const pr = projectPoint(m.x, m.y, 0, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal);
    if (!pr || pr.sx < -280 || pr.sx > viewW + 280) continue;

    if (pr.depth < 240 && Math.abs(pr.sx - cx) < 62 * m.scale * pr.scale + 26) {
      alignedMonsterInCrosshair = true;
    }

    drawables.push({
      depth: pr.depth,
      draw: () => {
        const s = pr.scale;
        const moving = Math.hypot(m.vx, m.vy) > 12;
        const bob = (moving ? Math.abs(Math.sin(m.walkPhase)) * 7 : Math.sin(elapsed * 3 + m.id) * 2.5) * s;
        const frozen = m.slowTimer > 0 || m.chilledTimer > 0;
        const tierColor =
          m.tier === 'boss'
            ? '#ef4444'
            : m.tier === 'sub_boss'
            ? '#facc15'
            : m.tier === 'elite'
            ? '#60a5fa'
            : '#f8fafc';

        // Contact shadow
        ctx.fillStyle = 'rgba(8, 10, 16, 0.5)';
        ctx.beginPath();
        ctx.ellipse(pr.sx, pr.sy, 26 * m.scale * s, 9 * m.scale * s, 0, 0, Math.PI * 2);
        ctx.fill();

        if (m.tier === 'boss' && state.boneAuraActive) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const auraR = 92 * s * (0.9 + Math.sin(elapsed * 6) * 0.1);
          const auraG = ctx.createRadialGradient(pr.sx, pr.sy - 56 * s, 10 * s, pr.sx, pr.sy - 56 * s, auraR);
          auraG.addColorStop(0, 'rgba(239, 68, 68, 0.36)');
          auraG.addColorStop(0.6, 'rgba(220, 38, 38, 0.2)');
          auraG.addColorStop(1, 'rgba(220, 38, 38, 0)');
          ctx.fillStyle = auraG;
          ctx.beginPath();
          ctx.arc(pr.sx, pr.sy - 56 * s, auraR, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = '#ff2a4b';
          ctx.lineWidth = Math.max(2, 3.5 * s);
          ctx.beginPath();
          ctx.ellipse(pr.sx, pr.sy, 72 * s, 18 * s, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        const monsterTilt =
          m.aiState === 'windup' ? -0.14 : m.attackAnimTimer > 0 ? 0.18 : moving ? Math.sin(m.walkPhase) * 0.04 : 0;

        ctx.save();
        ctx.translate(pr.sx, pr.sy - bob);
        ctx.rotate(monsterTilt);
        const drewDynamic = m.isTrainingDummy
          ? (drawStrawDummy2D(ctx, m, elapsed, m.scale * s * 1.15), true)
          : m.visual
            ? drawDynamicMonster2D(
                ctx,
                m.visual,
                m.name,
                0,
                0,
                m.facing,
                m.scale * s * 1.15,
                elapsed,
                m.walkPhase,
                m.hitFlash
              )
            : false;
        if (!drewDynamic) {
          drawSkeleton2D({
            ctx,
            tier: m.tier,
            facing: m.facing,
            walkPhase: m.walkPhase,
            elapsed,
            aiState: m.aiState,
            attackAnimTimer: m.attackAnimTimer,
            hitFlash: m.hitFlash,
            frozen: false,
            boneAuraActive: Boolean(state.boneAuraActive),
            scale: m.scale * s * 1.18,
          });
        }
        ctx.restore();

        // Status logic runs silently underneath; no blocking shapes, icons, frost shells,
        // smoke clouds, padlocks, shields, stars, or glowing blobs over targets in first-person.
        const stunT = m.stunTimer ?? 0;
        const burnT = m.burnTimer ?? 0;
        const poisonT = m.poisonTimer ?? 0;
        const bleedT = m.bleedTimer ?? 0;
        const internalT = m.internalInjuryTimer ?? 0;
        const blindT = m.blindTimer ?? 0;
        const silenceT = m.silenceTimer ?? 0;
        const armorBreakT = m.armorBreakTimer ?? 0;

        // Compact floating HP bar in first-person
        if (pr.depth < 780) {
          const barW = Math.max(46, Math.min(116, (m.isTrainingDummy ? 86 : m.tier === 'boss' ? 86 : 64) * m.scale * s));
          const barH = Math.max(4, Math.min(8, 6 * s));
          const barY =
            pr.sy - (m.tier === 'boss' ? 132 : m.tier === 'sub_boss' ? 112 : 98) * m.scale * s;

          if (m.isTrainingDummy) {
            // Immortal HP bar + active status tags + DPS readout
            ctx.fillStyle = 'rgba(10, 14, 22, 0.88)';
            ctx.fillRect(pr.sx - barW / 2, barY, barW, barH + 2);
            ctx.fillStyle = '#f59e0b';
            ctx.fillRect(pr.sx - barW / 2 + 1, barY + 1, barW - 2, barH);

            ctx.font = `700 ${Math.max(10, Math.min(13, 11 * s * 0.88))}px "Be Vietnam Pro", sans-serif`;
            ctx.textAlign = 'center';
            ctx.strokeStyle = 'rgba(10, 14, 22, 0.94)';
            ctx.lineWidth = 3;
            const titleText = `${m.name} · BẤT TỬ · ∞`;
            ctx.strokeText(titleText, pr.sx, barY - 6);
            ctx.fillStyle = '#fde68a';
            ctx.fillText(titleText, pr.sx, barY - 6);

            const statusTags: string[] = [];
            if (m.isStunned && stunT > 0) {
              statusTags.push(m.stunKind === 'freeze' ? 'ĐÓNG BĂNG' : m.stunKind === 'bind' ? 'TRÓI' : 'CHOÁNG');
            }
            if (silenceT > 0) statusTags.push('CÂM LẶNG');
            if (blindT > 0) statusTags.push('MÙ');
            if (armorBreakT > 0) statusTags.push('PHÁ GIÁP');
            if (m.slowTimer > 0) statusTags.push('CHẬM 50%');
            else if (m.chilledTimer > 0) statusTags.push('LẠNH 30%');
            if (burnT > 0) statusTags.push('THIÊU ĐỐT');
            if (internalT > 0) statusTags.push('NỘI THƯƠNG');
            if (poisonT > 0) statusTags.push('ĐỘC');
            if (bleedT > 0) statusTags.push('CHẢY MÁU');

            let infoY = barY - 20;
            if (statusTags.length > 0) {
              const tagLine = statusTags.join(' · ');
              ctx.font = `700 10px "Be Vietnam Pro", sans-serif`;
              ctx.strokeText(tagLine, pr.sx, infoY);
              ctx.fillStyle = '#38bdf8';
              ctx.fillText(tagLine, pr.sx, infoY);
              infoY -= 14;
            }
            const dpsVal = Math.round(m.dummyDps ?? 0);
            const totalDmgVal = Math.round(m.dummyTotalDamage ?? 0);
            if (dpsVal > 0 || totalDmgVal > 0) {
              const dpsLine = `DPS: ${dpsVal.toLocaleString('vi-VN')} · Tổng: ${totalDmgVal.toLocaleString('vi-VN')}`;
              ctx.font = `700 10.5px "JetBrains Mono", monospace`;
              ctx.strokeText(dpsLine, pr.sx, infoY);
              ctx.fillStyle = '#fde047';
              ctx.fillText(dpsLine, pr.sx, infoY);
            }
          } else {
            ctx.fillStyle = 'rgba(10, 14, 22, 0.85)';
            ctx.fillRect(pr.sx - barW / 2, barY, barW, barH);
            const pct = Math.max(0, m.hp / Math.max(1, m.maxHp));
            ctx.fillStyle = tierColor;
            ctx.fillRect(pr.sx - barW / 2 + 1, barY + 1, Math.max(0, (barW - 2) * pct), Math.max(2, barH - 2));

            if (pr.depth < 520 || m.tier === 'boss' || m.tier === 'sub_boss') {
              ctx.font = `700 ${Math.max(10, Math.min(14, 11.5 * s * 0.88))}px "Be Vietnam Pro", sans-serif`;
              ctx.textAlign = 'center';
              ctx.strokeStyle = 'rgba(10, 14, 22, 0.92)';
              ctx.lineWidth = 3;
              ctx.strokeText(m.name, pr.sx, barY - 5);
              ctx.fillStyle = tierColor;
              ctx.fillText(m.name, pr.sx, barY - 5);
            }
            const statusTags: string[] = [];
            if (m.isStunned && stunT > 0) {
              statusTags.push(m.stunKind === 'freeze' ? 'Đóng băng' : m.stunKind === 'bind' ? 'Trói' : 'Choáng');
            }
            if (m.slowTimer > 0 || m.chilledTimer > 0) statusTags.push('Làm chậm');
            if (silenceT > 0) statusTags.push('Câm lặng');
            if (blindT > 0) statusTags.push('Mù');
            if (armorBreakT > 0) statusTags.push('Phá giáp');
            if (burnT > 0) statusTags.push('Thiêu đốt');
            if (internalT > 0) statusTags.push('Nội thương');
            if (poisonT > 0) statusTags.push('Độc');
            if (bleedT > 0) statusTags.push('Chảy máu');
            if (statusTags.length > 0) {
              const tagLine = statusTags.join(' · ');
              ctx.font = `700 9.5px "Be Vietnam Pro", sans-serif`;
              ctx.textAlign = 'center';
              ctx.strokeStyle = 'rgba(10, 14, 22, 0.94)';
              ctx.lineWidth = 3;
              const ty = barY - (pr.depth < 520 || m.tier === 'boss' || m.tier === 'sub_boss' ? 19 : 7);
              ctx.strokeText(tagLine, pr.sx, ty);
              ctx.fillStyle = '#e2e8f0';
              ctx.fillText(tagLine, pr.sx, ty);
            }
          }
        }
      },
    });
  }

  // Projectiles
  const hasBladeVfx = state.projectiles.length > 0 || state.slashes.length > 0;
  const hasAreaVfx = state.areas.length > 0;
  const bladeImg = hasBladeVfx ? vfxSprites.get('crimson') : null;
  const fireImg = hasAreaVfx ? vfxSprites.get('fire') : null;
  const waterImg = hasAreaVfx ? vfxSprites.get('water') : null;
  const iceImg = hasAreaVfx ? vfxSprites.get('ice') : null;
  const thunderImg = hasAreaVfx ? vfxSprites.get('thunder') : null;
  const shadowImg = hasAreaVfx ? vfxSprites.get('shadow') : null;

  for (const proj of state.projectiles) {
    // Predict or project 3D target position
    const pr = projectPoint(
      proj.x,
      proj.y,
      36,
      player.x,
      player.y,
      eyeH,
      cosY,
      sinY,
      cx,
      horizonY,
      focal
    );

    if (proj.isEnemy || proj.kind === 'ally_spin_sword') {
      if (!pr || pr.sx < -160 || pr.sx > viewW + 160) continue;
      drawables.push({
        depth: pr.depth,
        draw: () => {
          const s = pr.scale;
          ctx.save();
          ctx.translate(pr.sx, pr.sy);
          if (proj.kind === 'enemy_spin_sword' || proj.kind === 'ally_spin_sword') {
            const isAllySword = proj.kind === 'ally_spin_sword';
            ctx.rotate(proj.spinAngle ?? elapsed * 14);
            ctx.globalCompositeOperation = 'lighter';
            const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 54 * s);
            glow.addColorStop(0, '#ffffff');
            glow.addColorStop(0.38, isAllySword ? '#10b981' : '#ef4444');
            glow.addColorStop(0.7, '#f59e0b');
            glow.addColorStop(1, isAllySword ? 'rgba(16, 185, 129, 0)' : 'rgba(239, 68, 68, 0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(0, 0, 54 * s, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = isAllySword ? 'rgba(52, 211, 153, 0.92)' : 'rgba(255, 42, 75, 0.92)';
            ctx.lineWidth = Math.max(2, 5.5 * s);
            ctx.beginPath();
            ctx.arc(0, 0, 44 * s, 0, Math.PI * 1.45);
            ctx.stroke();

            ctx.strokeStyle = 'rgba(250, 204, 21, 0.9)';
            ctx.lineWidth = Math.max(1.5, 3.5 * s);
            ctx.beginPath();
            ctx.arc(0, 0, 35 * s, Math.PI * 0.5, Math.PI * 1.95);
            ctx.stroke();

            ctx.globalCompositeOperation = 'source-over';
            ctx.fillStyle = '#e2e8f0';
            ctx.strokeStyle = isAllySword ? '#065f46' : '#7f1d1d';
            ctx.lineWidth = Math.max(1.5, 2.5 * s);
            ctx.beginPath();
            ctx.roundRect(-7 * s, -40 * s, 14 * s, 80 * s, 3 * s);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = isAllySword ? '#10b981' : '#ef4444';
            ctx.fillRect(-16 * s, 10 * s, 32 * s, 7 * s);
          } else {
            ctx.rotate(proj.spinAngle ?? elapsed * 10);
            ctx.fillStyle = '#f8fafc';
            ctx.strokeStyle = '#a855f7';
            ctx.lineWidth = Math.max(1.5, 2.2 * s);
            ctx.beginPath();
            ctx.moveTo(0, -18 * s);
            ctx.lineTo(6 * s, 0);
            ctx.lineTo(0, 18 * s);
            ctx.lineTo(-6 * s, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        },
      });
      continue;
    }

    if (proj.kind === 'angel_wave') {
      const cam = worldToCam(proj.x, proj.y, player.x, player.y, cosY, sinY);
      if (cam.depth < -60) continue;
      const effDepth = Math.max(32, cam.depth);
      const s = focal / effDepth;
      const worldSx = cx + cam.lateral * s;
      const worldSy = horizonY + (eyeH - 38) * s;

      const flightTime = Math.max(0, proj.maxLife - proj.life);
      const tLaunch = Math.min(1, flightTime / 0.11);
      const easeLaunch = 1 - Math.pow(1 - tLaunch, 2.2);
      const currentSx = anchors.swordTipX + (worldSx - anchors.swordTipX) * easeLaunch;
      const currentSy = anchors.swordTipY + (worldSy - anchors.swordTipY) * easeLaunch;

      // Project true 3D width of the crescent in perspective
      const r = Math.max(44, proj.radius * 1.45 * s * (tLaunch < 1 ? 0.65 + 0.35 * easeLaunch : 1));
      const tiltAngle = (proj.id % 2 === 0 ? -0.18 : 0.18) - Math.PI * 0.5;

      drawables.push({
        depth: effDepth,
        draw: () => {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';

          // Perspective energy trail from sword tip during launch
          if (tLaunch < 1) {
            const beamGrad = ctx.createLinearGradient(anchors.swordTipX, anchors.swordTipY, currentSx, currentSy);
            beamGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
            beamGrad.addColorStop(0.45, 'rgba(254, 240, 138, 0.72)');
            beamGrad.addColorStop(1, '#ffffff');
            ctx.strokeStyle = beamGrad;
            ctx.lineWidth = Math.max(4, (14 - tLaunch * 8) * anchors.scale);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(anchors.swordTipX, anchors.swordTipY);
            ctx.lineTo(currentSx, currentSy);
            ctx.stroke();
          }

          ctx.translate(currentSx, currentSy);

          // Central radiant golden-cyan light bloom
          const centerBloom = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 0.95);
          centerBloom.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
          centerBloom.addColorStop(0.32, 'rgba(254, 240, 138, 0.42)');
          centerBloom.addColorStop(0.7, 'rgba(56, 189, 248, 0.18)');
          centerBloom.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = centerBloom;
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 1.1, r * 0.52, tiltAngle + Math.PI * 0.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.rotate(tiltAngle);

          // Sweeping golden-sky energy ribbon behind the crescent
          const trailGrad = ctx.createLinearGradient(-r * 1.25, 0, r * 0.55, 0);
          trailGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
          trailGrad.addColorStop(0.5, 'rgba(254, 240, 138, 0.42)');
          trailGrad.addColorStop(1, 'rgba(255, 255, 255, 0.8)');
          ctx.fillStyle = trailGrad;
          ctx.beginPath();
          ctx.arc(-r * 0.18, 0, r * 1.05, -1.08, 1.08);
          ctx.lineTo(-r * 1.2, r * 0.65);
          ctx.lineTo(-r * 1.2, -r * 0.65);
          ctx.closePath();
          ctx.fill();

          // Outer divine sky-blue shockwave arc
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.94)';
          ctx.lineWidth = Math.max(4, 20 * s);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(-r * 0.24, 0, r, -1.06, 1.06);
          ctx.stroke();

          // Middle radiant gold crescent
          ctx.strokeStyle = 'rgba(254, 240, 138, 0.98)';
          ctx.lineWidth = Math.max(3, 12 * s);
          ctx.beginPath();
          ctx.arc(-r * 0.18, 0, r * 0.98, -1.02, 1.02);
          ctx.stroke();

          // Blinding white razor-sharp leading edge
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(2, 5.5 * s);
          ctx.beginPath();
          ctx.arc(-r * 0.12, 0, r * 0.96, -0.94, 0.94);
          ctx.stroke();

          // Winged sparkle flares on both tips
          for (const sign of [-1, 1]) {
            const tx = -r * 0.18 + Math.cos(sign * 1.0) * r * 0.98;
            const ty = Math.sin(sign * 1.0) * r * 0.98;
            const flareR = Math.max(10, 22 * s);
            const g = ctx.createRadialGradient(tx, ty, 1, tx, ty, flareR);
            g.addColorStop(0, 'rgba(255,255,255,0.98)');
            g.addColorStop(0.5, 'rgba(254,240,138,0.75)');
            g.addColorStop(1, 'rgba(56,189,248,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(tx, ty, flareR, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();
        },
      });
      continue;
    }

    const flightTime = Math.max(0, proj.maxLife - proj.life);
    const launchDur = proj.kind === 'wave' ? 0.32 : 0.28;
    const tLaunch = Math.min(1, flightTime / launchDur);
    const easeLaunch = 1 - Math.pow(1 - tLaunch, 2.2);

    const originX = anchors.swordTipX;
    const originY = anchors.swordTipY;

    let launchX = originX;
    let launchY = originY;
    if (proj.kind === 'dagger') {
      const angleDiff = Math.sin(proj.angle - fpYaw);
      const spreadOffset = angleDiff * 36 * anchors.scale;
      launchX += spreadOffset;
      launchY -= Math.abs(spreadOffset) * 0.35;
    }

    let worldSx: number;
    let worldSy: number;
    let targetDepth: number;
    let targetScale: number;

    if (pr) {
      worldSx = pr.sx;
      worldSy = pr.sy;
      targetDepth = pr.depth;
      targetScale = pr.scale;
    } else {
      const fwdAngle = proj.angle - fpYaw;
      const predDist = 120;
      targetDepth = Math.max(20, Math.cos(fwdAngle) * predDist);
      const predLat = Math.sin(fwdAngle) * predDist;
      targetScale = focal / targetDepth;
      worldSx = cx + predLat * targetScale;
      worldSy = horizonY + (eyeH - 36) * targetScale;
    }

    const currentSx = launchX + (worldSx - launchX) * easeLaunch;
    const currentSy = launchY + (worldSy - launchY) * easeLaunch;
    const flightAngle = Math.atan2(worldSy - launchY, worldSx - launchX);
    const sortDepth = tLaunch < 1 ? Math.max(1, targetDepth * (0.12 + 0.88 * easeLaunch)) : targetDepth;

    drawables.push({
      depth: sortDepth,
      draw: () => {
        ctx.save();
        if (tLaunch < 1) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const beamGrad = ctx.createLinearGradient(launchX, launchY, currentSx, currentSy);
          beamGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
          beamGrad.addColorStop(0.35, proj.color);
          beamGrad.addColorStop(1, '#ffffff');
          ctx.strokeStyle = beamGrad;
          ctx.lineWidth = Math.max(2, (8 - tLaunch * 4.5) * anchors.scale);
          ctx.beginPath();
          ctx.moveTo(launchX, launchY);
          ctx.lineTo(currentSx, currentSy);
          ctx.stroke();

          if (flightTime < 0.16) {
            const flashProg = flightTime / 0.16;
            const flashRadius = (16 + (1 - flashProg) * 22) * anchors.scale;
            const flashAura = ctx.createRadialGradient(launchX, launchY, 2, launchX, launchY, flashRadius);
            flashAura.addColorStop(0, '#ffffff');
            flashAura.addColorStop(0.4, proj.glow);
            flashAura.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = flashAura;
            ctx.beginPath();
            ctx.arc(launchX, launchY, flashRadius, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        const s = targetScale;
        const baseSizeNorm = tLaunch < 1 ? (0.75 + (1 - tLaunch) * 0.45) : s;
        ctx.translate(currentSx, currentSy);
        ctx.rotate(flightAngle);

        if (proj.kind === 'wave') {
          const sz = Math.max(32, proj.radius * 2.4 * baseSizeNorm);
          if (bladeImg) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.drawImage(bladeImg, -sz / 2, -sz / 2, sz, sz);
            ctx.restore();
          } else {
            ctx.save();
            ctx.strokeStyle = proj.glow;
            ctx.lineWidth = Math.max(3, 7 * baseSizeNorm);
            ctx.beginPath();
            ctx.arc(0, 0, sz * 0.45, -Math.PI * 0.45, Math.PI * 0.45);
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = Math.max(1.5, 3 * baseSizeNorm);
            ctx.stroke();
            ctx.restore();
          }

          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, sz * 0.55);
          aura.addColorStop(0, '#ffffff');
          aura.addColorStop(0.45, proj.color);
          aura.addColorStop(1, 'rgba(244, 63, 94, 0)');
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(0, 0, sz * 0.55, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          const daggerLen = Math.max(14, 28 * baseSizeNorm);
          const daggerWidth = Math.max(4, 9 * baseSizeNorm);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const daggerGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, daggerLen * 0.85);
          daggerGlow.addColorStop(0, '#ffffff');
          daggerGlow.addColorStop(0.4, proj.glow);
          daggerGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = daggerGlow;
          ctx.beginPath();
          ctx.arc(0, 0, daggerLen * 0.85, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = proj.color;
          ctx.beginPath();
          ctx.moveTo(daggerLen * 0.6, 0);
          ctx.lineTo(-daggerLen * 0.4, -daggerWidth * 0.5);
          ctx.lineTo(-daggerLen * 0.6, 0);
          ctx.lineTo(-daggerLen * 0.4, daggerWidth * 0.5);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(daggerLen * 0.45, 0);
          ctx.lineTo(-daggerLen * 0.2, -daggerWidth * 0.25);
          ctx.lineTo(-daggerLen * 0.4, 0);
          ctx.lineTo(-daggerLen * 0.2, daggerWidth * 0.25);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      },
    });
  }

  // Area Effects (Crisp Illustrated Elemental VFX Billboards)
  for (const a of state.areas) {
    if (a.kind === 'blink_line') {
      const p1 = projectPoint(a.x, a.y, 34, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal);
      const p2 = projectPoint(
        a.x2 ?? a.x,
        a.y2 ?? a.y,
        34,
        player.x,
        player.y,
        eyeH,
        cosY,
        sinY,
        cx,
        horizonY,
        focal
      );
      if (p1 && p2) {
        drawables.push({
          depth: Math.min(p1.depth, p2.depth),
          draw: () => {
            ctx.save();
            ctx.globalAlpha = Math.max(0, a.life / a.maxLife);
            ctx.strokeStyle = a.color;
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.moveTo(p1.sx, p1.sy);
            ctx.lineTo(p2.sx, p2.sy);
            ctx.stroke();
            ctx.restore();
          },
        });
      }
      continue;
    }

    const pr = projectPoint(a.x, a.y, 0, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal);
    if (!pr) continue;
    drawables.push({
      depth: pr.depth,
      draw: () => {
        const s = pr.scale;
        const prog = 1 - Math.max(0, a.life / Math.max(0.01, a.maxLife));
        const { scale, alpha } = popHoldFade(prog);
        ctx.save();
        ctx.globalAlpha = alpha;
        if (a.kind === 'thunder' && a.triggered) {
          if (thunderImg) {
            const h = Math.min(viewH * 0.48, Math.max(120, a.radius * 3.2 * s) * scale);
            const w = Math.min(viewW * 0.38, Math.max(70, a.radius * 2.1 * s) * scale);
            ctx.drawImage(thunderImg, pr.sx - w / 2, pr.sy - h * 0.85, w, h);
          } else {
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = Math.max(3, 10 * s);
            ctx.beginPath();
            ctx.moveTo(pr.sx, -20);
            ctx.lineTo(pr.sx, pr.sy);
            ctx.stroke();
          }
        } else if (a.kind === 'meteor') {
          // Volcanic Hellfire Pillar erupting straight UP from the ground
          const baseSx = pr.sx;
          const baseSy = pr.sy; // Exact ground contact point (wz = 0)

          if (!a.triggered && a.delay > 0) {
            // Pre-eruption ground warning: pulsating volcanic cracks on the ground
            const warmProg = 1 - a.delay / Math.max(0.01, a.maxDelay || 0.36);
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = 0.5 + warmProg * 0.5;

            // Ground magma oval glow
            ctx.save();
            ctx.translate(baseSx, baseSy);
            ctx.scale(1, 0.36);
            const rGlow = Math.max(20, a.radius * 1.5 * s);
            const mGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, rGlow);
            mGrad.addColorStop(0, '#ffffff');
            mGrad.addColorStop(0.35, '#facc15');
            mGrad.addColorStop(0.7, '#ea580c');
            mGrad.addColorStop(1, 'rgba(234, 88, 12, 0)');
            ctx.fillStyle = mGrad;
            ctx.beginPath();
            ctx.arc(0, 0, rGlow, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // Sputtering embers rising slightly from the ground fissures
            for (let i = 0; i < 6; i++) {
              const ep = (warmProg * 2 + i * 0.22) % 1;
              const ex = baseSx + Math.sin(i * 4.3 + elapsed * 8) * (a.radius * 0.6 * s);
              const ey = baseSy - ep * 45 * s;
              ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#f97316';
              ctx.beginPath();
              ctx.arc(ex, ey, Math.max(1.2, 3.2 * (1 - ep) * s), 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          } else if (a.triggered) {
            // FULL ERUPTION: Raging pillar of hellfire roaring from ground UP into the sky
            const eruptionLifeProg = 1 - a.life / Math.max(0.01, a.maxLife);
            const burstSpeed = Math.min(1, eruptionLifeProg / 0.15); // Rapid initial blast upward
            const burstEase = Math.sin(burstSpeed * Math.PI * 0.5);
            const maxFlameHeight = Math.min(viewH * 0.78, Math.max(160, a.radius * 3.8 * s));
            const flameH = maxFlameHeight * (0.35 + 0.65 * burstEase) * scale;
            const flameW = Math.min(viewW * 0.44, Math.max(48, a.radius * 2.2 * s)) * scale;

            ctx.save();
            ctx.globalCompositeOperation = 'lighter';

            // 1. Ground Rupture Base Oval (anchored flat on the courtyard floor)
            ctx.save();
            ctx.translate(baseSx, baseSy);
            ctx.scale(1, 0.35);
            const baseGlow = ctx.createRadialGradient(0, 0, 4, 0, 0, flameW * 0.85);
            baseGlow.addColorStop(0, '#ffffff');
            baseGlow.addColorStop(0.28, '#fef08a');
            baseGlow.addColorStop(0.65, '#ea580c');
            baseGlow.addColorStop(1, 'rgba(234, 88, 12, 0)');
            ctx.fillStyle = baseGlow;
            ctx.beginPath();
            ctx.arc(0, 0, flameW * 0.85, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // 2. Vertical Roaring Flame Geyser / Pillar (bottom at baseSy, rising to baseSy - flameH)
            const pillarGrad = ctx.createLinearGradient(baseSx, baseSy, baseSx, baseSy - flameH);
            pillarGrad.addColorStop(0, '#ffffff'); // blinding white-hot volcanic rupture at ground
            pillarGrad.addColorStop(0.18, '#fde047'); // molten gold
            pillarGrad.addColorStop(0.55, '#f97316'); // blazing orange
            pillarGrad.addColorStop(0.88, '#e11d48'); // crimson tips
            pillarGrad.addColorStop(1, 'rgba(225, 29, 72, 0)'); // dissipating heat into atmosphere

            // Turbulent multi-wave column path
            const wave1 = Math.sin(elapsed * 16) * flameW * 0.08;
            const wave2 = Math.cos(elapsed * 14) * flameW * 0.09;
            const wave3 = Math.sin(elapsed * 20 + 1) * flameW * 0.06;

            ctx.fillStyle = pillarGrad;
            ctx.beginPath();
            // Start at bottom-left ground
            ctx.moveTo(baseSx - flameW * 0.44, baseSy);
            // Left undulating edge rising to top
            ctx.quadraticCurveTo(
              baseSx - flameW * 0.42 + wave1,
              baseSy - flameH * 0.35,
              baseSx - flameW * 0.28 + wave2,
              baseSy - flameH * 0.7
            );
            ctx.lineTo(baseSx - flameW * 0.08 + wave3, baseSy - flameH);
            // Top flame tongues
            ctx.lineTo(baseSx + wave1 * 0.5, baseSy - flameH * 1.05);
            ctx.lineTo(baseSx + flameW * 0.08 + wave2, baseSy - flameH);
            // Right undulating edge dropping to ground
            ctx.quadraticCurveTo(
              baseSx + flameW * 0.28 + wave3,
              baseSy - flameH * 0.7,
              baseSx + flameW * 0.42 + wave1,
              baseSy - flameH * 0.35
            );
            ctx.lineTo(baseSx + flameW * 0.44, baseSy);
            ctx.closePath();
            ctx.fill();

            // 3. Inner White-Hot Intense Plasma Core
            const coreW = flameW * 0.44;
            const coreH = flameH * 0.82;
            const coreGrad = ctx.createLinearGradient(baseSx, baseSy, baseSx, baseSy - coreH);
            coreGrad.addColorStop(0, '#ffffff');
            coreGrad.addColorStop(0.35, '#fef08a');
            coreGrad.addColorStop(0.75, '#f97316');
            coreGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');

            ctx.fillStyle = coreGrad;
            ctx.beginPath();
            ctx.moveTo(baseSx - coreW * 0.48, baseSy);
            ctx.quadraticCurveTo(
              baseSx - coreW * 0.38 - wave2 * 0.5,
              baseSy - coreH * 0.45,
              baseSx,
              baseSy - coreH
            );
            ctx.quadraticCurveTo(
              baseSx + coreW * 0.38 + wave1 * 0.5,
              baseSy - coreH * 0.45,
              baseSx + coreW * 0.48,
              baseSy
            );
            ctx.closePath();
            ctx.fill();

            // 4. If fire sprite is loaded, blend stylized flame texture anchored to ground
            if (fireImg) {
              const szW = flameW * 1.35;
              const szH = flameH * 1.08;
              ctx.globalAlpha = 0.65 * alpha;
              ctx.drawImage(fireImg, baseSx - szW / 2, baseSy - szH, szW, szH);
              ctx.globalAlpha = alpha;
            }

            // 5. Fiery Embers & Molten Shards Shooting Upward from Ground
            const sparkCount = 14;
            for (let i = 0; i < sparkCount; i++) {
              const spCycle = (elapsed * 3.8 + i * 0.09) % 1;
              const spX = baseSx + Math.sin(i * 5.2 + elapsed * 7) * (flameW * 0.48 * (0.35 + spCycle * 0.65));
              const spY = baseSy - spCycle * (flameH * 1.25);
              const spR = Math.max(1.4, 4.2 * (1 - spCycle) * s);
              ctx.fillStyle = i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#fef08a' : '#f97316';
              ctx.beginPath();
              ctx.arc(spX, spY, spR, 0, Math.PI * 2);
              ctx.fill();
            }

            ctx.restore();
          }
        } else if (a.kind === 'vortex') {
          if (waterImg) {
            const sz = Math.min(viewW * 0.42, Math.max(40, a.radius * 1.9 * s));
            ctx.globalAlpha = Math.min(1, (a.life / a.maxLife) * 3.5) * 0.94;
            ctx.translate(pr.sx, pr.sy - sz * 0.14);
            ctx.scale(1, 0.42);
            ctx.rotate(elapsed * 2.2);
            ctx.drawImage(waterImg, -sz / 2, -sz / 2, sz, sz);
          }
        } else if (a.kind === 'frost' && a.triggered) {
          if (iceImg) {
            const sz = Math.min(viewW * 0.42, Math.max(40, a.radius * 1.9 * s) * scale);
            ctx.drawImage(iceImg, pr.sx - sz / 2, pr.sy - sz * 0.62, sz, sz);
          }
        } else if (a.kind === 'burst' && a.triggered) {
          if (shadowImg) {
            const sz = Math.min(viewW * 0.42, Math.max(40, a.radius * 1.9 * s) * scale);
            ctx.drawImage(shadowImg, pr.sx - sz / 2, pr.sy - sz * 0.58, sz, sz);
          }
        } else if (a.kind === 'necromancy') {
          drawFloorCircle(a.x, a.y, a.radius * scale, '#34d399', 2.8, 'rgba(16, 185, 129, 0.24)', 24);
          ctx.globalCompositeOperation = 'lighter';
          for (let wi = 0; wi < 6; wi++) {
            const wp = (elapsed * 1.8 + wi * 0.16) % 1;
            const wx = pr.sx + Math.sin(elapsed * 5 + wi * 2) * (a.radius * 0.5 * s);
            const wy = pr.sy - wp * 120 * s;
            ctx.fillStyle = wi % 2 === 0 ? '#34d399' : '#c084fc';
            ctx.beginPath();
            ctx.arc(wx, wy, Math.max(2, 5 * (1 - wp) * s), 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (a.kind === 'cold_wind') {
          const ang = a.angle ?? 0;
          const len = a.length ?? 290;
          const width = a.width ?? 116;
          const fade = Math.min(1, a.life / 0.8);
          ctx.globalAlpha = fade;
          drawFloorRect(
            a.x,
            a.y,
            ang,
            len,
            width,
            'rgba(103, 232, 249, 0.85)',
            2.4,
            'rgba(34, 211, 238, 0.26)'
          );
          // 3D icy wind ribbons rushing forward inside corridor
          ctx.globalCompositeOperation = 'lighter';
          for (let ri = 0; ri < 5; ri++) {
            const distAlong = ((elapsed * 220 + ri * 60) % len);
            const latOff = ((ri - 2) / 2.4) * width * 0.42;
            const rx1 = a.x + Math.cos(ang) * distAlong - Math.sin(ang) * latOff;
            const ry1 = a.y + Math.sin(ang) * distAlong + Math.cos(ang) * latOff;
            const rx2 = rx1 + Math.cos(ang) * 44;
            const ry2 = ry1 + Math.sin(ang) * 44;
            const p1 = projectPoint(rx1, ry1, 18 + (ri % 2) * 14, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal);
            const p2 = projectPoint(rx2, ry2, 18 + (ri % 2) * 14, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal);
            if (p1 && p2) {
              ctx.strokeStyle = 'rgba(207, 250, 254, 0.78)';
              ctx.lineWidth = Math.max(1.5, 3 * p1.scale);
              ctx.beginPath();
              ctx.moveTo(p1.sx, p1.sy);
              ctx.lineTo(p2.sx, p2.sy);
              ctx.stroke();
            }
          }
        } else if (a.kind === 'bone_aura_pulse') {
          const rPulse = a.radius * (0.28 + prog * 0.72);
          drawFloorCircle(a.x, a.y, rPulse, '#ff2a4b', 4, 'rgba(220, 38, 38, 0.24)', 30);
          drawFloorCircle(a.x, a.y, rPulse * 0.72, '#fecaca', 2.4, undefined, 24);
        } else if (a.kind === 'blood_rain_burst' || a.kind === 'ally_bone_spikes') {
          const isAllySpike = a.kind === 'ally_bone_spikes';
          const tipColor = isAllySpike ? '#10b981' : '#ef4444';
          const rise = prog < 0.24 ? prog / 0.24 : prog > 0.78 ? Math.max(0, (1 - prog) / 0.22) : 1;

          drawFloorCircle(
            a.x,
            a.y,
            a.radius * 0.9,
            tipColor,
            3.5,
            isAllySpike ? 'rgba(16, 185, 129, 0.28)' : 'rgba(220, 38, 38, 0.34)',
            24
          );

          const seed = a.seed ?? 1.7;
          const spikeCount = 7;
          for (let si = 0; si < spikeCount; si++) {
            const frac = si / (spikeCount - 1) - 0.5;
            const sx = pr.sx + (frac * a.radius * 1.05 + Math.sin(seed + si * 3.1) * 8) * s;
            const tilt = frac * 0.38 + Math.sin(seed + si) * 0.1;
            const maxH = (si === 3 ? 115 : 74 + ((si * 19) % 30)) * s;
            const h = Math.max(4, maxH * rise);
            const baseW = (si === 3 ? 15 : 10) * s;

            ctx.save();
            ctx.translate(sx, pr.sy);
            ctx.rotate(tilt);

            ctx.fillStyle = '#f8fafc';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = Math.max(1.2, 1.8 * s);
            ctx.beginPath();
            ctx.moveTo(-baseW, 2);
            ctx.lineTo(0, -h);
            ctx.lineTo(0, 2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#cbd5e1';
            ctx.beginPath();
            ctx.moveTo(0, 2);
            ctx.lineTo(0, -h);
            ctx.lineTo(baseW, 2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = tipColor;
            ctx.beginPath();
            ctx.moveTo(-baseW * 0.34, -h * 0.66);
            ctx.lineTo(0, -h);
            ctx.lineTo(baseW * 0.34, -h * 0.66);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        }
        ctx.restore();
      },
    });
  }

  // Particles
  for (const pt of state.particles) {
    const pr = projectPoint(pt.x, pt.y, 26, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal);
    if (!pr || pr.depth > 950) continue;
    drawables.push({
      depth: pr.depth,
      draw: () => {
        ctx.save();
        if (pt.additive) ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = pt.alpha;
        ctx.fillStyle = pt.color;
        const r = Math.max(1.5, pt.size * pr.scale * 1.15);
        ctx.beginPath();
        ctx.arc(pr.sx, pr.sy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      },
    });
  }

  // Sort back-to-front!
  drawables.sort((a, b) => b.depth - a.depth);
  for (const item of drawables) item.draw();

  // Floating Damage & Skill Callout Texts
  ctx.textAlign = 'center';
  for (const ft of state.texts) {
    const pr = projectPoint(ft.x, ft.y, 76, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal);
    if (!pr) continue;
    const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
    const fsz = Math.max(12, Math.min(24, ft.size * pr.scale * 0.9));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `700 ${fsz}px "Be Vietnam Pro", system-ui, sans-serif`;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.lineWidth = 3.5;
    ctx.strokeText(ft.text, pr.sx, pr.sy);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, pr.sx, pr.sy);
    ctx.restore();
  }

  // Dynamic first-person slash waves (originating from weapon tip sweeping upward across crosshair)
  for (const sl of state.slashes) {
    const p = 1 - sl.life / Math.max(0.01, sl.maxLife);
    const { scale: animScale, alpha } = popHoldFade(p);
    const distToPlayer = Math.hypot(sl.x - player.x, sl.y - player.y);

    if (distToPlayer > 85) {
      // Monster or distant impact slash projected in 3D world space
      const pr = projectPoint(sl.x, sl.y, 28, player.x, player.y, eyeH, cosY, sinY, cx, horizonY, focal);
      if (pr) {
        ctx.save();
        ctx.globalAlpha = alpha * 0.9;
        ctx.translate(pr.sx, pr.sy);
        if (sl.flip) ctx.scale(-1, 1);
        ctx.strokeStyle = sl.color;
        ctx.lineWidth = Math.max(2, 6 * pr.scale);
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(10, sl.radius * pr.scale * animScale), -0.85, 0.85);
        ctx.stroke();
        ctx.restore();
      }
      continue;
    }

    // Hero's first-person sword slash sweeping from weapon tip upward through crosshair
    const startX = anchors.swordTipX;
    const startY = anchors.swordTipY;
    const aimX = anchors.crosshairX;
    const aimY = anchors.crosshairY;
    const dx = aimX - startX;
    const dy = aimY - startY;

    const sweepProg = Math.sin(Math.min(1, p * 1.35) * Math.PI * 0.5);
    const flipSign = sl.flip ? 1 : -1;
    const lateralOffset = flipSign * (1 - sweepProg) * 65 * anchors.scale;
    const slashCenterSx = startX + dx * (0.35 + sweepProg * 0.72) + lateralOffset;
    const slashCenterSy = startY + dy * (0.35 + sweepProg * 0.72);
    const cutAngle = Math.atan2(dy, dx) + (sl.flip ? 0.38 : -0.38) + (p - 0.5) * 0.45;

    ctx.save();
    ctx.globalAlpha = alpha * 0.94;

    // 1. Luminous curved motion trail ribbon connecting blade tip to slash wave
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const trailGrad = ctx.createLinearGradient(startX, startY, slashCenterSx, slashCenterSy);
    trailGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    trailGrad.addColorStop(0.4, sl.color);
    trailGrad.addColorStop(1, '#ffffff');
    ctx.strokeStyle = trailGrad;
    ctx.lineWidth = Math.max(2.5, (sl.heavy ? 8.5 : 5.5) * animScale * anchors.scale);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(
      startX + dx * 0.45 + flipSign * 45 * anchors.scale,
      startY + dy * 0.35,
      slashCenterSx,
      slashCenterSy
    );
    ctx.stroke();
    ctx.restore();

    // 2. Crescent blade slash wave
    ctx.translate(slashCenterSx, slashCenterSy);
    ctx.rotate(cutAngle);
    if (sl.flip) ctx.scale(-1, 1);

    const sz = Math.min(viewW, viewH) * (sl.heavy ? 0.72 : 0.58) * animScale;
    const isAngelSlash = sl.color === '#fef08a' || sl.secondary === '#38bdf8';
    if (isAngelSlash) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = Math.max(6, 18 * anchors.scale);
      ctx.beginPath();
      ctx.arc(0, 0, sz * 0.48, -1.12, 1.12);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(254, 240, 138, 0.98)';
      ctx.lineWidth = Math.max(4, 11 * anchors.scale);
      ctx.beginPath();
      ctx.arc(0, 0, sz * 0.47, -1.08, 1.08);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2, 5 * anchors.scale);
      ctx.beginPath();
      ctx.arc(0, 0, sz * 0.46, -1.02, 1.02);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.strokeStyle = sl.color;
      ctx.lineWidth = Math.max(3, 8 * anchors.scale);
      ctx.beginPath();
      ctx.arc(0, 0, sz * 0.46, -1.1, 1.1);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.5, 3.5 * anchors.scale);
      ctx.stroke();
    }

    // 3. Trailing spark specks along the cut
    if (p < 0.65) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) {
        const spAngle = -0.8 + i * 0.5;
        const spR = sz * 0.44;
        const spX = Math.cos(spAngle) * spR + (Math.random() - 0.5) * 16;
        const spY = Math.sin(spAngle) * spR + (Math.random() - 0.5) * 16;
        ctx.fillStyle = i % 2 === 0 ? '#ffffff' : sl.color;
        ctx.beginPath();
        ctx.arc(spX, spY, 2.5 * anchors.scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  ctx.restore();

  // 6. Screen Flash & Atmospheric Vignette
  if (state.screenFlash > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = state.screenFlash * 0.42;
    ctx.fillStyle = state.screenFlashColor;
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.restore();
  }

  const vig = ctx.createRadialGradient(
    viewW / 2,
    viewH / 2,
    Math.min(viewW, viewH) * 0.34,
    viewW / 2,
    viewH / 2,
    Math.max(viewW, viewH) * 0.74
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(8,10,16,0.5)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, viewW, viewH);

  // 7. Foreground First-Person Hand Holding "Hắc Kiếm Đỏ"
  drawFirstPersonSword(ctx, state, bobX, bobY);

  // 8. Center Crosshair Reticle
  drawCrosshair(ctx, cx, viewH * 0.49, alignedMonsterInCrosshair, state.swordSwingTimer > 0);

  // 9. Compact Circular Mini-Radar (Desktop only, bottom-left)
  if (viewW >= 640) {
    drawMiniRadar(ctx, state);
  }
}

function drawFirstPersonSword(
  ctx: CanvasRenderingContext2D,
  state: FirstPersonSceneState,
  bobX: number,
  bobY: number
) {
  const { viewW, viewH, player, elapsed, heroCastTimer, heroCastColor, swordSwingColor } = state;
  const scale = Math.max(0.72, Math.min(1.18, Math.min(viewW, viewH) / 720));

  // Optional left-hand casting sigil when casting skills
  if (heroCastTimer > 0) {
    const ct = Math.min(1, heroCastTimer / 0.52);
    const lx = viewW * 0.24 - bobX * 0.8;
    const ly = viewH * 0.74 + (1 - ct) * 65 + bobY * 0.7;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.globalCompositeOperation = 'lighter';
    const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 96 * scale);
    aura.addColorStop(0, '#ffffff');
    aura.addColorStop(0.35, heroCastColor);
    aura.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = aura;
    ctx.globalAlpha = ct * 0.85;
    ctx.beginPath();
    ctx.arc(0, 0, 96 * scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = heroCastColor;
    ctx.lineWidth = 3 * scale;
    ctx.rotate(elapsed * 5);
    ctx.beginPath();
    ctx.arc(0, 0, 46 * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeRect(-26 * scale, -26 * scale, 52 * scale, 52 * scale);
    ctx.restore();
  }

  // Right-hand Hắc Kiếm Đỏ viewmodel
  let swingX = 0;
  let swingY = 0;
  let swingRot = -0.34;
  let swingScale = 1;
  let glowStrength = 0.45 + Math.sin(elapsed * 4.5) * 0.14;

  if (player.attackTimer > 0 && player.attackDuration > 0) {
    const prog = 1 - player.attackTimer / player.attackDuration;
    const ease = Math.sin(Math.min(1, prog * 1.15) * Math.PI);
    glowStrength = 1;
    if (player.activeAttackStep === 0) {
      // Right-to-left diagonal slash
      swingX = -ease * 270 * scale;
      swingY = ease * 78 * scale;
      swingRot = -0.34 - ease * 1.55;
      swingScale = 1 + ease * 0.16;
    } else if (player.activeAttackStep === 1) {
      // Reverse backhand sweep
      swingX = (prog < 0.3 ? 1 : -1) * ease * 180 * scale - 90 * scale * ease;
      swingY = -ease * 30 * scale;
      swingRot = -1.65 + ease * 2.05;
      swingScale = 1 + ease * 0.14;
    } else {
      // Heavy overhead finisher slam
      swingX = -135 * scale * ease;
      swingY = -120 * scale * Math.sin(Math.min(1, prog * 2) * Math.PI * 0.5) + ease * 220 * scale;
      swingRot = 0.15 - ease * 1.38;
      swingScale = 1 + ease * 0.28;
    }
  } else if (heroCastTimer > 0) {
    const ct = Math.min(1, heroCastTimer / 0.52);
    swingY = -28 * scale * ct;
    swingRot = -0.18 + Math.sin(elapsed * 18) * 0.04;
    glowStrength = 0.95;
  }

  const idleBreath = Math.sin(elapsed * 2.6) * 6 * scale;
  const handX = viewW * 0.78 + bobX * 1.1 + swingX;
  const handY = viewH * 0.94 + bobY * 1.2 + idleBreath + swingY;

  const rightHandItem = state.equippedGear?.rightHand ?? null;
  const leftHandItem = state.equippedGear?.leftHand ?? null;
  const isHandShield = (it: EquipmentItem | null) =>
    it?.weaponKind === 'small_shield' ||
    it?.weaponKind === 'heavy_shield' ||
    it?.visualId === 'bone_shield' ||
    it?.visualId === 'bone_heavy_shield';
  const isHandBook = (it: EquipmentItem | null) =>
    it?.weaponKind === 'spellbook' || it?.visualId === 'bone_spellbook';
  const equippedWeapon =
    rightHandItem && !isHandShield(rightHandItem) && !isHandBook(rightHandItem)
      ? rightHandItem
      : leftHandItem && !isHandShield(leftHandItem) && !isHandBook(leftHandItem)
        ? leftHandItem
        : null;
  const equippedArmor = state.equippedGear?.armor ?? null;
  const activeShield = isHandShield(leftHandItem)
    ? leftHandItem
    : isHandShield(rightHandItem)
      ? rightHandItem
      : null;
  const isBoneShield = Boolean(activeShield);
  const isHeavyShield =
    activeShield?.weaponKind === 'heavy_shield' ||
    activeShield?.visualId === 'bone_heavy_shield';
  const bodyArmor = equippedArmor;
  const bladePrimary = equippedWeapon ? equippedWeapon.primaryColor : '#64748b';
  const bladeAccent = equippedWeapon ? equippedWeapon.accentColor : '#e2e8f0';

  // Left-hand Shield viewmodel (small shield or heavy front shield)
  if (isBoneShield && activeShield) {
    const shieldX = (isHeavyShield ? viewW * 0.28 : viewW * 0.16) - bobX * 0.9;
    const shieldY = (isHeavyShield ? viewH * 0.84 : viewH * 0.88) + bobY * 1.1 + idleBreath * 0.8;
    const cols = activeShield.boneColors ?? [];
    const colHex = (i: number, fb: string) => (cols[i] ? BONE_TIER_META[cols[i]].color : fb);

    ctx.save();
    ctx.translate(shieldX, shieldY);
    ctx.rotate(isHeavyShield ? 0.04 : 0.14);
    const shieldScale = isHeavyShield ? scale * 1.32 : scale * 1.08;
    ctx.scale(shieldScale, shieldScale);

    if (activeShield.redGlow) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, -110, 96, 130, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Iron spine
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-14, -220, 28, 224, 10);
    ctx.fill();
    ctx.stroke();

    // 6 bone shield plates (L0,L1,L2 and R0,R1,R2)
    for (let r = 0; r < 3; r++) {
      const py = -210 + r * 68;
      const taper = r === 2 ? 16 : 0;
      ctx.fillStyle = colHex(r, activeShield.primaryColor);
      ctx.beginPath();
      ctx.roundRect(-84 + taper, py, 68 - taper, 58, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = colHex(3 + r, activeShield.accentColor);
      ctx.beginPath();
      ctx.roundRect(16, py, 68 - taper, 58, 10);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.translate(handX, handY);
  ctx.rotate(swingRot);
  ctx.scale(scale * swingScale, scale * swingScale);

  // Outer blade energy aura (subtle for novice, vivid when weapon equipped)
  if (equippedWeapon || player.attackTimer > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const bladeGlow = ctx.createLinearGradient(0, -390, 0, -40);
    bladeGlow.addColorStop(0, equippedWeapon ? bladeAccent : swordSwingColor);
    bladeGlow.addColorStop(0.55, equippedWeapon ? bladeAccent : '#cbd5e1');
    bladeGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.globalAlpha = glowStrength * (equippedWeapon ? 0.62 : 0.25);
    ctx.fillStyle = bladeGlow;
    ctx.beginPath();
    ctx.moveTo(-26, -65);
    ctx.lineTo(-10, -412);
    ctx.lineTo(14, -418);
    ctx.lineTo(28, -65);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Blade body (Multi-color Bone Weapon segments vs Default Blade)
  const boneCols = equippedWeapon?.boneColors;
  if (boneCols && boneCols.length >= 3) {
    const colHex = (i: number, fb: string) => (boneCols[i] ? BONE_TIER_META[boneCols[i]].color : fb);
    if (equippedWeapon?.visualId === 'bone_sword') {
      // Base [2] -> Mid [1] -> Tip [0]
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.6;

      ctx.fillStyle = colHex(2, bladePrimary);
      ctx.beginPath();
      ctx.moveTo(-20, -72);
      ctx.lineTo(-17, -172);
      ctx.lineTo(19, -172);
      ctx.lineTo(21, -72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = colHex(1, bladePrimary);
      ctx.beginPath();
      ctx.moveTo(-17, -172);
      ctx.lineTo(-14, -285);
      ctx.lineTo(18, -285);
      ctx.lineTo(19, -172);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = colHex(0, bladeAccent);
      ctx.beginPath();
      ctx.moveTo(-14, -285);
      ctx.lineTo(-11, -356);
      ctx.lineTo(2, -406);
      ctx.lineTo(18, -348);
      ctx.lineTo(18, -285);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (equippedWeapon?.visualId === 'bone_greataxe') {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.8;
      // Lower & upper shaft [4], [3]
      ctx.fillStyle = colHex(4, bladePrimary);
      ctx.beginPath();
      ctx.roundRect(-12, -200, 24, 140, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = colHex(3, bladePrimary);
      ctx.beginPath();
      ctx.roundRect(-13, -340, 26, 145, 8);
      ctx.fill();
      ctx.stroke();

      // Left [0], Right [2], Center crown [1]
      ctx.fillStyle = colHex(0, bladeAccent);
      ctx.beginPath();
      ctx.moveTo(-16, -402);
      ctx.quadraticCurveTo(-110, -372, -104, -268);
      ctx.quadraticCurveTo(-52, -262, -16, -296);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = colHex(2, bladeAccent);
      ctx.beginPath();
      ctx.moveTo(16, -402);
      ctx.quadraticCurveTo(110, -372, 104, -268);
      ctx.quadraticCurveTo(52, -262, 16, -296);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = colHex(1, bladeAccent);
      ctx.beginPath();
      ctx.roundRect(-24, -408, 48, 108, 12);
      ctx.fill();
      ctx.stroke();
    } else {
      // Y-shape Bone Staff [0]=left horn, [1]=right horn, [2]=upper shaft, [3]=lower shaft
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.6;
      ctx.fillStyle = colHex(3, bladePrimary);
      ctx.beginPath();
      ctx.roundRect(-11, -195, 22, 135, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = colHex(2, bladePrimary);
      ctx.beginPath();
      ctx.roundRect(-12, -320, 24, 130, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = colHex(0, bladeAccent);
      ctx.beginPath();
      ctx.moveTo(-12, -298);
      ctx.quadraticCurveTo(-76, -346, -72, -412);
      ctx.quadraticCurveTo(-36, -386, -4, -318);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = colHex(1, bladeAccent);
      ctx.beginPath();
      ctx.moveTo(12, -298);
      ctx.quadraticCurveTo(76, -346, 72, -412);
      ctx.quadraticCurveTo(36, -386, 4, -318);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (equippedWeapon?.visualId === ANGEL_SWORD_VISUAL_ID) {
    // Thánh Kiếm Thiên Thần first-person viewmodel: radiant golden-ivory blade + cyan fuller + angel wing guard
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const angelAura = ctx.createRadialGradient(0, -240, 12, 0, -240, 190);
    angelAura.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
    angelAura.addColorStop(0.42, 'rgba(254, 240, 138, 0.36)');
    angelAura.addColorStop(0.78, 'rgba(56, 189, 248, 0.2)');
    angelAura.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = angelAura;
    ctx.beginPath();
    ctx.ellipse(0, -240, 74, 190, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const bladeGrad = ctx.createLinearGradient(-22, 0, 22, 0);
    bladeGrad.addColorStop(0, '#fef08a');
    bladeGrad.addColorStop(0.48, '#ffffff');
    bladeGrad.addColorStop(0.72, '#fef9c3');
    bladeGrad.addColorStop(1, '#38bdf8');
    ctx.fillStyle = bladeGrad;
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-22, -72);
    ctx.lineTo(-15, -350);
    ctx.lineTo(2, -418);
    ctx.lineTo(19, -346);
    ctx.lineTo(23, -72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing cyan-white divine fuller core
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(1, -86);
    ctx.lineTo(2, -370);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(1, -86);
    ctx.lineTo(2, -386);
    ctx.stroke();
  } else {
    const bladeMetal = ctx.createLinearGradient(-18, 0, 18, 0);
    bladeMetal.addColorStop(0, equippedWeapon ? bladePrimary : '#475569');
    bladeMetal.addColorStop(0.45, equippedWeapon ? '#333b4a' : '#94a3b8');
    bladeMetal.addColorStop(0.65, equippedWeapon ? bladePrimary : '#64748b');
    bladeMetal.addColorStop(1, bladeAccent);
    ctx.fillStyle = bladeMetal;
    ctx.beginPath();
    ctx.moveTo(-19, -72);
    ctx.lineTo(-11, -356);
    ctx.lineTo(2, -406);
    ctx.lineTo(18, -348);
    ctx.lineTo(21, -72);
    ctx.closePath();
    ctx.fill();

    // Luminous edge
    ctx.strokeStyle = bladeAccent;
    ctx.lineWidth = equippedWeapon ? 3.2 : 2;
    ctx.beginPath();
    ctx.moveTo(21, -72);
    ctx.lineTo(18, -348);
    ctx.lineTo(2, -406);
    ctx.stroke();

    // Fuller core
    ctx.fillStyle = equippedWeapon ? '#fef08a' : '#f1f5f9';
    ctx.globalAlpha = 0.65 * glowStrength;
    ctx.beginPath();
    ctx.moveTo(-2, -92);
    ctx.lineTo(0, -345);
    ctx.lineTo(4, -345);
    ctx.lineTo(4, -92);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Elemental Tip Ignition Flare & Sparks shooting upward toward crosshair
  if (heroCastTimer > 0 || player.attackTimer > 0) {
    const flareCol = heroCastTimer > 0 ? heroCastColor : equippedWeapon ? bladeAccent : swordSwingColor;
    const intensity = heroCastTimer > 0 ? Math.min(1, heroCastTimer / 0.38) : Math.min(1, player.attackTimer / 0.15);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const tipR = (16 + Math.sin(elapsed * 24) * 5) * intensity;
    const tipGlow = ctx.createRadialGradient(2, -406, 2, 2, -406, tipR * 2.5);
    tipGlow.addColorStop(0, '#ffffff');
    tipGlow.addColorStop(0.35, flareCol);
    tipGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = tipGlow;
    ctx.beginPath();
    ctx.arc(2, -406, tipR * 2.5, 0, Math.PI * 2);
    ctx.fill();

    const sparkCount = 6;
    for (let i = 0; i < sparkCount; i++) {
      const spPhase = elapsed * 14 + i * 1.05;
      const spDist = (10 + ((i * 18 + Math.floor(elapsed * 60)) % 52)) * intensity;
      const spWobble = Math.sin(spPhase) * (8 + spDist * 0.15);
      const spX = 2 + spWobble;
      const spY = -406 - spDist;
      const spR = Math.max(1.4, 3.4 * (1 - spDist / 60));
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : flareCol;
      ctx.beginPath();
      ctx.arc(spX, spY, spR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Crossguard
  if (equippedWeapon?.visualId === ANGEL_SWORD_VISUAL_ID) {
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -80);
    ctx.lineTo(-76, -108);
    ctx.lineTo(-56, -64);
    ctx.lineTo(-26, -50);
    ctx.lineTo(0, -48);
    ctx.lineTo(26, -50);
    ctx.lineTo(56, -64);
    ctx.lineTo(76, -108);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-60, -88, 7, 0, Math.PI * 2);
    ctx.arc(60, -88, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = equippedWeapon ? '#1f2430' : '#475569';
    ctx.strokeStyle = equippedWeapon ? bladeAccent : '#cbd5e1';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-58, -60);
    ctx.lineTo(-28, -80);
    ctx.lineTo(0, -64);
    ctx.lineTo(28, -80);
    ctx.lineTo(62, -62);
    ctx.lineTo(44, -46);
    ctx.lineTo(0, -56);
    ctx.lineTo(-42, -46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Crossguard gem
  ctx.fillStyle = bladeAccent;
  ctx.beginPath();
  ctx.moveTo(0, -76);
  ctx.lineTo(11, -63);
  ctx.lineTo(0, -50);
  ctx.lineTo(-11, -63);
  ctx.closePath();
  ctx.fill();

  // Hilt wrap
  ctx.fillStyle = equippedWeapon?.visualId === ANGEL_SWORD_VISUAL_ID ? '#f8fafc' : '#271a20';
  ctx.fillRect(-10, -54, 20, 74);
  ctx.strokeStyle = bladeAccent;
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-10, -44 + i * 16);
    ctx.lineTo(10, -36 + i * 16);
    ctx.stroke();
  }

  // Hero's Hand & Forearm (Novice: bare skin + white t-shirt cuff; Equipped full armor: armored gauntlet!)
  ctx.fillStyle = bodyArmor ? bodyArmor.primaryColor : '#fde2cc';
  ctx.beginPath();
  ctx.roundRect(-24, -20, 48, 42, 12);
  ctx.fill();
  ctx.strokeStyle = bodyArmor ? bodyArmor.accentColor : '#d4a373';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = bodyArmor ? bodyArmor.primaryColor : '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(-18, 18);
  ctx.lineTo(28, 18);
  ctx.lineTo(68, 128);
  ctx.lineTo(6, 128);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = bodyArmor ? bodyArmor.accentColor : '#cbd5e1';
  ctx.stroke();

  ctx.fillStyle = bodyArmor ? bodyArmor.accentColor : '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(-12, 26);
  ctx.lineTo(26, 26);
  ctx.lineTo(34, 42);
  ctx.lineTo(-8, 42);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawCrosshair(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  locked: boolean,
  slashing: boolean
) {
  const gap = slashing ? 12 : locked ? 7 : 9;
  const len = locked ? 9 : 7;
  const color = locked ? '#fb7185' : 'rgba(248, 250, 252, 0.78)';
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = locked ? 2.2 : 1.7;

  // 4 short reticle ticks
  ctx.beginPath();
  ctx.moveTo(cx - gap - len, cy);
  ctx.lineTo(cx - gap, cy);
  ctx.moveTo(cx + gap, cy);
  ctx.lineTo(cx + gap + len, cy);
  ctx.moveTo(cx, cy - gap - len);
  ctx.lineTo(cx, cy - gap);
  ctx.moveTo(cx, cy + gap);
  ctx.lineTo(cx, cy + gap + len);
  ctx.stroke();

  // Center pinpoint
  ctx.fillStyle = locked ? '#fef08a' : '#f8fafc';
  ctx.beginPath();
  ctx.arc(cx, cy, locked ? 2.4 : 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMiniRadar(ctx: CanvasRenderingContext2D, state: FirstPersonSceneState) {
  const r = 46;
  const mx = 68;
  const my = state.viewH - 68;
  const { player, monsters, drops, pillars, worldW, worldH, fpYaw } = state;

  ctx.save();
  ctx.fillStyle = 'rgba(14, 18, 26, 0.78)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(mx, my, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Clip radar contents
  ctx.beginPath();
  ctx.arc(mx, my, r - 2, 0, Math.PI * 2);
  ctx.clip();

  const scale = (r * 1.9) / Math.max(worldW, worldH) * 1.45;
  const cos = Math.cos(fpYaw);
  const sin = Math.sin(fpYaw);

  const mapPt = (wx: number, wy: number) => {
    const dx = wx - player.x;
    const dy = wy - player.y;
    // Rotate so "forward" always points UP on the radar
    const depth = dx * cos + dy * sin;
    const lat = -dx * sin + dy * cos;
    return { x: mx + lat * scale, y: my - depth * scale };
  };

  // Forward sight cone
  ctx.fillStyle = 'rgba(244, 63, 94, 0.14)';
  ctx.beginPath();
  ctx.moveTo(mx, my);
  ctx.arc(mx, my, r, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55);
  ctx.closePath();
  ctx.fill();

  // Pillars
  ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
  for (const p of pillars) {
    const pt = mapPt(p.x, p.y);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dropped Skill & Equipment Orbs
  for (const d of drops) {
    const pt = mapPt(d.x, d.y);
    const r = d.equip ? d.equip.rarity : d.skill ? d.skill.rarity : 'common';
    ctx.fillStyle = RARITY_INFO[r].color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Monsters (4-tier color coded)
  for (const m of monsters) {
    if (!m.alive) continue;
    const pt = mapPt(m.x, m.y);
    ctx.fillStyle =
      m.tier === 'boss'
        ? '#ef4444'
        : m.tier === 'sub_boss'
        ? '#facc15'
        : m.tier === 'elite'
        ? '#60a5fa'
        : '#f8fafc';
    const sz = m.tier === 'boss' ? 5 : m.tier === 'sub_boss' ? 4.4 : m.tier === 'elite' ? 3.5 : 2.8;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, sz, 0, Math.PI * 2);
    ctx.fill();
  }

  // Citadel Landmarks on radar
  if (state.zone === 'citadel') {
    const st = mapPt(760, 500);
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(st.x, st.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    const bs = mapPt(BLACKSMITH_X, BLACKSMITH_Y);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(bs.x, bs.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    const gt = mapPt(worldW, CITADEL_GATE_Y);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(gt.x - 3, gt.y - 3, 6, 6);
    const tg = mapPt(18, TRAINING_GATE_CITADEL_Y);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(tg.x - 3, tg.y - 3, 6, 6);
    const fg = mapPt(FARM_GATE_CITADEL_X, worldH);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(fg.x - 3, fg.y - 3, 6, 6);
    const sg = mapPt(SMITHY_GATE_CITADEL_X, 24);
    ctx.fillStyle = '#fb923c';
    ctx.fillRect(sg.x - 3, sg.y - 3, 6, 6);
  } else if (state.zone === 'training') {
    const ex = mapPt(TRAINING_EXIT_GATE_X, TRAINING_EXIT_GATE_Y);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(ex.x - 3, ex.y - 3, 6, 6);
    for (const c of state.clones ?? []) {
      const pt = mapPt(c.x, c.y);
      ctx.fillStyle = '#818cf8';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const mn of state.minions ?? []) {
      if (mn.recalled) continue;
      const pt = mapPt(mn.x, mn.y);
      ctx.fillStyle = mn.isDead ? '#ef4444' : '#10b981';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (state.zone === 'farm') {
    const ex = mapPt(FARM_EXIT_GATE_X, FARM_EXIT_GATE_Y);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(ex.x - 3, ex.y - 3, 6, 6);
    const pier = mapPt(FARM_PIER_X, FARM_PIER_Y);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(pier.x, pier.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (state.zone === 'smithy') {
    const ex = mapPt(SMITHY_EXIT_GATE_X, SMITHY_EXIT_GATE_Y);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(ex.x - 3, ex.y - 3, 6, 6);
    const mp = mapPt(MINE_PORTAL_X, MINE_PORTAL_Y);
    ctx.fillStyle = '#fb923c';
    ctx.fillRect(mp.x - 3.5, mp.y - 3.5, 7, 7);
    for (const mn of state.minions ?? []) {
      if (mn.recalled) continue;
      const pt = mapPt(mn.x, mn.y);
      ctx.fillStyle = mn.isDead ? '#ef4444' : '#10b981';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Clones & Summons on radar
    for (const c of state.clones ?? []) {
      const pt = mapPt(c.x, c.y);
      ctx.fillStyle = '#818cf8';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const mn of state.minions ?? []) {
      if (mn.recalled) continue;
      const pt = mapPt(mn.x, mn.y);
      ctx.fillStyle = mn.isDead ? '#ef4444' : '#10b981';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Player arrow pointing UP
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(mx, my - 5);
  ctx.lineTo(mx + 4, my + 4);
  ctx.lineTo(mx, my + 2);
  ctx.lineTo(mx - 4, my + 4);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}
