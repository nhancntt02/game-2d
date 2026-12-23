// Luật đánh, không phụ thuộc giao diện
import { HEROES, team } from './HeroData';
import { heroStats } from './ItemData';
import { MONSTERS, Stage } from './MonsterData';
import { SKILLS, DEFAULT_SKILL } from './Skills';
import { wornBy, hasDuyen } from './BaoVatData';

// Loại bảo vật, cùng thứ tự với BAOVAT_TYPES
const PHA_THIEN = 0, HUYEN_QUY = 1, SINH_TU = 2, TRUY_HON = 3, TU_LINH = 4, HUYET_NGOC = 5;
const POWER_QUALITY = 2; // từ phẩm Vàng mới có hiệu ứng

// Mana: tối đa, nhận khi đánh, nhận khi bị đánh trúng
const MANA = {
    normal: { max: 100, attack: 30, hit: 15 },
    boss: { max: 200, attack: 20, hit: 10 },
};

export interface Unit {
    name: string;
    image: string;
    isHero: boolean;
    boss: boolean;
    hp: number;
    maxHp: number;
    cong: number;
    thu: number;
    tocDo: number;
    baoKich: number;
    ne: number;
    chinhXac: number;
    mana: number;
    skills: string[]; // không có kỹ năng thì không tích mana
    casts: number;
    power: number;    // loại bảo vật có hiệu ứng, -1 là không có
    duyen: boolean;   // đã kích duyên
    attacks: number;  // số lượt đã hành động
    revived: boolean; // đã dùng lượt hồi sinh
}

export type BattleEvent =
    // damage 0 là né được, note là chữ hiện kèm của hiệu ứng
    | { type: 'hit'; target: Unit; damage: number; crit: boolean; execute?: boolean; note?: string }
    | { type: 'heal'; target: Unit; amount: number; revive?: boolean }
    | { type: 'skill'; caster: Unit; name: string };

// Tỉ lệ trúng = chính xác - né, giới hạn 5..100
export const dodgeChance = (attacker: Unit, target: Unit) =>
    100 - Math.min(100, Math.max(5, attacker.chinhXac - target.ne));

export function createUnits(stage: Stage): { heroes: Unit[]; monsters: Unit[] } {
    const heroes = team.map(id => {
        const s = heroStats(id);
        const worn = wornBy(HEROES[id].image);
        const power = worn && worn.quality >= POWER_QUALITY ? worn.type : -1;
        const duyen = !!worn && hasDuyen(worn, HEROES[id].image);
        return {
            power, duyen, attacks: 0, revived: false,
            name: HEROES[id].name, image: HEROES[id].image, isHero: true, boss: false,
            hp: s.mau, maxHp: s.mau, cong: s.cong, thu: s.thu, tocDo: s.tocDo,
            baoKich: s.baoKich, ne: s.ne, chinhXac: s.chinhXac,
            mana: power === TU_LINH ? 30 : 0, skills: HEROES[id].skills, casts: 0,
        };
    });
    const monsters = stage.monsters.map(type => {
        const m = MONSTERS[type];
        const boss = !!stage.boss;
        const up = boss ? 1.5 : 1; // boss +50% máu, công, thủ
        const hp = Math.round(m.mau * stage.mul * up);
        return {
            name: boss ? `${m.name} BOSS` : m.name, image: type, isHero: false, boss,
            hp, maxHp: hp, cong: Math.round(m.cong * stage.mul * up), thu: Math.round(m.thu * up),
            tocDo: m.tocDo, baoKich: m.baoKich, ne: m.ne, chinhXac: m.chinhXac,
            mana: 0, skills: boss ? m.skills : [], casts: 0,
            power: -1, duyen: false, attacks: 0, revived: false,
        };
    });
    return { heroes, monsters };
}

const manaOf = (u: Unit) => (u.boss ? MANA.boss : MANA.normal);
export const maxMana = (u: Unit) => manaOf(u).max; // UI dùng để vẽ thanh mana

export const isEnraged = (u: Unit) => u.boss && u.hp > 0 && u.hp < u.maxHp / 2;

export class Battle {
    private queue: Unit[] = [];
    private fighters: Unit[] = []; // người đánh và người bị đánh ở lượt này

    constructor(public units: Unit[]) {}

    // Tốc độ cao đánh trước, bằng nhau thì hero trước
    private order(): Unit[] {
        return this.units.filter(u => u.hp > 0)
            .sort((a, b) => b.tocDo - a.tocDo || Number(b.isHero) - Number(a.isHero));
    }

