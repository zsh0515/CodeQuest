/**
 * 机关系统 - 门、按钮、传送门、压力板、钥匙
 */

class Mechanism {
    constructor(config) {
        this.id = config.id;
        this.type = config.type;
        this.x = config.x;
        this.y = config.y;
        this.active = config.active || false;
        this.linkedTo = config.linkedTo || null;
        this.keyName = config.keyName || null;
        this.targetX = config.targetX || 0;
        this.targetY = config.targetY || 0;
    }
}

class MechanismManager {
    constructor() {
        this.items = [];
        this.onActivate = null;
        this.onDeactivate = null;
    }

    add(config) {
        const m = new Mechanism(config);
        this.items.push(m);
        return m;
    }

    get(id) {
        return this.items.filter(m => m.id === id);
    }

    getFirst(id) {
        return this.items.find(m => m.id === id) || null;
    }

    getByPos(x, y) {
        return this.items.find(m => m.x === x && m.y === y) || null;
    }

    getAll() { return [...this.items]; }

    activate(id) {
        const ms = this.get(id);
        if (!ms.length) return false;
        for (const m of ms) {
            m.active = true;
            if (m.type === 'button' && m.linkedTo) {
                for (const door of this.get(m.linkedTo)) door.active = true;
            }
            if (this.onActivate) this.onActivate(m);
        }
        return true;
    }

    deactivate(id) {
        const ms = this.get(id);
        if (!ms.length) return false;
        for (const m of ms) {
            m.active = false;
            if (m.type === 'button' && m.linkedTo) {
                for (const door of this.get(m.linkedTo)) door.active = false;
            }
            if (this.onDeactivate) this.onDeactivate(m);
        }
        return true;
    }

    isActive(id) {
        const m = this.items.find(m => m.id === id);
        return m ? m.active : false;
    }

    isBlocked(x, y) {
        return this.items.some(m => m.x === x && m.y === y && m.type === 'door' && !m.active);
    }

    reset() {
        for (const m of this.items) m.active = false;
    }

    clear() {
        this.items = [];
    }
}
