import { Node, Label, Color, UITransform, BlockInputEvents, ScrollView, Mask } from 'cc';
import { HEROES, team } from './HeroData';
import { ITEMS, SLOTS, QUALITIES, STAT_NAMES, equipped, heroStats, persistLineup } from './ItemData';
import { createNode, fill, addText, createBox, createCard, onClick } from './Ui';

const VIEW_H = 780;

export function openEquipScreen(parent: Node, onClose: () => void) {
    let selected = 0; // vị trí tướng đang chọn

    const screen = createNode(parent, 0, 0, 720, 1280);
    screen.addComponent(BlockInputEvents);
    fill(screen, 720, 1280, '#2E4A3C', 0);
    addText(screen, 0, 590, 'TRANG BỊ', 40);
    onClick(createBox(screen, -285, 590, 110, 60, '#C0392B', 'Về'), () => {
        screen.destroy();
        onClose();
    });
    addText(screen, 0, 185, 'Chọn tướng, bấm món đồ để đeo, bấm lại để tháo', 22);

    const heroBox = createNode(screen, 0, 390, 720, 290);

    // Danh sách trang bị (cuộn được)
    const panel = createNode(screen, 0, -230, 720, VIEW_H);
    const view = createNode(panel, 0, 0, 720, VIEW_H);
    view.addComponent(Mask);
    const content = createNode(view, 0, VIEW_H / 2, 720, Math.ceil(ITEMS.length / 2) * 140);
    content.getComponent(UITransform)!.setAnchorPoint(0.5, 1);
    const scroll = panel.addComponent(ScrollView);
    scroll.content = content;
    scroll.horizontal = false;

    function itemBox(parentNode: Node, x: number, y: number, w: number, h: number,
                     quality: number, text: string, size: number) {
        const box = createBox(parentNode, x, y, w, h, QUALITIES[quality].color, text, '', size);
        box.getComponentInChildren(Label)!.color = new Color().fromHEX(QUALITIES[quality].textColor);
        return box;
    }

    function render() {
        heroBox.destroyAllChildren();
        team.forEach((heroId, pos) => {
            const x = -262.5 + pos * 175;
            if (pos === selected) fill(createNode(heroBox, x, 0, 174, 296), 174, 296, '#FFD700');
            const card = createCard(heroBox, x, 0, 168, 290, HEROES[heroId]);

            // 4 ô đè lên khung tướng
            const holder = createNode(heroBox, x, 0, 168, 290);
            SLOTS.forEach((slotName, slot) => {
                const bx = slot % 2 === 0 ? -42 : 42;
                const by = slot < 2 ? 60 : -30;
                const id = equipped[pos][slot];
                if (id >= 0) {
                    const item = ITEMS[id];
                    itemBox(holder, bx, by, 80, 86, item.quality, item.name.split(' ').join('\n'), 16);
                } else {
                    const empty = createNode(holder, bx, by, 80, 86);
                    fill(empty, 80, 86, '#000000', 10, 140);
                    addText(empty, 0, 0, slotName.split(' ').join('\n'), 18);
                }
            });
            const select = () => { selected = pos; render(); };
            onClick(card, select);
            onClick(holder, select);
            addText(heroBox, x, -170, `${heroStats(heroId).lucChien}`, 26);
        });

        content.destroyAllChildren();
        ITEMS.forEach((item, id) => {
            const owner = equipped.findIndex(slots => slots[item.slot] === id);
            const q = QUALITIES[item.quality];
            const lines = [
                item.name,
                `${SLOTS[item.slot]} · ${q.name} +${q.pct}%`,
                item.stats.map(k => STAT_NAMES[k]).join(', '),
                owner >= 0 ? `Đang đeo: ${HEROES[team[owner]].name}` : '',
            ];
            const box = itemBox(content, id % 2 === 0 ? -175 : 175, -70 - Math.floor(id / 2) * 140,
                                340, 130, item.quality, lines.join('\n'), 20);
            onClick(box, () => {
                if (owner === selected) {
                    equipped[selected][item.slot] = -1;
                } else {
                    if (owner >= 0) equipped[owner][item.slot] = -1; // mỗi món chỉ 1 người đeo
                    equipped[selected][item.slot] = id;
                }
                persistLineup();
                render();
            });
        });
    }

    render();
}
