import { Node, Label, Graphics, Color, UITransform, BlockInputEvents, tween, v3 } from 'cc';
import { HEROES, team } from './HeroData';
import { STAGES } from './MonsterData';
import { Battle, BattleEvent, Unit, maxMana, createUnits, expShares, isEnraged } from './BattleLogic';
import { addGold, addExp, setCleared } from './SaveData';
import { rollDrops, MATERIAL_NAMES } from './BaoVatData';
import { createNode, fill, addText, createBox, createCard, onClick, addIcon } from './Ui';

interface View { node: Node; hp: Graphics; hpText: Label; width: number; dead: boolean; mana?: Graphics; shade?: Node; }

export function openBattleScreen(parent: Node, stageIndex: number, onClose: () => void) {
    const stage = STAGES[stageIndex];
    const { heroes, monsters } = createUnits(stage);
    const battle = new Battle([...heroes, ...monsters]);
    const views = new Map<Unit, View>();
    let speed = 1;

    const screen = createNode(parent, 0, 0, 720, 1280);
    screen.addComponent(BlockInputEvents);
    fill(screen, 720, 1280, '#1E3328', 0);
    const close = () => { screen.destroy(); onClose(); };

    addText(screen, 0, 600, `Ải ${stageIndex + 1}`, 34);
    onClick(createBox(screen, -285, 600, 120, 56, '#C0392B', 'Thoát'), close);
    const speedButton = createBox(screen, 285, 600, 120, 56, '#2471C8', 'x1');
    onClick(speedButton, () => {
        speed = speed === 1 ? 2 : 1;
        speedButton.getComponentInChildren(Label)!.string = `x${speed}`;
    });
    const turnBar = createNode(screen, 0, 505, 720, 110);

    function addView(unit: Unit, node: Node, x: number, y: number, width: number) {
        const bar = createNode(screen, x, y, width, 22);
        fill(createNode(bar, 0, 0, width, 22), width, 22, '#000000', 6);
        const hp = createNode(bar, 0, 0, width, 22).addComponent(Graphics);
        const hpText = addText(bar, 0, 0, '', 18).getComponent(Label)!;
        const view: View = { node, hp, hpText, width, dead: false };
        if (unit.skills.length) { // thanh mana dưới thanh máu
            fill(createNode(screen, x, y - 20, width, 12), width, 12, '#000000', 4);
            view.mana = createNode(screen, x, y - 20, width, 12).addComponent(Graphics);
        }
        views.set(unit, view);
        drawHp(unit);
    }

    function drawHp(unit: Unit) {
        const view = views.get(unit)!;
        const w = view.width * unit.hp / unit.maxHp;
        view.hp.clear();
        view.hp.fillColor = new Color().fromHEX(unit.isHero ? '#27AE60' : '#E74C3C');
        view.hp.rect(-view.width / 2, -11, w, 22);
        view.hp.fill();
        view.hpText.string = `${unit.hp}/${unit.maxHp}`;
        if (view.mana) {
            view.mana.clear();
            view.mana.fillColor = new Color().fromHEX('#3498DB');
            view.mana.rect(-view.width / 2, -6, view.width * Math.min(unit.mana / maxMana(unit), 1), 12);
            view.mana.fill();
        }
        if (unit.hp <= 0 && !view.dead) {
            view.dead = true; // thẻ đen
            const size = view.node.getComponent(UITransform)!;
            view.shade = createNode(view.node, 0, 0, size.width, size.height);
            fill(view.shade, size.width, size.height, '#000000', 16, 220);
        }
        if (unit.hp > 0 && view.dead) { // được hồi sinh
            view.dead = false;
            view.shade!.destroy();
        }
    }

    // Quái ở trên, tối đa 3 con mỗi hàng
    monsters.forEach((m, i) => {
        const inRow = Math.min(3, monsters.length - Math.floor(i / 3) * 3);
        const x = (i % 3 - (inRow - 1) / 2) * 230;
        const y = 310 - Math.floor(i / 3) * 260;
        const node = createBox(screen, x, y, 200, 200, m.boss ? '#922B21' : '#6E4B2A');
        addIcon(node, 0, 15, 165, m.image);
        addText(node, 0, -80, m.name, 22);
        addView(m, node, x, y - 120, 200);
    });

    // 4 hero ở dưới
    heroes.forEach((h, i) => {
        const x = -262.5 + i * 175;
        const node = createCard(screen, x, -430, 168, 260, HEROES[team[i]]);
        addView(h, node, x, -585, 168);
    });

    function drawTurns() {
        turnBar.destroyAllChildren();
        addText(turnBar, -285, 0, 'Lượt tiếp:', 22);
        battle.upcoming(5).forEach((u, i) => {
            const box = createBox(turnBar, -165 + i * 105, 0, 96, 96, u.isHero ? '#2471C8' : '#922B21');
            addIcon(box, 0, 8, 76, u.image);
            addText(box, 0, -36, u.name.replace(' BOSS', ''), 14);
        });
    }

    function floatText(at: Node, value: string, hex: string, size: number, offset = 0) {
        const y = at.position.y + offset;
        const node = addText(screen, at.position.x, y, value, size);
        node.getComponent(Label)!.color = new Color().fromHEX(hex);
        tween(node)
            .to(0.5 / speed, { position: v3(at.position.x, y + 90, 0) })
            .call(() => node.destroy())
            .start();
    }

    function show(events: BattleEvent[]) {
        const count = new Map<Unit, number>(); // tránh chữ đè lên nhau
        events.forEach(e => {
            if (e.type === 'skill') {
                floatText(views.get(e.caster)!.node, e.name, '#5DF2FF', 40, 110);
                return;
            }
            const n = count.get(e.target) || 0;
            count.set(e.target, n + 1);
            const at = views.get(e.target)!.node;
            if (e.type === 'hit' && e.execute) floatText(at, 'KẾT LIỄU', '#FF00AA', 40, n * 40);
            else if (e.type === 'heal') floatText(at, e.revive ? `HỒI SINH +${e.amount}` : `+${e.amount}`, '#58D68D', 36, n * 40);
            else if (!e.damage) floatText(at, 'Né!', '#FFFFFF', 36, n * 40);
            else floatText(at, `${e.note ? e.note + ' ' : ''}-${e.damage}`, e.crit ? '#FFD700' : '#FF6B6B', e.crit ? 52 : 36, n * 40);
        });
        [...heroes, ...monsters].forEach(u => {
            drawHp(u);
            if (isEnraged(u)) views.get(u)!.node.setScale(1.15, 1.15, 1); // boss nổi giận
        });
        drawTurns(); // bỏ người vừa ngã khỏi hàng chờ
    }

    function next() {
        tween(screen).delay(0.8 / speed).call(() => {
            if (!screen.isValid) return;
            const turn = battle.step();
            if (!turn) return finish();

            const { actor, events } = turn;
            const from = views.get(actor)!.node;
            // Người đánh nhích về phía đối thủ rồi quay lại
            const home = from.position.clone();
            const forward = v3(home.x, home.y + (actor.isHero ? 45 : -45), 0);
            tween(from).to(0.15 / speed, { position: forward }).to(0.15 / speed, { position: home }).start();

            show(events);
            castSkills();
        }).start();
    }

    // Đánh thường hiện trước, lát sau từng kỹ năng mới được tính và vẽ
    function castSkills() {
        if (!battle.hasCast()) return next();
        tween(screen).delay(0.6 / speed).call(() => {
            show(battle.castNext());
            castSkills();
        }).start();
    }

    function finish() {
        const win = battle.result() === true;
        const lines = [win ? 'CHIẾN THẮNG' : 'THẤT BẠI'];
        if (win) {
            addGold(stage.gold);
            setCleared(stageIndex + 1);
            lines.push(`+${stage.gold} vàng`);
            const drops = rollDrops(stage);
            (Object.keys(drops) as (keyof typeof drops)[])
                .forEach(k => lines.push(`+${drops[k]} ${MATERIAL_NAMES[k]}`));
            expShares(stage.exp, heroes).forEach((exp, i) => {
                addExp(HEROES[team[i]].image, exp);
                lines.push(`${heroes[i].name}: +${exp} EXP`);
            });
        }
        const popup = createNode(screen, 0, 0, 720, 1280);
        fill(popup, 720, 1280, '#000000', 0, 190);
        createBox(popup, 0, 40, 560, 420, '#1F4D3A', lines.join('\n'), '', 34);
        onClick(createBox(popup, 0, -250, 240, 80, '#D35400', 'Về', '', 34), close);
    }

    drawTurns();
    next();
}
