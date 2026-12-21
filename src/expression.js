// Expression module validates and evaluates simple numeric expressions.
// Replaces constants like PI and e with their numeric values.

// Evaluates a simple numeric expression with support for PI, e, and basic operators.
export function evaluateExpression(expr) {
    if (!expr || expr.trim() === '') return '';

    const trimmed = expr.trim();

    // Check for valid characters (numbers, decimal, basic operators, PI, e)
    const validPattern = /^[0-9.\-+*/()eE^\sPI]+$/;
    if (!validPattern.test(trimmed)) {
        return '';
    }

    try {
        // Replace PI with Math.PI and e with Math.E
        let normalized = trimmed
            .replace(/\bPI\b/g, 'Math.PI')
            .replace(/\be\b/gi, 'Math.E');

        // Use simple recursive descent parser
        return parseExpression(normalized);
    } catch (e) {
        return '';
    }
}

// Parses a numeric input, evaluating any expressions.
export function parseNumeric(value) {
    const evaluated = evaluateExpression(value);
    if (evaluated === '') return '';
    const num = parseFloat(evaluated);
    if (isNaN(num)) return '';
    return String(num);
}

// Recursively evaluates arithmetic expressions without using eval
function parseExpression(input) {
    let pos = 0;

    function peek() {
        return input[pos] || '';
    }

    function consume() {
        return input[pos++];
    }

    function skipWhitespace() {
        while (pos < input.length && /\s/.test(input[pos])) {
            pos++;
        }
    }

    function parseNumber() {
        skipWhitespace();
        const ch = peek();
        if (ch === '-' || ch === '+') {
            consume();
        }
        
        let numStr = '';
        while (pos < input.length && /[0-9.eE]/.test(input[pos])) {
            numStr += input[pos++];
        }
        
        if (numStr === '' || numStr === '+' || numStr === '-' || numStr === 'e' || numStr === 'E') {
            return NaN;
        }
        
        const parsed = parseFloat(numStr);
        return isNaN(parsed) ? NaN : parsed;
    }

    function parsePrimary() {
        skipWhitespace();
        const ch = peek();
        
        if (ch === '(') {
            consume();
            const result = parseAdditive();
            skipWhitespace();
            if (peek() === ')') consume();
            return result;
        }
        
        if (ch === '-') {
            consume();
            return -parsePrimary();
        }
        
        if (ch === '+') {
            consume();
            return parsePrimary();
        }
        
        if (ch === 'M' && input.slice(pos, pos + 7) === 'Math.PI') {
            pos += 7;
            return Math.PI;
        }
        
        if (ch === 'M' && input.slice(pos, pos + 6) === 'Math.E') {
            pos += 6;
            return Math.E;
        }
        
        return parseNumber();
    }

    function parsePower() {
        let left = parsePrimary();
        
        skipWhitespace();
        while (peek() === '^') {
            consume();
            const right = parsePower();
            left = Math.pow(left, right);
        }
        
        return left;
    }

    function parseUnary() {
        // Handle unary minus and plus
        skipWhitespace();
        if (peek() === '-') {
            consume();
            return -parsePower();
        }
        if (peek() === '+') {
            consume();
            return parsePower();
        }
        return parsePower();
    }

    function parseMultiplicative() {
        let left = parseUnary();
        
        skipWhitespace();
        while (peek() === '*' || peek() === '/') {
            const op = consume();
            const right = parseUnary();
            if (op === '*') left *= right;
            else if (op === '/') left /= right;
        }
        
        return left;
    }

    function parseAdditive() {
        let left = parseMultiplicative();
        
        skipWhitespace();
        while (peek() === '+' || peek() === '-') {
            const op = consume();
            const right = parseMultiplicative();
            if (op === '+') left += right;
            else if (op === '-') left -= right;
        }
        
        return left;
    }
    
    const result = parseAdditive();
    return String(result);
}