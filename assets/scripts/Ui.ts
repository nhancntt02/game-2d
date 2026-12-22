import { Node, Label, Graphics, Color, UITransform, Button, Sprite, SpriteFrame, resources } from 'cc';
import { Hero } from './HeroData';

export function createNode(parent: Node, x: number, y: number, w: number, h: number): Node {
    const node = new Node();
    node.layer = parent.layer;
    node.parent = parent;
    node.setPosition(x, y);
    node.addComponent(UITransform).setContentSize(w, h);
    return node;
}

export function fill(node: Node, w: number, h: number, hex: string, radius = 16, alpha = 255) {
    const g = node.addComponent(Graphics);
    const color = new Color().fromHEX(hex);
    color.a = alpha;
    g.fillColor = color;
    g.roundRect(-w / 2, -h / 2, w, h, radius);
    g.fill();
}

export function addText(parent: Node, x: number, y: number, value: string, size = 24): Node {
    const node = createNode(parent, x, y, 0, 0);
    const label = node.addComponent(Label);
    label.string = value;
    label.fontSize = size;
    label.lineHeight = size + 4;
    return node;
}

// Khối màu + chữ. Có ảnh thì ảnh thay cho khối màu và chữ.
export function createBox(parent: Node, x: number, y: number, w: number, h: number,
                          hex: string, text = '', image = '', size = 24): Node {
    const node = createNode(parent, x, y, w, h);
    fill(node, w, h, hex);
    const label = text ? addText(node, 0, 0, text, size) : null;

    if (image) {
        resources.load(`images/${image}/spriteFrame`, SpriteFrame, (err, frame) => {
            if (err || !node.isValid) return;
            node.getComponent(Graphics)!.clear();
            label?.destroy();
            const img = createNode(node, 0, 0, w, h);
            img.setSiblingIndex(0);
            const sprite = img.addComponent(Sprite);
            sprite.sizeMode = Sprite.SizeMode.CUSTOM;
            sprite.spriteFrame = frame;
            img.getComponent(UITransform)!.setContentSize(w, h);
        });
    }
    return node;
}

export function createCard(parent: Node, x: number, y: number, w: number, h: number, hero: Hero): Node {
    const card = createBox(parent, x, y, w, h, '#B5762E', '?', hero.image, 48);
    const tag = createNode(card, 0, -h / 2 + 24, w, 40);
    fill(tag, w, 40, '#3B2A1A', 8);
    addText(tag, 0, 0, hero.name, 20);
    return card;
}

export function onClick(node: Node, action: () => void) {
    node.addComponent(Button).transition = Button.Transition.SCALE;
    node.on(Button.EventType.CLICK, action);
}

// Ảnh biểu tượng, giữ đúng tỉ lệ trong ô size x size
export function addIcon(parent: Node, x: number, y: number, size: number, image: string): Node {
    const node = createNode(parent, x, y, size, size);
    resources.load(`images/${image}/spriteFrame`, SpriteFrame, (err, frame) => {
        if (err || !node.isValid) return;
        const origin = frame.originalSize;
        const scale = Math.min(size / origin.width, size / origin.height);
        const sprite = node.addComponent(Sprite);
        sprite.sizeMode = Sprite.SizeMode.CUSTOM;
        sprite.spriteFrame = frame;
        node.getComponent(UITransform)!.setContentSize(origin.width * scale, origin.height * scale);
    });
    return node;
}
