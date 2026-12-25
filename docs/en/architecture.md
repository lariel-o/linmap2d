## ⚠️ Outdated Documentation

This documentation is outdated and doesn't reflect the actual status of the project.

# Architecture

## Main Flow
Dependency and control hierarchy: `UI -> (SIMULATION, RENDERER)`.

Under `UI` coordination, data flows as `UI -> SIMULATION -> snapshot -> RENDERER`:

* **UI:** Entry point for matrices, the optional vector, the numeric keypad, and animation controls. It is the only layer that manipulates page UI elements and events, reads the current simulation state to update controls, and passes each frame snapshot to `RENDERER` for drawing.
* **SIMULATION:** Computes matrix queue logic, timing, and current animation state, producing each frame snapshot without depending on screen or Canvas details.
* **RENDERER:** Receives the frame snapshot and plots the Cartesian plane, vectors, points, and grids on the drawing surface, with no knowledge of simulation rules or UI.

As a decoupled hierarchy, lower layers do not know about higher layers: `SIMULATION` and `RENDERER` are sibling layers at the same level, unaware of `UI` and independent of each other.

## Core Layers
The lowest-level layers support the rest of the system without touching the DOM or UI:

* **EXPRESSION:** Validates and evaluates expressions from `UI` into numeric values (converting irrational constants such as `PI` and Euler's number `e` into finite floating-point approximations).
* **MATH:** Holds the application's linear algebra and numerical math — vectors, $2\times2$ matrices, multiplication, transformations, interpolation, and easing curves.
