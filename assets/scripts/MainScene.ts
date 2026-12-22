import { _decorator, Component, Node, profiler, Label, Color } from 'cc';
import { HEROES, team } from './HeroData';
import { createNode, createBox, createCard, onClick, addIcon } from './Ui';
import { openHeroPopup } from './HeroPopup';
import { openTeamScreen } from './TeamScreen';
import { heroStats } from './ItemData';
import { openEquipScreen } from './EquipScreen';
import { openLevelScreen } from './LevelScreen';
import { getGold, getStamina, MAX_STAMINA } from './SaveData';
import { openMailPopup } from './MailPopup';
import { openMapScreen } from './MapScreen';
import { openBaoVatScreen } from './BaoVatScreen';
const { ccclass } = _decorator;

@ccclass('MainScene')
export class MainScene extends Component {
    private teamBox!: Node;
    private staminaLabel!: Label;

    start() {
        profiler.hideStats();
        createBox(this.node, 0, 0, 720, 1280, '#7FA68A', '', 'bg');

        // Thanh thông tin
        this.box(0, 585, 700, 70, '#3F6B57', 'Cấp 5        Tiểu Yêu        Chưa vào Bang');
        const stamina = createBox(this.node, 0, 500, 300, 60, '#2E8B57', 'Thể Lực');
        this.staminaLabel = stamina.getComponentInChildren(Label)!;
        this.drawStamina();
        this.schedule(this.drawStamina, 1); // cập nhật mỗi giây
        addIcon(this.node, -125, 500, 50, 'theluc');
        this.box(-260, 500, 180, 50, '#8A6D3B', '315170');
        this.box(-260, 440, 180, 50, '#8A6D3B', '1170920');
        this.box(260, 500, 180, 50, '#8A6D3B', '200');
        this.box(260, 440, 180, 50, '#8A6D3B', 'Còn 30');

        // Thẻ tướng
        this.teamBox = createNode(this.node, 0, 230, 720, 290);
        this.drawTeam();

        // Hàng chức năng
        [['Nhiệm Vụ', 'nhiemvu'], ['Hộp Thư', 'hopthu'], ['Sự Kiện', 'sukien'], ['Server', 'quaserver'], ['Thẻ Tháng', 'thethang']]
            .forEach(([name, image], i) => {
                const node = this.menu(-280 + i * 140, 0, 120, 100, '#A0522D', name, image);
                if (image === 'hopthu') {
                    node.on('click', () => openMailPopup(this.node, () => this.drawTeam()));
                }
            });

        // Chế độ chơi
        const pve = this.menu(-240, -220, 180, 180, '#C0392B', 'PVE', 'pve', 36);
        pve.on('click', () => openMapScreen(this.node, () => this.drawTeam()));
        this.menu(0, -200, 220, 220, '#D35400', 'Chiêu Mộ', 'chieumo', 36);
        this.menu(240, -220, 180, 180, '#C0392B', 'PVP', 'pvp', 36);

        // Menu dưới
        [['Đội Ngũ', 'doingu'], ['Tăng Cấp', 'tangcap'], ['Trang Bị', 'trangbi'], ['Bảo Vật', 'baovat'], ['Luyện Hóa', 'luyenhoa']]
            .forEach(([name, image], i) => {
                const node = this.menu(-280 + i * 140, -540, 130, 120, '#2F5D50', name, image);
                if (image === 'doingu') {
                    node.on('click', () => openTeamScreen(this.node, () => this.drawTeam()));
                }
                if (image === 'trangbi') {
                    node.on('click', () => openEquipScreen(this.node, () => this.drawTeam()));
                }
                if (image === 'baovat') {
                    node.on('click', () => openBaoVatScreen(this.node, () => this.drawTeam()));
                }
                if (image === 'tangcap') {
                    node.on('click', () => openLevelScreen(this.node, () => this.drawTeam()));
                }
            });
    }

    private drawStamina() {
        this.staminaLabel.string = `Thể Lực ${getStamina()}/${MAX_STAMINA}`;
    }

    private drawTeam() {
        this.teamBox.destroyAllChildren();
        let total = 0;
        team.forEach((id, i) => {
            total += heroStats(id).lucChien;
            const card = createCard(this.teamBox, -262.5 + i * 175, 0, 168, 290, HEROES[id]);
            onClick(card, () => openHeroPopup(this.node, HEROES[id]));
        });
        const box = createBox(this.teamBox, 0, 200, 300, 60, '#1F4D3A', `⚔ ${total}`, '', 52);
        const label = box.getComponentInChildren(Label)!;
        label.isBold = true;
        label.color = new Color().fromHEX('#FFD700');        // chữ vàng
        label.enableOutline = true;                          // viền chữ
        label.outlineColor = new Color().fromHEX('#8B1A00');
        label.outlineWidth = 4;
        createBox(this.teamBox, -260, 210, 180, 50, '#8A6D3B', `${getGold()}`);
        addIcon(this.teamBox, -325, 210, 46, 'vang');
    }
    private box(x: number, y: number, w: number, h: number, color: string, text: string) {
        createBox(this.node, x, y, w, h, color, text);
    }

    private menu(x: number, y: number, w: number, h: number, color: string,
                 text: string, image: string, size = 24): Node {
        const node = createBox(this.node, x, y, w, h, color, text, image, size);
        onClick(node, () => console.log('Click:', text));
        return node;
    }
}