    // null: chưa kết thúc, true: thắng, false: thua
    result(): boolean | null {
        if (!this.units.some(u => !u.isHero && u.hp > 0)) return true;
        if (!this.units.some(u => u.isHero && u.hp > 0)) return false;
        return null;
    }

    // Những lượt sắp tới
    upcoming(count: number): Unit[] {
        const list = this.queue.filter(u => u.hp > 0);
        const next = this.order();
        while (next.length && list.length < count) list.push(...next);
        return list.slice(0, count);
    }

    private alive(isHero: boolean) {
        return this.units.filter(u => u.isHero === isHero && u.hp > 0);
    }

    // Một đòn đánh và các hiệu ứng đi kèm (phản đòn, hút máu)
    private strike(attacker: Unit, target: Unit, percent: number, ignoreDef = false, note?: string): BattleEvent[] {
        const before = target.hp;
        const events: BattleEvent[] = [{ ...this.damage(attacker, target, percent, ignoreDef), note }];
        const lost = before - target.hp;

        if (target.power === HUYEN_QUY && target.duyen && lost > 0) {
            const back = Math.max(1, Math.round(lost * 0.2));
            attacker.hp = Math.max(0, attacker.hp - back);
            events.push({ type: 'hit', target: attacker, damage: back, crit: false, note: 'Phản đòn' });
        }
        if (attacker.power === HUYET_NGOC && attacker.hp > 0) {
            const rate = attacker.duyen && attacker.hp < attacker.maxHp * 0.3 ? 0.3 : 0.15;
            const amount = Math.min(Math.round(lost * rate), attacker.maxHp - attacker.hp);
            if (amount > 0) events.push(this.heal(attacker, amount));
        }
        return events;
    }

    private heal(target: Unit, amount: number): BattleEvent {
        target.hp += amount;
        return { type: 'heal', target, amount };
    }

    // Có người khiêu khích thì phải đánh người đó. Trả về danh sách mục tiêu được chọn ngẫu nhiên.
    private taunted(enemies: Unit[]) {
        const taunters = enemies.filter(u => u.power === HUYEN_QUY);
        return taunters.length ? taunters : enemies;
    }

    private pickRandom(list: Unit[]) {
        return list[Math.floor(Math.random() * list.length)];
    }

    // Sinh Tử Phiến: lượt hồi máu cho đội, kích duyên thì hồi sinh 1 đồng đội một lần
    private support(actor: Unit): BattleEvent[] {
        const events: BattleEvent[] = [];
        const percent = actor.duyen ? 8 : 5;
        this.alive(actor.isHero).forEach(t => {
            const amount = Math.min(Math.round(t.maxHp * percent / 100), t.maxHp - t.hp);
            events.push(this.heal(t, amount));
        });
        const fallen = this.units.find(u => u.isHero === actor.isHero && u.hp <= 0);
        if (actor.duyen && !actor.revived && fallen) {
            actor.revived = true;
            fallen.mana = 0;
            fallen.hp = Math.round(fallen.maxHp * 0.3);
            events.push({ type: 'heal', target: fallen, amount: fallen.hp, revive: true });
        }
        return events;
    }

    private damage(attacker: Unit, target: Unit, percent: number, ignoreDef = false): Extract<BattleEvent, { type: 'hit' }> {
        const attack = attacker.cong * percent / 100 * (isEnraged(attacker) ? 2 : 1);
        const reduce = ignoreDef ? 0 : Math.min(0.9, target.thu / (100 + target.thu));
        const crit = Math.random() * 100 < attacker.baoKich;
        const damage = Math.max(1, Math.round(attack * (1 - reduce) * (crit ? 1.5 : 1)));
        target.hp = Math.max(0, target.hp - damage);
        return { type: 'hit', target, damage, crit };
    }

    private canCast(u: Unit) {
        return u.hp > 0 && u.skills.length > 0 && u.mana >= maxMana(u) && this.result() === null;
    }

    // Còn ai đầy mana đang chờ tung kỹ năng không
    hasCast() {
        return this.fighters.some(u => this.canCast(u));
    }

    // Tung kỹ năng của một người đang chờ (người đánh trước)
    castNext(): BattleEvent[] {
        const caster = this.fighters.find(u => this.canCast(u));
        return caster ? this.cast(caster) : [];
    }

