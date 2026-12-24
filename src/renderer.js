// Renderer draws the Cartesian plane, vectors, grids, and points on a canvas.
// Receives frame snapshots from Simulation and produces visual output.

import {
    multiplyVec,
    lerpMat,
    identityMatrix,
    smooth
} from './math.js';

// Default canvas size (responsive, capped)
const MAX_SIZE = 1800;

// Arrowhead geometry constants
const ARROW_HEAD_LENGTH = 10;
const ARROW_HEAD_ANGLE = Math.PI / 6; // 30 degrees

// Default zoom multiplier: 1 = [-10, 10] visible range
const DEFAULT_ZOOM = 1;

// Canvas color variables — read by Renderer via this.colors
const COLOR_KEYS = {
    canvasBg: '--canvas-bg',
    canvasGrid: '--canvas-grid',
    canvasMovingGrid: '--canvas-moving-grid',
    canvasAxis: '--canvas-axis',
    canvasText: '--canvas-text',
    canvasBasisI: '--canvas-basis-i',
    canvasBasisJ: '--canvas-basis-j',
    canvasVector: '--canvas-vector',
    canvasPoint: '--canvas-point',
    canvasDisplacement: '--canvas-displacement'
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
        this.zoom = DEFAULT_ZOOM; // zoom multiplier for visible range
        this.gridVisible = true; // toggle grid visibility

        this.initCanvas();
        this.bindResize();
    }

    /**
     * Initializes the canvas element and drawing context.
     */
    initCanvas() {
        this.containerRect = this.container.getBoundingClientRect();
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
     * Uses metric-based sizing (not fixed 80vw). No minimum size floor.
     */
    resize() {
        const containerRect = this.container.getBoundingClientRect();
        const availableWidth = containerRect.width || window.innerWidth;
        const availableHeight = containerRect.height || window.innerHeight;

        // Use the smaller dimension, clamped to max (no MIN_SIZE floor)
        let size = Math.min(availableWidth, availableHeight, MAX_SIZE);

        // Guard: skip canvas reallocation if dimensions and DPR have not changed
        // (scale is always recalculated below since it depends on zoom)
        if (size === this.size && this.dpr === (window.devicePixelRatio || 1)) {
            // Still update scale when zoom changed via zoomIn/zoomOut even if
            // canvas pixel dimensions are unchanged
            this.scale = (size / 20) * this.zoom;
            this.containerRect = containerRect;
            return;
        }

        this.size = size;
        this.scale = (size / 20) * this.zoom; // 20 units visible (±10 in each direction), scaled by zoom
        this.containerRect = containerRect;

        // Set actual canvas size (accounting for DPR)
        this.canvas.width = size * this.dpr;
        this.canvas.height = size * this.dpr;
        this.canvas.style.width = `${size}px`;
        this.canvas.style.height = `${size}px`;

        // Scale context for high DPI
        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    /**
     * Zooms in: decreases zoom multiplier, showing fewer units (more detail).
     * Clamped to min zoom of 0.5 (visible range [-5, 5]).
     */
    zoomIn() {
        this.zoom = Math.max(0.5, this.zoom - 0.1);
        this.resize();
    }

    /**
     * Zooms out: increases zoom multiplier, showing more units (less detail).
     * Clamped to max zoom of 2 (visible range [-20, 20]).
     */
    zoomOut() {
        this.zoom = Math.min(2, this.zoom + 0.1);
        this.resize();
    }

    /**
     * Resets zoom to default (visible range [-10, 10]).
     */
    recenter() {
        this.zoom = DEFAULT_ZOOM;
        this.resize();
    }

    /**
     * Returns the current visible coordinate range as [min, max].
     * @returns {[number, number]} Visible range (rounded to 1 decimal)
     */
    getVisibleRange() {
        const halfRange = 10 * this.zoom; // default half-range is 10
        const min = Math.round(-halfRange * 10) / 10;
        const max = Math.round(halfRange * 10) / 10;
        return [min, max];
    }

    /**
     * Toggles grid visibility.
     */
    toggleGrid() {
        this.gridVisible = !this.gridVisible;
        this.render();
    }

    /**
     * Refreshes colors from CSS custom properties and re-renders.
     * Call this after theme changes.
     */
    refreshColors() {
        this.refreshTheme();
    }

    /**
     * Refreshes colors from CSS custom properties on documentElement.
     * Reads --canvas-* variables and updates this.colors.
     * Call this after theme changes (e.g., from the theme toggle).
     */
    refreshTheme() {
        const root = document.documentElement;
        const getVar = (varName, fallback) => {
            const computed = getComputedStyle(root).getPropertyValue(varName).trim();
            return computed || fallback;
        };

        this.colors = {
            bg: getVar(COLOR_KEYS.canvasBg, '#0A0A0A'),
            grid: getVar(COLOR_KEYS.canvasGrid, '#262626'),
            movingGrid: getVar(COLOR_KEYS.canvasMovingGrid, '#29ABCA'),
            axis: getVar(COLOR_KEYS.canvasAxis, '#DDDDDD'),
            text: getVar(COLOR_KEYS.canvasText, '#DDDDDD'),
            basisI: getVar(COLOR_KEYS.canvasBasisI, '#FC6255'),
            basisJ: getVar(COLOR_KEYS.canvasBasisJ, '#83C167'),
            vector: getVar(COLOR_KEYS.canvasVector, '#F4D345'),
            point: getVar(COLOR_KEYS.canvasPoint, '#F0AC5F'),
            displacement: getVar(COLOR_KEYS.canvasDisplacement, '#BBBBBB')
        };
        this.render();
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
        this.ctx.fillStyle = this.colors.bg;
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
    drawArrow(ctx, x1, y1, x2, y2, color, lineWidth = 2, headLen = ARROW_HEAD_LENGTH) {
        const angle = Math.atan2(y2 - y1, x2 - x1);

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Arrowhead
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

        const axisColor = this.colors.axis;
        const textColor = this.colors.text;

        // X-axis
        this.drawArrow(ctx, start.x, start.y, end.x, end.y, axisColor, 2);
        this.drawLabel(ctx, 'x', end.x - 15, end.y + 20, axisColor);

        // Y-axis
        this.drawArrow(ctx, vStart.x, vStart.y, vEnd.x, vEnd.y, axisColor, 2);
        this.drawLabel(ctx, 'y', vEnd.x + 15, vEnd.y + 5, axisColor);

        // Origin label
        const origin = this.toScreen(0, 0);
        this.drawLabel(ctx, 'O', origin.x + 5, origin.y + 18, textColor);
    }

    /**
     * Draws the fixed reference grid.
     * @param {number} spacing - Grid spacing in math units (default 1)
     */
    drawGrid(spacing = 1) {
        if (!this.gridVisible) return;
        const ctx = this.ctx;
        const maxVal = 10;
        const step = spacing;

        const gridColor = this.colors.grid;

        ctx.strokeStyle = gridColor;
        ctx.lineWidth = 1;

        // Batch vertical lines into a single path
        ctx.beginPath();
        for (let x = -maxVal; x <= maxVal; x += step) {
            if (x === 0) continue; // Skip axis
            const s = this.toScreen(x, -maxVal);
            const e = this.toScreen(x, maxVal);
            ctx.moveTo(s.x, s.y);
            ctx.lineTo(e.x, e.y);
        }
        ctx.stroke();

        // Batch horizontal lines into a single path
        ctx.beginPath();
        for (let y = -maxVal; y <= maxVal; y += step) {
            if (y === 0) continue; // Skip axis
            const s = this.toScreen(-maxVal, y);
            const e = this.toScreen(maxVal, y);
            ctx.moveTo(s.x, s.y);
            ctx.lineTo(e.x, e.y);
        }
        ctx.stroke();
    }

    /**
     * Draws the transformed (moving) grid for animation types 1 and 3.
     * @param {Array<Array<number>>} matrix - 2x2 transformation matrix
     * @param {number} spacing - Grid spacing in math units
     */
    drawMovingGrid(matrix, spacing = 1) {
        if (!this.gridVisible) return;
        const ctx = this.ctx;
        const maxVal = 10;
        const step = spacing;

        const movingGridColor = this.colors.movingGrid;

        ctx.strokeStyle = movingGridColor;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 5]);

        // Draw transformed grid lines using only 2 endpoints per line
        // (one at t = -maxVal, one at t = maxVal), covering enough span beyond
        // ±maxVal inside a clip rect so rotated/sheared lines reach the border cleanly.
        // Vertical grid lines (x = k): M * [k, t]^T
        // Horizontal grid lines (y = k): M * [t, k]^T

        // Draw transformed vertical lines (2 endpoints each)
        for (let x = -maxVal; x <= maxVal; x += step) {
            const p1 = this.toScreen(multiplyVec(matrix, [x, -maxVal])[0], multiplyVec(matrix, [x, -maxVal])[1]);
            const p2 = this.toScreen(multiplyVec(matrix, [x, maxVal])[0], multiplyVec(matrix, [x, maxVal])[1]);
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
        }

        // Draw transformed horizontal lines (2 endpoints each)
        for (let y = -maxVal; y <= maxVal; y += step) {
            const p1 = this.toScreen(multiplyVec(matrix, [-maxVal, y])[0], multiplyVec(matrix, [-maxVal, y])[1]);
            const p2 = this.toScreen(multiplyVec(matrix, [maxVal, y])[0], multiplyVec(matrix, [maxVal, y])[1]);
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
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

        const basisIColor = this.colors.basisI;
        const basisJColor = this.colors.basisJ;

        // Draw reference i (faint, dashed)
        const iOrigStart = this.toScreen(0, 0);
        const iOrigEnd = this.toScreen(iOrig[0], iOrig[1]);
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = basisIColor;
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = 0.4;
        this.drawArrow(ctx, iOrigStart.x, iOrigStart.y, iOrigEnd.x, iOrigEnd.y, basisIColor, 1.5);
        ctx.globalAlpha = 1;
        ctx.setLineDash([]);

        // Draw reference j (faint, dashed)
        const jOrigStart = this.toScreen(0, 0);
        const jOrigEnd = this.toScreen(jOrig[0], jOrig[1]);
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = basisJColor;
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = 0.4;
        this.drawArrow(ctx, jOrigStart.x, jOrigStart.y, jOrigEnd.x, jOrigEnd.y, basisJColor, 1.5);
        ctx.globalAlpha = 1;
        ctx.setLineDash([]);

        // Draw transformed i (solid, prominent)
        const iTransStart = this.toScreen(0, 0);
        const iTransEnd = this.toScreen(iTrans[0], iTrans[1]);
        this.drawArrow(ctx, iTransStart.x, iTransStart.y, iTransEnd.x, iTransEnd.y, basisIColor, 3);
        this.drawLabel(ctx, 'i', iTransEnd.x + 8, iTransEnd.y - 5, basisIColor);

        // Draw transformed j (solid, prominent)
        const jTransStart = this.toScreen(0, 0);
        const jTransEnd = this.toScreen(jTrans[0], jTrans[1]);
        this.drawArrow(ctx, jTransStart.x, jTransStart.y, jTransEnd.x, jTransEnd.y, basisJColor, 3);
        this.drawLabel(ctx, 'j', jTransEnd.x + 8, jTransEnd.y + 5, basisJColor);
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

        const vectorColor = this.colors.vector;

        this.drawArrow(ctx, start.x, start.y, end.x, end.y, vectorColor, 3);
        this.drawLabel(ctx, 'v', end.x + 8, end.y - 8, vectorColor);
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

        const movingPointColor = this.colors.point;

        ctx.fillStyle = movingPointColor;

        // Batch all points into a single path
        ctx.beginPath();
        for (let x = -maxVal; x <= maxVal; x += step) {
            for (let y = -maxVal; y <= maxVal; y += step) {
                if (x === 0 && y === 0) continue; // Skip origin
                const transformed = multiplyVec(matrix, [x, y]);
                const screen = this.toScreen(transformed[0], transformed[1]);
                ctx.moveTo(screen.x + 4, screen.y);
                ctx.arc(screen.x, screen.y, 4, 0, Math.PI * 2);
            }
        }
        ctx.fill();
    }



    /**
     * Draws fixed points at grid intersections (for animation type 3).
     * @param {number} spacing - Grid spacing
     */
    drawFixedPoints(spacing = 1) {
        const ctx = this.ctx;
        const maxVal = 10;
        const step = spacing;

        const pointColor = this.colors.point;

        ctx.fillStyle = pointColor;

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
     * Draws displacement field arrows: from each fixed grid intersection
     * (x, y) to its transformed position M * (x, y) over the fixed reference grid.
     * @param {Array<Array<number>>} matrix - Current transformation matrix
     * @param {number} spacing - Grid spacing in math units (default 2)
     */
    drawDisplacementField(matrix, spacing = 2) {
        if (!this.gridVisible) return;

        const ctx = this.ctx;
        const maxVal = 10; // default half-range at default zoom
        const bound = Math.floor(maxVal);
        const origin = this.toScreen(0, 0);

        // Neutral, theme-aware color: read from CSS variables
        const displacementColor = this.colors.displacement;

        // Clip rectangle covering the visible square, padded by 6 px on each
        // screen edge so border arrowheads stay intact while out-of-bounds
        // arrows do not spill into margins.
        const clipLeft = this.toScreen(-maxVal, -maxVal).x - 6;
        const clipTop = this.toScreen(-maxVal, -maxVal).y - 6;
        const clipWidth = this.toScreen(maxVal, maxVal).x - this.toScreen(-maxVal, -maxVal).x + 12;
        const clipHeight = this.toScreen(maxVal, maxVal).y - this.toScreen(-maxVal, -maxVal).y + 12;

        ctx.save();

        // Apply rectangular clip so arrowheads don't leak into margins
        ctx.beginPath();
        ctx.rect(clipLeft, clipTop, clipWidth, clipHeight);
        ctx.clip();

        // Draw arrows from each fixed grid intersection to its transformed position
        // Batch collapsed vectors (len < 1) into a single filled-path; individual
        // arrows are drawn via drawArrow which manages its own beginPath/stroke.
        const collapsedArcs = [];
        for (let x = -bound; x <= bound; x += spacing) {
            for (let y = -bound; y <= bound; y += spacing) {
                if (x === 0 && y === 0) continue; // Skip origin

                const transformed = multiplyVec(matrix, [x, y]);
                const start = this.toScreen(x, y);
                const end = this.toScreen(transformed[0], transformed[1]);
                const len = Math.hypot(end.x - start.x, end.y - start.y);

                ctx.strokeStyle = displacementColor;
                ctx.lineWidth = 1.4;
                ctx.globalAlpha = 0.65;
                ctx.lineCap = 'round';

                if (len < 1) {
                    // Collect for batched drawing
                    collapsedArcs.push(start);
                } else {
                    // Draw arrow from start to end with smaller head (headLen = 6)
                    this.drawArrow(ctx, start.x, start.y, end.x, end.y, displacementColor, 1.4, 6);
                }
            }
        }
        // Batch all collapsed-vector dots into a single path fill
        if (collapsedArcs.length > 0) {
            ctx.beginPath();
            for (const p of collapsedArcs) {
                ctx.moveTo(p.x + 2, p.y);
                ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
            }
            ctx.fill();
        }

        ctx.restore();

        // Draw axes and basis vectors on top at full opacity (outside clip)
        ctx.globalAlpha = 1;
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

        // Interpolate current matrix using eased time for smooth animation.
        // `t` (linear) is kept unchanged for the UI progress bar; `easedT` drives the visual motion.
        const easedT = smooth(t);
        const currentMatrix = lerpMat(previousMatrix, targetMatrix, easedT);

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

            case 'displacement-field':
                // Displacement Field × Fixed Grid: arrows from each fixed grid intersection
                // to its transformed position M * (x, y) over the fixed reference grid.
                this.drawDisplacementField(currentMatrix);
                break;

            case 'fixed-points':
                // Moving vectors + fixed grid (deprecated; kept for compatibility)
                this.drawDisplacementField(currentMatrix);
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
