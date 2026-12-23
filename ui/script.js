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
    // Keypad visibility is controlled via the .visible CSS class only

};

// Current input field being edited.
let currentInput = null;
let simulationInstance = null;
let rendererInstance = null;

// Set the active input field.
function setCurrentInput(input) {
    if (currentInput) {
        currentInput.classList.remove('active');
    }
    currentInput = input;
    if (input) {
        input.classList.add('active');
        input.focus();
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
            const rowEl = currentInput.closest('.matrix-wrapper');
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
    bracketLeft.setAttribute('aria-hidden', 'true');
    
    const grid = document.createElement('div');
    grid.className = 'matrix-grid';
    
    const bracketRight = document.createElement('div');
    bracketRight.className = 'matrix-bracket matrix-bracket-right';
    bracketRight.setAttribute('aria-hidden', 'true');
    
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
                renderSnapshot();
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
                    // Let the browser handle Tab natively; DOM order matches visual order (a → c → b → d → x → y)
                }
            });
            
            grid.appendChild(cell);
        }
    }

    return container;
}

// Collect all matrices from UI inputs.
function collectMatrices() {
    const rows = document.querySelectorAll('.matrix-wrapper');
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
                // parseNumeric returns '' for empty/invalid cells; a legitimate
                // cell value of 0 must be preserved (it is falsy, so || would
                // wrongly replace it with the identity-matrix default).
                const aRaw = parseNumeric(cells[0].textContent);
                const bRaw = parseNumeric(cells[2].textContent);
                const cRaw = parseNumeric(cells[1].textContent);
                const dRaw = parseNumeric(cells[3].textContent);

                const a = aRaw === '' ? 1 : parseFloat(aRaw);
                const b = bRaw === '' ? 0 : parseFloat(bRaw);
                const c = cRaw === '' ? 0 : parseFloat(cRaw);
                const d = dRaw === '' ? 1 : parseFloat(dRaw);

                // Matrix is [[a, c], [b, d]] where:
                // column 0 (i') = [a, b] and column 1 (j') = [c, d]
                matrices.push([
                    [a, c],
                    [b, d]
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

// Render the current simulation snapshot.
function renderSnapshot() {
    if (!simulationInstance || !rendererInstance) return;

    // Reset the step button to 'Step' when a step animation has completed
    // automatically but the button text was left as 'Pause'.
    if (!simulationInstance.isPlaying
        && document.getElementById('play-step-btn').textContent === 'Pause') {
        document.getElementById('play-step-btn').textContent = 'Step';
    }

    // Use existing snapshot or create a default one for initial render
    const snapshot = simulationInstance.snapshot || {
        vector: simulationInstance.vector,
        targetMatrix: simulationInstance.matrices[simulationInstance.currentMatrixIndex] || [[1, 0], [0, 1]],
        t: 0,
        animationType: simulationInstance.animationType,
        previousMatrix: simulationInstance.currentMatrixIndex === 0
            ? [[1, 0], [0, 1]]
            : (simulationInstance.matrices[simulationInstance.currentMatrixIndex - 1] || [[1, 0], [0, 1]])
    };

    rendererInstance.render(snapshot);
}

// Animation frame ID for render loop
let renderLoopId = null;

// Animation progress tracking
let totalSteps = 1;
let currentStep = 0;
let currentT = 0;

// Starts the continuous render loop (independent of simulation playback)
function startRenderLoop() {
    function loop() {
        renderSnapshot();
        updateProgressBar();
        renderLoopId = requestAnimationFrame(loop);
    }
    loop();
}

// Stops the render loop
function stopRenderLoop() {
    if (renderLoopId) {
        cancelAnimationFrame(renderLoopId);
        renderLoopId = null;
    }
}

// Update the animation progress bar UI.
function updateProgressBar() {
    const stepDisplay = document.getElementById('progress-step');
    const tDisplay = document.getElementById('progress-t');
    const progressBar = document.getElementById('progress-bar');
    const progressFill = document.getElementById('progress-fill');

    if (simulationInstance.isPlaying || simulationInstance.isAutoPlay) {
        // During playback, compute progress based on elapsed time
        const elapsed = (performance.now() - simulationInstance.startTime) / 1000;
        const duration = simulationInstance.durationSec || 2;
        const progress = Math.min((elapsed / duration) % 1, 1);
        currentT = progress;
        const percent = Math.round(progress * 100);
        progressFill.style.width = `${percent}%`;
        tDisplay.textContent = `t = ${progress.toFixed(2)}`;
        // Step display depends on whether we're stepping or auto-playing
        if (simulationInstance.isAutoPlay) {
            stepDisplay.textContent = `Auto-play`;
        } else {
            stepDisplay.textContent = `Step ${simulationInstance.currentMatrixIndex + 1} of ${simulationInstance.matrices.length}`;
        }
    } else {
        // When not playing, show resting state
        const total = Math.max(simulationInstance.matrices.length, 1);
        stepDisplay.textContent = `Step ${simulationInstance.currentMatrixIndex + 1} of ${total}`;
        tDisplay.textContent = `t = ${currentT.toFixed(2)}`;
        progressFill.style.width = `${Math.round(currentT * 100)}%`;
    }
}

function setupControls(simulation) {
    const durationSlider = document.getElementById('duration-slider');
    const durationBadge = document.getElementById('duration-badge');

    document.getElementById('reset-btn').addEventListener('click', () => {
        updateMatricesFromUI();
        const x = parseNumeric(document.getElementById('vector-x').textContent);
        const y = parseNumeric(document.getElementById('vector-y').textContent);
        simulation.setVector(x || '', y || '');
        simulation.reset();
        simulation.currentMatrixIndex = 0;
        simulation.isPlaying = false;
        document.getElementById('play-step-btn').textContent = 'Step';
        document.getElementById('auto-play-btn').textContent = 'Auto-play';
        durationSlider.value = simulation.durationSec || 2;
        durationBadge.textContent = (simulation.durationSec || 2).toFixed(1);
        renderSnapshot();
        updateProgressBar();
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
        renderSnapshot();
        updateProgressBar();
    });

    document.getElementById('skip-btn').addEventListener('click', () => {
        simulation.next();
        renderSnapshot();
        updateProgressBar();
    });

    document.getElementById('play-step-btn').addEventListener('click', () => {
        if (simulation.isPlaying) {
            simulation.stop();
            document.getElementById('play-step-btn').textContent = 'Step';
        } else {
            simulation.step();
            document.getElementById('play-step-btn').textContent = 'Pause';
        }
        renderSnapshot();
        updateProgressBar();
    });

    // Duration input: sync slider and badge
    durationSlider.addEventListener('input', (e) => {
        const value = parseFloat(e.target.value) || 2;
        simulation.durationSec = value;
        durationBadge.textContent = value.toFixed(1);
        renderSnapshot();
    });

    // Initialize badge from simulation duration
    durationBadge.textContent = (simulation.durationSec || 2).toFixed(1);
    durationSlider.value = simulation.durationSec || 2;

    // Animation type segmented control (replaces radio buttons)
    document.querySelectorAll('.viz-mode-tab').forEach(tab => {
        tab.addEventListener('click', (e) => {
            simulation.stop();
            simulation.reset();
            document.getElementById('play-step-btn').textContent = 'Step';
            simulation.animationType = e.target.dataset.type;
            renderSnapshot();
            updateProgressBar();
        });
    });

    // Vector input - handle focus for vector cells
    document.getElementById('vector-x').addEventListener('focus', () => {
        setCurrentInput(document.getElementById('vector-x'));
    });

    document.getElementById('vector-y').addEventListener('focus', () => {
        setCurrentInput(document.getElementById('vector-y'));
    });

    // Handle vector cell input for real-time updates
    function updateVectorAndRender() {
        const x = parseNumeric(document.getElementById('vector-x').textContent);
        const y = parseNumeric(document.getElementById('vector-y').textContent);
        updateMatricesFromUI();
        simulation.setVector(x || '', y || '');
        renderSnapshot();
    }

    document.getElementById('vector-x').addEventListener('input', updateVectorAndRender);
    document.getElementById('vector-x').addEventListener('blur', updateVectorAndRender);

    document.getElementById('vector-y').addEventListener('input', updateVectorAndRender);
    document.getElementById('vector-y').addEventListener('blur', updateVectorAndRender);
}

// Initialize header buttons
function setupHeaderButtons(simulation, renderer) {
    // #reset-all-btn: stops playback, resets Simulation, clears matrices, vector, view
    document.getElementById("reset-all-btn").addEventListener("click", () => {
        simulation.stop();
        simulation.reset();
        renderer.recenter(); // resets zoom to default [-10, 10]
        renderer.gridVisible = true; // ensure grid is visible in reset state
        // Clear matrices pipeline back to identity
        simulation.matrices = [];
        simulation.accumulatedMatrix = [[1, 0], [0, 1]];
        simulation.currentMatrixIndex = 0;
        simulation.snapshot = null;
        simulation.isPlaying = false;
        simulation.isAutoPlay = false;
        document.getElementById("play-step-btn").textContent = "Step";
        document.getElementById("auto-play-btn").textContent = "Auto-play";
        // Clear matrix UI back to single identity matrix
        const matrixContainer = document.getElementById('matrix-container');
        matrixContainer.innerHTML = '';
        matrixContainer.appendChild(createMatrixRow(0));
        // Clear vector input
        document.getElementById("vector-x").textContent = "";
        document.getElementById("vector-y").textContent = "";
        // Reset simulation vector
        simulation.setVector('', '');
        // Reset viz mode to default
        simulation.animationType = 'moving-grid';
        document.querySelectorAll('.viz-mode-tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.type === 'moving-grid');
        });
        // Re-render identity state
        renderer.render({
            vector: null,
            targetMatrix: [[1, 0], [0, 1]],
            t: 0,
            animationType: "moving-grid",
            previousMatrix: [[1, 0], [0, 1]]
        });
        updateRangeBadge(renderer);
        updateProgressBar();
    });

    // #theme-toggle-btn: toggles dark mode
    const themeToggleBtn = document.getElementById("theme-toggle-btn");
    const htmlElem = document.documentElement;
    const theme = localStorage.getItem("theme") || "light";
    htmlElem.setAttribute("data-theme", theme);
    let isDark = theme === "dark";
    updateThemeIcons(isDark);

    themeToggleBtn.addEventListener("click", () => {
        isDark = !isDark;
        htmlElem.setAttribute("data-theme", isDark ? "dark" : "light");
        // Persist preference
        localStorage.setItem("theme", isDark ? "dark" : "light");
        // Update SVG icons
        updateThemeIcons(isDark);
        // Refresh renderer colors from new CSS variables
        renderer.refreshColors();
    });
}

/**
 * Updates the theme toggle button icons based on current theme.
 * @param {boolean} isDark - True if dark mode is active
 */
function updateThemeIcons(isDark) {
    const themeToggleBtn = document.getElementById("theme-toggle-btn");
    const sunIcon = themeToggleBtn.querySelector('.theme-icon-sun');
    const moonIcon = themeToggleBtn.querySelector('.theme-icon-moon');
    if (sunIcon && moonIcon) {
        sunIcon.style.display = isDark ? 'block' : 'none';
        moonIcon.style.display = isDark ? 'none' : 'block';
    }
}

/**
 * Updates the range badge in the Cartesian Plane card header.
 * @param {Renderer} renderer - The renderer instance
 */
function updateRangeBadge(renderer) {
    const badge = document.getElementById('range-badge');
    if (badge && renderer) {
        const [min, max] = renderer.getVisibleRange();
        badge.textContent = `[${min}, ${max}] visible`;
    }
}

/**
 * Sets up canvas view controls (zoom, recenter, grid toggle).
 * @param {Renderer} renderer - The renderer instance
 */
function setupCanvasControls(renderer) {
    document.getElementById('zoom-in').addEventListener('click', () => {
        renderer.zoomIn();
        updateRangeBadge(renderer);
        renderSnapshot();
    });

    document.getElementById('zoom-out').addEventListener('click', () => {
        renderer.zoomOut();
        updateRangeBadge(renderer);
        renderSnapshot();
    });

    document.getElementById('recenter').addEventListener('click', () => {
        renderer.recenter();
        updateRangeBadge(renderer);
        renderSnapshot();
    });

    document.getElementById('toggle-grid').addEventListener('click', () => {
        renderer.toggleGrid();
        renderSnapshot();
    });

    // Initial badge update
    updateRangeBadge(renderer);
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
        renderSnapshot();
    });
    
    // Initialize simulation and renderer
    const system = init();
    simulationInstance = system.simulation;
    rendererInstance = system.renderer;
    
    // Setup control handlers
    setupControls(system.simulation);
    setupHeaderButtons(system.simulation, system.renderer);
    setupCanvasControls(system.renderer);
    
    // Set initial matrices in simulation
    system.simulation.matrices = collectMatrices();
    
    // Initialize viz mode segmented control to match simulation animationType
    const vizTabs = document.querySelectorAll('.viz-mode-tab');
    const initialType = simulationInstance.animationType || 'moving-grid';
    vizTabs.forEach(tab => {
        tab.classList.toggle('active', tab.dataset.type === initialType);
    });
    
    // Initial render (shows axes, basis vectors, grid)
    renderSnapshot();
    
    // Start render loop
    startRenderLoop();
}

// Initialize on DOM ready.
document.addEventListener('DOMContentLoaded', () => {
    numericKeypad();
    initUI();
});