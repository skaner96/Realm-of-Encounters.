import { GRAVEYARD_GATE_Y } from './citadelRenderer.ts';
import { FARM_GATE_CITADEL_X, FARM_GATE_CITADEL_Y } from './farmRenderer.ts';
import { drawLayeredHero } from './gear.ts';
import { SMITHY_GATE_CITADEL_X, SMITHY_GATE_CITADEL_Y } from './smithyRenderer.ts';
import {
  DEFAULT_APPEARANCE_FEMALE,
  DEFAULT_APPEARANCE_MALE,
  type CharacterAppearance,
  type CharacterGender,
  type EquipSlotKey,
  type EquipmentItem,
  type NpcAccessoryId,
  type NpcArchetype,
  type NpcBeardStyleId,
  type NpcBodyBuildId,
  type NpcFaceStyleId,
  type NpcHairStyleId,
  type NpcHatStyleId,
  type NpcHeldItemId,
  type OutfitStyleId,
  type WorldNpc,
} from './types.ts';

const EMPTY_NPC_GEAR: Record<EquipSlotKey, EquipmentItem | null> = {
  leftHand: null,
  rightHand: null,
  armor: null,
  helmet: null,
  cape: null,
  ring: null,
};

interface ChibiNpcVisualProfile {
  gender: CharacterGender;
  hairStyle: NpcHairStyleId;
  hairColor: string;
  faceStyle: NpcFaceStyleId;
  outfitStyle: OutfitStyleId;
  outfitColor: string;
  accentColor?: string;
  skinColor?: string;
  bodyBuild: NpcBodyBuildId;
  beardStyle?: NpcBeardStyleId;
  hatStyle?: NpcHatStyleId;
  heldItem?: NpcHeldItemId;
  accessories?: NpcAccessoryId[];
  armorEquip?: EquipmentItem | null;
  helmetEquip?: EquipmentItem | null;
  capeEquip?: EquipmentItem | null;
  weaponEquip?: EquipmentItem | null;
  shieldEquip?: EquipmentItem | null;
}

function renderChibiNpc(
  ctx: CanvasRenderingContext2D,
  npc: WorldNpc,
  profile: ChibiNpcVisualProfile,
  elapsed: number,
  scale: number
) {
  const baseApp =
    profile.gender === 'female' ? DEFAULT_APPEARANCE_FEMALE : DEFAULT_APPEARANCE_MALE;
  const resolvedApp: CharacterAppearance = {
    hairStyle:
      profile.hairStyle === 'classic' ||
      profile.hairStyle === 'spiky' ||
      profile.hairStyle === 'ponytail' ||
      profile.hairStyle === 'long' ||
      profile.hairStyle === 'bun'
        ? profile.hairStyle
        : baseApp.hairStyle,
    hairColor: profile.hairColor,
    faceStyle:
      profile.faceStyle === 'calm' ||
      profile.faceStyle === 'sharp' ||
      profile.faceStyle === 'mystic' ||
      profile.faceStyle === 'fierce'
        ? profile.faceStyle
        : baseApp.faceStyle,
    outfitStyle: profile.outfitStyle,
    outfitColor: profile.outfitColor,
  };
  const equipped: Record<EquipSlotKey, EquipmentItem | null> = {
    ...EMPTY_NPC_GEAR,
    armor: profile.armorEquip ?? null,
    helmet: profile.helmetEquip ?? null,
    cape: profile.capeEquip ?? null,
    rightHand: profile.weaponEquip ?? null,
    leftHand: profile.shieldEquip ?? null,
  };

  const moving = Math.hypot(npc.vx, npc.vy) > 6;
  const isAttacking = npc.attackAnimTimer > 0;
  const attackProg = isAttacking ? Math.max(0, Math.min(1, 1 - npc.attackAnimTimer / 0.28)) : 0;
  const breatheOffset = Math.sin(elapsed * 2.8 + npc.id) * 1.05;
  const s = scale * 0.85;

  ctx.save();
  ctx.translate(0, breatheOffset);
  ctx.scale(npc.facing * s, s);
  drawLayeredHero({
    ctx,
    equipped,
    pose: isAttacking ? 'strike' : moving ? 'run' : 'idle',
    walkPhase: npc.walkPhase,
    elapsed: elapsed + (npc.id % 19) * 0.31,
    attackProg,
    activeAttackStep: 0,
    castTimer: 0,
    castColor: '',
    gender: profile.gender,
    appearance: resolvedApp,
    npcHairStyle: profile.hairStyle,
    npcFaceStyle: profile.faceStyle,
    beardStyle: profile.beardStyle,
    hatStyle: profile.hatStyle,
    heldItem: profile.heldItem,
    bodyBuild: profile.bodyBuild,
    accessories: profile.accessories,
    skinColor: profile.skinColor,
    accentColor: profile.accentColor,
    isNpc: true,
  });
  ctx.restore();
}

