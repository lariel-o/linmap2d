// Renderer draws the Cartesian plane, vectors, grids, and points on a canvas.
// Receives frame snapshots from Simulation and produces visual output.

import {
    multiplyVec,
    lerpMat,
    identityMatrix
} from './math.js';

// Default canvas size (responsive, capped)
const BASE_SIZE = 1500;
const MIN_SIZE = 1200;
const MAX_SIZE = 2700;

// Arrowhead geometry constants
const ARROW_HEAD_LENGTH = 10;
const ARROW_HEAD_ANGLE = Math.PI / 6; // 30 degrees

// Colors
const COLORS = {
    axis: '#333',
    grid: '#e0e0e0',
    movingGrid: '#007bff',
    basisI: '#e74c3c',
    basisJ: '#27ae60',
    vector: '#8e44ad',
    point: '#f39c12',
    text: '#333',
    movingPoint: '#e67e22',
    movingVector: '#2ecc71'
};

/**
 * Renderer manages the drawing canvas and renders each frame snapshot.
 */
export class Renderer {
    /**
     * Creates a new renderer and initializes the canvas.
     * @param {HTMLElement} container - Parent element to append canvas to
     */
    constructor(container) {
        this.container = container;
        this.canvas = null;
        this.ctx = null;
        this.scale = 1; // pixels per unit
        this.size = 0; // canvas pixel size (width = height)
        this.dpr = window.devicePixelRatio || 1;

        this.initCanvas();
        this.bindResize();
    }

    /**
     * Initializes the canvas element and drawing context.
     */
    initCanvas() {
        this.canvas = document.createElement('canvas');
        this.canvas.style.display = 'block';
        this.canvas.style.margin = '0 auto';
        this.container.appendChild(this.canvas);
        this.ctx = this.canvas.getContext('2d');
        this.resize();
    }

    /**
     * Handles window resize to keep canvas responsive.
     */
    bindResize() {
        window.addEventListener('resize', () => this.resize());
    }

