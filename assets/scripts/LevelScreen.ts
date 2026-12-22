import { Node, BlockInputEvents } from 'cc';
import { HEROES, team } from './HeroData';
import { heroStats } from './ItemData';
import { BOTTLES, MAX_LEVEL, getGold, getProgress, getBottles, bottlePrice, buyBottle, useBottle, upgradeCost, levelUp } from './SaveData';
import { createNode, fill, addText, createBox, createCard, onClick, addIcon } from './Ui';

export function openLevelScreen(parent: Node, onClose: () => void) {
    let selected = 0; // vị trí tướng đang chọn

    const screen = createNode(parent, 0, 0, 720, 1280);
    screen.addComponent(BlockInputEvents);
    fill(screen, 720, 1280, '#2E4A3C', 0);
    const body = createNode(screen, 0, 0, 720, 1280);

    // Nút bị mờ (xám) thì không bấm được
    function button(x: number, y: number, w: number, h: number, text: string,
                    enabled: boolean, action: () => void, size = 28) {
        const node = createBox(body, x, y, w, h, enabled ? '#D35400' : '#666666', text, '', size);
        if (enabled) {
            onClick(node, () => {
                action();
                render();
            });
        }
    }

    function render() {
        body.destroyAllChildren();
        addText(body, 0, 590, 'TĂNG CẤP', 40);
        addIcon(body, 170, 590, 44, 'vang');
        addText(body, 260, 590, `${getGold()}`, 26);
        onClick(createBox(body, -285, 590, 110, 60, '#C0392B', 'Về'), () => {
            screen.destroy();
            onClose();
        });

        team.forEach((heroId, pos) => {
            const x = -262.5 + pos * 175;
            if (pos === selected) fill(createNode(body, x, 390, 174, 296), 174, 296, '#FFD700');
            const card = createCard(body, x, 390, 168, 290, HEROES[heroId]);
            onClick(card, () => { selected = pos; render(); });
        });

        const heroId = team[selected];
        const hero = HEROES[heroId];
        const { level, exp } = getProgress(hero.image);
        const { needExp, fee } = upgradeCost(hero.image);
        const isMax = level >= MAX_LEVEL;

        addText(body, 0, 205, `${hero.name}  -  Cấp ${level}/${MAX_LEVEL}`, 32);
        addText(body, 0, 160, `Lực chiến: ${heroStats(heroId).lucChien}`, 26);

        // Thanh EXP
        fill(createNode(body, 0, 110, 600, 40), 600, 40, '#1B2B23', 10);
        const width = isMax ? 600 : 600 * Math.min(exp / needExp, 1);
        if (width > 0) fill(createNode(body, -300 + width / 2, 110, width, 40), width, 40, '#27AE60', 10);
        addText(body, 0, 110, isMax ? 'Cấp tối đa' : `EXP ${exp}/${needExp}`, 24);

        const text = isMax ? 'Đã đạt cấp tối đa'
            : exp < needExp ? 'Chưa đủ EXP'
            : getGold() < fee ? `Thiếu vàng (cần ${fee})`
            : `LÊN CẤP (${fee} vàng)`;
        button(0, 30, 460, 80, text, !isMax && exp >= needExp && getGold() >= fee, () => levelUp(hero.image), 32);

        BOTTLES.forEach((bottle, i) => {
            const y = -110 - i * 140;
            fill(createNode(body, 0, y, 680, 120), 680, 120, bottle.color);
            addIcon(body, -285, y, 90, 'binhkinhnghiem');
            addText(body, -110, y + 20, `${bottle.name}  x${getBottles(i)}`, 28);
            addText(body, -110, y - 24, `+${bottle.exp} EXP`, 24);
            button(90, y, 130, 70, 'Dùng', !isMax && getBottles(i) > 0, () => useBottle(hero.image, i));
            button(250, y, 160, 70, `Mua\n${bottlePrice(i)}`, getGold() >= bottlePrice(i), () => buyBottle(i), 24);
        });
    }

    render();
}
