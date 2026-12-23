import { Node, Label, Color, UITransform, BlockInputEvents, ScrollView, Mask } from 'cc';
import { HEROES, team } from './HeroData';
import { QUALITIES, STAT_NAMES, isPercent, heroStats } from './ItemData';
import {
    BAOVAT_TYPES, FURNACES, MATERIAL_NAMES, PITY_LIMIT, craft, baoVatStats, wornBy, hasDuyen, duyenNames,
    normalMaterials,
} from './BaoVatData';
import { BaoVat, getGold, getMaterials, getPity, getBaoVats, getWearing, wearBaoVat } from './SaveData';
import { createNode, fill, addText, createBox, createCard, onClick } from './Ui';

const VIEW_H = 600;

export function openBaoVatScreen(parent: Node, onClose: () => void) {
    let tab = 0;      // 0: đeo, 1: chế tạo
    let selected = 0; // vị trí tướng đang chọn
    let result: BaoVat | null = null; // món vừa chế
    let scrollY = VIEW_H / 2;
    let list: Node | null = null;

    const screen = createNode(parent, 0, 0, 720, 1280);
    screen.addComponent(BlockInputEvents);
    fill(screen, 720, 1280, '#2E4A3C', 0);
    const body = createNode(screen, 0, 0, 720, 1280);

    const statText = (item: BaoVat) => baoVatStats(item)
        .map(([k, v]) => `${STAT_NAMES[k]} +${v}${isPercent(k) ? '%' : ''}`).join(', ');

    function itemBox(node: Node, x: number, y: number, w: number, h: number,
                     item: BaoVat, lines: string[], size: number) {
        const q = QUALITIES[item.quality];
        const box = createBox(node, x, y, w, h, q.color, lines.join('\n'), '', size);
        box.getComponentInChildren(Label)!.color = new Color().fromHEX(q.textColor);
        return box;
    }

    function render() {
        if (list && list.isValid) scrollY = list.position.y; // giữ vị trí cuộn
        list = null;
        body.destroyAllChildren();

        addText(body, 0, 590, 'BẢO VẬT', 40);
        onClick(createBox(body, -285, 590, 110, 60, '#C0392B', 'Về'), () => {
            screen.destroy();
            onClose();
        });
        const m = getMaterials();
        addText(body, 0, 525, `Vàng: ${getGold()}`, 24);
        addText(body, 0, 490, (Object.keys(MATERIAL_NAMES) as (keyof typeof m)[])
            .map(k => `${MATERIAL_NAMES[k]}: ${m[k]}`).join('   '), 22);
        ['Đeo bảo vật', 'Chế tạo'].forEach((name, i) => {
            onClick(createBox(body, -130 + i * 260, 430, 240, 60, i === tab ? '#D35400' : '#666666', name),
                    () => { tab = i; render(); });
        });

        if (tab === 0) renderWear();
        else renderCraft();
    }

    function renderWear() {
        team.forEach((heroId, pos) => {
            const x = -262.5 + pos * 175;
            if (pos === selected) fill(createNode(body, x, 250, 174, 256), 174, 256, '#FFD700');
            const card = createCard(body, x, 250, 168, 250, HEROES[heroId]);
            onClick(card, () => { selected = pos; render(); });
            addText(body, x, 105, `${heroStats(heroId).lucChien}`, 24);
        });

        const hero = HEROES[team[selected]];
        const worn = wornBy(hero.image);
        const info = !worn ? [`${hero.name} chưa đeo bảo vật`]
            : [
                `${BAOVAT_TYPES[worn.type].name}: ${BAOVAT_TYPES[worn.type].effect}`,
                worn.quality < 2 ? 'Cần phẩm Vàng trở lên mới có hiệu ứng'
                    : hasDuyen(worn, hero.image) ? `Kích duyên: ${BAOVAT_TYPES[worn.type].duyen}` : 'Chưa kích duyên',
            ];
        info.forEach((line, i) => addText(body, 0, 60 - i * 32, line, 22));

        const items = getBaoVats().slice().sort((a, b) => b.quality - a.quality || a.type - b.type);
        if (!items.length) {
            addText(body, 0, -200, 'Chưa có bảo vật, hãy sang tab Chế tạo', 26);
            return;
        }

        const height = Math.ceil(items.length / 2) * 150;
        const panel = createNode(body, 0, -330, 720, VIEW_H);
        const view = createNode(panel, 0, 0, 720, VIEW_H);
        view.addComponent(Mask);
        const maxY = VIEW_H / 2 + Math.max(0, height - VIEW_H);
        const content = createNode(view, 0, Math.min(scrollY, maxY), 720, height);
        content.getComponent(UITransform)!.setAnchorPoint(0.5, 1);
        const scroll = panel.addComponent(ScrollView);
        scroll.content = content;
        scroll.horizontal = false;
        list = content;

        items.forEach((item, i) => {
            const owner = HEROES.find(h => getWearing()[h.image] === item.id);
            const box = itemBox(content, i % 2 === 0 ? -175 : 175, -75 - Math.floor(i / 2) * 150, 340, 140, item, [
                BAOVAT_TYPES[item.type].name + (hasDuyen(item, hero.image) ? '  ★ Duyên' : ''),
                `${QUALITIES[item.quality].name}: ${statText(item)}`,
                owner ? `Đang đeo: ${owner.name}` : '',
            ], 20);
            // bấm để đeo, bấm lại món đang đeo để tháo
            onClick(box, () => { wearBaoVat(hero.image, item.id); render(); });
        });
    }

    function renderCraft() {
        FURNACES.forEach((f, i) => {
            const y = 270 - i * 230;
            fill(createNode(body, 0, y, 680, 200), 680, 200, '#1F4D3A');
            addText(body, -110, y + 65, f.name, 32);
            addText(body, -110, y + 20, `${f.materials} nguyên liệu${f.loi ? ` + ${f.loi} Lõi Boss` : ''} + ${f.gold} vàng`, 22);
            addText(body, -110, y - 20, QUALITIES.map((q, n) => `${q.name} ${f.rates[n]}%`).join('  '), 22);
            if (f.pity) {
                const left = PITY_LIMIT - getPity();
                addText(body, -110, y - 65, left > 0 ? `Chắc chắn Đỏ sau ${left} lần trượt` : 'Lần này chắc chắn Đỏ', 20);
            }
            const enough = normalMaterials() >= f.materials && getMaterials().loi >= f.loi && getGold() >= f.gold;
            const button = createBox(body, 250, y, 140, 80, enough ? '#D35400' : '#666666', 'Chế tạo', '', 28);
            if (enough) onClick(button, () => { result = craft(i); render(); });
        });

        if (result) {
            itemBox(body, 0, -270, 560, 220, result, [
                `Nhận được: ${BAOVAT_TYPES[result.type].name}`,
                `${QUALITIES[result.quality].name}: ${statText(result)}`,
                'Tướng hợp duyên:',
                duyenNames(result.type).join(', '),
            ], 24);
        }
    }

    render();
}
