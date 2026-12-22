import { HEROES, team, StatKey } from './HeroData';
import { getProgress, getLineup, saveLineup } from './SaveData';
import { wornBy, baoVatStats } from './BaoVatData';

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

// Khôi phục đội hình và trang bị đã lưu
const saved = getLineup();
if (saved) {
    saved.team.forEach((id, i) => team[i] = id);
    saved.equipped.forEach((slots, i) => equipped[i] = slots);
    ITEMS.filter(item => item.slot === 3).forEach((item, i) => item.stats = saved.jewelry[i] as StatKey[]);
}

export function persistLineup() {
    saveLineup({ team, equipped, jewelry: ITEMS.filter(item => item.slot === 3).map(item => item.stats) });
}
persistLineup(); // giữ cố định thuộc tính ngẫu nhiên của trang sức

// Máu, công, thủ: +1% mỗi cấp. Mỗi 5 cấp: tốc độ +2%, bạo kích/né/chính xác +2 điểm %.
function levelStats(heroId: number): Record<StatKey, number> {
    const { base, image } = HEROES[heroId];
    const { level } = getProgress(image);
    const core = 1 + (level - 1) / 100;
    const bonus = Math.floor(level / 5) * 2;
    return {
        mau: Math.round(base.mau * core),
        cong: Math.round(base.cong * core),
        thu: Math.round(base.thu * core),
        tocDo: Math.round(base.tocDo * (1 + bonus / 100)),
        baoKich: base.baoKich + bonus,
        ne: base.ne + bonus,
        chinhXac: base.chinhXac + bonus,
    };
}

// Chỉ số sau khi cộng cấp, trang bị và bảo vật. Trang bị tính % trên chỉ số theo cấp;
// bạo kích, né, chính xác được cộng thẳng điểm %.
export function heroStats(heroId: number): Record<StatKey, number> & { lucChien: number } {
    const leveled = levelStats(heroId);
    const s = { ...leveled };
    const pos = team.indexOf(heroId);
    if (pos >= 0) {
        equipped[pos].filter(id => id >= 0).forEach(id => {
            const { stats, quality } = ITEMS[id];
            const pct = QUALITIES[quality].pct;
            stats.forEach(k => s[k] += isPercent(k) ? pct : Math.round(leveled[k] * pct / 100));
        });
    }
    // Bảo vật đi theo tướng, cộng thẳng chỉ số
    const baoVat = wornBy(HEROES[heroId].image);
    if (baoVat) baoVatStats(baoVat).forEach(([k, v]) => s[k] += v);
    const lucChien = Math.round(s.mau + s.cong * 2 + s.thu * 1.5 + s.tocDo * 3 + s.baoKich + s.ne + s.chinhXac);
    return { ...s, lucChien };
}