export function createGateGuardNpcs(): WorldNpc[] {
  const posts: { id: number; name: string; x: number; y: number; lines: string[] }[] = [
    {
      id: 801,
      name: 'Vệ Binh Thiết Giáp',
      x: 84,
      y: GRAVEYARD_GATE_Y - 104,
      lines: [
        'Cổng thành luôn được bảo vệ an toàn!',
        'Gió mát thế này đứng gác cũng thấy thật sảng khoái.',
        'Hôm nay trời quang mây tạnh, không khí trong lành ghê.',
      ],
    },
    {
      id: 802,
      name: 'Vệ Binh Thiết Giáp',
      x: 84,
      y: GRAVEYARD_GATE_Y + 104,
      lines: [
        'Chúc một ngày nhiều niềm vui và bình an!',
        'Trong thành hôm nay mọi người đi lại nhộn nhịp lắm.',
        'Đến tối đổi ca là được về làm ấm trà nóng rồi.',
      ],
    },
  ];

  return posts.map((p) => ({
    id: p.id,
    kind: 'gate_guard',
    archetype: 'soldier' as NpcArchetype,
    name: p.name,
    x: p.x,
    y: p.y,
    homeX: p.x,
    homeY: p.y,
    vx: 0,
    vy: 0,
    radius: 18,
    facing: 1,
    walkPhase: 0,
    primaryColor: '#64748b',
    accentColor: '#e2e8f0',
    scale: 1.08,
    attackCooldown: 0,
    attackAnimTimer: 0,
    attackAngle: 0,
    patrolTargetX: p.x,
    patrolTargetY: p.y,
    patrolWait: 0,
    patrolRadius: 0,
    speed: 0,
    dialogues: p.lines,
    dialogueIndex: 0,
    dialogueShowTimer: 0,
    wasPlayerNear: false,
    interChatCooldown: 0,
    interChatPartnerId: null,
  }));
}

export function createFarmGatekeeperNpc(): WorldNpc {
  const gx = FARM_GATE_CITADEL_X - 64;
  const gy = FARM_GATE_CITADEL_Y - 62;
  return {
    id: 851,
    kind: 'farm_gatekeeper',
    archetype: 'farmer',
    name: 'Nông Dân Gác Cổng',
    x: gx,
    y: gy,
    homeX: gx,
    homeY: gy,
    vx: 0,
    vy: 0,
    radius: 19,
    facing: 1,
    walkPhase: 0,
    primaryColor: '#e7dcc8',
    accentColor: '#4a5d42',
    scale: 1.08,
    attackCooldown: 0,
    attackAnimTimer: 0,
    attackAngle: 0,
    patrolTargetX: gx,
    patrolTargetY: gy,
    patrolWait: 0,
    patrolRadius: 0,
    speed: 0,
    dialogues: [
      'Khu vực này chỉ dành riêng cho nghề Nông dân, bạn không thể vào trong!',
    ],
    dialogueIndex: 0,
    dialogueShowTimer: 0,
    wasPlayerNear: false,
    interChatCooldown: 0,
    interChatPartnerId: null,
  };
}

export function createSmithyGatekeeperNpc(): WorldNpc {
  const gx = SMITHY_GATE_CITADEL_X - 66;
  const gy = SMITHY_GATE_CITADEL_Y + 72;
  return {
    id: 852,
    kind: 'smithy_gatekeeper',
    archetype: 'smithy_guard',
    name: 'Thợ Rèn Gác Cổng',
    x: gx,
    y: gy,
    homeX: gx,
    homeY: gy,
    vx: 0,
    vy: 0,
    radius: 20,
    facing: 1,
    walkPhase: 0,
    primaryColor: '#7c2d12',
    accentColor: '#f59e0b',
    scale: 1.15,
    attackCooldown: 0,
    attackAnimTimer: 0,
    attackAngle: 0,
    patrolTargetX: gx,
    patrolTargetY: gy,
    patrolWait: 0,
    patrolRadius: 0,
    speed: 0,
    dialogues: [
      'Khu vực này chỉ dành riêng cho Thợ Rèn, người ngoài không được phép vào!',
    ],
    dialogueIndex: 0,
    dialogueShowTimer: 0,
    wasPlayerNear: false,
    interChatCooldown: 0,
    interChatPartnerId: null,
  };
}

export function createSmithyMinerNpcs(): WorldNpc[] {
  const workers: {
    id: number;
    name: string;
    x: number;
    y: number;
    facing: 1 | -1;
    patrolRadius: number;
    primaryColor: string;
    accentColor: string;
    lines: string[];
  }[] = [
    {
      id: 951,
      name: 'Thợ Mỏ Ba',
      x: 430,
      y: 945,
      facing: -1,
      patrolRadius: 24,
      primaryColor: '#57534e',
      accentColor: '#f59e0b',
      lines: [
        'Mạch quặng sắt góc tây này cứng thật, vung cuốc mãi mới vỡ!',
        'Đào xong mẻ này là đủ nguyên liệu cho lò rèn phía trên rồi.',
      ],
    },
    {
      id: 952,
      name: 'Thợ Rèn Năm',
      x: 755,
      y: 845,
      facing: 1,
      patrolRadius: 20,
      primaryColor: '#78350f',
      accentColor: '#fb923c',
      lines: [
        'Lò than luôn giữ đỏ lửa để rèn phôi thép ngay tại cửa hang.',
        'Muốn lưỡi kiếm bén ngọt thì phải đập đều tay khi sắt còn hồng!',
      ],
    },
    {
      id: 953,
      name: 'Thợ Mỏ Tư',
      x: 505,
      y: 625,
      facing: -1,
      patrolRadius: 26,
      primaryColor: '#44403c',
      accentColor: '#38bdf8',
      lines: [
        'Thi thoảng lại có đàn dơi bay ngang trần hang, nhưng chúng hiền lắm.',
        'Vách đá xanh này chứa tinh thể hiếm, phải gõ nhẹ kẻo nứt vỡ.',
      ],
    },
    {
      id: 954,
      name: 'Thợ Đúc Bảy',
      x: 1070,
      y: 790,
      facing: -1,
      patrolRadius: 22,
      primaryColor: '#6b4226',
      accentColor: '#facc15',
      lines: [
        'Xe goòng chở quặng chạy dọc đường ray trung tâm suốt cả ngày.',
        'Anh em thợ rèn kiểm tra kỹ từng thanh tà vẹt trước khi đẩy xe nặng.',
      ],
    },
    {
      id: 955,
      name: 'Thợ Mỏ Sáu',
      x: 1360,
      y: 910,
      facing: 1,
      patrolRadius: 24,
      primaryColor: '#52525b',
      accentColor: '#f59e0b',
      lines: [
        'Khu vực cửa ngõ này đã dựng đuốc và đèn lồng nên đi lại rất an toàn.',
        'Càng vào sâu ánh sáng càng thưa, nhớ để mắt tới từng ngọn đuốc nhé!',
      ],
    },
    {
      id: 956,
      name: 'Thợ Mỏ Tám',
      x: 1320,
      y: 585,
      facing: 1,
      patrolRadius: 26,
      primaryColor: '#4b5563',
      accentColor: '#ea580c',
      lines: [
        'Xà gỗ chống vòm hang phải gia cố thật chắc mới yên tâm khai thác lâu dài.',
        'Tiếng búa tiếng cuốc vang vọng khắp hang nghe quen tai lắm rồi.',
      ],
    },
    {
      id: 957,
      name: 'Đội Trưởng Khai Mỏ',
      x: 765,
      y: 345,
      facing: 1,
      patrolRadius: 18,
      primaryColor: '#7c2d12',
      accentColor: '#fde047',
      lines: [
        'Phía trên là cửa Hang động thợ mỏ, anh em đang gia cố gỗ để chuẩn bị mở hầm sâu!',
        'Khu vực sâu hơn còn nhiều mạch quặng quý, sắp hoàn tất khai phá rồi.',
      ],
    },
  ];

  return workers.map((w) => ({
    id: w.id,
    kind: 'smithy_worker',
    archetype: 'miner' as NpcArchetype,
    name: w.name,
    x: w.x,
    y: w.y,
    homeX: w.x,
    homeY: w.y,
    vx: 0,
    vy: 0,
    radius: 17,
    facing: w.facing,
    walkPhase: (w.id % 5) * 0.8,
    primaryColor: w.primaryColor,
    accentColor: w.accentColor,
    scale: 1.0,
    attackCooldown: 0,
    attackAnimTimer: 0,
    attackAngle: 0,
    patrolTargetX: w.x,
    patrolTargetY: w.y,
    patrolWait: 1.4 + (w.id % 4) * 0.7,
    patrolRadius: w.patrolRadius,
    speed: 24,
    dialogues: w.lines,
    dialogueIndex: 0,
    dialogueShowTimer: 0,
    wasPlayerNear: false,
    interChatCooldown: 0,
    interChatPartnerId: null,
  }));
}

