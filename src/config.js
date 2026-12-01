// 坑特牌 v2 · 基础配置（一个循环 12 层，第 12 层 BOSS，打完进入下一循环）
export const CFG = {
  CYCLE_LEN: 12,
  BOSS_FLOOR: 12,
  ROUNDS: 2,        // 每层几轮
  PLAYS: 3,
  SWAPS: 3,        // 每回合可换牌次数         // 每轮几次出牌
  HAND_SIZE: 8,
  START_GOLD: 0,
  // 12 层占位：第 12 层 BOSS，第 4/8 层精英，其余普通；后续按指令替换
  floors: Array.from({ length: 12 }, (_, i) => {
    const f = i + 1;
    const kind = f === 12 ? 'boss' : f === 4 || f === 8 ? 'elite' : 'normal';
    const base = 120 * Math.pow(1.22, f - 1);
    const hp = Math.round(base * (kind === 'boss' ? 2 : kind === 'elite' ? 1.4 : 1));
    const name = kind === 'boss' ? '循环首领' : kind === 'elite' ? '精英怪' + f : '怪物' + f;
    return { floor: f, kind, name, hp };
  }),
};

export const SUITS = [
  { id: 'fire', cn: '火', color: '#d4553c' },
  { id: 'water', cn: '水', color: '#3f7fd4' },
  { id: 'wood', cn: '木', color: '#4f9b52' },
  { id: 'light', cn: '光', color: '#c9a227' },
  { id: 'dark', cn: '暗', color: '#8a4fb3' },
  { id: 'atk', cn: '物攻', color: '#b07a4a' },
];

export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', 'A'];
export const RANK_VALUE = { '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, A: 10 };
