// Main entry point for core logic.
// Orchestrates simulation and renderer initialization.

import { Simulation } from './simulation.js';
import { Renderer } from './renderer.js';

// Creates and initializes the core system.
// Returns an object with the simulation and renderer instances.
function init() {
    const simulation = new Simulation();
    const canvasContainer = document.getElementById('canvas-container');
    const renderer = new Renderer(canvasContainer);

    return { simulation, renderer };
}

export { init };