    /**
     * Resizes canvas based on container/viewport, maintaining square aspect.
     * Uses metric-based sizing (not fixed 80vw).
     */
    resize() {
        const containerRect = this.container.getBoundingClientRect();
        const availableWidth = containerRect.width || window.innerWidth;
        const availableHeight = containerRect.height || window.innerHeight;

        // Use the smaller dimension, clamped to min/max
        let size = Math.min(availableWidth, availableHeight, MAX_SIZE);
        size = Math.max(size, MIN_SIZE);

        this.size = size;
        this.scale = size / 20; // 20 units visible (±10 in each direction)

        // Set actual canvas size (accounting for DPR)
        this.canvas.width = size * this.dpr;
        this.canvas.height = size * this.dpr;
        this.canvas.style.width = `${size}px`;
        this.canvas.style.height = `${size}px`;

        // Scale context for high DPI
        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    /**
     * Converts math coordinates (x, y) to canvas screen coordinates.
     * Math: origin at center, Y-up. Screen: origin at top-left, Y-down.
     * @param {number} x - Math x coordinate
     * @param {number} y - Math y coordinate
     * @returns {{x: number, y: number}} Screen coordinates
     */
    toScreen(x, y) {
        const center = this.size / 2;
        return {
            x: center + x * this.scale,
            y: center - y * this.scale // Flip Y
        };
    }

    /**
     * Clears the canvas.
     */
    clear() {
        this.ctx.clearRect(0, 0, this.size, this.size);
    }

    /**
     * Draws an arrow from (x1, y1) to (x2, y2) in screen coordinates.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} x1 - Start X
     * @param {number} y1 - Start Y
     * @param {number} x2 - End X
     * @param {number} y2 - End Y
     * @param {string} color - Stroke color
     * @param {number} lineWidth - Line width
     */
    drawArrow(ctx, x1, y1, x2, y2, color, lineWidth = 2) {
        const angle = Math.atan2(y2 - y1, x2 - x1);

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Arrowhead
        const headLen = ARROW_HEAD_LENGTH;
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(
            x2 - headLen * Math.cos(angle - ARROW_HEAD_ANGLE),
            y2 - headLen * Math.sin(angle - ARROW_HEAD_ANGLE)
        );
        ctx.moveTo(x2, y2);
        ctx.lineTo(
            x2 - headLen * Math.cos(angle + ARROW_HEAD_ANGLE),
            y2 - headLen * Math.sin(angle + ARROW_HEAD_ANGLE)
        );
        ctx.stroke();
    }

    /**
     * Draws text label at screen coordinates.
     * @param {CanvasRenderingContext2D} ctx
     * @param {string} text
     * @param {number} x - Screen X
     * @param {number} y - Screen Y
     * @param {string} color
     * @param {string} align - 'left' | 'center' | 'right'
     * @param {string} baseline - 'top' | 'middle' | 'bottom'
     */
    drawLabel(ctx, text, x, y, color = COLORS.text, align = 'center', baseline = 'middle') {
        ctx.font = '14px -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif';
        ctx.fillStyle = color;
        ctx.textAlign = align;
        ctx.textBaseline = baseline;
        ctx.fillText(text, x, y);
    }

    /**
     * Draws the fixed Cartesian axes with arrows and labels.
     */
    drawAxes() {
        const ctx = this.ctx;
        const maxVal = 10; // Visible range: -10 to 10
        const start = this.toScreen(-maxVal, 0);
        const end = this.toScreen(maxVal, 0);
        const vStart = this.toScreen(0, -maxVal);
        const vEnd = this.toScreen(0, maxVal);

        // X-axis
        this.drawArrow(ctx, start.x, start.y, end.x, end.y, COLORS.axis, 2);
        this.drawLabel(ctx, 'x', end.x - 15, end.y + 20, COLORS.axis);

        // Y-axis
        this.drawArrow(ctx, vStart.x, vStart.y, vEnd.x, vEnd.y, COLORS.axis, 2);
        this.drawLabel(ctx, 'y', vEnd.x + 15, vEnd.y + 5, COLORS.axis);

        // Origin label
        const origin = this.toScreen(0, 0);
        this.drawLabel(ctx, 'O', origin.x + 5, origin.y + 18, COLORS.text);
    }

    /**
     * Draws the fixed reference grid.
     * @param {number} spacing - Grid spacing in math units (default 1)
     */
    drawGrid(spacing = 1) {
        const ctx = this.ctx;
        const maxVal = 10;
        const step = spacing;

        ctx.strokeStyle = COLORS.grid;
        ctx.lineWidth = 1;

        // Vertical lines
        for (let x = -maxVal; x <= maxVal; x += step) {
            if (x === 0) continue; // Skip axis
            const s = this.toScreen(x, -maxVal);
            const e = this.toScreen(x, maxVal);
            ctx.beginPath();
            ctx.moveTo(s.x, s.y);
            ctx.lineTo(e.x, e.y);
            ctx.stroke();
        }

        // Horizontal lines
        for (let y = -maxVal; y <= maxVal; y += step) {
            if (y === 0) continue; // Skip axis
            const s = this.toScreen(-maxVal, y);
            const e = this.toScreen(maxVal, y);
            ctx.beginPath();
            ctx.moveTo(s.x, s.y);
            ctx.lineTo(e.x, e.y);
            ctx.stroke();
        }
    }

    /**
     * Draws the transformed (moving) grid for animation types 1 and 3.
     * @param {Array<Array<number>>} matrix - 2x2 transformation matrix
     * @param {number} spacing - Grid spacing in math units
     */
    drawMovingGrid(matrix, spacing = 1) {
        const ctx = this.ctx;
        const maxVal = 10;
        const step = spacing;

        ctx.strokeStyle = COLORS.movingGrid;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 5]);

        // Transform grid lines: original lines at x = k, y = k
        // After transform M: point (k, t) becomes M * (k, t)
        // For vertical grid lines (x = k): param t varies, M * [k, t]^T
        // For horizontal grid lines (y = k): param t varies, M * [t, k]^T

        // Draw transformed vertical lines
        for (let x = -maxVal; x <= maxVal; x += step) {
            if (x === 0) continue;
            const points = [];
            for (let t = -maxVal; t <= maxVal; t += 0.2) {
                const transformed = multiplyVec(matrix, [x, t]);
                points.push(this.toScreen(transformed[0], transformed[1]));
            }
            ctx.beginPath();
            ctx.moveTo(points[0].x, points[0].y);
            for (let i = 1; i < points.length; i++) {
                ctx.lineTo(points[i].x, points[i].y);
            }
            ctx.stroke();
        }

