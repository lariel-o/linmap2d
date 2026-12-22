// Main entry point for core logic.
// Orchestrates simulation initialization.

import { Simulation } from './simulation.js';

// Creates and initializes the core system.
// Returns an object with the simulation instance.
function init() {
    const simulation = new Simulation();

    return { simulation };
}

export { init };
