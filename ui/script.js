// UI script handles matrix inputs, controls, and event handling.
// Coordinates with Simulation and Renderer.

import { init } from '../src/main.js';
import { parseNumeric } from '../src/expression.js';

// Numeric key handlers for keypad input.
const numericKeypad = () => {
    const keypadContainer = document.getElementById('keypad');

    const keys = [
        ['7', '8', '9', 'C'],
        ['4', '5', '6', '←'],
        ['1', '2', '3', '.'],
        ['±', '0', '', 'Enter']
    ];

    const addButton = (label) => {
        const btn = document.createElement('button');
        btn.textContent = label;
        btn.type = 'button';

        if (label === 'Enter' || label === 'C' || label === '±') {
            btn.classList.add('special');
        }

        btn.addEventListener('click', () => {
            handleKeyPress(label);
        });

        return btn;
    };

    keys.forEach(row => {
        row.forEach(label => {
            if (label) {
                keypadContainer.appendChild(addButton(label));
            }
        });
    });

    // Hide keypad by default
    document.querySelector('.keypad-section').style.display = 'none';
};

// Current input field being edited.
let currentInput = null;
let simulationInstance = null;

// Set the active input field.
function setCurrentInput(input) {
    if (currentInput) {
        currentInput.classList.remove('active');
    }
    currentInput = input;
    if (input) {
        input.classList.add('active');
        showKeypad();
    }
}

// Show the floating keypad.
function showKeypad() {
    const keypadSection = document.querySelector('.keypad-section');
    keypadSection.classList.add('visible');
}

// Hide the floating keypad.
function hideKeypad() {
    const keypadSection = document.querySelector('.keypad-section');
    keypadSection.classList.remove('visible');
}

// Handle numeric keypad press.
function handleKeyPress(label) {
    if (!currentInput) return;

    const value = currentInput.value;

    if (label === 'Enter') {
        // Move to next cell or submit
        const next = currentInput.nextElementSibling;
        if (next && next.classList.contains('matrix-cell')) {
            setCurrentInput(next);
        } else {
            // Try to submit form
            currentInput.blur();
            hideKeypad();
        }
    } else if (label === 'C') {
        currentInput.value = '';
    } else if (label === '←') {
        const pos = currentInput.selectionStart || currentInput.value.length;
        currentInput.value = currentInput.value.substring(0, pos - 1) + currentInput.value.substring(pos);
    } else if (label === '±') {
        if (!value.startsWith('-')) {
            currentInput.value = '-' + value;
        } else {
            currentInput.value = value.substring(1);
        }
    } else {
        currentInput.value = value + label;
    }

    // Validate numeric input with expression support
    const parsed = parseNumeric(currentInput.value);
    if (parsed === '' && value !== '' && !/^-?$/.test(value)) {
        // Highlight invalid input
        currentInput.style.borderColor = '#e74c3c';
        setTimeout(() => {
            currentInput.style.borderColor = '';
        }, 1000);
    }
}

// Create a single matrix input row.
function createMatrixRow(index) {
    const row = document.createElement('div');
    row.className = 'matrix-row';
    row.innerHTML = `
        <span class="matrix-label">M${index + 1} = </span>
        <input type="text" class="matrix-cell" placeholder="a" data-row="${index}" data-col="0">
        <span>&times;</span>
        <input type="text" class="matrix-cell" placeholder="b" data-row="${index}" data-col="1">
        <br>
        <input type="text" class="matrix-cell" placeholder="c" data-row="${index}" data-col="2">
        <span>&times;</span>
        <input type="text" class="matrix-cell" placeholder="d" data-row="${index}" data-col="3">
    `;

    // Handle cell focus
    row.querySelectorAll('.matrix-cell').forEach(cell => {
        cell.addEventListener('focus', () => setCurrentInput(cell));
        cell.addEventListener('click', () => setCurrentInput(cell));
        cell.addEventListener('blur', () => {
            hideKeypad();
            updateMatricesFromUI();
        });
    });

    return row;
}

