/**
 * 环境与作用域 - MiniPy
 */

class Environment {
    constructor(parent) {
        this.vars = new Map();
        this.parent = parent || null;
    }
    define(name, value) { this.vars.set(name, value); }
    get(name) {
        if (this.vars.has(name)) return this.vars.get(name);
        if (this.parent) return this.parent.get(name);
        throw new MiniPyRuntimeError(`NameError: 未定义的变量 '${name}'`);
    }
    set(name, value) {
        if (this.vars.has(name)) { this.vars.set(name, value); return; }
        if (this.parent) { this.parent.set(name, value); return; }
        throw new MiniPyRuntimeError(`NameError: 未定义的变量 '${name}'`);
    }
    has(name) {
        if (this.vars.has(name)) return true;
        return this.parent ? this.parent.has(name) : false;
    }
    createChild() { return new Environment(this); }
}

class MiniPyRuntimeError extends Error {
    constructor(msg) { super(msg); this.name = 'MiniPyRuntimeError'; }
}

class BreakSignal {}
class ContinueSignal {}
class ReturnSignal {
    constructor(v) { this.value = v; }
}

window.MiniPy = window.MiniPy || {};
window.MiniPy.Environment = Environment;
window.MiniPy.RuntimeError = MiniPyRuntimeError;
window.MiniPy.BreakSignal = BreakSignal;
window.MiniPy.ContinueSignal = ContinueSignal;
window.MiniPy.ReturnSignal = ReturnSignal;
