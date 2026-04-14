/**
 * 语法分析器 (Parser) - MiniPy
 * 递归下降 + LL(1) 文法
 */

(function() {
    const { TokenType } = window.MiniPy;

    class ParseError extends Error {
        constructor(message, token) {
            super(message);
            this.name = 'ParseError';
            this.token = token;
        }
    }

    class Parser {
        constructor(tokens) {
            this.tokens = tokens;
            this.pos = 0;
        }

        peek()     { return this.tokens[this.pos]; }
        peekNext() { return this.pos + 1 < this.tokens.length ? this.tokens[this.pos + 1] : null; }
        advance()  { return this.tokens[this.pos++]; }
        check(type){ return this.peek() && this.peek().type === type; }

        match(...types) {
            for (const t of types) {
                if (this.check(t)) return this.advance();
            }
            return null;
        }

        expect(type, msg) {
            if (this.check(type)) return this.advance();
            const tok = this.peek();
            throw new ParseError(msg || `期望 ${type}，得到 ${tok ? tok.type : 'EOF'}`, tok);
        }

        // ---- 程序入口 ----
        parse() {
            const stmts = [];
            // 跳过前导 NEWLINE / DEDENT
            while (this.match(TokenType.NEWLINE, TokenType.DEDENT)) {}
            while (!this.check(TokenType.EOF)) {
                stmts.push(this.parseStatement());
                // 跳过语句后的 NEWLINE、DEDENT
                while (this.match(TokenType.NEWLINE, TokenType.DEDENT)) {}
            }
            return new BlockStatement(stmts);
        }

        // ---- 语句块 ----
        // 在当前缩进级解析语句列表，遇到 DEDENT/ELSE/ELIF/EOF 时停止
        parseBlock() {
            const stmts = [];
            while (this.match(TokenType.NEWLINE)) {}
            while (!this.check(TokenType.EOF) && !this.check(TokenType.DEDENT) &&
                   !this.check(TokenType.ELSE) && !this.check(TokenType.ELIF) &&
                   !this.check(TokenType.INDENT)) {
                stmts.push(this.parseStatement());
                // 语句后需要 NEWLINE 分隔，跳过多余的
                while (this.match(TokenType.NEWLINE)) {}
            }
            return stmts;
        }

        parseStatement() {
            const t = this.peek().type;
            if (t === TokenType.IF)       return this.parseIf();
            if (t === TokenType.WHILE)    return this.parseWhile();
            if (t === TokenType.FOR)      return this.parseFor();
            if (t === TokenType.DEF)      return this.parseFuncDef();
            if (t === TokenType.RETURN)   return this.parseReturn();
            if (t === TokenType.BREAK)    { this.advance(); return new BreakStatement(); }
            if (t === TokenType.CONTINUE) { this.advance(); return new ContinueStatement(); }
            return this.parseExprOrAssign();
        }

        parseExprOrAssign() {
            const expr = this.parseExpr();
            if (expr.type === 'Identifier' && this.match(TokenType.ASSIGN)) {
                return new AssignStatement(expr.name, this.parseExpr());
            }
            if (expr.type === 'CallExpr' && expr.callee.name === 'print') {
                return new PrintStatement(expr.args[0]);
            }
            return new ExprStatement(expr);
        }

        parseIf() {
            this.expect(TokenType.IF);
            const cond = this.parseExpr();
            this.expect(TokenType.COLON);
            const body = this.parseIndentedBlock();
            let alt = null;
            if (this.match(TokenType.ELIF))     alt = this.parseIf();
            else if (this.match(TokenType.ELSE)) { this.expect(TokenType.COLON); alt = this.parseIndentedBlock(); }
            return new IfStatement(cond, body, alt);
        }

        parseWhile() {
            this.expect(TokenType.WHILE);
            const cond = this.parseExpr();
            this.expect(TokenType.COLON);
            return new WhileStatement(cond, this.parseIndentedBlock());
        }

        parseFor() {
            this.expect(TokenType.FOR);
            const varName = this.expect(TokenType.IDENTIFIER).value;
            this.expect(TokenType.IN);
            const iter = this.parseExpr();
            this.expect(TokenType.COLON);
            return new ForStatement(varName, iter, this.parseIndentedBlock());
        }

        parseFuncDef() {
            this.expect(TokenType.DEF);
            const name = this.expect(TokenType.IDENTIFIER).value;
            this.expect(TokenType.LPAREN);
            const params = [];
            if (!this.check(TokenType.RPAREN)) {
                params.push(this.expect(TokenType.IDENTIFIER).value);
                while (this.match(TokenType.COMMA)) params.push(this.expect(TokenType.IDENTIFIER).value);
            }
            this.expect(TokenType.RPAREN);
            this.expect(TokenType.COLON);
            return new FuncDef(name, params, this.parseIndentedBlock());
        }

        parseReturn() {
            this.expect(TokenType.RETURN);
            let val = null;
            if (!this.check(TokenType.NEWLINE) && !this.check(TokenType.EOF) && !this.check(TokenType.DEDENT)) {
                val = this.parseExpr();
            }
            return new ReturnStatement(val);
        }

        parseIndentedBlock() {
            // 冒号后可能有换行，跳过
            this.match(TokenType.NEWLINE);
            this.expect(TokenType.INDENT);
            const stmts = this.parseBlock();
            this.expect(TokenType.DEDENT);
            return new BlockStatement(stmts);
        }

        // ---- 表达式优先级 ----
        parseExpr()       { return this.parseOr(); }
        parseOr() {
            let l = this.parseAnd();
            while (this.match(TokenType.OR)) l = new BinaryExpr('or', l, this.parseAnd());
            return l;
        }
        parseAnd() {
            let l = this.parseNot();
            while (this.match(TokenType.AND)) l = new BinaryExpr('and', l, this.parseNot());
            return l;
        }
        parseNot() {
            if (this.match(TokenType.NOT)) return new UnaryExpr('not', this.parseNot());
            return this.parseComparison();
        }
        parseComparison() {
            let l = this.parseAddSub();
            while (true) {
                const op = this.match(TokenType.EQ, TokenType.NEQ, TokenType.LT, TokenType.GT, TokenType.LTE, TokenType.GTE);
                if (!op) break;
                l = new BinaryExpr(op.value, l, this.parseAddSub());
            }
            return l;
        }
        parseAddSub() {
            let l = this.parseMulDiv();
            while (true) {
                const op = this.match(TokenType.PLUS, TokenType.MINUS);
                if (!op) break;
                l = new BinaryExpr(op.value, l, this.parseMulDiv());
            }
            return l;
        }
        parseMulDiv() {
            let l = this.parseUnary();
            while (true) {
                const op = this.match(TokenType.STAR, TokenType.SLASH, TokenType.MODULO);
                if (!op) break;
                l = new BinaryExpr(op.value, l, this.parseUnary());
            }
            return l;
        }
        parseUnary() {
            if (this.match(TokenType.MINUS)) return new UnaryExpr('-', this.parseUnary());
            return this.parseCall();
        }
        parseCall() {
            let expr = this.parsePrimary();
            while (true) {
                if (this.match(TokenType.LPAREN)) {
                    const args = [];
                    if (!this.check(TokenType.RPAREN)) {
                        args.push(this.parseExpr());
                        while (this.match(TokenType.COMMA)) args.push(this.parseExpr());
                    }
                    this.expect(TokenType.RPAREN);
                    expr = new CallExpr(expr, args);
                } else if (this.match(TokenType.DOT)) {
                    expr = new MemberExpr(expr, this.expect(TokenType.IDENTIFIER).value);
                } else break;
            }
            return expr;
        }
        parsePrimary() {
            if (this.match(TokenType.NUMBER)) return new NumberLiteral(this.tokens[this.pos - 1].value);
            if (this.match(TokenType.STRING)) return new StringLiteral(this.tokens[this.pos - 1].value);
            if (this.match(TokenType.TRUE))    return new BooleanLiteral(true);
            if (this.match(TokenType.FALSE))   return new BooleanLiteral(false);
            if (this.match(TokenType.LPAREN)) {
                const e = this.parseExpr();
                this.expect(TokenType.RPAREN);
                return e;
            }
            if (this.match(TokenType.LBRACKET)) {
                const elems = [];
                if (!this.check(TokenType.RBRACKET)) {
                    elems.push(this.parseExpr());
                    while (this.match(TokenType.COMMA)) elems.push(this.parseExpr());
                }
                this.expect(TokenType.RBRACKET);
                return new CallExpr(new Identifier('list'), elems);
            }
            if (this.check(TokenType.IDENTIFIER) || this.check(TokenType.RANGE)) {
                return new Identifier(this.advance().value);
            }
            const tok = this.peek();
            throw new ParseError(`无法解析的表达式: ${tok?.type} ${JSON.stringify(tok?.value)}`, tok);
        }
    }

    window.MiniPy.Parser = Parser;
    window.MiniPy.ParseError = ParseError;
})();
