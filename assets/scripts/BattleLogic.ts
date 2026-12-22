// Luật đánh, không phụ thuộc giao diện
import { HEROES, team } from './HeroData';
import { heroStats } from './ItemData';
import { MONSTERS, Stage } from './MonsterData';
import { SKILLS, DEFAULT_SKILL } from './Skills';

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
}

export type BattleEvent =
    | { type: 'hit'; target: Unit; damage: number; crit: boolean; execute?: boolean } // damage 0 là né được
    | { type: 'heal'; target: Unit; amount: number }
    | { type: 'skill'; caster: Unit; name: string };

// Tỉ lệ trúng = chính xác - né, giới hạn 5..100
export const dodgeChance = (attacker: Unit, target: Unit) =>
    100 - Math.min(100, Math.max(5, attacker.chinhXac - target.ne));

export function createUnits(stage: Stage): { heroes: Unit[]; monsters: Unit[] } {
    const heroes = team.map(id => {
        const s = heroStats(id);
        return {
            name: HEROES[id].name, image: HEROES[id].image, isHero: true, boss: false,
            hp: s.mau, maxHp: s.mau, cong: s.cong, thu: s.thu, tocDo: s.tocDo,
            baoKich: s.baoKich, ne: s.ne, chinhXac: s.chinhXac,
            mana: 0, skills: HEROES[id].skills, casts: 0,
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

    private damage(attacker: Unit, target: Unit, percent: number, ignoreDef = false): BattleEvent {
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
        caster.mana = 0;

        const dmg = skill.damage;
        if (dmg) {
            let percent = dmg.percent;
            let left = dmg.hits || 1;
            while (left-- > 0) {
                const enemies = this.alive(!caster.isHero);
                if (!enemies.length) break;
                const targets = dmg.to === 'all' ? enemies
                    : dmg.to === 'lowest' ? [enemies.reduce((a, b) => b.hp < a.hp ? b : a)]
                    : [enemies[Math.floor(Math.random() * enemies.length)]];
                targets.forEach(t => {
                    events.push(this.damage(caster, t, percent, dmg.ignoreDef));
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

        const targets = this.alive(!actor.isHero);
        const target = targets[Math.floor(Math.random() * targets.length)];
        const dodged = Math.random() * 100 < dodgeChance(actor, target);
        const events: BattleEvent[] = [dodged
            ? { type: 'hit', target, damage: 0, crit: false }
            : this.damage(actor, target, 100)];

        if (actor.skills.length) actor.mana += manaOf(actor).attack;
        if (!dodged && target.skills.length) target.mana += manaOf(target).hit;
        this.fighters = [actor, target];
        return { actor, events };
    }
}

// EXP chia đều, tướng đã ngã chỉ nhận một nửa phần của mình
export const expShares = (total: number, heroes: Unit[]) =>
    heroes.map(h => Math.floor(total / heroes.length * (h.hp > 0 ? 1 : 0.5)));
