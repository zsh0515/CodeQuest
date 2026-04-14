/**
 * 词法分析器 (Lexer/Tokenizer) - MiniPy
 * 基于 DFA 状态机实现，支持 Python 风格缩进
 */

// Token 类型
const TokenType = Object.freeze({
    NUMBER:       'NUMBER',
    STRING:       'STRING',
    IDENTIFIER:   'IDENTIFIER',
    INDENT:       'INDENT',
    DEDENT:       'DEDENT',
    PLUS:         'PLUS',
    MINUS:        'MINUS',
    STAR:         'STAR',
    SLASH:        'SLASH',
    MODULO:       'MODULO',
    ASSIGN:       'ASSIGN',
    EQ:           'EQ',
    NEQ:          'NEQ',
    LT:           'LT',
    GT:           'GT',
    LTE:          'LTE',
    GTE:          'GTE',
    LPAREN:       'LPAREN',
    RPAREN:       'RPAREN',
    LBRACKET:     'LBRACKET',
    RBRACKET:     'RBRACKET',
    COMMA:        'COMMA',
    COLON:        'COLON',
    DOT:          'DOT',
    IF:           'IF',
    ELSE:         'ELSE',
    ELIF:         'ELIF',
    WHILE:        'WHILE',
    FOR:          'FOR',
    IN:           'IN',
    DEF:          'DEF',
    RETURN:       'RETURN',
    BREAK:        'BREAK',
    CONTINUE:     'CONTINUE',
    AND:          'AND',
    OR:           'OR',
    NOT:          'NOT',
    TRUE:         'TRUE',
    FALSE:        'FALSE',
    RANGE:        'RANGE',
    NEWLINE:      'NEWLINE',
    EOF:          'EOF',
    ERROR:        'ERROR',
});

const KEYWORDS = {
    'if': TokenType.IF, 'else': TokenType.ELSE, 'elif': TokenType.ELIF,
    'while': TokenType.WHILE, 'for': TokenType.FOR, 'in': TokenType.IN,
    'def': TokenType.DEF, 'return': TokenType.RETURN,
    'break': TokenType.BREAK, 'continue': TokenType.CONTINUE,
    'and': TokenType.AND, 'or': TokenType.OR, 'not': TokenType.NOT,
    'True': TokenType.TRUE, 'False': TokenType.FALSE,
    'range': TokenType.RANGE,
};

class Token {
    constructor(type, value, line, col) {
        this.type = type;
        this.value = value;
        this.line = line;
        this.col = col;
    }
    toString() {
        return `Token(${this.type}, ${JSON.stringify(this.value)}, L${this.line}:${this.col})`;
    }
}

class Lexer {
    constructor(source) {
        this.source = source;
        this.pos = 0;
        this.line = 1;
        this.col = 1;
        this.tokens = [];
        this.indentStack = [0];
        this.atLineStart = true;
    }

    peek()        { return this.pos < this.source.length ? this.source[this.pos] : null; }
    peekNext()    { return this.pos + 1 < this.source.length ? this.source[this.pos + 1] : null; }

    advance() {
        const ch = this.source[this.pos++];
        if (ch === '\n') { this.line++; this.col = 1; } else { this.col++; }
        return ch;
    }

    match(expected) {
        if (this.peek() === expected) { this.advance(); return true; }
        return false;
    }

    makeToken(type, value) { return new Token(type, value, this.line, this.col); }
    errorToken(msg)        { return new Token(TokenType.ERROR, msg, this.line, this.col); }

    // ---- 缩进处理 ----
    handleIndent() {
        let indent = 0;
        while (this.peek() === ' ') { indent++; this.advance(); }
        // 跳过 tab（不支持混合缩进，但忽略 tab 避免死循环）
        while (this.peek() === '\t') { this.advance(); }

        if (this.peek() === '\n' || this.peek() === null || this.peek() === '#') return;

        const current = this.indentStack[this.indentStack.length - 1];
        if (indent > current) {
            this.indentStack.push(indent);
            this.tokens.push(this.makeToken(TokenType.INDENT, indent));
        } else {
            while (indent < this.indentStack[this.indentStack.length - 1]) {
                this.indentStack.pop();
                this.tokens.push(this.makeToken(TokenType.DEDENT, indent));
            }
            if (indent !== this.indentStack[this.indentStack.length - 1]) {
                this.tokens.push(this.errorToken(
                    `IndentationError: expected ${this.indentStack[this.indentStack.length - 1]}, got ${indent}`
                ));
            }
        }
    }

    // 跳过行内空白（空格、tab、\r）
    skipInlineWhitespace() {
        while (this.peek() && ' \t\r'.includes(this.peek())) this.advance();
    }

