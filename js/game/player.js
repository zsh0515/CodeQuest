/**
 * 玩家角色
 */

class Player {
    constructor(x, y, dir) {
        this.x = x;
        this.y = y;
        this.dir = dir || 'right';      // facing direction
        this.targetX = x;               // 动画目标
        this.targetY = y;
        this.animProgress = 1;          // 0->1 动画进度
        this.inventory = [];            // 背包
        this.alive = true;
    }

    // 方向向量
    static DIR_MAP = {
        up:    { dx: 0, dy: -1 },
        down:  { dx: 0, dy: 1 },
        left:  { dx: -1, dy: 0 },
        right: { dx: 1, dy: 0 },
    };

    getDirOffset(dir) {
        const d = dir || this.dir;
        return Player.DIR_MAP[d] || { dx: 0, dy: 0 };
    }

    setDirection(dir) {
        if (Player.DIR_MAP[dir]) this.dir = dir;
    }

    addItem(item) {
        this.inventory.push(item);
    }

    removeItem(itemName) {
        const idx = this.inventory.indexOf(itemName);
        if (idx >= 0) {
            this.inventory.splice(idx, 1);
            return true;
        }
        return false;
    }

    hasItem(itemName) {
        return this.inventory.includes(itemName);
    }

    countItems(itemName) {
        return this.inventory.filter(i => i === itemName).length;
    }

    // 动画更新
    update(dt) {
        if (this.animProgress < 1) {
            this.animProgress = Math.min(1, this.animProgress + dt * 5); // 200ms 动画
        }
    }

    // 获取渲染位置（动画插值）
    getRenderPos() {
        const t = this._easeOut(this.animProgress);
        return {
            x: this.x + (this.targetX - this.x) * (1 - t),
            y: this.y + (this.targetY - this.y) * (1 - t),
        };
    }

    _easeOut(t) { return 1 - Math.pow(1 - t, 3); }

    reset(x, y, dir) {
        this.x = x; this.y = y;
        this.targetX = x; this.targetY = y;
        this.dir = dir || 'right';
        this.animProgress = 1;
        this.inventory = [];
        this.alive = true;
    }
}