export function createCitadelResidentNpcs(): WorldNpc[] {
  // 8 diverse Citadel residents covering all requested archetypes (Elder, Child, Man, Woman, Thin, Fat)
  const residents: {
    id: number;
    name: string;
    archetype: NpcArchetype;
    x: number;
    y: number;
    patrolRadius: number;
    speed: number;
    scale: number;
    primaryColor: string;
    accentColor: string;
    lines: string[];
  }[] = [
    // 1. Người già (Elder A)
    {
      id: 901,
      name: 'Bà Lão Tâm',
      archetype: 'elder',
      x: 520,
      y: 680,
      patrolRadius: 110,
      speed: 38,
      scale: 0.95,
      primaryColor: '#7f1d1d',
      accentColor: '#fca5a5',
      lines: [
        'Nắng sớm hôm nay êm dịu quá, nhớ thời trẻ ghê.',
        'Mèo mướp nhà ai cứ nằm phơi nắng trước bậc thềm suốt.',
        'Gió chiều thế này nhâm nhi chén trà hoa cúc là tuyệt nhất.',
        'Đi dạo chậm rãi ngắm phố phường thấy lòng nhẹ tênh.',
      ],
    },
    // 2. Người già (Elder B)
    {
      id: 902,
      name: 'Cụ Trương',
      archetype: 'elder',
      x: 960,
      y: 720,
      patrolRadius: 105,
      speed: 36,
      scale: 0.96,
      primaryColor: '#334155',
      accentColor: '#e2e8f0',
      lines: [
        'Hôm qua câu được con cá to bằng bắp tay mà tuột mất, tiếc ghê!',
        'Cái lưng già này cứ hễ trở gió là lại mỏi nhừ.',
        'Thành quách ngày một khang trang, nhìn vui mắt thật.',
        'Cháu đi đứng thong thả thôi nhé, không việc gì phải vội.',
      ],
    },
    // 3. Trẻ em (Child A)
    {
      id: 903,
      name: 'Bé Bo',
      archetype: 'child',
      x: 420,
      y: 480,
      patrolRadius: 130,
      speed: 64,
      scale: 0.72,
      primaryColor: '#0284c7',
      accentColor: '#fef08a',
      lines: [
        'Em vừa bắt được một chú dế mèn to tướng này!',
        'Ai chơi trốn tìm với em không nào~',
        'Trời xanh mây trắng quá, ước gì có cánh để bay lên mây!',
        'Chiều nay mẹ hứa thưởng cho một xâu kẹo hồ lô ngọt lịm!',
      ],
    },
    // 4. Trẻ em (Child B)
    {
      id: 904,
      name: 'Bé An',
      archetype: 'child',
      x: 740,
      y: 360,
      patrolRadius: 120,
      speed: 68,
      scale: 0.70,
      primaryColor: '#f59e0b',
      accentColor: '#fed7aa',
      lines: [
        'La la la~ Bướm vàng bay rập rờn đẹp quá đi mất!',
        'Anh xem em nhảy lò cò một mạch không ngã này!',
        'Gió thổi làm chong chóng lá tre quay tít mù luôn!',
        'Mai lớn lên em cũng muốn làm một hiệp sĩ dũng cảm!',
      ],
    },
    // 5. Đàn ông (Man)
    {
      id: 905,
      name: 'Bác Sơn Mộc',
      archetype: 'man',
      x: 460,
      y: 340,
      patrolRadius: 115,
      speed: 52,
      scale: 1.05,
      primaryColor: '#78350f',
      accentColor: '#fde68a',
      lines: [
        'Gỗ thông đợt này thơm lừng, thớ gỗ đều tăm tắp đóng bàn cực bền.',
        'Trưa nay làm đĩa cơm tấm thêm quả trứng ốp la là no căng bụng.',
        'Chiếc xích đu gỗ ở góc sân vừa tra thêm dầu, ngồi êm ru.',
        'Làm việc hăng say, tối về đặt lưng là ngủ một mạch thật sảng khoái.',
      ],
    },
    // 6. Phụ nữ (Woman)
    {
      id: 906,
      name: 'Chị Mai Hoa',
      archetype: 'woman',
      x: 680,
      y: 660,
      patrolRadius: 115,
      speed: 50,
      scale: 0.98,
      primaryColor: '#db2777',
      accentColor: '#fbcfe8',
      lines: [
        'Khóm hoa nhài trước cửa nở trắng muốt, thơm ngát cả một góc phố.',
        'Mấy quả đào ngoài chợ hôm nay vừa giòn vừa ngọt lịm.',
        'Nắng ấm thế này phơi chăn áo thoáng chốc là thơm mùi nắng.',
        'Hôm nay trong thành rộn rã tiếng cười, nghe ấm lòng thật đấy.',
      ],
    },
    // 7. Gầy (Thin Scholar)
    {
      id: 907,
      name: 'Thầy Đồ Triết',
      archetype: 'thin',
      x: 880,
      y: 340,
      patrolRadius: 110,
      speed: 46,
      scale: 1.04,
      primaryColor: '#312e81',
      accentColor: '#a5b4fc',
      lines: [
        'Cuốn sách ghi chép cổ này có bao nhiêu điển tích thú vị từ ngàn xưa.',
        'Gió phương nam thường mang theo mây bạc và hương hoa rừng thoang thoảng.',
        'Một chén trà thanh, một quyển sách hay, thú vui tao nhã biết bao.',
        'Cảnh sắc thành quách lúc hoàng hôn thật khiến người ta nảy sinh thi hứng.',
      ],
    },
    // 8. Béo (Fat Chef)
    {
      id: 908,
      name: 'Đầu Bếp Bảo',
      archetype: 'fat',
      x: 1040,
      y: 580,
      patrolRadius: 110,
      speed: 45,
      scale: 1.12,
      primaryColor: '#c2410c',
      accentColor: '#fef08a',
      lines: [
        'Nồi súp hầm thơm nức cả phố rồi, ai đi qua cũng phải hít hà!',
        'Bánh bao nóng hổi mới ra lò, vỏ xốp mềm nhân đậm đà thơm ngậy đây!',
        'Ăn uống ngon miệng thì tinh thần mới hăng hái sảng khoái được chứ!',
        'Đang tính trưa nay làm bún mọc hay phở gà cho cả nhà đây ta~',
      ],
    },
  ];

  // 5 Patrol Soldiers marching along fixed coordinate loop waypoints throughout the Citadel
  const patrolSoldiers: {
    id: number;
    name: string;
    path: { x: number; y: number }[];
    speed: number;
    primaryColor: string;
    accentColor: string;
    lines: string[];
  }[] = [
    // Soldier 1: Northern Ramparts Route
    {
      id: 951,
      name: 'Binh Lính Tuần Tra Bắc',
      path: [
        { x: 340, y: 260 },
        { x: 650, y: 240 },
        { x: 980, y: 240 },
        { x: 650, y: 320 },
      ],
      speed: 52,
      primaryColor: '#475569',
      accentColor: '#ef4444', // Red plume
      lines: [
        'Vành đai phía bắc gió thổi mát rượi cả người.',
        'Bước chân đều tăm tắp, một hai một hai!',
        'Đến trưa được đổi ca ra làm đĩa cơm tấm nóng sốt rồi.',
        'Hôm nay trời xanh mây trắng thật thanh bình.',
      ],
    },
    // Soldier 2: Southern Ramparts Route
    {
      id: 952,
      name: 'Binh Lính Tuần Tra Nam',
      path: [
        { x: 380, y: 780 },
        { x: 760, y: 800 },
        { x: 1180, y: 780 },
        { x: 760, y: 710 },
      ],
      speed: 50,
      primaryColor: '#334155',
      accentColor: '#f59e0b', // Gold plume
      lines: [
        'Bờ thành phía nam quang đãng, bà con đi lại đông vui ghê.',
        'Giữ vững hàng ngũ, nghiêm trang chỉnh tề!',
        'Hết ca phải ghé quán nước đầu phố làm bát chè xanh mới được.',
        'Thành quách vững vàng, cuộc sống yên vui.',
      ],
    },
    // Soldier 3: Western Garden Route
    {
      id: 953,
      name: 'Binh Lính Tuần Tra Tây',
      path: [
        { x: 220, y: 360 },
        { x: 380, y: 520 },
        { x: 240, y: 680 },
        { x: 160, y: 500 },
      ],
      speed: 54,
      primaryColor: '#3f3f46',
      accentColor: '#10b981', // Emerald plume
      lines: [
        'Vườn cây phía tây tỏa hương hoa cỏ thơm ngát.',
        'Đi tuần tuyến này râm mát nhất thành, thích thật!',
        'Chào mọi người, chúc một ngày an lành vui tươi!',
        'Tiếng chim ríu rít trên cành nghe vui tai ghê.',
      ],
    },
    // Soldier 4: Eastern Gate & Blacksmith Route
    {
      id: 954,
      name: 'Binh Lính Tuần Tra Đông',
      path: [
        { x: 1100, y: 440 },
        { x: 1400, y: 380 },
        { x: 1460, y: 600 },
        { x: 1200, y: 640 },
      ],
      speed: 50,
      primaryColor: '#475569',
      accentColor: '#38bdf8', // Cyan plume
      lines: [
        'Khu vực cổng phía đông và xưởng rèn lúc nào cũng nhộn nhịp.',
        'Tiếng búa gõ leng keng đều đặn nghe như khúc nhạc.',
        'Gió từ cánh cổng lớn thổi vào mát rượi.',
        'Tất cả các vị trí đều duy trì trật tự chu đáo.',
      ],
    },
    // Soldier 5: Central Plaza & Goddess Perimeter Route
    {
      id: 955,
      name: 'Binh Lính Tuần Tra Trung Tâm',
      path: [
        { x: 620, y: 420 },
        { x: 900, y: 420 },
        { x: 900, y: 620 },
        { x: 620, y: 620 },
      ],
      speed: 48,
      primaryColor: '#1e293b',
      accentColor: '#a855f7', // Purple plume
      lines: [
        'Quảng trường trung tâm ngập tràn ánh nắng và bóng râm mát dịu.',
        'Bầu không khí quanh đây lúc nào cũng trong trẻo, bình yên.',
        'Duy trì nhịp bước trang nghiêm quanh quảng trường!',
        'Chào chiến binh, chúc cậu có một ngày tuyệt vời!',
      ],
    },
  ];

  const residentNpcs: WorldNpc[] = residents.map((d, idx) => ({
    id: d.id,
    kind: 'resident',
    archetype: d.archetype,
    name: d.name,
    x: d.x,
    y: d.y,
    homeX: d.x,
    homeY: d.y,
    vx: 0,
    vy: 0,
    radius: 15,
    facing: idx % 2 === 0 ? 1 : -1,
    walkPhase: idx * 1.3,
    primaryColor: d.primaryColor,
    accentColor: d.accentColor,
    scale: d.scale,
    attackCooldown: 0,
    attackAnimTimer: 0,
    attackAngle: 0,
    patrolTargetX: d.x,
    patrolTargetY: d.y,
    patrolWait: 0.6 + idx * 0.45,
    patrolRadius: d.patrolRadius,
    speed: d.speed,
    dialogues: d.lines,
    dialogueIndex: 0,
    dialogueShowTimer: 0,
    wasPlayerNear: false,
    interChatCooldown: 3 + idx * 1.5,
    interChatPartnerId: null,
  }));

  const soldierNpcs: WorldNpc[] = patrolSoldiers.map((s, idx) => ({
    id: s.id,
    kind: 'patrol_soldier',
    archetype: 'soldier',
    name: s.name,
    x: s.path[0].x,
    y: s.path[0].y,
    homeX: s.path[0].x,
    homeY: s.path[0].y,
    vx: 0,
    vy: 0,
    radius: 17,
    facing: 1,
    walkPhase: idx * 1.5,
    primaryColor: s.primaryColor,
    accentColor: s.accentColor,
    scale: 1.05,
    attackCooldown: 0,
    attackAnimTimer: 0,
    attackAngle: 0,
    patrolTargetX: s.path[0].x,
    patrolTargetY: s.path[0].y,
    patrolWait: 0.4 + idx * 0.3,
    patrolRadius: 0,
    speed: s.speed,
    dialogues: s.lines,
    dialogueIndex: 0,
    dialogueShowTimer: 0,
    wasPlayerNear: false,
    patrolPath: s.path,
    patrolPathIndex: 0,
    interChatCooldown: 5 + idx * 2.0,
    interChatPartnerId: null,
  }));

  return [...residentNpcs, ...soldierNpcs];
}

