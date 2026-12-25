## ⚠️ Outdated Documentation

This documentation is outdated and doesn't reflect the actual status of the project.

# Basic Decisions

## Idea and Concepts
### Basic
Given a set of `n` transformation matrices, the program displays a corresponding animation for each of the `n` matrices.

---
### Design
The design consists of: an input area for `n` 2x2 matrices (new matrices are created as previous ones are completed); an optional input field for a vector `v`'s coordinates; a Cartesian plane with a fixed on-screen size, normalized so multiple points fit inside it (avoiding page breaks); unit basis vectors `i` and `j` inside the plane representing one unit on the x and y axes respectively; a selector control to switch animation type; and a button to initialize the simulation.

During animation, controls tied directly to the Cartesian plane must provide:
- **Reset button:** resets the simulation to its initial state.
- **Time selector:** duration in seconds for each animation (the time it takes to apply one matrix and move to the next).
- **Auto-play button:** runs the animation sequence automatically.
- **Manual simulation controls:** a "skip animation" button to skip the current animation, and a "play/step" button to run the current animation.

Input constraints are part of the design: matrix cells only accept simple numeric expressions and basic math functions. A simple custom numeric keypad will be implemented to enter values into both the matrices and the optional vector.

The Cartesian plane has both width and height set to `80vw`. Vertical scrolling is acceptable if the height overflows the viewport (which is likely); horizontal scrolling on the plane must be avoided.

---
### What Changes During Animations

#### Matrix Application Order
Transformation matrices are applied in reverse insertion order (first entered, last applied). The UI will make the order explicit by presenting the input as a matrix composition.

#### Common to All Animations
In every animation, the standard basis vectors `i` and `j` are animated, as well as the input vector `v` if provided.

#### Animation Formats
There are 4 animation formats:

##### 1. Fixed Grid and Moving Grid
A second grid is created in the background of the Cartesian plane, and this grid moves during the animation.

##### 2. Fixed Grid and Moving Points
A set of points is placed at the grid intersections (vertices), and those points move during the animation.

##### 3. Fixed Points and Moving Grid
A grid and fixed points are created in the background, and the grid itself moves during the animation.

##### 4. Displacement Field × Fixed Grid
Arrows starting at each sampled fixed grid intersection `(x, y)` and pointing to its transformed position `M * (x, y)` over the fixed reference grid. The fixed grid remains stationary while arrows radiate from each sampled vertex. Basis vectors `i`, `j` and the optional user vector `v` are drawn on top for reference.
