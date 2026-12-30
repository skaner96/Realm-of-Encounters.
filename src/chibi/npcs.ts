import { GRAVEYARD_GATE_Y } from './citadelRenderer.ts';
import { FARM_GATE_CITADEL_X, FARM_GATE_CITADEL_Y } from './farmRenderer.ts';
import { SMITHY_GATE_CITADEL_X, SMITHY_GATE_CITADEL_Y } from './smithyRenderer.ts';
import type { WorldNpc, NpcArchetype } from './types.ts';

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

/**
 * Draws the immortal Iron-Armored Gate Guard in local chibi coordinates.
 */
export function drawGateGuardSprite(
  ctx: CanvasRenderingContext2D,
  npc: WorldNpc,
  elapsed: number,
  scale = 1
) {
  const breathe = Math.sin(elapsed * 2.8 + npc.id) * 1.1;
  const swingProg = npc.attackAnimTimer > 0 ? 1 - npc.attackAnimTimer / 0.28 : 0;
  const swordRot =
    npc.attackAnimTimer > 0
      ? -1.45 + Math.sin(Math.min(1, swingProg * 1.25) * Math.PI * 0.65) * 2.35
      : -0.25 + Math.sin(elapsed * 2.4 + npc.id) * 0.04;

  ctx.save();
  ctx.scale(npc.facing * scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const outline = '#0f172a';

  // Dark crimson guard cape behind armor
  ctx.fillStyle = '#7f1d1d';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(-7, -48 + breathe);
  ctx.lineTo(-18, -12);
  ctx.lineTo(-6, -9);
  ctx.lineTo(4, -46 + breathe);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Armored iron greaves & boots
  for (const lx of [-5.5, 5.5]) {
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(lx - 3.6, -19, 7.2, 16, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(lx - 4.2, -6, 9, 6, 2);
    ctx.fill();
    ctx.stroke();
  }

  // Steel Plate Cuirass (Chest Armor)
  ctx.fillStyle = '#64748b';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-12, -50 + breathe, 24, 30, 5);
  ctx.fill();
  ctx.stroke();

  // Plate highlight ridge
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.roundRect(-8.5, -47 + breathe, 17, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(-10, -28 + breathe, 20, 4.5);

  // Left arm + Heavy Iron Kite Shield
  ctx.save();
  ctx.translate(-12, -37 + breathe);
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(-8, -10);
  ctx.lineTo(7, -10);
  ctx.lineTo(7, 5);
  ctx.lineTo(-0.5, 13);
  ctx.lineTo(-8, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.3;
  ctx.strokeRect(-5, -7, 9, 10);
  ctx.restore();

  // Right arm + Broad Steel Knight Sword
  ctx.save();
  ctx.translate(11, -43 + breathe);
  ctx.rotate(swordRot);
  ctx.fillStyle = '#94a3b8';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#64748b';
  ctx.beginPath();
  ctx.roundRect(-3, 2, 6, 13, 2.5);
  ctx.fill();
  ctx.stroke();
  ctx.translate(0, 13);
  ctx.rotate(0.45);
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-3.4, -4);
  ctx.lineTo(-2.8, -36);
  ctx.lineTo(0, -44);
  ctx.lineTo(2.8, -36);
  ctx.lineTo(3.4, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.roundRect(-7.5, -6, 15, 4, 1.5);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Full Knight Iron Helmet + Visor Slit + Red Plume
  ctx.save();
  ctx.translate(0, -63 + breathe);
  ctx.fillStyle = '#dc2626';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-2, -14);
  ctx.quadraticCurveTo(-14, -22, -17, -9);
  ctx.quadraticCurveTo(-8, -11, -2, -9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.roundRect(-12, -13, 24, 24, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.roundRect(-9, -11, 18, 6, 4);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-7, -2, 16, 4.5);
  ctx.fillRect(0, -2, 3.5, 9);
  ctx.fillStyle = '#bae6fd';
  ctx.fillRect(2, -1, 4.5, 2.2);
  ctx.restore();

  ctx.restore();
}

/**
 * Draws a Patrol Soldier in steel armor with a long halberd/spear and colored crest plume.
 */
export function drawPatrolSoldierSprite(
  ctx: CanvasRenderingContext2D,
  npc: WorldNpc,
  elapsed: number,
  scale = 1
) {
  const moving = Math.hypot(npc.vx, npc.vy) > 6;
  const stride = moving ? Math.sin(npc.walkPhase) : 0;
  const breathe = Math.sin(elapsed * 2.7 + npc.id) * 0.9;
  const bob = moving ? Math.abs(Math.sin(npc.walkPhase)) * -3.2 : 0;

  ctx.save();
  ctx.translate(0, bob * scale);
  ctx.scale(npc.facing * scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const outline = '#0f172a';

  // Armored legs with marching stride
  for (const [lx, off] of [
    [-5, -stride * 5],
    [5, stride * 5],
  ] as const) {
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(lx + off - 3.2, -18, 6.4, 15, 2.2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(lx + off - 3.8, -6, 7.8, 6, 2);
    ctx.fill();
    ctx.stroke();
  }

  // Steel Cuirass with Brass Studs
  ctx.fillStyle = npc.primaryColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-11, -48 + breathe, 22, 28, 4.5);
  ctx.fill();
  ctx.stroke();

  // Chest Plate Highlight & Brass Belt
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(-8, -44 + breathe, 16, 6);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(-10, -25 + breathe, 20, 4);

  // Left Arm (holding small buckler or swinging)
  ctx.save();
  ctx.translate(-10, -42 + breathe);
  ctx.rotate(stride * 0.35);
  ctx.fillStyle = '#64748b';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-3, 0, 6, 14, 2.5);
  ctx.fill();
  ctx.stroke();
  // Small round iron buckler
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(0, 10, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();

  // Right Arm + Tall Gleaming Halberd / Spear held upright
  ctx.save();
  ctx.translate(9, -43 + breathe);
  ctx.rotate(-stride * 0.25);
  // Arm & gauntlet
  ctx.fillStyle = '#64748b';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-2.8, 0, 5.6, 14, 2.5);
  ctx.fill();
  ctx.stroke();

  // Long wooden spear shaft extending up and down
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, 18);
  ctx.lineTo(0, -56);
  ctx.stroke();

  // Halberd Axe & Spear Tip on top
  ctx.translate(0, -56);
  // Shiny spearhead
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(4.5, -4);
  ctx.lineTo(0, 0);
  ctx.lineTo(-4.5, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Halberd crescent blade facing forward
  ctx.beginPath();
  ctx.moveTo(1, -6);
  ctx.quadraticCurveTo(11, -12, 12, 2);
  ctx.quadraticCurveTo(8, 0, 1, 1);
  ctx.closePath();
  ctx.fillStyle = '#cbd5e1';
  ctx.fill();
  ctx.stroke();

  // Small plume ribbon fluttering on the spearhead
  ctx.fillStyle = npc.accentColor;
  ctx.beginPath();
  ctx.moveTo(-1, -3);
  ctx.quadraticCurveTo(-9, -1 + Math.sin(elapsed * 4) * 2, -13, -7);
  ctx.quadraticCurveTo(-7, -4, -1, 1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Patrol Helmet + Sector Feather Plume
  ctx.save();
  ctx.translate(0, -60 + breathe);

  // Crest Plume colored by sector accent
  ctx.fillStyle = npc.accentColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-1, -12);
  ctx.quadraticCurveTo(-12, -22, -15, -9);
  ctx.quadraticCurveTo(-7, -10, -1, -8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Steel Helmet Dome
  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.roundRect(-11, -12, 22, 22, 6.5);
  ctx.fill();
  ctx.stroke();

  // Visor Slit
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-7, -1, 15, 4);
  // Alert Soldier Eyes
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(1, 0, 4, 2);
  ctx.restore();

  ctx.restore();
}

/**
 * Draws a Citadel Resident NPC with visual distinctions matching their archetype.
 */
export function drawCitadelResidentSprite(
  ctx: CanvasRenderingContext2D,
  npc: WorldNpc,
  elapsed: number,
  scale = 1
) {
  const isChild = npc.archetype === 'child';
  const isElder = npc.archetype === 'elder';
  const isFat = npc.archetype === 'fat';
  const isThin = npc.archetype === 'thin';
  const isWoman = npc.archetype === 'woman';
  const isMan = npc.archetype === 'man';

  const baseScale = (npc.scale ?? 1.0) * scale;
  const moving = Math.hypot(npc.vx, npc.vy) > 6;
  const stride = moving ? Math.sin(npc.walkPhase) : 0;
  const breathe = Math.sin(elapsed * 2.6 + npc.id) * 0.9;
  const bob = moving ? Math.abs(Math.sin(npc.walkPhase)) * (isChild ? -4.5 : -3.2) : 0;

  ctx.save();
  ctx.translate(0, bob * baseScale);
  ctx.scale(npc.facing * baseScale, baseScale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const outline = '#1e1b18';

  // Legs & boots
  const legW = isFat ? 6.8 : isThin ? 4.8 : 5.6;
  const legSpacing = isFat ? 6.2 : 4.5;
  for (const [lx, off] of [
    [-legSpacing, -stride * 5],
    [legSpacing, stride * 5],
  ] as const) {
    ctx.fillStyle = isElder ? '#44403c' : '#292524';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(lx + off - legW * 0.5, -16, legW, 14, 2.2);
    ctx.fill();
    ctx.stroke();
  }

  // Tunic / robe torso customized by archetype
  ctx.fillStyle = npc.primaryColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.7;

  if (isFat) {
    // Rounder chubby belly
    ctx.beginPath();
    ctx.roundRect(-14, -46 + breathe, 28, 32, 10);
    ctx.fill();
    ctx.stroke();
    // Chef apron / wide belt
    ctx.fillStyle = npc.accentColor;
    ctx.fillRect(-12, -26 + breathe, 24, 6);
    ctx.strokeRect(-12, -26 + breathe, 24, 6);
    // Apron front panel
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(-8, -42 + breathe, 16, 24);
  } else if (isThin) {
    // Tall slender torso
    ctx.beginPath();
    ctx.roundRect(-7.5, -48 + breathe, 15, 33, 4);
    ctx.fill();
    ctx.stroke();
    // Scholar sash
    ctx.fillStyle = npc.accentColor;
    ctx.fillRect(-8, -28 + breathe, 16, 4);
  } else if (isChild) {
    // Shorter cute tunic
    ctx.beginPath();
    ctx.roundRect(-8, -38 + breathe, 16, 24, 5);
    ctx.fill();
    ctx.stroke();
    // Bright sash
    ctx.fillStyle = npc.accentColor;
    ctx.fillRect(-8, -24 + breathe, 16, 3.5);
  } else if (isWoman) {
    // Tunic with flared skirt / dress
    ctx.beginPath();
    ctx.moveTo(-8, -44 + breathe);
    ctx.lineTo(8, -44 + breathe);
    ctx.lineTo(13, -14);
    ctx.lineTo(-13, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Gentle pastel apron sash
    ctx.fillStyle = npc.accentColor;
    ctx.fillRect(-9, -28 + breathe, 18, 4);
  } else {
    // Sturdy man / elder standard robe
    ctx.beginPath();
    ctx.moveTo(-9.5, -45 + breathe);
    ctx.lineTo(9.5, -45 + breathe);
    ctx.lineTo(12, -14);
    ctx.lineTo(-12, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Belt sash
    ctx.fillStyle = npc.accentColor;
    ctx.fillRect(-10, -27 + breathe, 20, 4);
    ctx.strokeRect(-10, -27 + breathe, 20, 4);
  }

  // Left arm
  ctx.fillStyle = npc.primaryColor;
  ctx.save();
  ctx.translate(isFat ? -13 : -9.5, -42 + breathe);
  ctx.rotate(stride * 0.38);
  ctx.beginPath();
  ctx.roundRect(-2.5, 0, 5, isChild ? 9 : 13, 2.2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Right arm + Prop (Walking cane for Elder, Scroll for Thin, or normal swinging arm)
  ctx.save();
  ctx.translate(isFat ? 13 : 9.5, -42 + breathe);
  ctx.rotate(-stride * 0.38);
  ctx.fillStyle = npc.primaryColor;
  ctx.beginPath();
  ctx.roundRect(-2.5, 0, 5, isChild ? 9 : 13, 2.2);
  ctx.fill();
  ctx.stroke();

  if (isElder) {
    // Rustic curved wooden walking cane held in hand
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(3, 40);
    // Cane curved handle on top
    ctx.moveTo(0, 10);
    ctx.arc(-3, 8, 4, 0, Math.PI, true);
    ctx.stroke();
  } else if (isThin) {
    // Scholar parchment scroll tucked in hand
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-1, 8, 5, 12, 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Head
  const headY = isChild ? -48 : isElder ? -54 : -56;
  const headR = isChild ? 10.5 : isFat ? 13 : 11.5;

  ctx.save();
  ctx.translate(0, headY + breathe);
  ctx.fillStyle = isElder ? '#f5ebe0' : '#fde6d8';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, headR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hairstyle / Headwear by Archetype
  if (isElder) {
    // Silver / white hair
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(0, -2, headR + 0.3, Math.PI * 0.9, Math.PI * 2.1);
    ctx.quadraticCurveTo(4, -5, -headR, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Silver mustache / beard for Cụ Trương
    if (npc.id % 2 === 0) {
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.moveTo(-4, 4);
      ctx.quadraticCurveTo(0, 8, 4, 4);
      ctx.lineTo(2, 10);
      ctx.lineTo(-2, 10);
      ctx.closePath();
      ctx.fill();
    }
  } else if (isChild) {
    // Playful youthful hair or small cap
    ctx.fillStyle = npc.accentColor;
    ctx.beginPath();
    ctx.arc(0, -3, headR + 0.5, Math.PI * 0.9, Math.PI * 2.1);
    ctx.quadraticCurveTo(2, -7, -headR, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Little ponytail tuft on top
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.arc(0, -headR - 2, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (isWoman) {
    // Elegant hair bun with golden hairpin
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.arc(0, -2, headR + 0.6, Math.PI * 0.88, Math.PI * 2.12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Hair bun behind
    ctx.beginPath();
    ctx.arc(-headR + 1, -6, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Golden hairpin flower
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(-headR + 1, -6, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (isFat) {
    // Chef / jolly soft hair & rosy cheeks
    ctx.fillStyle = '#44403c';
    ctx.beginPath();
    ctx.arc(0, -2, headR + 0.4, Math.PI * 0.92, Math.PI * 2.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Rosy cheeks
    ctx.fillStyle = '#fca5a5';
    ctx.beginPath();
    ctx.arc(5, 3, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (isThin) {
    // Neat scholar topknot
    ctx.fillStyle = '#1e1b4b';
    ctx.beginPath();
    ctx.arc(0, -3, headR + 0.4, Math.PI * 0.92, Math.PI * 2.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Small scholar spectacles
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(4.5, 1, 2.5, 0, Math.PI * 2);
    ctx.stroke();
  } else if (isMan) {
    // Rugged hair & mustache
    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.arc(0, -2, headR + 0.4, Math.PI * 0.9, Math.PI * 2.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Mustache
    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.roundRect(2, 4, 7, 2.2, 1);
    ctx.fill();
  } else {
    ctx.fillStyle = '#44403c';
    ctx.beginPath();
    ctx.arc(0, -2, headR + 0.4, Math.PI * 0.92, Math.PI * 2.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Expressive eyes facing forward-right
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.arc(4.5, 1, isChild ? 2.2 : 1.7, 0, Math.PI * 2);
  ctx.arc(9, 1, isChild ? 2.0 : 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

/**
 * Draws the muscular, dark-tanned male Farmer gatekeeper wearing rustic vest/overalls,
 * rolled-up pants, sturdy boots, and a wide straw hat.
 */
export function drawFarmGatekeeperSprite(
  ctx: CanvasRenderingContext2D,
  npc: WorldNpc,
  elapsed: number,
  scale = 1.08
) {
  const breathe = Math.sin(elapsed * 2.5 + npc.id) * 1.1;
  const skin = '#8d5524';
  const skinShadow = '#6c3e17';
  const outline = '#1b1109';

  ctx.save();
  ctx.scale(npc.facing * scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Strong legs with rolled-up pants cuffs & sturdy farm boots
  for (const lx of [-6.5, 6.5]) {
    // Upper overall/rolled pant leg
    ctx.fillStyle = '#4a5d42';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.roundRect(lx - 4.4, -22, 8.8, 12, 2.5);
    ctx.fill();
    ctx.stroke();

    // Rolled-up light cuff
    ctx.fillStyle = '#84967a';
    ctx.beginPath();
    ctx.roundRect(lx - 4.7, -12, 9.4, 3.2, 1.4);
    ctx.fill();
    ctx.stroke();

    // Tanned muscular calf visible below rolled pant
    ctx.fillStyle = skin;
    ctx.fillRect(lx - 3.2, -9.5, 6.4, 4.5);

    // Work boots
    ctx.fillStyle = '#4e321d';
    ctx.beginPath();
    ctx.roundRect(lx - 4.6, -5.8, 9.6, 6, 2.2);
    ctx.fill();
    ctx.stroke();
  }

  // Broad muscular chest & coarse sleeveless farmer shirt
  ctx.fillStyle = '#e7dcc8';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(-14, -52 + breathe);
  ctx.lineTo(14, -52 + breathe);
  ctx.lineTo(11.5, -21);
  ctx.lineTo(-11.5, -21);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Overalls apron & shoulder straps over shirt
  ctx.fillStyle = '#4a5d42';
  ctx.beginPath();
  ctx.roundRect(-10.5, -39 + breathe, 21, 19, 3);
  ctx.fill();
  ctx.stroke();

  // Straps
  ctx.fillStyle = '#3f5038';
  ctx.fillRect(-9.5, -51 + breathe, 4, 14);
  ctx.strokeRect(-9.5, -51 + breathe, 4, 14);
  ctx.fillRect(5.5, -51 + breathe, 4, 14);
  ctx.strokeRect(5.5, -51 + breathe, 4, 14);

  // Brass overall buttons
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(-7.5, -37 + breathe, 1.6, 0, Math.PI * 2);
  ctx.arc(7.5, -37 + breathe, 1.6, 0, Math.PI * 2);
  ctx.fill();

  // Muscular left arm (crossed/resting firmly)
  ctx.save();
  ctx.translate(-14, -47 + breathe);
  ctx.fillStyle = skin;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.7;
  // Thick bicep + forearm
  ctx.beginPath();
  ctx.roundRect(-4, -2, 8.2, 13, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = skinShadow;
  ctx.beginPath();
  ctx.roundRect(-3.5, 9, 7.2, 11, 3.5);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Muscular right arm holding a wooden farming hoe/pitchfork
  ctx.save();
  ctx.translate(14.5, -47 + breathe);
  ctx.fillStyle = skin;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.roundRect(-4, -2, 8.4, 13, 4);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(-3.5, 9, 7.4, 11, 3.5);
  ctx.fill();
  ctx.stroke();

  // Wooden rake / pitchfork staff resting upright
  ctx.strokeStyle = '#6b4226';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(2, 22);
  ctx.lineTo(4, -36);
  ctx.stroke();
  // Iron pitchfork tines at top
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(0, -36);
  ctx.lineTo(8, -36);
  ctx.moveTo(0, -36);
  ctx.lineTo(-0.5, -45);
  ctx.moveTo(4, -36);
  ctx.lineTo(4, -46);
  ctx.moveTo(8, -36);
  ctx.lineTo(8.5, -45);
  ctx.stroke();
  ctx.restore();

  // Strong dark-tanned head & expressive brow
  ctx.save();
  ctx.translate(0, -63 + breathe);
  ctx.fillStyle = skin;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Short dark hair & rugged stubble/mustache
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.roundRect(1.5, 4.5, 7, 2.5, 1);
  ctx.fill();

  // Resolute eyes
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.arc(4.2, 0.5, 1.8, 0, Math.PI * 2);
  ctx.arc(8.6, 0.5, 1.6, 0, Math.PI * 2);
  ctx.fill();

  // Wide Woven Straw Hat (Nón rơm)
  ctx.fillStyle = '#e9c46a';
  ctx.strokeStyle = '#5c3d13';
  ctx.lineWidth = 1.7;
  // Wide circular brim
  ctx.beginPath();
  ctx.ellipse(0, -7, 20, 6.2, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Crown dome
  ctx.fillStyle = '#dfb152';
  ctx.beginPath();
  ctx.moveTo(-10, -7);
  ctx.quadraticCurveTo(-8, -19, 0, -19);
  ctx.quadraticCurveTo(8, -19, 10, -7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Reddish-brown cloth hatband
  ctx.fillStyle = '#9a3412';
  ctx.fillRect(-9.5, -10.2, 19, 3.2);

  // Woven straw ribs texture
  ctx.strokeStyle = 'rgba(120, 74, 18, 0.35)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-15, -6.5);
  ctx.lineTo(15, -7.5);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

/**
 * Draws the tall, heavily muscular male Blacksmith Gatekeeper wearing a thick leather apron,
 * coarse sleeveless cloth shirt exposing arms, protective gloves, and holding a forge hammer.
 */
export function drawSmithyGatekeeperSprite(
  ctx: CanvasRenderingContext2D,
  npc: WorldNpc,
  elapsed: number,
  scale = 1.15
) {
  const breathe = Math.sin(elapsed * 2.4 + npc.id) * 1.15;
  const skin = '#c68b59';
  const skinShadow = '#9c663b';
  const outline = '#18100c';

  ctx.save();
  ctx.scale(npc.facing * scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Sturdy legs & heavy iron-toed work boots
  for (const lx of [-7, 7]) {
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(lx - 4.6, -24, 9.2, 16, 2.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1e140e';
    ctx.beginPath();
    ctx.roundRect(lx - 5, -8.5, 10.4, 8.5, 2.5);
    ctx.fill();
    ctx.stroke();
  }

  // Broad muscular chest & coarse sleeveless cloth tunic
  ctx.fillStyle = '#b4a595';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(-15.5, -56 + breathe);
  ctx.lineTo(15.5, -56 + breathe);
  ctx.lineTo(12.5, -22);
  ctx.lineTo(-12.5, -22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Thick leather blacksmith apron over torso + brass rivets
  ctx.fillStyle = '#5c341b';
  ctx.strokeStyle = outline;
  ctx.beginPath();
  ctx.roundRect(-12, -45 + breathe, 24, 29, 3.5);
  ctx.fill();
  ctx.stroke();

  // Crossed leather apron straps
  ctx.fillStyle = '#472714';
  ctx.fillRect(-10.5, -55 + breathe, 4.2, 12);
  ctx.strokeRect(-10.5, -55 + breathe, 4.2, 12);
  ctx.fillRect(6.3, -55 + breathe, 4.2, 12);
  ctx.strokeRect(6.3, -55 + breathe, 4.2, 12);

  // Utility belt & brass buckle
  ctx.fillStyle = '#2c1810';
  ctx.fillRect(-12.5, -29 + breathe, 25, 4.5);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(-3.2, -29.5 + breathe, 6.4, 5.5);

  // Left muscular arm + thick protective leather glove
  ctx.save();
  ctx.translate(-16, -50 + breathe);
  ctx.fillStyle = skin;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-4.6, -2, 9.2, 14, 4.5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = skinShadow;
  ctx.beginPath();
  ctx.roundRect(-4, 9.5, 8, 9, 3.6);
  ctx.fill();
  ctx.stroke();
  // Heavy leather gauntlet glove
  ctx.fillStyle = '#3f2414';
  ctx.beginPath();
  ctx.roundRect(-4.6, 16.5, 9.2, 7.5, 2.8);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Right muscular arm + protective glove holding heavy forging hammer
  ctx.save();
  ctx.translate(16.5, -50 + breathe);
  ctx.fillStyle = skin;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-4.6, -2, 9.4, 14, 4.5);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(-4, 9.5, 8.2, 9, 3.6);
  ctx.fill();
  ctx.stroke();
  // Protective glove
  ctx.fillStyle = '#3f2414';
  ctx.beginPath();
  ctx.roundRect(-4.6, 16.5, 9.2, 7.5, 2.8);
  ctx.fill();
  ctx.stroke();

  // Heavy forge hammer resting on shoulder/arm
  ctx.strokeStyle = '#6b4226';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(1, 22);
  ctx.lineTo(4, -22);
  ctx.stroke();
  ctx.fillStyle = '#64748b';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-4, -29, 17, 10, 2.5);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Strong head, short rugged hair & beard
  ctx.save();
  ctx.translate(0, -67 + breathe);
  ctx.fillStyle = skin;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Thick short hair & beard
  ctx.fillStyle = '#292524';
  ctx.beginPath();
  ctx.arc(0, -3, 12.2, Math.PI * 0.9, Math.PI * 2.1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Jaw beard
  ctx.beginPath();
  ctx.arc(1.5, 3.5, 9.5, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.fill();

  // Stern eyes
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.arc(4.5, 0, 1.8, 0, Math.PI * 2);
  ctx.arc(9, 0, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

/**
 * Draws a cave miner/blacksmith worker wearing coarse cloth tunic, protective gloves,
 * either a mining helmet (even IDs) or cloth headscarf (odd IDs), and carrying pickaxe or hammer.
 */
export function drawSmithyMinerSprite(
  ctx: CanvasRenderingContext2D,
  npc: WorldNpc,
  elapsed: number,
  scale = 1.0
) {
  const isHelmet = npc.id % 2 === 1;
  const usesPickaxe = npc.id % 2 === 1;
  const moving = Math.hypot(npc.vx, npc.vy) > 6;
  const stride = moving ? Math.sin(npc.walkPhase) * 3.8 : 0;
  const workSwing = moving ? 0 : Math.sin(elapsed * 4.4 + npc.id * 1.7) * 0.34;
  const breathe = Math.sin(elapsed * 2.6 + npc.id) * 0.9;
  const outline = '#18120e';
  const skin = '#d6a47c';

  ctx.save();
  ctx.scale(npc.facing * scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Boots & work pants
  for (const [idx, lx] of [-5.5, 5.5].entries()) {
    const legOff = idx === 0 ? stride : -stride;
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(lx - 3.8, -20 + legOff * 0.4, 7.6, 13, 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#291d16';
    ctx.beginPath();
    ctx.roundRect(lx - 4, -7.5 + legOff * 0.4, 8.2, 7.5, 2);
    ctx.fill();
    ctx.stroke();
  }

  // Coarse cloth shirt & dark apron
  ctx.fillStyle = npc.primaryColor;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(-12.5, -47 + breathe);
  ctx.lineTo(12.5, -47 + breathe);
  ctx.lineTo(10.5, -19);
  ctx.lineTo(-10.5, -19);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Leather tool belt
  ctx.fillStyle = '#451a03';
  ctx.fillRect(-11, -26 + breathe, 22, 3.8);
  ctx.fillStyle = npc.accentColor;
  ctx.fillRect(-2.4, -26.5 + breathe, 4.8, 4.8);

  // Back arm with protective glove
  ctx.save();
  ctx.translate(-12.5, -43 + breathe);
  ctx.fillStyle = skin;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-3.2, 0, 6.4, 13, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#422006';
  ctx.beginPath();
  ctx.roundRect(-3.6, 10.5, 7.2, 6, 2.5);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Front arm with protective glove + pickaxe or hammer
  ctx.save();
  ctx.translate(12.5, -43 + breathe);
  ctx.rotate(workSwing);
  ctx.fillStyle = skin;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-3.2, 0, 6.4, 13, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#422006';
  ctx.beginPath();
  ctx.roundRect(-3.6, 10.5, 7.2, 6, 2.5);
  ctx.fill();
  ctx.stroke();

  // Handle
  ctx.strokeStyle = '#6b4226';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.lineTo(2, -20);
  ctx.stroke();

  if (usesPickaxe) {
    // Curved pickaxe steel head
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-9, -15);
    ctx.quadraticCurveTo(2, -23, 13, -15);
    ctx.stroke();
  } else {
    // Iron smithing hammer head
    ctx.fillStyle = '#94a3b8';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-5, -24, 14, 8, 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Head + protective helmet OR headscarf
  ctx.save();
  ctx.translate(0, -57 + breathe);
  ctx.fillStyle = skin;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (isHelmet) {
    // Miner iron/amber protective helmet with headlamp
    ctx.fillStyle = '#ca8a04';
    ctx.strokeStyle = '#422006';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -2, 12.2, Math.PI * 0.94, Math.PI * 2.06);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Brim
    ctx.fillStyle = '#a16207';
    ctx.beginPath();
    ctx.roundRect(-12, -3.5, 26, 3.2, 1.5);
    ctx.fill();
    ctx.stroke();
    // Glowing miner headlamp
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(9.5, -6.5, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Cloth headscarf / bandana
    ctx.fillStyle = npc.accentColor;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, -2.2, 11.6, Math.PI * 0.92, Math.PI * 2.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cloth knot tail behind head
    ctx.beginPath();
    ctx.moveTo(-10, -2);
    ctx.lineTo(-16, 2);
    ctx.lineTo(-13, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Eyes
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.arc(4.2, 0.5, 1.6, 0, Math.PI * 2);
  ctx.arc(8.4, 0.5, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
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
