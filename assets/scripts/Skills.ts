// Thêm hoặc chỉnh kỹ năng ở đây, tên phải trùng với tên kỹ năng trong HeroData.
// % sát thương tính theo công, % hồi máu tính theo máu tối đa của người được hồi.
export interface Skill {
    damage?: {
        to: 'random' | 'lowest' | 'all';
        percent: number;
        hits?: number;      // đánh nhiều lần
        ignoreDef?: boolean;
        breakDef?: number;  // giảm % thủ của mục tiêu
        executeBelow?: number; // còn dưới % máu này thì kết liễu
        chain?: number;        // hạ được địch thì dùng tiếp, sức mạnh nhân với số này
    };
    heal?: { to: 'self' | 'team'; percent?: number; flat?: number };
    defUp?: number;         // tăng % thủ bản thân
}

export const SKILLS: Record<string, Skill> = {
    'Vạn Kiếm Quy Tông': { damage: { to: 'random', percent: 250, executeBelow: 20, chain: 0.5 } },
    'Kiếm Khí': { damage: { to: 'random', percent: 220 } },
    'Liên Hoàn': { damage: { to: 'random', percent: 80, hits: 3 } },
    'Chấn Địa': { damage: { to: 'all', percent: 90 } },
    'Phá Giáp': { damage: { to: 'random', percent: 150, breakDef: 30 } },
    'Ám Tiễn': { damage: { to: 'lowest', percent: 160, ignoreDef: true } },
    'Hồi Xuân': { heal: { to: 'team', percent: 15 } },
    'Hộ Thể': { heal: { to: 'self', percent: 20 }, defUp: 20 },
    'Gấu Vỗ Đất': { damage: { to: 'all', percent: 40 } },
    'Sư Tử Hống': { damage: { to: 'all', percent: 45 } },
};

// Kỹ năng chưa khai báo: tự hồi 100 máu
export const DEFAULT_SKILL: Skill = { heal: { to: 'self', flat: 100 } };