// Collect all matrices from UI inputs.
function collectMatrices() {
    const rows = document.querySelectorAll('.matrix-row');
    const matrices = [];

    rows.forEach(row => {
        const cells = row.querySelectorAll('.matrix-cell');
        if (cells.length === 4) {
            const a = parseNumeric(cells[0].value) || '1';
            const b = parseNumeric(cells[1].value) || '0';
            const c = parseNumeric(cells[2].value) || '0';
            const d = parseNumeric(cells[3].value) || '1';

            matrices.push([
                [parseFloat(a) || 1, parseFloat(b) || 0],
                [parseFloat(c) || 0, parseFloat(d) || 1]
            ]);
        }
    });

    return matrices;
}

// Update simulation matrices from UI.
function updateMatricesFromUI() {
    if (simulationInstance) {
        simulationInstance.matrices = collectMatrices();
    }
}

// Setup control button event handlers.
function setupControls(simulation) {
    document.getElementById('reset-btn').addEventListener('click', () => {
        updateMatricesFromUI();
        simulation.reset();
        simulation.currentMatrixIndex = 0;
        simulation.isPlaying = false;
        document.getElementById('play-step-btn').textContent = 'Play';
        document.getElementById('auto-play-btn').textContent = 'Auto-play';
    });

    document.getElementById('auto-play-btn').addEventListener('click', (e) => {
        const btn = e.target;
        if (btn.textContent === 'Auto-play') {
            btn.textContent = 'Pause';
            simulation.isAutoPlay = true;
            simulation.start();
        } else {
            btn.textContent = 'Auto-play';
            simulation.isAutoPlay = false;
            simulation.stop();
        }
    });

    document.getElementById('skip-btn').addEventListener('click', () => {
        simulation.next();
    });

    document.getElementById('play-step-btn').addEventListener('click', () => {
        if (simulation.isPlaying) {
            simulation.stop();
            document.getElementById('play-step-btn').textContent = 'Play';
        } else {
            simulation.resume();
            document.getElementById('play-step-btn').textContent = 'Pause';
        }
    });

    // Duration input
    document.getElementById('duration-input').addEventListener('change', (e) => {
        simulation.durationSec = parseFloat(e.target.value) || 2;
    });

    // Animation type
    document.querySelectorAll('input[name="anim-type"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            simulation.animationType = e.target.value;
        });
    });

    // Vector input
    document.getElementById('vector-x').addEventListener('change', (e) => {
        const x = parseNumeric(e.target.value);
        const y = parseNumeric(document.getElementById('vector-y').value);
        simulation.setVector(x || '', y || '');
    });

    document.getElementById('vector-y').addEventListener('change', (e) => {
        const x = parseNumeric(document.getElementById('vector-x').value);
        const y = parseNumeric(e.target.value);
        simulation.setVector(x || '', y || '');
    });
}

// Initialize the UI state.
function initUI() {
    const matrixContainer = document.getElementById('matrix-container');
    const addBtn = document.getElementById('add-matrix-btn');

    // Add initial matrix
    matrixContainer.appendChild(createMatrixRow(0));

    // Add matrix button handler
    addBtn.addEventListener('click', () => {
        const index = document.querySelectorAll('.matrix-row').length;
        matrixContainer.appendChild(createMatrixRow(index));
    });

    // Initialize simulation and renderer
    const system = init();
    simulationInstance = system.simulation;

    // Setup control handlers
    setupControls(system.simulation);

    // Set initial matrices in simulation
    system.simulation.matrices = collectMatrices();

    // Set up blur handlers to collect matrices when user leaves input
    document.querySelectorAll('.matrix-cell, #vector-x, #vector-y').forEach(el => {
        el.addEventListener('blur', () => {
            updateMatricesFromUI();
        });
    });
}

// Initialize on DOM ready.
document.addEventListener('DOMContentLoaded', () => {
    numericKeypad();
    initUI();
});