// Simulation handles matrix queue, timing, and animation state.

// Simulation manages the state of matrix transformations and animations.
// It produces per-frame snapshots without knowing about DOM or rendering.
import { multiplyMat } from './math.js';

export class Simulation {
    constructor() {
        this.matrices = [];
        this.vector = null;
        this.durationSec = 2;
        this.isPlaying = false;
        this.isAutoPlay = false;
        this.isStepAnimating = false;
        this.startTime = 0;
        // Number of completed steps (0 to matrices.length).
        this.currentMatrixIndex = 0;
        this.animationType = 'moving-grid';
        this.snapshot = null;

        // Accumulated transformation matrix (product of all applied matrices so far).
        this.accumulatedMatrix = [[1, 0], [0, 1]];

        // Called by tick() whenever a new snapshot is emitted, to update the UI.
        this.onFrame = null;
    }

    // Adds a new matrix to the queue.
    addMatrix(matrix) {
        this.matrices.push(matrix);
    }

    // Clears all matrices from the queue.
    clearMatrices() {
        this.matrices = [];
        this.accumulatedMatrix = [[1, 0], [0, 1]];
    }

    // Sets the optional vector for visualization.
    setVector(x, y) {
        if (x !== '' && y !== '') {
            this.vector = [parseFloat(x), parseFloat(y)];
        } else {
            this.vector = null;
        }
    }

    // Starts the simulation animation (auto-play).
    start() {
        this.isPlaying = true;
        this.isAutoPlay = true;
        this.startTime = performance.now();
        requestAnimationFrame(this.tick.bind(this));
    }

    // Stops the simulation animation.
    stop() {
        this.isPlaying = false;
        this.isStepAnimating = false;
    }

    // Advances to the next matrix immediately (skip - no animation).
    next() {
        if (this.currentMatrixIndex >= this.matrices.length) return;

        // Apply matrices right-to-left: last entered (highest index) first.
        const matrixIndex = this.matrices.length - 1 - this.currentMatrixIndex;
        const nextMatrix = this.matrices[matrixIndex] || [[1, 0], [0, 1]];

        // Left-multiply: new matrix transforms the already-accumulated result.
        this.accumulatedMatrix = multiplyMat(nextMatrix, this.accumulatedMatrix);
        this.currentMatrixIndex++;

        // Emit snapshot so Skip updates the canvas immediately (t=0, settled state).
        this.snapshot = {
            vector: this.vector,
            targetMatrix: this.accumulatedMatrix,
            t: 0,
            animationType: this.animationType,
            previousMatrix: this.accumulatedMatrix
        };
    }

    // Starts step animation for current matrix.
    step() {
        if (this.currentMatrixIndex >= this.matrices.length || this.isPlaying) return;

        this.isPlaying = true;
        this.isStepAnimating = true;
        this.isAutoPlay = false;
        this.startTime = performance.now();
        requestAnimationFrame(this.tick.bind(this));
    }

    // Resumes from current state (for auto-play pause/resume).
    resume() {
        if (this.isAutoPlay) {
            this.isPlaying = true;
            this.startTime = performance.now();
            requestAnimationFrame(this.tick.bind(this));
        }
    }

    // Internal tick that updates animation progress.
    tick() {
        if (!this.isPlaying) return;

        const now = performance.now();
        const elapsed = (now - this.startTime) / 1000;

        // Progress within current animation segment
        const segmentProgress = elapsed / this.durationSec;
        const t = Math.min(segmentProgress, 1);

        // If no matrices, nothing to animate.
        if (this.matrices.length === 0) {
            this.isPlaying = false;
            this.isStepAnimating = false;
            this.isAutoPlay = false;
            this.snapshot = {
                vector: this.vector,
                targetMatrix: this.accumulatedMatrix,
                t: 0,
                animationType: this.animationType,
                previousMatrix: this.accumulatedMatrix
            };
            this._emitSnapshot();
            return;
        }

        // Current matrix index from right-to-left.
        const matrixIndex = this.matrices.length - 1 - this.currentMatrixIndex;
        const nextMatrix = this.matrices[matrixIndex] || [[1, 0], [0, 1]];

        // Target matrix: left-multiply nextMatrix onto accumulatedMatrix.
        const targetMatrix = multiplyMat(nextMatrix, this.accumulatedMatrix);

        // Previous matrix for interpolation is the accumulated matrix.
        const previousMatrix = this.accumulatedMatrix;

        // Handle step animation completion (single matrix animation).
        if (this.isStepAnimating && segmentProgress >= 1) {
            // Step animation complete - accumulate and advance.
            this.accumulatedMatrix = targetMatrix;
            this.currentMatrixIndex++;
            this.isPlaying = false;
            this.isStepAnimating = false;
            // Emit final settled snapshot (t=0, previous=target so interpolation shows final state).
            this.snapshot = {
                vector: this.vector,
                targetMatrix: this.accumulatedMatrix,
                t: 0,
                animationType: this.animationType,
                previousMatrix: this.accumulatedMatrix
            };
            this._emitSnapshot();
            return; // Stop animation loop
        }

        // Handle auto-play segment completion.
        if (this.isAutoPlay && segmentProgress >= 1) {
            // Animation for current matrix completed, accumulate it.
            this.accumulatedMatrix = targetMatrix;
            this.currentMatrixIndex++;

            if (this.currentMatrixIndex >= this.matrices.length) {
                // All matrices applied - stop playback and emit final settled snapshot.
                this.isPlaying = false;
                this.isAutoPlay = false;
                this.snapshot = {
                    vector: this.vector,
                    targetMatrix: this.accumulatedMatrix,
                    t: 0,
                    animationType: this.animationType,
                    previousMatrix: this.accumulatedMatrix
                };
                this._emitSnapshot();
                return; // Stop animation loop
            }

            // More matrices remain - reset timer for next segment and emit
            // snapshot at the start of the next step (t=0).
            this.startTime = performance.now();
            const nextMatrixIndex = this.matrices.length - 1 - this.currentMatrixIndex;
            const nextNextMatrix = this.matrices[nextMatrixIndex] || [[1, 0], [0, 1]];
            const nextTargetMatrix = multiplyMat(nextNextMatrix, this.accumulatedMatrix);
            this.snapshot = {
                vector: this.vector,
                targetMatrix: nextTargetMatrix,
                t: 0,
                animationType: this.animationType,
                previousMatrix: this.accumulatedMatrix
            };
            this._emitSnapshot();
            requestAnimationFrame(this.tick.bind(this));
            return;
        }

        // Store the current frame snapshot for rendering consumers.
        this.snapshot = {
            vector: this.vector,
            targetMatrix,
            t,
            animationType: this.animationType,
            previousMatrix
        };
        this._emitSnapshot();

        requestAnimationFrame(this.tick.bind(this));
    }

    // Emit the current snapshot to the registered onFrame callback (if any).
    // Keeps Simulation free of DOM/Canvas APIs; the callback is wired in ui/script.js.
    _emitSnapshot() {
        if (typeof this.onFrame === 'function') {
            this.onFrame(this.snapshot);
        }
    }

    // Resets simulation to initial state.
    reset() {
        this.isPlaying = false;
        this.isStepAnimating = false;
        this.isAutoPlay = false;
        this.currentMatrixIndex = 0;
        this.startTime = 0;
        this.accumulatedMatrix = [[1, 0], [0, 1]];
        this.snapshot = null;
    }
}