/**
 * Returns a natural, engaging chit-chat conversation pair when two NPCs meet.
 */
export function getInterNpcDialogue(
  a: WorldNpc,
  b: WorldNpc
): { lineA: string; lineB: string } {
  // Elder & Child interaction
  if (a.archetype === 'elder' && b.archetype === 'child') {
    return {
      lineA: 'Bé con chạy từ từ thôi nhé, coi chừng vấp ngã đấy!',
      lineB: 'Dạ vâng ạ, cháu đang đuổi theo chú bướm xinh!',
    };
  }
  if (a.archetype === 'child' && b.archetype === 'elder') {
    return {
      lineA: 'Cụ ơi xem chú dế mèn của cháu nhảy cao chưa nè!',
      lineB: 'Haha dế khỏe đấy cháu, cẩn thận kẻo nó nhảy mất nhé!',
    };
  }

  // Elder & Soldier interaction
  if (a.archetype === 'elder' && b.kind === 'patrol_soldier') {
    return {
      lineA: 'Các chú lính tuần tra vất vả quá, nghỉ chân uống ngụm nước nhé.',
      lineB: 'Cảm ơn cụ, trong thành bình yên là chúng cháu phấn khởi rồi!',
    };
  }
  if (a.kind === 'patrol_soldier' && b.archetype === 'elder') {
    return {
      lineA: 'Cụ dạo mát sớm thế ạ, chúc cụ dồi dào sức khỏe!',
      lineB: 'Cảm ơn chú lính, các chú đi tuần nhớ giữ sức nhé!',
    };
  }

  // Soldier & Soldier interaction
  if (a.kind === 'patrol_soldier' && b.kind === 'patrol_soldier') {
    return {
      lineA: 'Ca trực hướng bạn thế nào rồi, mọi việc đều ổn chứ?',
      lineB: 'Yên ả lắm đồng chí, gió trên bờ tường thành mát rượi!',
    };
  }

  // Soldier & Child interaction
  if (a.kind === 'patrol_soldier' && b.archetype === 'child') {
    return {
      lineA: 'Bé con vui chơi trong khuôn viên thôi nhé, đừng chạy ra sát cổng!',
      lineB: 'Dạ chú lính, cháu chỉ chơi trốn tìm với bạn thôi ạ!',
    };
  }

  // Fat (Chef) & Thin (Scholar) interaction
  if (a.archetype === 'fat' && b.archetype === 'thin') {
    return {
      lineA: 'Thầy Triết đọc sách mãi thế, ghé qua tôi làm bát súp cho ấm bụng nào!',
      lineB: 'Cảm ơn bác Bảo, ngửi mùi thơm nức mũi thế này khó cưỡng thật đấy!',
    };
  }
  if (a.archetype === 'thin' && b.archetype === 'fat') {
    return {
      lineA: 'Bác Bảo hôm nay lại nấu món gì mà thơm khắp cả góc phố thế?',
      lineB: 'Súp hầm đặc biệt đấy thầy Triết, lát nhớ qua thưởng thức nhé!',
    };
  }

  // Man & Woman interaction
  if (a.archetype === 'man' && b.archetype === 'woman') {
    return {
      lineA: 'Vườn hoa trước hiên nhà cô Mai đợt này nở rực rỡ quá!',
      lineB: 'Nhờ nắng ấm đấy bác Sơn, lát tôi cắt tặng bác vài cành nhài nhé!',
    };
  }
  if (a.archetype === 'woman' && b.archetype === 'man') {
    return {
      lineA: 'Bác Sơn ơi, chiếc xích đu gỗ hôm qua bác sửa ngồi êm ru luôn!',
      lineB: 'Thế thì tốt quá cô Mai, rảnh tôi lại đóng thêm bộ bàn trà mới!',
    };
  }

  // Children chatting
  if (a.archetype === 'child' && b.archetype === 'child') {
    return {
      lineA: 'An ơi ra đây xem chú dế mèn to tướng tớ vừa bắt được này!',
      lineB: 'Oa thích thế! Tí nữa cùng nhau chơi đuổi bắt đi Bo!',
    };
  }

  // Elders chatting
  if (a.archetype === 'elder' && b.archetype === 'elder') {
    return {
      lineA: 'Trời dạo này dễ chịu, ngồi hóng mát khoan khoái ghê cụ nhỉ.',
      lineB: 'Đúng thế, tuổi già chỉ mong ngày nào cũng thanh thản thế này.',
    };
  }

  // General everyday neighborly banter
  const genericPairs = [
    {
      lineA: 'Chào bạn hiền! Hôm nay trời trong xanh gió mát ghê nhỉ.',
      lineB: 'Đúng vậy, đi dạo một vòng thấy khoan khoái hẳn cả người!',
    },
    {
      lineA: 'Hôm nay trong thành nhộn nhịp vui vẻ thật đấy!',
      lineB: 'Thời tiết đẹp thế này ai cũng muốn ra ngoài hóng gió.',
    },
    {
      lineA: 'Chúc một ngày may mắn và ngập tràn niềm vui nhé!',
      lineB: 'Cảm ơn bạn, chúc bạn ngày mới thật nhiều điều tốt lành!',
    },
  ];

  const pick = (Math.abs(a.id * 31 + b.id * 17)) % genericPairs.length;
  return genericPairs[pick];
}

