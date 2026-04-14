/**
 * AST 节点定义 - MiniPy 抽象语法树
 */

// ==================== 表达式节点 ====================

class NumberLiteral {
    constructor(value) {
        this.type = 'NumberLiteral';
        this.value = value;
    }
}

class StringLiteral {
    constructor(value) {
        this.type = 'StringLiteral';
        this.value = value;
    }
}

class BooleanLiteral {
    constructor(value) {
        this.type = 'BooleanLiteral';
        this.value = value;
    }
}

class Identifier {
    constructor(name) {
        this.type = 'Identifier';
        this.name = name;
    }
}

class BinaryExpr {
    constructor(op, left, right) {
        this.type = 'BinaryExpr';
        this.op = op;
        this.left = left;
        this.right = right;
    }
}

class UnaryExpr {
    constructor(op, operand) {
        this.type = 'UnaryExpr';
        this.op = op;
        this.operand = operand;
    }
}

class CallExpr {
    constructor(callee, args) {
        this.type = 'CallExpr';
        this.callee = callee;
        this.args = args;
    }
}

class MemberExpr {
    constructor(object, property) {
        this.type = 'MemberExpr';
        this.object = object;
        this.property = property;
    }
}

// ==================== 语句节点 ====================

class ExprStatement {
    constructor(expr) {
        this.type = 'ExprStatement';
        this.expr = expr;
    }
}

class AssignStatement {
    constructor(name, value) {
        this.type = 'AssignStatement';
        this.name = name;
        this.value = value;
    }
}

class IfStatement {
    constructor(condition, consequence, alternative) {
        this.type = 'IfStatement';
        this.condition = condition;
        this.consequence = consequence;
        this.alternative = alternative;
    }
}

class WhileStatement {
    constructor(condition, body) {
        this.type = 'WhileStatement';
        this.condition = condition;
        this.body = body;
    }
}

class ForStatement {
    constructor(varName, iterable, body) {
        this.type = 'ForStatement';
        this.varName = varName;
        this.iterable = iterable;
        this.body = body;
    }
}

class BlockStatement {
    constructor(statements) {
        this.type = 'BlockStatement';
        this.statements = statements;
    }
}

class FuncDef {
    constructor(name, params, body) {
        this.type = 'FuncDef';
        this.name = name;
        this.params = params;
        this.body = body;
    }
}

class ReturnStatement {
    constructor(value) {
        this.type = 'ReturnStatement';
        this.value = value;
    }
}

class BreakStatement {
    constructor() {
        this.type = 'BreakStatement';
    }
}

class ContinueStatement {
    constructor() {
        this.type = 'ContinueStatement';
    }
}

class PrintStatement {
    constructor(expr) {
        this.type = 'PrintStatement';
        this.expr = expr;
    }
}
