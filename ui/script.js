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

    const value = currentInput.textContent;

    if (label === 'Enter') {
        // Move to next cell or submit
        if (currentInput.classList.contains('matrix-cell')) {
            const rowEl = currentInput.closest('.matrix-row');
            const grid = rowEl.querySelector('.matrix-grid');
            const cells = Array.from(grid.querySelectorAll('.matrix-cell'));
            const currentIndex = cells.indexOf(currentInput);
            
            if (currentIndex < cells.length - 1) {
                // Move to next cell
                setCurrentInput(cells[currentIndex + 1]);
            } else {
                // Done with matrix, try to move to next matrix or submit
                currentInput.blur();
            }
        } else {
            // Try to submit form
            currentInput.blur();
        }
        hideKeypad();
    } else if (label === 'C') {
        currentInput.textContent = '';
    } else if (label === '←') {
        const pos = currentInput.selectionStart || currentInput.textContent.length;
        currentInput.textContent = currentInput.textContent.substring(0, pos - 1) + currentInput.textContent.substring(pos);
    } else if (label === '±') {
        if (!value.startsWith('-')) {
            currentInput.textContent = '-' + value;
        } else {
            currentInput.textContent = value.substring(1);
        }
    } else {
        currentInput.textContent = value + label;
    }

    // Validate numeric input with expression support
    const parsed = parseNumeric(currentInput.textContent);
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
    const container = document.createElement('div');
    container.className = 'matrix-wrapper';
    
    const bracketLeft = document.createElement('div');
    bracketLeft.className = 'matrix-bracket matrix-bracket-left';
    bracketLeft.textContent = '[';
    
    const grid = document.createElement('div');
    grid.className = 'matrix-grid';
    
    const bracketRight = document.createElement('div');
    bracketRight.className = 'matrix-bracket matrix-bracket-right';
    bracketRight.textContent = ']';
    
    container.appendChild(bracketLeft);
    container.appendChild(grid);
    container.appendChild(bracketRight);
    
    // Create 2x2 matrix cells
    // Grid layout for column representation:
    //     col 0 (i')  col 1 (j')
    // row 0 [  a   ,   c   ]   <- first component of each column
    // row 1 [  b   ,   d   ]   <- second component of each column
    // Matrix convention: [[a, c], [b, d]] where col 0 = i' = [a, b], col 1 = j' = [c, d]
    for (let i = 0; i < 2; i++) {
        for (let j = 0; j < 2; j++) {
            const cell = document.createElement('div');
            cell.className = 'matrix-cell';
            cell.setAttribute('data-row', i);
            cell.setAttribute('data-col', j);
            cell.contentEditable = true;
            cell.spellcheck = false;
            cell.tabIndex = 0;
            
            // Set placeholder based on position
            // col 0 (j=0) = i' = [a, b], col 1 (j=1) = j' = [c, d]
            if (i === 0) {
                cell.setAttribute('placeholder', j === 0 ? 'a' : 'c');
            } else {
                cell.setAttribute('placeholder', j === 0 ? 'b' : 'd');
            }
            
            // Assign CSS class based on position for border radius
            const positionIndex = i * 2 + j;
            
            // Handle cell focus
            cell.addEventListener('focus', () => setCurrentInput(cell));
            cell.addEventListener('click', () => setCurrentInput(cell));
            cell.addEventListener('blur', () => {
                // Clear text to show placeholder
                if (cell.textContent.trim() === '') {
                    cell.textContent = '';
                }
                hideKeypad();
                updateMatricesFromUI();
            });
            
            // Handle keyboard events
            cell.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    // Commit current cell and move to next matrix or submit
                    if (i === 1 && j === 1) {
                        // Done with this matrix, move to next matrix or submit
                        const nextWrapper = container.parentElement.querySelectorAll('.matrix-wrapper')[container.parentElement.querySelectorAll('.matrix-wrapper').indexOf(container) + 1];
                        if (nextWrapper) {
                            const firstCell = nextWrapper.querySelector('.matrix-cell');
                            if (firstCell) setCurrentInput(firstCell);
                        } else {
                            updateMatricesFromUI();
                            hideKeypad();
                        }
                    } else {
                        // Move to next cell in row-major order
                        const nextJ = j + 1;
                        const nextI = nextJ > 1 ? i + 1 : i;
                        const finalJ = nextJ > 1 ? 0 : nextJ;
                        
                        if (nextI > 1) {
                            // Done with matrix, move to next or submit
                            const nextWrapper = container.parentElement.querySelectorAll('.matrix-wrapper')[container.parentElement.querySelectorAll('.matrix-wrapper').indexOf(container) + 1];
                            if (nextWrapper) {
                                const firstCell = nextWrapper.querySelector('.matrix-cell');
                                if (firstCell) setCurrentInput(firstCell);
                            } else {
                                updateMatricesFromUI();
                                hideKeypad();
                            }
                        } else {
                            const nextCell = grid.querySelector(`.matrix-cell[data-row="${nextI}"][data-col="${finalJ}"]`);
                            if (nextCell) setCurrentInput(nextCell);
                        }
                    }
                } else if (e.key === 'Tab') {
                    e.preventDefault();
                    let nextI = i, nextJ = j + 1;
                    if (nextJ > 1) {
                        nextJ = 0;
                        nextI = i + 1;
                    }
                    if (nextI > 1) {
                        // Done with matrix, move to next matrix or submit
                        const nextWrapper = container.parentElement.querySelectorAll('.matrix-wrapper')[container.parentElement.querySelectorAll('.matrix-wrapper').indexOf(container) + 1];
                        if (nextWrapper) {
                            const firstCell = nextWrapper.querySelector('.matrix-cell');
                            if (firstCell) setCurrentInput(firstCell);
                        } else {
                            updateMatricesFromUI();
                            hideKeypad();
                        }
                    } else {
                        const nextCell = grid.querySelector(`.matrix-cell[data-row="${nextI}"][data-col="${nextJ}"]`);
                        if (nextCell) setCurrentInput(nextCell);
                    }
                }
            });
            
            grid.appendChild(cell);
        }
    }

    return container;
}

