import { Node, BlockInputEvents, Label } from 'cc';
import { STAGES, MONSTERS } from './MonsterData';
import { getCleared, getStamina, spendStamina, MAX_STAMINA, STAGE_STAMINA } from './SaveData';
import { createNode, fill, addText, createBox, onClick } from './Ui';
import { openBattleScreen } from './BattleScreen';

export function openMapScreen(parent: Node, onClose: () => void) {
    let mapChosen = false;

    const screen = createNode(parent, 0, 0, 720, 1280);
    screen.addComponent(BlockInputEvents);
    fill(screen, 720, 1280, '#2E4A3C', 0);
    const body = createNode(screen, 0, 0, 720, 1280);

    function render() {
        body.destroyAllChildren();
        addText(body, 0, 590, mapChosen ? 'MAP 1' : 'CHỌN MAP', 40);
        onClick(createBox(body, -285, 590, 110, 60, '#C0392B', 'Về'), () => {
            if (mapChosen) {
                mapChosen = false;
                render();
            } else {
                screen.destroy();
                onClose();
            }
        });

        if (!mapChosen) {
            const map = createBox(body, 0, 300, 600, 240, '#3F6B57', `MAP 1\nQua ${getCleared()}/${STAGES.length} ải`, '', 36);
            onClick(map, () => { mapChosen = true; render(); });
            return;
        }

        const info = addText(body, 0, 545, `Thể lực ${getStamina()}/${MAX_STAMINA}  -  Mỗi ải tốn ${STAGE_STAMINA}`, 22)
            .getComponent(Label)!;

        STAGES.forEach((stage, i) => {
            const open = i <= getCleared(); // qua ải trước mới mở ải sau
            const count: Record<string, number> = {};
            stage.monsters.forEach(t => count[t] = (count[t] || 0) + 1);
            const enemy = stage.boss ? `BOSS ${MONSTERS[stage.monsters[0]].name}`
                : Object.keys(count).map(t => `${count[t]} ${MONSTERS[t as keyof typeof MONSTERS].name}`).join(', ');
            const text = open ? `Ải ${i + 1}\n${enemy}\nCấp nên có: ${stage.level}` : `Ải ${i + 1}\n(khóa)`;
            const color = !open ? '#666666' : stage.boss ? '#922B21' : '#A0522D';
            const box = createBox(body, i % 2 === 0 ? -175 : 175, 440 - Math.floor(i / 2) * 200, 320, 170, color, text, '', 26);
            if (open) onClick(box, () => {
                if (!spendStamina()) {
                    info.string = `Không đủ thể lực (${getStamina()}/${MAX_STAMINA})`;
                    return;
                }
                openBattleScreen(parent, i, render);
            });
        });
    }

    render();
}
