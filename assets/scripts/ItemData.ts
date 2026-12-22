import { HEROES, team, StatKey } from './HeroData';

export const SLOTS = ['Vũ khí', 'Áo giáp', 'Giày', 'Trang sức'];

export const QUALITIES = [
    { name: 'Trắng', pct: 5, color: '#E0E0E0', textColor: '#222222' },
    { name: 'Xanh', pct: 10, color: '#2471C8', textColor: '#FFFFFF' },
    { name: 'Vàng', pct: 15, color: '#F1C40F', textColor: '#222222' },
    { name: 'Đỏ', pct: 20, color: '#C0392B', textColor: '#FFFFFF' },
];

export const STAT_NAMES: Record<StatKey, string> = {
    mau: 'Máu', cong: 'Công', thu: 'Thủ', tocDo: 'Tốc độ',
    baoKich: 'Bạo kích', ne: 'Né tránh', chinhXac: 'Chính xác',
};

export const isPercent = (k: StatKey) => k === 'baoKich' || k === 'ne' || k === 'chinhXac';

export interface Item {
    name: string;
    slot: number;    // chỉ số trong SLOTS
    quality: number; // chỉ số trong QUALITIES
    stats: StatKey[];
}

// Mỗi vị trí 4 món, xếp theo phẩm Trắng -> Đỏ
const NAMES = [
    ['Thiết Kiếm', 'Thanh Phong Kiếm', 'Huyền Thiết Đao', 'Long Ngâm Kiếm'],
    ['Bố Y Giáp', 'Thanh Lân Giáp', 'Kim Ty Giáp', 'Huyết Long Giáp'],
    ['Thảo Hài', 'Khinh Vân Ngoa', 'Truy Phong Ngoa', 'Xích Diễm Ngoa'],
    ['Đồng Giới', 'Bích Ngọc Bội', 'Kim Tỏa Liên', 'Phượng Huyết Ngọc'],
];

const SLOT_STATS: StatKey[][] = [['cong', 'baoKich'], ['mau', 'thu'], ['tocDo', 'chinhXac', 'ne']];

// Trang sức: 2 thuộc tính ngẫu nhiên khác nhau
function twoRandomStats(): StatKey[] {
    const keys = Object.keys(STAT_NAMES) as StatKey[];
    const first = keys.splice(Math.floor(Math.random() * keys.length), 1)[0];
    return [first, keys[Math.floor(Math.random() * keys.length)]];
}

export const ITEMS: Item[] = [];
NAMES.forEach((names, slot) => names.forEach((name, quality) => {
    ITEMS.push({ name, slot, quality, stats: slot === 3 ? twoRandomStats() : SLOT_STATS[slot] });
}));

// equipped[vị trí trong đội][vị trí trang bị] = chỉ số trong ITEMS, -1 là trống
export const equipped: number[][] = team.map(() => SLOTS.map(() => -1));

// Chỉ số sau khi cộng trang bị. % tính trên chỉ số gốc;
// bạo kích, né, chính xác được cộng thẳng điểm %.
export function heroStats(heroId: number): Record<StatKey, number> & { lucChien: number } {
    const base = HEROES[heroId].base;
    const s = { ...base };
    const pos = team.indexOf(heroId);
    if (pos >= 0) {
        equipped[pos].filter(id => id >= 0).forEach(id => {
            const { stats, quality } = ITEMS[id];
            const pct = QUALITIES[quality].pct;
            stats.forEach(k => s[k] += isPercent(k) ? pct : Math.round(base[k] * pct / 100));
        });
    }
    const lucChien = Math.round(s.mau + s.cong * 2 + s.thu * 1.5 + s.tocDo * 3 + s.baoKich + s.ne + s.chinhXac);
    return { ...s, lucChien };
}
