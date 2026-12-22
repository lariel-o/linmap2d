// Simulation handles matrix queue, timing, and animation state.

// Simulation manages the state of matrix transformations and animations.
// It produces per-frame snapshots without knowing about DOM or rendering.
export class Simulation {
    constructor() {
        this.matrices = [];
        this.vector = null;
        this.durationSec = 2;
        this.isPlaying = false;
        this.isAutoPlay = false;
        this.startTime = 0;
        this.currentMatrixIndex = 0;
        this.animationType = 'moving-grid';
        this.snapshot = null;
    }

    // Adds a new matrix to the queue.
    addMatrix(matrix) {
        this.matrices.push(matrix);
    }

    // Clears all matrices from the queue.
    clearMatrices() {
        this.matrices = [];
    }

    // Sets the optional vector for visualization.
    setVector(x, y) {
        if (x !== '' && y !== '') {
            this.vector = [parseFloat(x), parseFloat(y)];
        } else {
            this.vector = null;
        }
    }

    // Starts the simulation animation.
    start() {
        this.isPlaying = true;
        this.startTime = performance.now();
        requestAnimationFrame(this.tick.bind(this));
    }

    // Stops the simulation animation.
    stop() {
        this.isPlaying = false;
    }

    // Advances to the next matrix in the queue.
    next() {
        if (this.currentMatrixIndex < this.matrices.length - 1) {
            this.currentMatrixIndex++;
        }
    }

    // Resumes from current state.
    resume() {
        this.isPlaying = true;
        this.startTime = performance.now();
        requestAnimationFrame(this.tick.bind(this));
    }

    // Internal tick that updates animation progress.
    tick() {
        if (!this.isPlaying) return;

        const now = performance.now();
        const elapsed = (now - this.startTime) / 1000;

        // Progress within current animation segment
        const segmentProgress = elapsed / this.durationSec;
        const t = segmentProgress - Math.floor(segmentProgress);

        // Calculate which matrix we should be at
        let targetIndex = Math.floor(segmentProgress);
        if (!this.isAutoPlay) {
            targetIndex = this.currentMatrixIndex;
        }

        // Clamp to valid range
        targetIndex = Math.min(targetIndex, Math.max(0, this.matrices.length - 1));

        const targetMatrix = this.matrices[targetIndex] || [[1, 0], [0, 1]];
        
        // Get the previous matrix for proper interpolation
        // If we're at index 0, previous is identity; otherwise it's the matrix before target
        let previousMatrix;
        if (targetIndex === 0) {
            previousMatrix = [[1, 0], [0, 1]];
        } else if (!this.isAutoPlay) {
            // For step-by-step, we interpolate from current matrix to target
            previousMatrix = this.matrices[this.currentMatrixIndex] || [[1, 0], [0, 1]];
        } else {
            // For auto-play, interpolate from previous matrix in sequence
            previousMatrix = this.matrices[targetIndex - 1] || [[1, 0], [0, 1]];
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
        this.currentMatrixIndex = 0;
        this.startTime = 0;
    }
}