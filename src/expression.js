// Expression module validates and evaluates simple numeric expressions.
// Replaces constants like PI and e with their numeric values.

// Evaluates a simple numeric expression with support for PI, e, and basic operators.
export function evaluateExpression(expr) {
    if (!expr || expr.trim() === '') return '';

    const trimmed = expr.trim();

    // Check for valid characters (numbers, decimal, basic operators, PI, e)
    const validPattern = /^[0-9.\-+*/()eE\sPI]+$/;
    if (!validPattern.test(trimmed)) {
        return '';
    }

    try {
        // Replace PI with Math.PI and e with Math.E
        let evaluated = trimmed
            .replace(/\bPI\b/g, 'Math.PI')
            .replace(/\be\b/gi, 'Math.E');

        // Use Function constructor for safe evaluation
        const result = new Function('return ' + evaluated)();

        if (typeof result === 'number' && !isNaN(result)) {
            return String(result);
        }
        return '';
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