import { HEROES, StatKey } from './HeroData';
import { MonsterType, Stage } from './MonsterData';
import {
    BaoVat, MaterialKey, getBaoVats, getWearing, getMaterials, getPity, addMaterials, craftBaoVat,
} from './SaveData';

export const MATERIAL_NAMES: Record<MaterialKey, string> = {
    nanh: 'Nanh Sói', mong: 'Móng Gấu', bom: 'Bờm Sư Tử', loi: 'Lõi Boss',
};
const DROP: Record<MonsterType, MaterialKey> = { soi: 'nanh', gau: 'mong', sutu: 'bom' };

// Chỉ số ghi theo phẩm Đỏ, phẩm thấp hơn nhận một phần (xem QUALITY_SCALE)
// Luật của hiệu ứng và duyên trong trận nằm ở BattleLogic.ts
export const BAOVAT_TYPES: {
    name: string; stats: Partial<Record<StatKey, number>>; effect: string; duyen: string; heroes: string[];
}[] = [
    { name: 'Phá Thiên Kiếm', stats: { cong: 100 }, effect: 'Đòn thứ 3 bỏ qua giáp',
      duyen: 'Đòn thứ 2 đã bỏ qua giáp, thêm 30% sát thương', heroes: ['zupitere', 'teasan', 'evan', 'tieulong'] },
    { name: 'Huyền Quy Giáp', stats: { thu: 100 }, effect: 'Khiêu khích địch',
      duyen: 'Phản lại 20% sát thương nhận vào', heroes: ['cain', 'mano', 'bangchu', 'bachho'] },
    { name: 'Sinh Tử Phiến', stats: { mau: 500 }, effect: 'Luân phiên đánh và hồi 5% máu cả đội',
      duyen: 'Hồi 8%, hồi sinh 1 đồng đội một lần mỗi trận', heroes: ['alberon', 'priya', 'elena_karadan', 'esthea'] },
    { name: 'Truy Hồn Cung', stats: { baoKich: 15 }, effect: 'Ưu tiên đánh địch ít máu nhất',
      duyen: 'Hạ được địch thì đánh thêm 1 lượt', heroes: ['victoria', 'mirsyl', 'hela', 'hacung'] },
    { name: 'Tụ Linh Châu', stats: { tocDo: 20 }, effect: 'Vào trận có sẵn 30 mana',
      duyen: 'Sau khi tung chiêu còn lại 30 mana', heroes: ['lily_shasha', 'phuongco'] },
    { name: 'Huyết Ngọc', stats: { cong: 60, mau: 300 }, effect: 'Hút máu 15% sát thương',
      duyen: 'Máu dưới 30% thì hút máu gấp đôi', heroes: ['lyca', 'laotienboi'] },
];

// Trắng, Xanh, Vàng, Đỏ (cùng thứ tự với QUALITIES)
export const QUALITY_SCALE = [0.25, 0.5, 0.75, 1];
export const RED = 3;
export const PITY_LIMIT = 10; // số lần lò cao cấp không ra Đỏ thì lần sau chắc chắn Đỏ

export const FURNACES = [
    { name: 'Lò Thường', materials: 10, loi: 0, gold: 3000, rates: [60, 30, 9, 1], pity: false },
    { name: 'Lò Cao Cấp', materials: 20, loi: 3, gold: 15000, rates: [0, 50, 38, 12], pity: true },
];

export function baoVatStats(item: BaoVat): [StatKey, number][] {
    const { stats } = BAOVAT_TYPES[item.type];
    return (Object.keys(stats) as StatKey[])
        .map(k => [k, Math.round(stats[k]! * QUALITY_SCALE[item.quality])]);
}

export const wornBy = (heroImage: string) => getBaoVats().find(b => b.id === getWearing()[heroImage]);

export const hasDuyen = (item: BaoVat, heroImage: string) =>
    item.quality === RED && BAOVAT_TYPES[item.type].heroes.indexOf(heroImage) >= 0;

export const duyenNames = (type: number) =>
    HEROES.filter(h => BAOVAT_TYPES[type].heroes.indexOf(h.image) >= 0).map(h => h.name);

export const normalMaterials = () => {
    const m = getMaterials();
    return m.nanh + m.mong + m.bom;
};

// Chế tạo: trừ nguyên liệu và vàng, trả về bảo vật mới hoặc null nếu không đủ
export function craft(index: number): BaoVat | null {
    const f = FURNACES[index];
    let quality = 0;
    if (f.pity && getPity() >= PITY_LIMIT) {
        quality = RED;
    } else {
        let roll = Math.random() * 100;
        while (quality < RED && roll >= f.rates[quality]) roll -= f.rates[quality++];
    }
    const type = Math.floor(Math.random() * BAOVAT_TYPES.length);
    const pity = !f.pity ? getPity() : quality === RED ? 0 : getPity() + 1;
    return craftBaoVat({ type, quality }, f.materials, f.loi, f.gold, pity);
}

// Mỗi quái rớt 1-3 nguyên liệu, boss rớt thêm 1 Lõi Boss
export function rollDrops(stage: Stage): Partial<Record<MaterialKey, number>> {
    const drops: Partial<Record<MaterialKey, number>> = {};
    stage.monsters.forEach(type => {
        const key = DROP[type];
        drops[key] = (drops[key] || 0) + 1 + Math.floor(Math.random() * 3);
        if (stage.boss) drops.loi = (drops.loi || 0) + 1;
    });
    addMaterials(drops);
    return drops;
}