        // Draw transformed horizontal lines
        for (let y = -maxVal; y <= maxVal; y += step) {
            if (y === 0) continue;
            const points = [];
            for (let t = -maxVal; t <= maxVal; t += 0.2) {
                const transformed = multiplyVec(matrix, [t, y]);
                points.push(this.toScreen(transformed[0], transformed[1]));
            }
            ctx.beginPath();
            ctx.moveTo(points[0].x, points[0].y);
            for (let i = 1; i < points.length; i++) {
                ctx.lineTo(points[i].x, points[i].y);
            }
            ctx.stroke();
        }

        ctx.setLineDash([]);
    }

    /**
     * Draws basis vectors i and j (always visible as reference).
     * @param {Array<Array<number>>} currentMatrix - Current interpolated matrix
     */
    drawBasisVectors(currentMatrix = identityMatrix()) {
        const ctx = this.ctx;

        // Original basis vectors (reference, always drawn)
        const iOrig = [1, 0];
        const jOrig = [0, 1];

        // Transformed basis vectors
        const iTrans = multiplyVec(currentMatrix, iOrig);
        const jTrans = multiplyVec(currentMatrix, jOrig);

        // Draw reference i (faint, dashed)
        const iOrigStart = this.toScreen(0, 0);
        const iOrigEnd = this.toScreen(iOrig[0], iOrig[1]);
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = COLORS.basisI;
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = 0.4;
        this.drawArrow(ctx, iOrigStart.x, iOrigStart.y, iOrigEnd.x, iOrigEnd.y, COLORS.basisI, 1.5);
        ctx.globalAlpha = 1;
        ctx.setLineDash([]);

        // Draw reference j (faint, dashed)
        const jOrigStart = this.toScreen(0, 0);
        const jOrigEnd = this.toScreen(jOrig[0], jOrig[1]);
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = COLORS.basisJ;
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = 0.4;
        this.drawArrow(ctx, jOrigStart.x, jOrigStart.y, jOrigEnd.x, jOrigEnd.y, COLORS.basisJ, 1.5);
        ctx.globalAlpha = 1;
        ctx.setLineDash([]);

        // Draw transformed i (solid, prominent)
        const iTransStart = this.toScreen(0, 0);
        const iTransEnd = this.toScreen(iTrans[0], iTrans[1]);
        this.drawArrow(ctx, iTransStart.x, iTransStart.y, iTransEnd.x, iTransEnd.y, COLORS.basisI, 3);
        this.drawLabel(ctx, 'i', iTransEnd.x + 8, iTransEnd.y - 5, COLORS.basisI);

        // Draw transformed j (solid, prominent)
        const jTransStart = this.toScreen(0, 0);
        const jTransEnd = this.toScreen(jTrans[0], jTrans[1]);
        this.drawArrow(ctx, jTransStart.x, jTransStart.y, jTransEnd.x, jTransEnd.y, COLORS.basisJ, 3);
        this.drawLabel(ctx, 'j', jTransEnd.x + 8, jTransEnd.y + 5, COLORS.basisJ);
    }

    /**
     * Draws the user-provided vector v (updates in real-time).
     * @param {Array<number>|null} vector - Vector [x, y] or null
     */
    drawVector(vector) {
        if (!vector) return;

        const ctx = this.ctx;
        const start = this.toScreen(0, 0);
        const end = this.toScreen(vector[0], vector[1]);

        this.drawArrow(ctx, start.x, start.y, end.x, end.y, COLORS.vector, 3);
        this.drawLabel(ctx, 'v', end.x + 8, end.y - 8, COLORS.vector);
    }

    /**
     * Draws points at grid intersections (for animation type 2).
     * @param {Array<Array<number>>} matrix - Current transformation matrix
     * @param {number} spacing - Grid spacing
     */
    drawPoints(matrix, spacing = 1) {
        const ctx = this.ctx;
        const maxVal = 10;
        const step = spacing;

        ctx.fillStyle = COLORS.movingPoint;

        for (let x = -maxVal; x <= maxVal; x += step) {
            for (let y = -maxVal; y <= maxVal; y += step) {
                if (x === 0 && y === 0) continue; // Skip origin
                const transformed = multiplyVec(matrix, [x, y]);
                const screen = this.toScreen(transformed[0], transformed[1]);
                ctx.beginPath();
                ctx.arc(screen.x, screen.y, 4, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    /**
     * Draws moving vectors (arrows from origin to each transformed grid
     * intersection). One vector per grid vertex.
     * @param {Array<Array<number>>} matrix - Current transformation matrix
     * @param {number} spacing - Grid spacing in math units
     */
    drawMovingVectors(matrix, spacing = 1) {
        const ctx = this.ctx;
        const maxVal = 10;
        const step = spacing;
        const origin = this.toScreen(0, 0);

        ctx.fillStyle = COLORS.movingVector;
        ctx.strokeStyle = COLORS.movingVector;

        for (let x = -maxVal; x <= maxVal; x += step) {
            for (let y = -maxVal; y <= maxVal; y += step) {
                if (x === 0 && y === 0) continue; // Skip origin (zero-length arrow)
                const transformed = multiplyVec(matrix, [x, y]);
                const end = this.toScreen(transformed[0], transformed[1]);

                // Draw arrow line
                ctx.beginPath();
                ctx.moveTo(origin.x, origin.y);
                ctx.lineTo(end.x, end.y);
                ctx.lineWidth = 1.5;
                ctx.stroke();

                // Arrowhead
                const angle = Math.atan2(end.y - origin.y, end.x - origin.x);
                const headLen = ARROW_HEAD_LENGTH;
                ctx.beginPath();
                ctx.moveTo(end.x, end.y);
                ctx.lineTo(
                    end.x - headLen * Math.cos(angle - ARROW_HEAD_ANGLE),
                    end.y - headLen * Math.sin(angle - ARROW_HEAD_ANGLE)
                );
                ctx.moveTo(end.x, end.y);
                ctx.lineTo(
                    end.x - headLen * Math.cos(angle + ARROW_HEAD_ANGLE),
                    end.y - headLen * Math.sin(angle + ARROW_HEAD_ANGLE)
                );
                ctx.stroke();
            }
        }
    }

    /**
     * Draws fixed points at grid intersections (for animation type 3).
     * @param {number} spacing - Grid spacing
     */
    drawFixedPoints(spacing = 1) {
        const ctx = this.ctx;
        const maxVal = 10;
        const step = spacing;

        ctx.fillStyle = COLORS.point;

        for (let x = -maxVal; x <= maxVal; x += step) {
            for (let y = -maxVal; y <= maxVal; y += step) {
                if (x === 0 && y === 0) continue;
                const screen = this.toScreen(x, y);
                ctx.beginPath();
                ctx.arc(screen.x, screen.y, 3, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    /**
     * Main render entry point called each frame.
     * @param {Object} snapshot - Frame snapshot from Simulation
     * @param {Array<number>|null} snapshot.vector - User vector [x, y] or null
     * @param {Array<Array<number>>} snapshot.targetMatrix - Target matrix
     * @param {number} snapshot.t - Interpolation parameter [0, 1]
     * @param {string} snapshot.animationType - 'moving-grid' | 'moving-points' | 'fixed-points'
     * @param {Array<Array<number>>} snapshot.previousMatrix - Previous matrix
     */
    render(snapshot) {
        if (!snapshot) return;

        const {
            vector,
            targetMatrix,
            t,
            animationType,
            previousMatrix
        } = snapshot;

        // Clear canvas
        this.clear();

        // Interpolate current matrix
        const currentMatrix = lerpMat(previousMatrix, targetMatrix, t);

        // Draw in layers (back to front):
        // 1. Fixed grid (always present)
        this.drawGrid();

        // 2. Animation-specific elements
        switch (animationType) {
            case 'moving-grid':
                // Fixed grid + moving grid
                this.drawMovingGrid(currentMatrix);
                break;

            case 'moving-points':
                // Fixed grid + moving points
                this.drawPoints(currentMatrix);
                break;

            case 'fixed-points':
                // Moving vectors + fixed grid
                this.drawMovingVectors(currentMatrix);
                break;
        }

        // 3. Axes (on top of grids)
        this.drawAxes();

        // 4. Basis vectors i and j (always visible from start)
        this.drawBasisVectors(currentMatrix);

        // 5. User vector v (if provided, updates in real-time) - transformed by current matrix
        if (vector) {
            const transformedVector = multiplyVec(currentMatrix, vector);
            this.drawVector(transformedVector);
        }
    }
}