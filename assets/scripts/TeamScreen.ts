import { Node, UITransform, BlockInputEvents, Mask, EventTouch, tween, v3 } from 'cc';
import { HEROES, team } from './HeroData';
import { createNode, fill, addText, createBox, createCard, onClick } from './Ui';
import { openHeroPopup } from './HeroPopup';
import { persistLineup } from './ItemData';

const VIEW_H = 800;

export function openTeamScreen(parent: Node, onClose: () => void) {
    const screen = createNode(parent, 0, 0, 720, 1280);
    screen.addComponent(BlockInputEvents);
    fill(screen, 720, 1280, '#2E4A3C', 0);
    addText(screen, 0, 590, 'ĐỘI NGŨ', 40);
    onClick(createBox(screen, -285, 590, 110, 60, '#C0392B', 'Về'), () => {
        screen.destroy();
        onClose();
    });
    addText(screen, 0, 215, 'Nhấn giữ rồi kéo tướng lên ô muốn thay', 22);

    // Danh sách tướng bên dưới
    const view = createNode(screen, 0, -220, 720, VIEW_H);
    view.addComponent(Mask);
    const content = createNode(view, 0, VIEW_H / 2, 720, 0);
    content.getComponent(UITransform)!.setAnchorPoint(0.5, 1);

    // 4 ô đội hình, trượt lên trên
    const slotBox = createNode(screen, 0, 230, 720, 290);
    tween(slotBox).to(0.3, { position: v3(0, 390, 0) }, { easing: 'quadOut' }).start();
    let slots: Node[] = [];

    function render() {
        slotBox.destroyAllChildren();
        slots = team.map((id, i) => {
            const card = createCard(slotBox, -262.5 + i * 175, 0, 168, 290, HEROES[id]);
            onClick(card, () => openHeroPopup(parent, HEROES[id]));
            return card;
        });

        content.destroyAllChildren();
        const others = HEROES.map((_, id) => id).filter(id => team.indexOf(id) < 0);
        content.getComponent(UITransform)!.setContentSize(720, Math.ceil(others.length / 4) * 260);
        others.forEach((id, n) => {
            const card = createCard(content, -255 + (n % 4) * 170, -130 - Math.floor(n / 4) * 260, 150, 240, HEROES[id]);
            bindCard(card, id);
        });
    }

    function scrollBy(dy: number) {
        const max = Math.max(0, content.getComponent(UITransform)!.height - VIEW_H);
        const y = Math.min(Math.max(content.position.y + dy, VIEW_H / 2), VIEW_H / 2 + max);
        content.setPosition(0, y);
    }

    // Bấm: xem thông tin. Vuốt: cuộn. Nhấn giữ: kéo để thay.
    function bindCard(card: Node, id: number) {
        let timer: ReturnType<typeof setTimeout> | undefined;
        let ghost: Node | null = null;
        let scrolling = false;

        card.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
            scrolling = false;
            const loc = e.getUILocation();
            timer = setTimeout(() => {
                if (!card.isValid) return;
                ghost = createCard(screen, 0, 0, 168, 270, HEROES[id]);
                ghost.setWorldPosition(loc.x, loc.y, 0);
            }, 250);
        });

        card.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => {
            const loc = e.getUILocation();
            if (ghost) {
                ghost.setWorldPosition(loc.x, loc.y, 0);
                return;
            }
            const start = e.getUIStartLocation();
            if (!scrolling && Math.hypot(loc.x - start.x, loc.y - start.y) > 12) {
                scrolling = true;
                clearTimeout(timer);
            }
            if (scrolling) scrollBy(e.getUIDelta().y);
        });

        const release = (e: EventTouch) => {
            clearTimeout(timer);
            if (ghost) {
                const loc = e.getUILocation();
                const target = slots.findIndex(s => s.getComponent(UITransform)!.getBoundingBoxToWorld().contains(loc));
                ghost.destroy();
                ghost = null;
                if (target >= 0) {
                    team[target] = id;
                    persistLineup();
                    render();
                }
            } else if (!scrolling && e.type === Node.EventType.TOUCH_END) {
                openHeroPopup(parent, HEROES[id]);
            }
        };
        card.on(Node.EventType.TOUCH_END, release);
        card.on(Node.EventType.TOUCH_CANCEL, release); // thả tay bên ngoài thẻ
    }

    render();
}