// Collect all matrices from UI inputs.
function collectMatrices() {
    const rows = document.querySelectorAll('.matrix-row');
    const matrices = [];

    rows.forEach(row => {
        const grid = row.querySelector('.matrix-grid');
        if (grid) {
            // Cells are ordered row-by-row: [a, c, b, d]
            // Grid positions: (0,0)=a, (0,1)=c, (1,0)=b, (1,1)=d
            const cells = grid.querySelectorAll('.matrix-cell');
            if (cells.length === 4) {
                // a = cells[0] (row 0, col 0)
                // c = cells[1] (row 0, col 1)
                // b = cells[2] (row 1, col 0)
                // d = cells[3] (row 1, col 1)
                const a = parseNumeric(cells[0].textContent) || '1';
                const b = parseNumeric(cells[2].textContent) || '0';
                const c = parseNumeric(cells[1].textContent) || '0';
                const d = parseNumeric(cells[3].textContent) || '1';

                // Matrix is [[a, c], [b, d]] where:
                // column 0 (i') = [a, b] and column 1 (j') = [c, d]
                matrices.push([
                    [parseFloat(a) || 1, parseFloat(c) || 0],
                    [parseFloat(b) || 0, parseFloat(d) || 1]
                ]);
            }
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
        const x = parseNumeric(document.getElementById('vector-x').textContent);
        const y = parseNumeric(document.getElementById('vector-y').textContent);
        simulation.setVector(x || '', y || '');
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

    // Vector input - handle focus for vector cells
    document.getElementById('vector-x').addEventListener('focus', () => {
        setCurrentInput(document.getElementById('vector-x'));
    });

    document.getElementById('vector-y').addEventListener('focus', () => {
        setCurrentInput(document.getElementById('vector-y'));
    });

    // Handle vector cell blur to submit
    document.getElementById('vector-x').addEventListener('blur', () => {
        const x = parseNumeric(document.getElementById('vector-x').textContent);
        const y = parseNumeric(document.getElementById('vector-y').textContent);
        updateMatricesFromUI();
        simulation.setVector(x || '', y || '');
    });

    document.getElementById('vector-y').addEventListener('blur', () => {
        const x = parseNumeric(document.getElementById('vector-x').textContent);
        const y = parseNumeric(document.getElementById('vector-y').textContent);
        updateMatricesFromUI();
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
        // Only add new matrix if the last one is completely filled
        const wrappers = document.querySelectorAll('.matrix-wrapper');
        if (wrappers.length > 0) {
            const lastWrapper = wrappers[wrappers.length - 1];
            const cells = lastWrapper.querySelectorAll('.matrix-cell');
            const allFilled = Array.from(cells).every(cell => cell.textContent.trim() !== '');
            if (!allFilled) return;
        }
        const index = wrappers.length;
        matrixContainer.appendChild(createMatrixRow(index));
    });
    
    // Initialize simulation and renderer
    const system = init();
    simulationInstance = system.simulation;
    
    // Setup control handlers
    setupControls(system.simulation);
    
    // Set initial matrices in simulation
    system.simulation.matrices = collectMatrices();
}

// Initialize on DOM ready.
document.addEventListener('DOMContentLoaded', () => {
    numericKeypad();
    initUI();
});