    readNumber() {
        const sLine = this.line, sCol = this.col;
        let s = '';
        while (this.peek() && /[0-9]/.test(this.peek())) s += this.advance();
        return new Token(TokenType.NUMBER, parseInt(s, 10), sLine, sCol);
    }

    readString(quote) {
        const sLine = this.line, sCol = this.col;
        this.advance();
        let s = '';
        while (this.peek() && this.peek() !== quote) {
            if (this.peek() === '\\') {
                this.advance();
                const c = this.advance();
                const esc = { n: '\n', t: '\t', '\\': '\\' };
                s += esc[c] !== undefined ? esc[c] : c;
            } else {
                s += this.advance();
            }
        }
        if (!this.peek()) return new Token(TokenType.ERROR, '字符串未闭合', sLine, sCol);
        this.advance();
        return new Token(TokenType.STRING, s, sLine, sCol);
    }

    readIdentifier() {
        const sLine = this.line, sCol = this.col;
        let name = '';
        while (this.peek() && /[a-zA-Z0-9_]/.test(this.peek())) name += this.advance();
        return new Token(KEYWORDS[name] || TokenType.IDENTIFIER, name, sLine, sCol);
    }

    readOperator() {
        const sLine = this.line, sCol = this.col;
        const ch = this.advance();
        const n = this.peek();
        if (ch === '=' && n === '=') { this.advance(); return new Token(TokenType.EQ, '==', sLine, sCol); }
        if (ch === '!' && n === '=') { this.advance(); return new Token(TokenType.NEQ, '!=', sLine, sCol); }
        if (ch === '<' && n === '=') { this.advance(); return new Token(TokenType.LTE, '<=', sLine, sCol); }
        if (ch === '>' && n === '=') { this.advance(); return new Token(TokenType.GTE, '>=', sLine, sCol); }
        const map = {
            '+': TokenType.PLUS, '-': TokenType.MINUS, '*': TokenType.STAR,
            '/': TokenType.SLASH, '%': TokenType.MODULO, '=': TokenType.ASSIGN,
            '<': TokenType.LT, '>': TokenType.GT,
            '(': TokenType.LPAREN, ')': TokenType.RPAREN,
            '[': TokenType.LBRACKET, ']': TokenType.RBRACKET,
            ',': TokenType.COMMA, ':': TokenType.COLON, '.': TokenType.DOT,
        };
        if (map[ch]) return new Token(map[ch], ch, sLine, sCol);
        return new Token(TokenType.ERROR, `未知字符: '${ch}'`, sLine, sCol);
    }

    tokenize() {
        while (this.pos < this.source.length) {
            // 行首：先处理缩进
            if (this.atLineStart) {
                this.handleIndent();
                this.atLineStart = false;
                // handleIndent 后如果是空行或注释，跳到下一轮（空行不产生 NEWLINE）
                if (this.peek() === '\n' || this.peek() === '#' || !this.peek()) {
                    if (this.peek() === '\n') {
                        this.advance();
                        this.atLineStart = true;
                    }
                    continue;
                }
            } else {
                // 行内：只跳过 tab 和 \r，保留空格（行内空格不应出现但安全起见）
                this.skipInlineWhitespace();
            }

            const ch = this.peek();
            if (!ch) break;

            // 换行
            if (ch === '\n') {
                this.tokens.push(this.makeToken(TokenType.NEWLINE, '\\n'));
                this.advance();
                this.atLineStart = true;
                continue;
            }

            // 注释
            if (ch === '#') {
                while (this.peek() && this.peek() !== '\n') this.advance();
                continue;
            }

            // 数字
            if (/[0-9]/.test(ch)) { this.tokens.push(this.readNumber()); continue; }
            // 字符串
            if (ch === '"' || ch === "'") { this.tokens.push(this.readString(ch)); continue; }
            // 标识符
            if (/[a-zA-Z_]/.test(ch)) { this.tokens.push(this.readIdentifier()); continue; }
            // 运算符
            this.tokens.push(this.readOperator());
        }

        // 末尾 DEDENT
        while (this.indentStack.length > 1) {
            this.indentStack.pop();
            this.tokens.push(this.makeToken(TokenType.DEDENT, 0));
        }
        if (this.tokens.length && this.tokens[this.tokens.length - 1].type !== TokenType.NEWLINE) {
            this.tokens.push(this.makeToken(TokenType.NEWLINE, '\\n'));
        }
        this.tokens.push(this.makeToken(TokenType.EOF, null));
        return this.tokens;
    }
}

window.MiniPy = window.MiniPy || {};
window.MiniPy.TokenType = TokenType;
window.MiniPy.Token = Token;
window.MiniPy.Lexer = Lexer;