function makeNpcGearItem(
  uid: string,
  slot: EquipSlotKey,
  visualId: string,
  primaryColor: string,
  accentColor: string,
  icon: EquipmentItem['icon'] = 'armor'
): EquipmentItem {
  return {
    uid,
    slot,
    name: uid,
    rarity: 'common',
    statLabel: '',
    icon,
    visualId,
    primaryColor,
    accentColor,
  };
}

/**
 * Draws the immortal Iron-Armored Gate Guard using the unified Anime Chibi 2D rig.
 */
export function drawGateGuardSprite(
  ctx: CanvasRenderingContext2D,
  npc: WorldNpc,
  elapsed: number,
  scale = 1
) {
  renderChibiNpc(
    ctx,
    npc,
    {
      gender: 'male',
      hairStyle: 'classic',
      hairColor: '#27272a',
      faceStyle: 'resolute',
      outfitStyle: 'noble',
      outfitColor: '#475569',
      accentColor: '#dc2626',
      skinColor: '#f3cfb6',
      bodyBuild: 'athletic',
      beardStyle: 'none',
      heldItem: 'sword',
      accessories: ['cape'],
      armorEquip: makeNpcGearItem('npc_guard_armor', 'armor', 'iron_plate', '#475569', '#dc2626', 'armor'),
      helmetEquip: makeNpcGearItem('npc_guard_helm', 'helmet', 'guard_helmet', '#64748b', '#dc2626', 'helmet'),
      capeEquip: makeNpcGearItem('npc_guard_cape', 'cape', 'crimson_cape', '#991b1b', '#f59e0b', 'cape'),
      weaponEquip: makeNpcGearItem('npc_guard_sword', 'rightHand', 'bone_blade', '#cbd5e1', '#dc2626', 'sword'),
      shieldEquip: makeNpcGearItem('npc_guard_shield', 'leftHand', 'bone_shield', '#475569', '#dc2626', 'shield'),
    },
    elapsed,
    scale * 1.06
  );
}

