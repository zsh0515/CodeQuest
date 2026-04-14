/**
 * 游戏引擎 - 串联所有组件
 */

class GameEngine {
    constructor(canvas) {
        this.canvas = canvas;
        this.renderer = new Renderer(canvas);
        this.player = null;
        this.mechanisms = new MechanismManager();
        this.levelManager = new LevelManager();
        this.grid = null;
        this.goalX = 0;
        this.goalY = 0;
        this.state = 'idle';      // idle | running | success | failed
        this.logs = [];
        this.time = 0;
        this.lastTime = 0;

        // 机关事件
        this.mechanisms.onActivate = (m) => {
            this.addLog(`⚙️ 机关 [${m.id}] 已激活`);
        };
        this.mechanisms.onDeactivate = (m) => {
            this.addLog(`⚙️ 机关 [${m.id}] 已关闭`);
        };

        this._loop = this._loop.bind(this);
    }

    addLog(msg) {
        this.logs.push(msg);
        if (this.onLog) this.onLog(msg);
    }

    // 加载关卡
    loadLevel(index) {
        const level = this.levelManager.load(index);
        if (!level) return false;

        this.grid = level.grid;
        this.goalX = level.goal.x;
        this.goalY = level.goal.y;
        this.state = 'idle';
        this.logs = [];

        // 重置机关
        this.mechanisms.clear();
        for (const m of level.mechanisms) {
            this.mechanisms.add(m);
        }

        // 重置玩家
        this.player = new Player(level.start.x, level.start.y, level.start.dir);

        // 调整画布大小和渲染
        this._resizeCanvas();
        this.renderer.centerMap(level.grid[0].length, level.grid.length);

        return level;
    }

    _resizeCanvas() {
        const h = this.grid.length;
        const w = this.grid[0].length;
        const maxCellW = Math.floor((window.innerWidth * 0.5 - 40) / w);
        const maxCellH = Math.floor((window.innerHeight - 140) / h);
        this.renderer.cellSize = Math.min(64, Math.max(32, Math.min(maxCellW, maxCellH)));
        this.canvas.width = w * this.renderer.cellSize + 40;
        this.canvas.height = h * this.renderer.cellSize + 40;
    }

    // 获取给解释器的 Game API
    getGameAPI() {
        const engine = this;
        return {
            move(dir, steps) {
                if (engine.state !== 'running') return false;
                // 无参数时使用玩家当前方向
                if (!dir) dir = engine.player.dir;
                const d = Player.DIR_MAP[dir];
                if (!d) { engine.addLog(`❌ 无效方向: ${dir}`); return false; }
                steps = steps || 1;
                for (let i = 0; i < steps; i++) {
                    const nx = engine.player.x + d.dx;
                    const ny = engine.player.y + d.dy;
                    if (engine._canMoveTo(nx, ny)) {
                        engine.player.x = nx;
                        engine.player.y = ny;
                        engine.player.animProgress = 0;
                        engine.player.setDirection(dir);
                        engine.addLog(`→ ${dir} 移动到 (${nx}, ${ny})`);
                    } else {
                        engine.addLog(`🚫 ${dir} 方向被阻挡`);
                        break;
                    }
                }
                engine._checkGoal();
                return true;
            },
            turn(dir) {
                if (!dir) {
                    // 无参数时顺时针转 90°
                    const order = ['up', 'right', 'down', 'left'];
                    const idx = order.indexOf(engine.player.dir);
                    dir = order[(idx + 1) % 4];
                }
                engine.player.setDirection(dir);
                engine.addLog(`↻ 转向 ${dir}`);
                return true;
            },
            wait() { return true; },
            activate(name) {
                // 检查玩家是否站在按钮上
                const here = engine.mechanisms.getByPos(engine.player.x, engine.player.y);
                if (!here || here.id !== name || here.type !== 'button') {
                    engine.addLog(`❌ 你不在 [${name}] 的位置上，无法激活`);
                    return false;
                }
                const ok = engine.mechanisms.activate(name);
                if (ok) engine.addLog(`✨ 激活 [${name}]`);
                else engine.addLog(`❌ 找不到机关: ${name}`);
                return ok;
            },
            deactivate(name) {
                return engine.mechanisms.deactivate(name);
            },
            grab() {
                const m = engine.mechanisms.getByPos(engine.player.x, engine.player.y);
                if (m && m.type === 'key') {
                    engine.player.addItem(m.keyName);
                    engine.mechanisms.items.splice(engine.mechanisms.items.indexOf(m), 1);
                    engine.addLog(`🔑 拾取了 [${m.keyName}]`);
                    return m.keyName;
                }
                engine.addLog(`❌ 这里没有可拾取的物品`);
                return null;
            },
            drop() {
                engine.addLog('📦 放下了物品');
                return true;
            },
            use(itemName) {
                if (engine.player.hasItem(itemName)) {
                    // 检查前方是否有门
                    const dir = Player.DIR_MAP[engine.player.dir];
                    const fx = engine.player.x + dir.dx;
                    const fy = engine.player.y + dir.dy;
                    const door = engine.mechanisms.getByPos(fx, fy);
                    if (door && door.type === 'door') {
                        door.active = true;
                        engine.player.removeItem(itemName);
                        engine.addLog(`🔑 使用 [${itemName}] 打开了门`);
                        return true;
                    }
                    // 检查脚下
                    const doorHere = engine.mechanisms.getByPos(engine.player.x, engine.player.y);
                    if (doorHere && doorHere.type === 'door') {
                        doorHere.active = true;
                        engine.player.removeItem(itemName);
                        engine.addLog(`🔑 使用 [${itemName}] 打开了门`);
                        return true;
                    }
                    engine.addLog(`❌ 前方没有可以用钥匙打开的门`);
                    return false;
                }
                engine.addLog(`❌ 没有物品 [${itemName}]`);
                return false;
            },
            isWall(dir) {
                const d = Player.DIR_MAP[dir];
                if (!d) return false;
                const nx = engine.player.x + d.dx;
                const ny = engine.player.y + d.dy;
                return engine._isWall(nx, ny) || engine.mechanisms.isBlocked(nx, ny);
            },
            isAt(name) {
                if (name === 'exit') {
                    return engine.player.x === engine.goalX && engine.player.y === engine.goalY;
                }
                return false;
            },
            hasItem(name) {
                return engine.player.hasItem(name);
            },
            isActive(name) {
                return engine.mechanisms.isActive(name);
            },
            countItems(name) {
                return engine.player.countItems(name);
            },
            scan() {
                const dir = Player.DIR_MAP[engine.player.dir];
                if (!dir) return 'unknown';
                const nx = engine.player.x + dir.dx;
                const ny = engine.player.y + dir.dy;
                if (engine._isWall(nx, ny)) return 'wall';
                const m = engine.mechanisms.getByPos(nx, ny);
                if (m) return m.type;
                if (nx === engine.goalX && ny === engine.goalY) return 'exit';
                return 'empty';
            },
            onLog(msg) { engine.addLog(msg); },
            onError(msg) { engine.addLog(`❌ ${msg}`); },
        };
    }

