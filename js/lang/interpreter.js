/**
 * 解释器 (Interpreter) - MiniPy
 * AST 遍历执行，内置函数桥接游戏 API
 */

(function() {
    const { Environment, RuntimeError, BreakSignal, ContinueSignal, ReturnSignal } = window.MiniPy;

    class Interpreter {
        constructor(gameAPI) {
            this.gameAPI = gameAPI || {};
            this.globalEnv = this._createGlobal();
            this.stepCount = 0;
            this.maxSteps = 10000;
            this.logs = [];
        }

        _createGlobal() {
            const env = new Environment();
            const self = this;

            // ---- 工具函数 ----
            env.define('print',  { builtin: true, fn: a => { self.log(String(a[0])); return a[0]; } });
            env.define('abs',    { builtin: true, fn: a => Math.abs(a[0]) });
            env.define('min',    { builtin: true, fn: a => Math.min(...a) });
            env.define('max',    { builtin: true, fn: a => Math.max(...a) });
            env.define('len',    { builtin: true, fn: a => {
                if (Array.isArray(a[0])) return a[0].length;
                throw new RuntimeError('len() 只能用于列表');
            }});
            env.define('range',  { builtin: true, fn: a => {
                let s = 0, e, step = 1;
                if (a.length === 1)      { e = a[0]; }
                else if (a.length === 2) { s = a[0]; e = a[1]; }
                else                     { s = a[0]; e = a[1]; step = a[2]; }
                const r = [];
                if (step > 0) { for (let i = s; i < e; i += step) r.push(i); }
                else if (step < 0) { for (let i = s; i > e; i += step) r.push(i); }
                return r;
            }});

            // ---- 方向常量 ----
            env.define('up',    'up');
            env.define('down',  'down');
            env.define('left',  'left');
            env.define('right', 'right');

            // ---- 游戏动作 ----
            const gameAction = (name, fn) => {
                env.define(name, { builtin: true, fn: a => {
                    self._checkSteps();
                    const r = fn(a);
                    self.stepCount++;
                    return r;
                }});
            };
            gameAction('move',      a => self.gameAPI.move ? self.gameAPI.move(a[0], a[1] || 1) : null);
            gameAction('turn',      a => self.gameAPI.turn ? self.gameAPI.turn(a[0]) : null);
            gameAction('wait',      a => self.gameAPI.wait ? self.gameAPI.wait(a[0]) : null);
            gameAction('activate',  a => self.gameAPI.activate ? self.gameAPI.activate(a[0]) : null);
            gameAction('deactivate',a => self.gameAPI.deactivate ? self.gameAPI.deactivate(a[0]) : null);
            gameAction('grab',      a => self.gameAPI.grab ? self.gameAPI.grab() : null);
            gameAction('drop',      a => self.gameAPI.drop ? self.gameAPI.drop() : null);
            gameAction('use',       a => self.gameAPI.use ? self.gameAPI.use(a[0]) : null);

            // ---- 游戏条件 ----
            env.define('is_wall',     { builtin: true, fn: a => self.gameAPI.isWall ? self.gameAPI.isWall(a[0]) : false });
            env.define('is_at',       { builtin: true, fn: a => self.gameAPI.isAt ? self.gameAPI.isAt(a[0]) : false });
            env.define('has_item',    { builtin: true, fn: a => self.gameAPI.hasItem ? self.gameAPI.hasItem(a[0]) : false });
            env.define('is_active',   { builtin: true, fn: a => self.gameAPI.isActive ? self.gameAPI.isActive(a[0]) : false });
            env.define('count_items', { builtin: true, fn: a => self.gameAPI.countItems ? self.gameAPI.countItems(a[0]) : 0 });
            env.define('scan',        { builtin: true, fn: a => self.gameAPI.scan ? self.gameAPI.scan() : null });

            return env;
        }

        _checkSteps() {
            this.stepCount++;
            if (this.stepCount > this.maxSteps) {
                throw new RuntimeError(`执行超过 ${this.maxSteps} 步，可能存在无限循环`);
            }
        }

        log(msg) {
            this.logs.push(msg);
            if (this.gameAPI.onLog) this.gameAPI.onLog(msg);
        }

        // ---- 执行入口 ----
        execute(ast) {
            this.stepCount = 0;
            this.logs = [];
            try {
                const r = this._execBlock(ast, this.globalEnv);
                return { success: true, result: r, logs: this.logs, steps: this.stepCount };
            } catch (e) {
                const msg = `${e.name || 'Error'}: ${e.message}`;
                if (this.gameAPI.onError) this.gameAPI.onError(msg);
                return { success: false, error: msg, logs: this.logs, steps: this.stepCount };
            }
        }

        // ---- 语句执行 ----
        _exec(node, env) {
            switch (node.type) {
                case 'BlockStatement':    return this._execBlock(node, env);
                case 'ExprStatement':     return this._eval(node.expr, env);
                case 'AssignStatement':   { const v = this._eval(node.value, env); env.set(node.name, v); return v; }
                case 'IfStatement':       return this._execIf(node, env);
                case 'WhileStatement':    return this._execWhile(node, env);
                case 'ForStatement':      return this._execFor(node, env);
                case 'FuncDef': {
                    const self = this;
                    env.define(node.name, { builtin: false, name: node.name, params: node.params, body: node.body, closure: env });
                    return null;
                }
                case 'ReturnStatement':   throw new ReturnSignal(node.value ? this._eval(node.value, env) : null);
                case 'BreakStatement':    throw new BreakSignal();
                case 'ContinueStatement': throw new ContinueSignal();
                case 'PrintStatement':    this.log(String(this._eval(node.expr, env))); return null;
                default: throw new RuntimeError(`未知节点: ${node.type}`);
            }
        }

        _execBlock(node, env) {
            let r = null;
            for (const s of node.statements) r = this._exec(s, env);
            return r;
        }

        _execIf(node, env) {
            if (this._eval(node.condition, env)) return this._execBlock(node.consequence, env);
            if (node.alternative) {
                return node.alternative.type === 'IfStatement'
                    ? this._execIf(node.alternative, env)
                    : this._execBlock(node.alternative, env);
            }
            return null;
        }

        _execWhile(node, env) {
            let r = null;
            while (this._eval(node.condition, env)) {
                try { r = this._execBlock(node.body, env); }
                catch (e) {
                    if (e instanceof BreakSignal) break;
                    if (e instanceof ContinueSignal) continue;
                    throw e;
                }
            }
            return r;
        }

        _execFor(node, env) {
            const iter = this._eval(node.iterable, env);
            if (!Array.isArray(iter)) throw new RuntimeError('for 需要可迭代对象');
            let r = null;
            for (const item of iter) {
                env.define(node.varName, item);
                try { r = this._execBlock(node.body, env); }
                catch (e) {
                    if (e instanceof BreakSignal) break;
                    if (e instanceof ContinueSignal) continue;
                    throw e;
                }
            }
            return r;
        }

        // ---- 表达式求值 ----
        _eval(node, env) {
            switch (node.type) {
                case 'NumberLiteral':  return node.value;
                case 'StringLiteral':  return node.value;
                case 'BooleanLiteral': return node.value;
                case 'Identifier':     return env.get(node.name);
                case 'BinaryExpr':     return this._evalBinary(node, env);
                case 'UnaryExpr':      return this._evalUnary(node, env);
                case 'CallExpr':       return this._evalCall(node, env);
                case 'MemberExpr':     return this._evalMember(node, env);
                default: throw new RuntimeError(`无法求值: ${node.type}`);
            }
        }

        _evalBinary(node, env) {
            const l = this._eval(node.left, env);
            const r = this._eval(node.right, env);
            const ops = {
                '+': (a,b) => a+b, '-': (a,b) => a-b, '*': (a,b) => a*b,
                '/': (a,b) => { if(b===0) throw new RuntimeError('除以零'); return Math.floor(a/b); },
                '%': (a,b) => a%b, '==': (a,b) => a===b, '!=': (a,b) => a!==b,
                '<': (a,b) => a<b, '>': (a,b) => a>b, '<=': (a,b) => a<=b, '>=': (a,b) => a>=b,
                'and': (a,b) => a&&b, 'or': (a,b) => a||b,
            };
            if (!ops[node.op]) throw new RuntimeError(`未知运算符: ${node.op}`);
            return ops[node.op](l, r);
        }

        _evalUnary(node, env) {
            const v = this._eval(node.operand, env);
            if (node.op === '-') return -v;
            if (node.op === 'not') return !v;
            throw new RuntimeError(`未知一元运算: ${node.op}`);
        }

        _evalCall(node, env) {
            const callee = node.callee.type === 'Identifier'
                ? env.get(node.callee.name)
                : this._eval(node.callee, env);
            const args = node.args.map(a => this._eval(a, env));

            if (callee && callee.builtin) return callee.fn(args);
            if (callee && !callee.builtin) {
                // 用户函数
                const local = callee.closure.createChild();
                for (let i = 0; i < callee.params.length; i++) local.define(callee.params[i], args[i] ?? null);
                try { return this._execBlock(callee.body, local); }
                catch (e) { if (e instanceof ReturnSignal) return e.value; throw e; }
            }
            throw new RuntimeError(`'${node.callee.name || 'expr'}' 不是函数`);
        }

        _evalMember(node, env) {
            const obj = this._eval(node.object, env);
            if (Array.isArray(obj)) {
                if (node.property === 'length') return obj.length;
                return obj[typeof node.property === 'number' ? node.property : env.get(node.property)];
            }
            throw new RuntimeError(`无法访问属性 '${node.property}'`);
        }
    }

    window.MiniPy.Interpreter = Interpreter;
})();