/**
 * Draws a Patrol Soldier in steel armor with sector-colored accents using the unified Anime Chibi 2D rig.
 * Soldiers wield either an authentic steel spear (Bắc, Tây, Trung Tâm) or sword & shield (Nam, Đông).
 */
export function drawPatrolSoldierSprite(
  ctx: CanvasRenderingContext2D,
  npc: WorldNpc,
  elapsed: number,
  scale = 1
) {
  const accent = npc.accentColor || '#ef4444';
  const primary = npc.primaryColor || '#475569';
  const isSpearman = npc.id % 2 === 1;

  renderChibiNpc(
    ctx,
    npc,
    {
      gender: 'male',
      hairStyle: npc.id % 2 === 0 ? 'spiky' : 'classic',
      hairColor: npc.id === 955 ? '#1e293b' : '#3b2b20',
      faceStyle: 'resolute',
      outfitStyle: 'ronin',
      outfitColor: primary,
      accentColor: accent,
      skinColor: '#f5d2bc',
      bodyBuild: 'athletic',
      beardStyle: npc.id === 952 ? 'mustache' : 'none',
      heldItem: isSpearman ? 'none' : 'sword',
      accessories: ['cape'],
      armorEquip: makeNpcGearItem(`npc_patrol_armor_${npc.id}`, 'armor', 'iron_plate', primary, accent, 'armor'),
      helmetEquip: makeNpcGearItem(`npc_patrol_helm_${npc.id}`, 'helmet', 'guard_helmet', '#64748b', accent, 'helmet'),
      capeEquip: makeNpcGearItem(`npc_patrol_cape_${npc.id}`, 'cape', 'shadow_cape', accent, '#f8fafc', 'cape'),
      weaponEquip: isSpearman
        ? makeNpcGearItem(`npc_patrol_spear_${npc.id}`, 'rightHand', 'bone_spear', '#475569', accent, 'spear')
        : makeNpcGearItem(`npc_patrol_sword_${npc.id}`, 'rightHand', 'bone_blade', '#94a3b8', accent, 'sword'),
      shieldEquip: isSpearman
        ? null
        : makeNpcGearItem(`npc_patrol_shield_${npc.id}`, 'leftHand', 'bone_shield', '#334155', accent, 'shield'),
    },
    elapsed,
    scale * 1.05
  );
}

