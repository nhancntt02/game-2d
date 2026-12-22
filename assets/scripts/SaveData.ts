import { sys } from 'cc';

// Mọi việc đọc/ghi dữ liệu nằm ở đây, sau này thay bằng API
const KEY = 'game_save';
export const MAX_LEVEL = 20;
export const GOLD_PER_EXP = 4;
export const MAX_STAMINA = 200;
export const STAGE_STAMINA = 5; // thể lực tốn mỗi lần đi ải
const STAMINA_REGEN_MS = 60 * 1000; // 1 phút hồi 1 điểm
export const BOTTLES = [
    { name: 'Bình EXP Nhỏ', exp: 100, start: 10, color: '#2471C8' },
    { name: 'Bình EXP Vừa', exp: 1000, start: 5, color: '#7D3C98' },
    { name: 'Bình EXP Lớn', exp: 5000, start: 2, color: '#B9770E' },
];
const VERSION = 2; // bản lưu cũ hơn sẽ bị đưa vàng về 0

export interface HeroProgress { level: number; exp: number; }

// Đội hình, trang bị đang đeo và thuộc tính của trang sức
export interface Lineup { team: number[]; equipped: number[][]; jewelry: string[][]; }

export type MaterialKey = 'nanh' | 'mong' | 'bom' | 'loi';
export interface BaoVat { id: number; type: number; quality: number; }

interface Save {
    version: number;
    gold: number;
    heroes: Record<string, HeroProgress>;
    bottles: number[];
    cleared: number; // số ải đã qua
    lineup?: Lineup;
    stamina: number;
    staminaAt: number; // mốc thời gian bắt đầu tính hồi điểm tiếp theo
    materials: Record<MaterialKey, number>;
    baoVats: BaoVat[];
    wearing: Record<string, number>; // tên ảnh tướng -> id bảo vật
    pity: number;   // số lần lò cao cấp liên tiếp không ra Đỏ
    nextId: number;
}

function load(): Save {
    const fresh: Save = {
        version: VERSION, gold: 0, heroes: {}, bottles: BOTTLES.map(b => b.start), cleared: 0,
        stamina: MAX_STAMINA, staminaAt: Date.now(),
        materials: { nanh: 0, mong: 0, bom: 0, loi: 0 }, baoVats: [], wearing: {}, pity: 0, nextId: 1,
    };
    try {
        const data = JSON.parse(sys.localStorage.getItem(KEY) || '{}');
        const loaded: Save = { ...fresh, ...data }; // bản lưu cũ chưa có bình thì lấy mặc định
        if (data.version !== VERSION) {
            loaded.version = VERSION;
            if (data.gold !== undefined) loaded.gold = 0; // chỉ reset vàng, giữ cấp và bình
        }
        return loaded;
    } catch {
        return fresh; // dữ liệu lưu bị hỏng
    }
}

const save = load();
const persist = () => sys.localStorage.setItem(KEY, JSON.stringify(save));

export const getGold = () => save.gold;

// Cộng thể lực theo thời gian đã trôi qua, tính cả lúc tắt game
function regenStamina() {
    const now = Date.now();
    const gained = Math.max(0, Math.floor((now - save.staminaAt) / STAMINA_REGEN_MS));
    save.stamina = Math.min(MAX_STAMINA, save.stamina + gained);
    save.staminaAt += gained * STAMINA_REGEN_MS;
    // đầy thì không tích thời gian; chỉnh lùi đồng hồ thì tính lại từ bây giờ
    if (save.stamina >= MAX_STAMINA || save.staminaAt > now) save.staminaAt = now;
}

export function getStamina() {
    regenStamina();
    return save.stamina;
}

// Trừ thể lực để đi ải, không đủ thì trả về false
export function spendStamina(): boolean {
    regenStamina();
    if (save.stamina < STAGE_STAMINA) return false;
    save.stamina -= STAGE_STAMINA;
    persist();
    return true;
}

export function addGold(amount: number) {
    save.gold += amount;
    persist();
}

// key là tên ảnh của tướng, không đổi khi sắp xếp lại LIST
export const getProgress = (key: string): HeroProgress => save.heroes[key] || { level: 1, exp: 0 };

export const getCleared = () => save.cleared;

export function setCleared(stage: number) {
    save.cleared = Math.max(save.cleared, stage);
    persist();
}

export function addExp(key: string, amount: number) {
    const { level, exp } = getProgress(key);
    save.heroes[key] = { level, exp: exp + amount };
    persist();
}

export const getLineup = () => save.lineup;

export function saveLineup(lineup: Lineup) {
    save.lineup = lineup;
    persist();
}

export const getMaterials = () => save.materials;
export const getBaoVats = () => save.baoVats;
export const getWearing = () => save.wearing;
export const getPity = () => save.pity;

export function addMaterials(drops: Partial<Record<MaterialKey, number>>) {
    (Object.keys(drops) as MaterialKey[]).forEach(k => save.materials[k] += drops[k]!);
    persist();
}

// amount là nguyên liệu thường (loại nào cũng được), lấy loại đang nhiều nhất trước
export function craftBaoVat(item: { type: number; quality: number }, amount: number, loi: number,
                            gold: number, pity: number): BaoVat | null {
    const m = save.materials;
    if (m.nanh + m.mong + m.bom < amount || m.loi < loi || save.gold < gold) return null;
    for (let i = 0; i < amount; i++) {
        const key = (['nanh', 'mong', 'bom'] as MaterialKey[]).reduce((a, b) => m[b] > m[a] ? b : a);
        m[key]--;
    }
    m.loi -= loi;
    save.gold -= gold;
    save.pity = pity;
    const made = { id: save.nextId++, ...item };
    save.baoVats.push(made);
    persist();
    return made;
}

// Mỗi tướng 1 bảo vật, mỗi món 1 người đeo. Đeo lại món đang đeo là tháo.
export function wearBaoVat(hero: string, id: number) {
    if (save.wearing[hero] === id) {
        delete save.wearing[hero];
    } else {
        Object.keys(save.wearing).forEach(k => { if (save.wearing[k] === id) delete save.wearing[k]; });
        save.wearing[hero] = id;
    }
    persist();
}

export const getBottles = (i: number) => save.bottles[i];
export const bottlePrice = (i: number) => BOTTLES[i].exp * GOLD_PER_EXP;

export function buyBottle(i: number): boolean {
    if (save.gold < bottlePrice(i)) return false;
    save.gold -= bottlePrice(i);
    save.bottles[i]++;
    persist();
    return true;
}

// EXP được phép vượt mức cần của cấp hiện tại, phần dư giữ cho cấp sau
export function useBottle(key: string, i: number): boolean {
    const { level, exp } = getProgress(key);
    if (level >= MAX_LEVEL || save.bottles[i] <= 0) return false;
    save.bottles[i]--;
    save.heroes[key] = { level, exp: exp + BOTTLES[i].exp };
    persist();
    return true;
}

export function upgradeCost(key: string) {
    const { level } = getProgress(key);
    return { needExp: 50 * level * level, fee: 500 * level };
}

export function levelUp(key: string): boolean {
    const { level, exp } = getProgress(key);
    const { needExp, fee } = upgradeCost(key);
    if (level >= MAX_LEVEL || exp < needExp || save.gold < fee) return false;
    save.gold -= fee;
    save.heroes[key] = { level: level + 1, exp: exp - needExp };
    persist();
    return true;
}
