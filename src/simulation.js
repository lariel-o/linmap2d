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
        this.currentMatrixIndex = 0;
        this.animationType = 'moving-grid';
        this.snapshot = null;
        
        // Accumulated transformation matrix (product of all applied matrices so far)
        this.accumulatedMatrix = [[1, 0], [0, 1]];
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
        if (this.currentMatrixIndex < this.matrices.length) {
            const nextMatrix = this.matrices[this.currentMatrixIndex] || [[1, 0], [0, 1]];
            this.accumulatedMatrix = multiplyMat(this.accumulatedMatrix, nextMatrix);
            this.currentMatrixIndex++;
        }
    }

    // Starts step animation for current matrix.
    step() {
        if (this.currentMatrixIndex < this.matrices.length && !this.isPlaying) {
            this.isPlaying = true;
            this.isStepAnimating = true;
            this.isAutoPlay = false;
            this.startTime = performance.now();
            requestAnimationFrame(this.tick.bind(this));
        }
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
        const t = segmentProgress - Math.floor(segmentProgress);

        // Determine target matrix index
        let targetIndex;
        if (this.isAutoPlay) {
            targetIndex = Math.floor(segmentProgress);
        } else {
            targetIndex = this.currentMatrixIndex;
        }

        // Clamp to valid range
        targetIndex = Math.min(targetIndex, Math.max(0, this.matrices.length - 1));

        const nextMatrix = this.matrices[targetIndex] || [[1, 0], [0, 1]];
        
        // Target matrix is accumulated * nextMatrix (apply next on top of accumulated)
        const targetMatrix = multiplyMat(this.accumulatedMatrix, nextMatrix);
        
        // Previous matrix for interpolation is the accumulated matrix
        const previousMatrix = this.accumulatedMatrix;

        // Handle step animation completion (single matrix animation)
        if (this.isStepAnimating && segmentProgress >= 1) {
            // Step animation complete - accumulate and advance
            this.accumulatedMatrix = targetMatrix;
            this.currentMatrixIndex++;
            this.isPlaying = false;
            this.isStepAnimating = false;
            // Emit final frame (t=1, previous=target so interpolation shows final state)
            this.snapshot = {
                vector: this.vector,
                targetMatrix: this.accumulatedMatrix,
                t: 0,
                animationType: this.animationType,
                previousMatrix: this.accumulatedMatrix
            };
            return; // Stop animation loop
        }

        // Handle auto-play segment completion
        if (this.isAutoPlay && segmentProgress >= 1 && targetIndex === this.currentMatrixIndex && this.currentMatrixIndex < this.matrices.length - 1) {
            // Animation for current matrix completed, accumulate it
            this.accumulatedMatrix = targetMatrix;
            this.currentMatrixIndex++;
            this.startTime = performance.now(); // Reset timer for next segment
        }

        // Store the current frame snapshot for rendering consumers
        this.snapshot = {
            vector: this.vector,
            targetMatrix,
            t,
            animationType: this.animationType,
            previousMatrix
        };

        requestAnimationFrame(this.tick.bind(this));
    }

    // Resets simulation to initial state.
    reset() {
        this.isPlaying = false;
        this.isStepAnimating = false;
        this.currentMatrixIndex = 0;
        this.startTime = 0;
        this.accumulatedMatrix = [[1, 0], [0, 1]];
        this.snapshot = null;
    }
}