/**
 * Draws a Citadel Resident NPC using the unified Anime Chibi 2D rig, matching their
 * exact Vietnamese name, age, gender, attire, and props.
 */
export function drawCitadelResidentSprite(
  ctx: CanvasRenderingContext2D,
  npc: WorldNpc,
  elapsed: number,
  scale = 1
) {
  const n = npc.name || '';
  const baseScale = (npc.scale ?? 1.0) * scale;

  let profile: ChibiNpcVisualProfile;
  if (n.includes('Bà Lão Tâm') || (npc.archetype === 'elder' && npc.id % 2 === 1)) {
    profile = {
      gender: 'female',
      hairStyle: 'bun',
      hairColor: '#e2e8f0',
      faceStyle: 'wrinkles',
      outfitStyle: 'wanderer',
      outfitColor: npc.primaryColor || '#7f1d1d',
      accentColor: npc.accentColor || '#fca5a5',
      skinColor: '#f2dfd0',
      bodyBuild: 'elder',
      beardStyle: 'none',
      heldItem: 'cane',
      accessories: ['scarf'],
    };
  } else if (n.includes('Cụ Trương') || npc.archetype === 'elder') {
    profile = {
      gender: 'male',
      hairStyle: 'side_balding',
      hairColor: '#e5e7eb',
      faceStyle: 'wrinkles',
      outfitStyle: 'noble',
      outfitColor: npc.primaryColor || '#334155',
      accentColor: npc.accentColor || '#e2e8f0',
      skinColor: '#edd7c4',
      bodyBuild: 'elder',
      beardStyle: 'long_elder',
      heldItem: 'cane',
      accessories: ['glasses'],
    };
  } else if (n.includes('Bé Bo')) {
    profile = {
      gender: 'male',
      hairStyle: 'spiky',
      hairColor: '#4a2e1b',
      faceStyle: 'calm',
      outfitStyle: 'novice',
      outfitColor: npc.primaryColor || '#0284c7',
      accentColor: npc.accentColor || '#fef08a',
      skinColor: '#fde4d2',
      bodyBuild: 'child',
      hatStyle: 'headband',
      accessories: ['headband'],
    };
  } else if (n.includes('Bé An') || npc.archetype === 'child') {
    profile = {
      gender: 'female',
      hairStyle: 'ponytail',
      hairColor: '#5c3317',
      faceStyle: 'calm',
      outfitStyle: 'novice',
      outfitColor: npc.primaryColor || '#f59e0b',
      accentColor: npc.accentColor || '#fed7aa',
      skinColor: '#fde4d2',
      bodyBuild: 'child',
      hatStyle: 'ribbon',
      accessories: ['ribbon'],
    };
  } else if (n.includes('Bác Sơn Mộc')) {
    profile = {
      gender: 'male',
      hairStyle: 'classic',
      hairColor: '#292524',
      faceStyle: 'resolute',
      outfitStyle: 'hunter',
      outfitColor: npc.primaryColor || '#78350f',
      accentColor: npc.accentColor || '#fde68a',
      skinColor: '#dfa980',
      bodyBuild: 'athletic',
      beardStyle: 'mustache',
      heldItem: 'hammer',
      accessories: ['apron', 'headband'],
    };
  } else if (n.includes('Chị Mai Hoa') || npc.archetype === 'woman') {
    profile = {
      gender: 'female',
      hairStyle: 'long',
      hairColor: '#3b1d0c',
      faceStyle: 'calm',
      outfitStyle: 'noble',
      outfitColor: npc.primaryColor || '#db2777',
      accentColor: npc.accentColor || '#fbcfe8',
      skinColor: '#fce4d6',
      bodyBuild: 'slim',
      hatStyle: 'ribbon',
      accessories: ['ribbon', 'scarf'],
    };
  } else if (n.includes('Thầy Đồ Triết') || npc.archetype === 'thin') {
    profile = {
      gender: 'male',
      hairStyle: 'classic',
      hairColor: '#1e1b4b',
      faceStyle: 'mystic',
      outfitStyle: 'noble',
      outfitColor: npc.primaryColor || '#312e81',
      accentColor: npc.accentColor || '#a5b4fc',
      skinColor: '#f5dcc8',
      bodyBuild: 'slim',
      beardStyle: 'goatee',
      heldItem: 'scroll',
      accessories: ['glasses'],
    };
  } else if (n.includes('Đầu Bếp Bảo') || npc.archetype === 'fat') {
    profile = {
      gender: 'male',
      hairStyle: 'classic',
      hairColor: '#44403c',
      faceStyle: 'calm',
      outfitStyle: 'wanderer',
      outfitColor: npc.primaryColor || '#c2410c',
      accentColor: npc.accentColor || '#fef08a',
      skinColor: '#f3cfb2',
      bodyBuild: 'fat',
      beardStyle: 'mustache',
      hatStyle: 'merchant_cap',
      accessories: ['apron'],
    };
  } else {
    profile = {
      gender: 'male',
      hairStyle: 'classic',
      hairColor: '#33261d',
      faceStyle: 'calm',
      outfitStyle: 'wanderer',
      outfitColor: npc.primaryColor || '#38bdf8',
      accentColor: npc.accentColor || '#e2e8f0',
      skinColor: '#f2d4be',
      bodyBuild: 'normal',
      beardStyle: 'none',
    };
  }

  renderChibiNpc(ctx, npc, profile, elapsed, baseScale);
}

