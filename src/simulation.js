// Simulation handles matrix queue, timing, and animation state.

// Simulation manages the state of matrix transformations and animations.
// It produces snapshots for the renderer without knowing about DOM or Canvas.
export class Simulation {
    constructor(renderer) {
        this.renderer = renderer;
        this.matrices = [];
        this.vector = null;
        this.durationSec = 2;
        this.isPlaying = false;
        this.isAutoPlay = false;
        this.startTime = 0;
        this.currentMatrixIndex = 0;
        this.animationType = 'moving-grid';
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

        // Render current state
        this.renderer.render(this.vector, targetMatrix, t, this.animationType);

        requestAnimationFrame(this.tick.bind(this));
    }

    // Resets simulation to initial state.
    reset() {
        this.isPlaying = false;
        this.currentMatrixIndex = 0;
        this.startTime = 0;
    }
}