// Main entry point for core logic.
// Orchestrates simulation and renderer initialization.

import { Simulation } from './simulation.js';
import { Renderer } from './renderer.js';

// Creates and initializes the core system.
// Returns an object with simulation and renderer instances.
function init() {
    const canvas = document.getElementById('cartesian-canvas');
    const renderer = new Renderer(canvas);
    const simulation = new Simulation(renderer);

    return { renderer, simulation };
}

export { init };