/**
 * Draws the Farmer gatekeeper using the unified Anime Chibi 2D rig with conical straw hat & hoe.
 */
export function drawFarmGatekeeperSprite(
  ctx: CanvasRenderingContext2D,
  npc: WorldNpc,
  elapsed: number,
  scale = 1.08
) {
  renderChibiNpc(
    ctx,
    npc,
    {
      gender: 'male',
      hairStyle: 'classic',
      hairColor: '#1f1610',
      faceStyle: 'resolute',
      outfitStyle: 'hunter',
      outfitColor: npc.primaryColor || '#e7dcc8',
      accentColor: npc.accentColor || '#4a5d42',
      skinColor: '#c98e63',
      bodyBuild: 'athletic',
      beardStyle: 'mustache',
      hatStyle: 'conical_hat',
      heldItem: 'hoe',
      accessories: ['apron', 'conical_hat'],
    },
    elapsed,
    scale
  );
}

/**
 * Draws the Blacksmith Gatekeeper using the unified Anime Chibi 2D rig with apron, beard & forge hammer.
 */
export function drawSmithyGatekeeperSprite(
  ctx: CanvasRenderingContext2D,
  npc: WorldNpc,
  elapsed: number,
  scale = 1.15
) {
  renderChibiNpc(
    ctx,
    npc,
    {
      gender: 'male',
      hairStyle: 'spiky',
      hairColor: '#292524',
      faceStyle: 'fierce',
      outfitStyle: 'ronin',
      outfitColor: npc.primaryColor || '#7c2d12',
      accentColor: npc.accentColor || '#f59e0b',
      skinColor: '#d09468',
      bodyBuild: 'athletic',
      beardStyle: 'full',
      heldItem: 'hammer',
      accessories: ['apron', 'headband'],
    },
    elapsed,
    scale * 1.04
  );
}

/**
 * Draws cave miners and blacksmith workers using the unified Anime Chibi 2D rig.
 */
export function drawSmithyMinerSprite(
  ctx: CanvasRenderingContext2D,
  npc: WorldNpc,
  elapsed: number,
  scale = 1.0
) {
  const isLeader = npc.name.includes('Đội Trưởng');
  const isSmith = npc.name.includes('Thợ Rèn') || npc.name.includes('Thợ Đúc');
  renderChibiNpc(
    ctx,
    npc,
    {
      gender: 'male',
      hairStyle: isLeader ? 'spiky' : npc.id % 2 === 0 ? 'classic' : 'ponytail',
      hairColor: isLeader ? '#1c1917' : '#3a2b22',
      faceStyle: isLeader ? 'fierce' : 'resolute',
      outfitStyle: isSmith ? 'hunter' : 'wanderer',
      outfitColor: npc.primaryColor || '#57534e',
      accentColor: npc.accentColor || '#f59e0b',
      skinColor: '#dba57f',
      bodyBuild: isLeader ? 'athletic' : 'normal',
      beardStyle: isLeader ? 'full' : npc.id % 3 === 0 ? 'mustache' : 'none',
      hatStyle: isLeader ? 'crown' : npc.id % 2 === 1 ? 'hat' : 'headband',
      heldItem: isSmith ? 'hammer' : 'hoe',
      accessories: ['apron', isLeader ? 'cape' : 'headband'],
    },
    elapsed,
    scale * (isLeader ? 1.08 : 1.0)
  );
}

/**
 * Draws a crisp, readable speech bubble above an NPC.
 */
export function drawNpcSpeechBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  alpha: number,
  fontScale = 1
) {
  if (!text || alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, alpha);
  const fSize = Math.max(11, Math.min(14, Math.round(12 * fontScale)));
  ctx.font = `600 ${fSize}px "Be Vietnam Pro", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const padX = 12;
  const maxBoxW = 260;
  const textW = Math.min(maxBoxW - padX * 2, ctx.measureText(text).width);
  const boxW = Math.max(92, textW + padX * 2);
  const boxH = fSize + 14;
  const bx = x - boxW * 0.5;
  const by = y - boxH - 8;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.82)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(bx, by, boxW, boxH, 7);
  ctx.fill();
  ctx.stroke();

  // Downward speech tail
  ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
  ctx.beginPath();
  ctx.moveTo(x - 5, by + boxH - 1);
  ctx.lineTo(x, by + boxH + 6);
  ctx.lineTo(x + 5, by + boxH - 1);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fef3c7';
  ctx.fillText(text, x, by + boxH * 0.5, maxBoxW - padX * 2);
  ctx.restore();
}
