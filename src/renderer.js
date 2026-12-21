// Renderer handles Canvas drawing for Cartesian plane and transformations.

// Compose two 2x2 matrices (a * b).
// b is applied before a since it's premultiplied.
function composeMatrix(a, b) {
    return [
        [a[0][0] * b[0][0] + a[0][1] * b[1][0], a[0][0] * b[0][1] + a[0][1] * b[1][1]],
        [a[1][0] * b[0][0] + a[1][1] * b[1][0], a[1][0] * b[0][1] + a[1][1] * b[1][1]]
    ];
}

// Interpolate between two matrices using parameter t (0 to 1).
function interpolateMatrix(from, to, t) {
    const easedT = easeInOut(t);
    return [
        [from[0][0] + (to[0][0] - from[0][0]) * easedT, from[0][1] + (to[0][1] - from[0][1]) * easedT],
        [from[1][0] + (to[1][0] - from[1][0]) * easedT, from[1][1] + (to[1][1] - from[1][1]) * easedT]
    ];
}

// Ease in-out function for smooth animation.
function easeInOut(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

// Renderer draws Cartesian plane, vectors, points, and grids.
export class Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = canvas.width;
        this.height = canvas.height;
        this.setupCanvas();
    }

    // Initialize canvas with proper resolution.
    setupCanvas() {
        const dpr = window.devicePixelRatio || 1;
        this.canvas.width = this.width * dpr;
        this.canvas.height = this.height * dpr;
        this.ctx.scale(dpr, dpr);
    }

    // Clear the canvas.
    clear() {
        this.ctx.clearRect(0, 0, this.width, this.height);
    }

    // Render the current animation frame.
    render(vector, matrix, t, animationType) {
        this.clear();
        this.drawCartesianPlane();

        const identity = [[1, 0], [0, 1]];
        const transformedI = interpolateMatrix(identity, matrix, t);
        const transformedJ = interpolateMatrix(identity, matrix, t);

        // Calculate transformed basis vectors at interpolation point
        const i = [transformedI[0][0], transformedI[1][0]];
        const j = [transformedI[0][1], transformedI[1][1]];

        if (animationType === 'moving-grid') {
            this.drawGrid(i, j);
            this.drawUnitVectors(i, j, true);
            if (vector) {
                this.drawTransformedVector(vector, i, j, t);
            }
        } else if (animationType === 'moving-points') {
            this.drawUnitVectors(i, j, true);
            this.drawGridPoints(i, j);
            if (vector) {
                this.drawTransformedVector(vector, i, j, t);
            }
        } else if (animationType === 'fixed-points') {
            this.drawFixedGrid();
            this.drawUnitVectors(i, j, true);
            if (vector) {
                this.drawTransformedVector(vector, i, j, t);
            }
        }
    }

    // Draw the base Cartesian plane with axes.
    drawCartesianPlane() {
        const ctx = this.ctx;
        ctx.strokeStyle = '#e0e0e0';
        ctx.lineWidth = 1;
        ctx.beginPath();

        // Center line (y-axis)
        ctx.moveTo(this.width / 2, 0);
        ctx.lineTo(this.width / 2, this.height);

        // Horizontal center line (x-axis)
        ctx.moveTo(0, this.height / 2);
        ctx.lineTo(this.width, this.height / 2);

        ctx.stroke();
    }

    // Draw the grid lines.
    drawGrid(i, j) {
        const ctx = this.ctx;
        ctx.strokeStyle = '#d0d0d0';
        ctx.lineWidth = 0.5;
        ctx.setLineDash([5, 5]);

        const centerX = this.width / 2;
        const centerY = this.height / 2;

        // Draw moved grid lines based on transformed basis
        for (let k = -10; k <= 10; k++) {
            if (k === 0) continue;

            // Grid lines parallel to i vector (horizontal in transformed space)
            ctx.beginPath();
            const startXi = -20 * j[0];
            const startYi = -20 * j[1];
            const endXi = 20 * j[0];
            const endYi = 20 * j[1];
            ctx.moveTo(centerX + startXi, centerY - startYi);
            ctx.lineTo(centerX + endXi, centerY - endYi);
            ctx.stroke();

            // Grid lines parallel to j vector (vertical in transformed space)
            ctx.beginPath();
            const startXj = -20 * i[0];
            const startXjY = -20 * i[1];
            const endXj = 20 * i[0];
            const endXjY = 20 * i[1];
            ctx.moveTo(centerX + startXj, centerY - startXjY);
            ctx.lineTo(centerX + endXj, centerY - endXjY);
            ctx.stroke();
        }

        ctx.setLineDash([]);
    }

    // Draw grid points at intersections.
    drawGridPoints(i, j) {
        const ctx = this.ctx;
        ctx.fillStyle = '#a0a0a0';

        for (let x = -10; x <= 10; x++) {
            for (let y = -10; y <= 10; y++) {
                if (x === 0 && y === 0) continue;
                const px = this.width / 2 + x * i[0] + y * j[0];
                const py = this.height / 2 + x * i[1] + y * j[1];
                ctx.beginPath();
                ctx.arc(px, py, 2, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    // Draw fixed background grid.
    drawFixedGrid() {
        const ctx = this.ctx;
        ctx.strokeStyle = '#d0d0d0';
        ctx.lineWidth = 0.5;
        ctx.setLineDash([5, 5]);

        for (let k = -100; k <= 100; k += 10) {
            // Grid lines
            ctx.beginPath();
            ctx.moveTo(k, 0);
            ctx.lineTo(k, this.height);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(0, k);
            ctx.lineTo(this.width, k);
            ctx.stroke();
        }

        ctx.setLineDash([]);
    }

    // Draw unit basis vectors i and j.
    drawUnitVectors(i, j, showTransformed) {
        const ctx = this.ctx;
        const centerX = this.width / 2;
        const centerY = this.height / 2;

        // Scale factor for visibility
        const scale = 30;

        // Draw vector i (red)
        ctx.strokeStyle = '#e74c3c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(centerX + i[0] * scale, centerY - i[1] * scale);
        ctx.stroke();

        // Draw vector j (blue)
        ctx.strokeStyle = '#3498db';
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(centerX + j[0] * scale, centerY - j[1] * scale);
        ctx.stroke();
    }

    // Draw transformed input vector.
    drawTransformedVector(vector, i, j, t) {
        const ctx = this.ctx;
        const centerX = this.width / 2;
        const centerY = this.height / 2;

        // Transform vector by current matrix state
        const scale = 30;
        const transformedX = vector[0] * i[0] + vector[1] * j[0];
        const transformedY = vector[0] * i[1] + vector[1] * j[1];

        ctx.strokeStyle = '#27ae60';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(centerX + transformedX * scale, centerY - transformedY * scale);
        ctx.stroke();

        // Draw vector arrowhead
        const arrowSize = 8;
        const angle = Math.atan2(-transformedY, transformedX);
        ctx.fillStyle = '#27ae60';
        ctx.beginPath();
        ctx.moveTo(centerX + transformedX * scale, centerY - transformedY * scale);
        ctx.lineTo(centerX + transformedX * scale - arrowSize * Math.cos(angle - Math.PI / 6),
                   centerY - transformedY * scale + arrowSize * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(centerX + transformedX * scale - arrowSize * Math.cos(angle + Math.PI / 6),
                   centerY - transformedY * scale + arrowSize * Math.sin(angle + Math.PI / 6));
        ctx.closePath();
        ctx.fill();
    }
}