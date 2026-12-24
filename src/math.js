// Math module holds linear algebra and numerical operations for 2D transformations.

// multiplyVec multiplies a 2x2 matrix by a 2D vector.
// Returns the transformed vector [x', y'].
function multiplyVec(matrix, vector) {
    if (!matrix || !vector) return null;
    const a = matrix[0][0], c = matrix[0][1];
    const b = matrix[1][0], d = matrix[1][1];
    const x = vector[0], y = vector[1];
    return [a * x + c * y, b * x + d * y];
}

// multiplyMat multiplies two 2x2 matrices.
// Returns the resulting 2x2 matrix (product = a * b).
function multiplyMat(a, b) {
    if (!a || !b) return null;
    const a00 = a[0][0], a01 = a[0][1];
    const a10 = a[1][0], a11 = a[1][1];
    const b00 = b[0][0], b01 = b[0][1];
    const b10 = b[1][0], b11 = b[1][1];
    return [
        [a00 * b00 + a01 * b10, a00 * b01 + a01 * b11],
        [a10 * b00 + a11 * b10, a10 * b01 + a11 * b11]
    ];
}

// lerpMat performs linear interpolation between two matrices.
// Returns a new matrix where each element is: (1-t) * start + t * end
function lerpMat(start, end, t) {
    if (!start || !end) return null;
    return [
        [
            start[0][0] * (1 - t) + end[0][0] * t,
            start[0][1] * (1 - t) + end[0][1] * t
        ],
        [
            start[1][0] * (1 - t) + end[1][0] * t,
            start[1][1] * (1 - t) + end[1][1] * t
        ]
    ];
}

// lerpVec performs linear interpolation between two 2D vectors.
// Returns the interpolated vector.
function lerpVec(start, end, t) {
    if (!start || !end) return null;
    return [
        start[0] * (1 - t) + end[0] * t,
        start[1] * (1 - t) + end[1] * t
    ];
}

// norm computes the Euclidean norm (length) of a 2D vector.
function norm(vector) {
    if (!vector) return 0;
    return Math.sqrt(vector[0] ** 2 + vector[1] ** 2);
}

// normalize returns a unit vector in the same direction.
function normalize(vector) {
    if (!vector) return null;
    const len = norm(vector);
    if (len === 0) return [0, 0];
    return [vector[0] / len, vector[1] / len];
}

// smooth returns a Manim-style logistic sigmoid easing value for t in [0,1].
// Accelerates and decelerates smoothly instead of moving at constant linear speed.
// If t <= 0, returns 0; if t >= 1, returns 1.
// If inflection <= 0, returns t (linear).
// Based on Manim's default smooth easing curve.
// The inflection parameter controls the "strength" of the easing (typical default 10).
function smooth(t, inflection = 10) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    if (inflection <= 0) return t;
    // sigmoid(x) = 1 / (1 + exp(-x))
    const sigmoid = (x) => 1 / (1 + Math.exp(-x));
    const error = sigmoid(-inflection / 2);
    return (sigmoid(inflection * (t - 0.5)) - error) / (1 - 2 * error);
}

// identityMatrix returns the 2x2 identity matrix.
function identityMatrix() {
    return [[1, 0], [0, 1]];
}

// inverse computes the inverse of a 2x2 matrix.
// Returns null if the matrix is singular (determinant = 0).
function inverse(matrix) {
    if (!matrix) return null;
    const a = matrix[0][0], b = matrix[0][1];
    const c = matrix[1][0], d = matrix[1][1];
    const det = a * d - b * c;
    if (det === 0) return null;
    const invDet = 1 / det;
    return [
        [d * invDet, -b * invDet],
        [-c * invDet, a * invDet]
    ];
}

export {
    multiplyVec,
    multiplyMat,
    lerpMat,
    lerpVec,
    norm,
    normalize,
    identityMatrix,
    inverse,
    smooth
};