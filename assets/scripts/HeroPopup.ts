import { Node, UITransform, Sprite, SpriteFrame, resources, BlockInputEvents, ScrollView, Mask } from 'cc';
import { Hero, HEROES, StatKey } from './HeroData';
import { heroStats, STAT_NAMES, isPercent } from './ItemData';
import { MAX_LEVEL, getProgress, upgradeCost } from './SaveData';
import { createNode, fill, addText, createBox, onClick } from './Ui';

export function openHeroPopup(parent: Node, hero: Hero) {
    // Nền tối, chặn bấm xuyên xuống dưới
    const popup = createNode(parent, 0, 0, 720, 1280);
    popup.addComponent(BlockInputEvents);
    fill(popup, 720, 1280, '#000000', 0, 225);

    // Hình tướng, cao tối đa 60% màn hình, giữ đúng tỉ lệ
    const img = createNode(popup, 0, 216, 445, 768);
    resources.load(`images/${hero.image}/spriteFrame`, SpriteFrame, (err, frame) => {
        if (!img.isValid) return;
        if (err) {
            fill(img, 445, 768, '#B5762E');
            return;
        }
        const size = frame.originalSize;
        const scale = Math.min(680 / size.width, 768 / size.height);
        const sprite = img.addComponent(Sprite);
        sprite.sizeMode = Sprite.SizeMode.CUSTOM;
        sprite.spriteFrame = frame;
        img.getComponent(UITransform)!.setContentSize(size.width * scale, size.height * scale);
    });

    const { level, exp } = getProgress(hero.image);
    const cost = upgradeCost(hero.image);
    const isMax = level >= MAX_LEVEL;

    // Khung thông số cuộn được
    const W = 640, H = 420, ROW = 56;
    const panel = createNode(popup, 0, -400, W, H);
    fill(panel, W, H, '#1F4D3A');

    const view = createNode(panel, 0, 0, W, H - 20);
    view.addComponent(Mask);

    const stats = heroStats(HEROES.indexOf(hero));
    const rows = [
        ['Tên', hero.name],
        ['Cấp', `${level}/${MAX_LEVEL}`],
        ['EXP', isMax ? 'Tối đa' : `${exp}/${cost.needExp}`],
        ...(Object.keys(STAT_NAMES) as StatKey[]).map(k => {
            const unit = isPercent(k) ? '%' : '';
            const bonus = stats[k] - hero.base[k];
            return [STAT_NAMES[k], `${stats[k]}${unit}` + (bonus ? ` (+${bonus}${unit})` : '')];
        }),
        ['Lực chiến', `${stats.lucChien}`],
        ['Kỹ năng 1', hero.skills[0]],
        ['Kỹ năng 2', hero.skills[1]],
        ['Duyên phận', hero.duyenPhan],
    ];
    const content = createNode(view, 0, (H - 20) / 2, W, rows.length * ROW);
    content.getComponent(UITransform)!.setAnchorPoint(0.5, 1);
    rows.forEach(([key, value], i) => addText(content, 0, -(i + 0.5) * ROW, `${key}: ${value}`, 30));

    const scroll = panel.addComponent(ScrollView);
    scroll.content = content;
    scroll.horizontal = false;
    scroll.vertical = true;

    onClick(createBox(popup, 310, 590, 70, 70, '#C0392B', 'X', '', 36), () => popup.destroy());
}
