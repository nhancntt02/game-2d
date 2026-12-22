import { Node, BlockInputEvents, Label } from 'cc';
import { addGold, getGold, addMaterials, getMaterials } from './SaveData';
import { MATERIAL_NAMES } from './BaoVatData';
import { createNode, fill, addText, createBox, onClick, addIcon } from './Ui';

const REWARD = 10000;
const MATERIAL_REWARD = 10; // mỗi loại, mỗi lần nhận (để test)

export function openMailPopup(parent: Node, onClose: () => void) {
    const popup = createNode(parent, 0, 0, 720, 1280);
    popup.addComponent(BlockInputEvents);
    fill(popup, 720, 1280, '#000000', 0, 200);

    const panel = createNode(popup, 0, 0, 640, 760);
    fill(panel, 640, 760, '#1F4D3A');
    addText(panel, 0, 330, 'HỘP THƯ', 40);
    onClick(createBox(panel, 275, 335, 60, 60, '#C0392B', 'X', '', 32), () => {
        popup.destroy();
        onClose();
    });

    // Thư nhận vàng, bấm bao nhiêu lần cũng được
    const letter = createNode(panel, 0, 180, 580, 180);
    fill(letter, 580, 180, '#8A6D3B');
    addText(letter, -100, 30, 'Thư tặng vàng', 32);
    addIcon(letter, -210, -30, 48, 'vang');
    addText(letter, -100, -30, `+${REWARD} vàng`, 28);

    const balance = addText(panel, 0, 50, '', 28).getComponent(Label)!;
    const show = () => balance.string = `Vàng hiện có: ${getGold()}`;
    show();

    onClick(createBox(letter, 190, 0, 150, 80, '#D35400', 'Nhận', '', 32), () => {
        addGold(REWARD);
        show();
    });

    // Thư nhận nguyên liệu đánh quái
    const keys = Object.keys(MATERIAL_NAMES) as (keyof typeof MATERIAL_NAMES)[];
    const gift = createNode(panel, 0, -100, 580, 180);
    fill(gift, 580, 180, '#8A6D3B');
    addText(gift, -100, 30, 'Thư tặng nguyên liệu', 32);
    addText(gift, -100, -30, `Mỗi loại +${MATERIAL_REWARD}`, 28);

    const stock = addText(panel, 0, -280, '', 26).getComponent(Label)!;
    const showStock = () => stock.string = keys.map(k => `${MATERIAL_NAMES[k]}: ${getMaterials()[k]}`).join('\n');
    showStock();
    stock.lineHeight = 34;

    onClick(createBox(gift, 190, 0, 150, 80, '#D35400', 'Nhận', '', 32), () => {
        const reward: Partial<Record<keyof typeof MATERIAL_NAMES, number>> = {};
        keys.forEach(k => reward[k] = MATERIAL_REWARD);
        addMaterials(reward);
        showStock();
    });
}
