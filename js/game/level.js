/**
 * 关卡加载与管理
 * - 开发模式：通过 fetch 从 levels/ 目录异步加载 JSON
 * - 构建模式：内嵌数据由构建脚本注入 LEVEL_DATA
 */

class LevelManager {
    constructor() {
        this.levels = [];
        this.currentLevel = null;
        this.currentIdx = 0;
        this.completed = new Set();
        this._loaded = false;
    }

    async loadAll() {
        if (this._loaded) return this.levels.length;
        // 构建模式：使用内嵌数据
        if (typeof LEVEL_DATA !== 'undefined' && LEVEL_DATA.length > 0) {
            this.levels = JSON.parse(JSON.stringify(LEVEL_DATA));
            this._loaded = true;
            return this.levels.length;
        }
        // 开发模式：fetch 加载
        const keys = [];
        for (let i = 1; i <= 99; i++) keys.push(`levels/level_${String(i).padStart(2, '0')}.json`);
        const results = await Promise.allSettled(
            keys.map(url => fetch(url).then(r => { if (!r.ok) throw new Error(); return r.json(); }))
        );
        for (const r of results) {
            if (r.status === 'fulfilled') this.levels.push(r.value);
            else break;
        }
        this.levels.sort((a, b) => a.id - b.id);
        this._loaded = true;
        return this.levels.length;
    }

    load(index) {
        if (index < 0 || index >= this.levels.length) return null;
        this.currentIdx = index;
        this.currentLevel = JSON.parse(JSON.stringify(this.levels[index]));
        return this.currentLevel;
    }

    next() {
        if (this.currentIdx < this.levels.length - 1) return this.load(this.currentIdx + 1);
        return null;
    }

    markCompleted(idx) { this.completed.add(idx ?? this.currentIdx); }
    isCompleted(idx) { return this.completed.has(idx ?? this.currentIdx); }
    getTotal() { return this.levels.length; }
}