    _canMoveTo(x, y) {
        if (y < 0 || y >= this.grid.length) return false;
        if (x < 0 || x >= this.grid[y].length) return false;
        if (this.grid[y][x] === 1) return false;
        if (this.mechanisms.isBlocked(x, y)) return false;
        return true;
    }

    _isWall(x, y) {
        if (y < 0 || y >= this.grid.length) return true;
        if (x < 0 || x >= this.grid[y].length) return true;
        return this.grid[y][x] === 1;
    }

    _checkGoal() {
        if (this.player.x === this.goalX && this.player.y === this.goalY) {
            this.state = 'success';
            this.addLog('🎉 到达终点！通关成功！');
            this.levelManager.markCompleted();
            if (this.onSuccess) this.onSuccess();
        }
    }

    // 运行代码
    runCode(source) {
        this.state = 'running';
        this.logs = [];

        try {
            // 编译
            const lexer = new window.MiniPy.Lexer(source);
            const tokens = lexer.tokenize();

            // 检查词法错误
            const errTok = tokens.find(t => t.type === 'ERROR');
            if (errTok) {
                this.state = 'failed';
                return { success: false, error: `词法错误 L${errTok.line}: ${errTok.value}` };
            }

            // 解析
            const parser = new window.MiniPy.Parser(tokens);
            const ast = parser.parse();

            // 解释执行
            const interpreter = new window.MiniPy.Interpreter(this.getGameAPI());
            const result = interpreter.execute(ast);

            if (result.success && this.state !== 'success') {
                this.state = 'failed';
                this.addLog('⚠️ 代码执行完毕，但未到达终点');
                result.logs = this.logs;
            } else if (result.success) {
                result.logs = this.logs;
            } else {
                this.state = 'failed';
            }

            return result;
        } catch (e) {
            this.state = 'failed';
            const msg = `${e.name || 'Error'}: ${e.message}`;
            this.addLog(`❌ ${msg}`);
            return { success: false, error: msg };
        }
    }

    // 重置当前关卡
    reset() {
        this.loadLevel(this.levelManager.currentIdx);
    }

    // 渲染循环
    start() {
        this.lastTime = performance.now();
        requestAnimationFrame(this._loop);
    }

    _loop(timestamp) {
        const dt = (timestamp - this.lastTime) / 1000;
        this.lastTime = timestamp;
        this.time += dt;

        // 更新玩家动画
        if (this.player) this.player.update(dt);

        // 渲染
        this.render();

        requestAnimationFrame(this._loop);
    }

    render() {
        this.renderer.clear();
        if (!this.grid || !this.player) return;

        this.renderer.drawGrid(this.grid, this.mechanisms);
        this.renderer.drawGoal(this.goalX, this.goalY, this.time);
        this.renderer.drawPlayer(this.player, this.time);
        this.renderer.drawLabels(this.mechanisms);

        // 通关状态
        if (this.state === 'success') {
            this._drawOverlay('🎉 通关成功！', '#00e676');
        }
    }

    _drawOverlay(text, color) {
        const ctx = this.renderer.ctx;
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        ctx.fillStyle = color;
        ctx.font = `bold ${this.canvas.width * 0.06}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, this.canvas.width / 2, this.canvas.height / 2);
    }
}