    // Kỹ năng luôn trúng, hai kỹ năng của tướng dùng xen kẽ
    private cast(caster: Unit): BattleEvent[] {
        const name = caster.skills[caster.casts++ % caster.skills.length];
        const skill = SKILLS[name] || DEFAULT_SKILL;
        const events: BattleEvent[] = [{ type: 'skill', caster, name }];
        caster.mana = caster.power === TU_LINH && caster.duyen ? 30 : 0;

        const dmg = skill.damage;
        if (dmg) {
            let percent = dmg.percent;
            let left = dmg.hits || 1;
            while (left-- > 0) {
                const enemies = this.alive(!caster.isHero);
                if (!enemies.length) break;
                const targets = dmg.to === 'all' ? enemies
                    : dmg.to === 'lowest' ? [enemies.reduce((a, b) => b.hp < a.hp ? b : a)]
                    : [this.pickRandom(this.taunted(enemies))];
                targets.forEach(t => {
                    events.push(...this.strike(caster, t, percent, dmg.ignoreDef));
                    if (!t.boss && t.hp > 0 && t.hp < t.maxHp * (dmg.executeBelow || 0) / 100) {
                        events.push({ type: 'hit', target: t, damage: t.hp, crit: false, execute: true });
                        t.hp = 0;
                    }
                    if (dmg.breakDef) t.thu = Math.round(t.thu * (1 - dmg.breakDef / 100));
                });
                // Hạ được địch thì dùng tiếp lên mục tiêu khác, yếu đi
                if (dmg.chain && targets.some(t => t.hp <= 0)) {
                    percent *= dmg.chain;
                    left++;
                }
            }
        }
        const heal = skill.heal;
        if (heal) {
            (heal.to === 'team' ? this.alive(caster.isHero) : [caster]).forEach(t => {
                const value = heal.flat || Math.round(t.maxHp * (heal.percent || 0) / 100);
                const amount = Math.min(value, t.maxHp - t.hp);
                t.hp += amount;
                events.push({ type: 'heal', target: t, amount });
            });
        }
        if (skill.defUp) caster.thu = Math.round(caster.thu * (1 + skill.defUp / 100));
        return events;
    }

    // Một lượt đánh thường. Kỹ năng được tung riêng bằng castNext()
    step(): { actor: Unit; events: BattleEvent[] } | null {
        if (this.result() !== null) return null;
        this.queue = this.queue.filter(u => u.hp > 0);
        if (!this.queue.length) this.queue = this.order();
        const actor = this.queue.shift()!;

        actor.attacks++;
        if (actor.skills.length) actor.mana += manaOf(actor).attack;

        if (actor.power === SINH_TU && actor.attacks % 2 === 0) {
            this.fighters = [actor];
            return { actor, events: this.support(actor) };
        }

        const enemies = this.alive(!actor.isHero);
        const choices = this.taunted(enemies);
        // Truy Hồn Cung đánh người ít máu nhất (trừ khi bị khiêu khích)
        const target = actor.power === TRUY_HON
            ? choices.reduce((x, y) => y.hp < x.hp ? y : x)
            : this.pickRandom(choices);

        // Phá Thiên Kiếm: mỗi đòn thứ 3 (kích duyên: thứ 2) bỏ qua giáp
        const pierce = actor.power === PHA_THIEN && actor.attacks % (actor.duyen ? 2 : 3) === 0;
        const dodged = Math.random() * 100 < dodgeChance(actor, target);
        const events: BattleEvent[] = dodged
            ? [{ type: 'hit', target, damage: 0, crit: false }]
            : this.strike(actor, target, pierce && actor.duyen ? 130 : 100, pierce, pierce ? 'Xuyên giáp' : undefined);

        if (!dodged && target.skills.length) target.mana += manaOf(target).hit;
        // Truy Hồn Cung kích duyên: hạ được địch thì đánh thêm lượt
        if (actor.power === TRUY_HON && actor.duyen && target.hp <= 0 && actor.hp > 0 && this.result() === null) {
            this.queue.unshift(actor);
        }
        this.fighters = [actor, target];
        return { actor, events };
    }
}

// EXP chia đều, tướng đã ngã chỉ nhận một nửa phần của mình
export const expShares = (total: number, heroes: Unit[]) =>
    heroes.map(h => Math.floor(total / heroes.length * (h.hp > 0 ? 1 : 0.5)));
