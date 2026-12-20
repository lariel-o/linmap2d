# AGENTS.md

Rules for AI coding agents working on `linmap2d` (vanilla HTML, CSS, and JS geometric animation of 2D linear transformations).

Before implementing any feature or edit, read `docs/en/*.md` (including `docs/en/decisions.md` and `docs/en/architecture.md`) and treat them as the source of truth rather than assuming unspecified behavior. Do not read, search, or consult `docs/pt/` (Portuguese documentation is strictly excluded to avoid duplicate context).

## Scope and Workflow
- Work incrementally: implement only the specific module, function, or change requested so each piece can be reviewed manually.
- Do not generate the entire system at once, refactor unrelated code, or add unrequested features, abstractions, or files.
- Do not add frameworks, bundlers, external chart libraries, or new dependencies unless explicitly requested.
- Do not run `git commit` or edit documentation files unless asked.
- If a requirement is ambiguous, ask before writing code instead of guessing.
- There is no build step, `package.json`, or test runner yet; never assume `npm` commands exist. State what you actually verified (e.g., pure-module checks) and list brief manual browser checks for UI or Canvas changes.
- Do not start a dev server on your own. The user manages the server with `npx live-server` at `http://localhost:8080`; if a check needs a running server and port `8080` is not reachable, report it instead of spawning a background process.

## Code Conventions
- Use vanilla ES Modules (`<script type="module">`).
- Never use `eval()` or `new Function()` when parsing or evaluating expressions.
- Write all identifiers (function, class, method, and variable names), comments, and error messages in English.

## Comments (Go-Style)
- Place a concise doc comment immediately above every function, method, class, and logical group of class attributes/properties (no blank line between comment and declaration).
- For functions, methods, and classes, start with the exact symbol name and describe what it does in one concise sentence ending with a period.
- For logical groups of class attributes/properties, write one short comment above the group explaining its shared role instead of commenting each field individually (comment an individual field only if its meaning or unit is non-obvious).
- Avoid bloated JSDoc blocks (`@param`, `@returns`) unless an input/output contract is ambiguous.
- Do not write redundant inline comments that restate the code (e.g., `// increment index`, `// return result`, `// loop through matrices`).
- Inline comments are allowed only to explain a non-obvious *why* (mathematical invariant, edge case, multiplication order, coordinate inversion).
- Do not leave commented-out dead code or speculative `TODO` comments.

Example:

```js
// SimulationState tracks the matrix queue and playback progress for a run.
class SimulationState {
    // Run configuration supplied before playback starts.
    matrices = [];
    vector = null;
    durationSec = 1;

    // Active step timing state.
    currentIndex = 0;
    elapsed = 0;
}

// composeMatrix returns the matrix product a * b so b is applied before a.
function composeMatrix(a, b) {
    ...
}
```

## Commit Suggestions
- With every proposed code change, suggest a commit message written in English (do not execute `git commit`).
- Use a concise imperative title, and include a body when needed to add context or list multiple changes.
- Keep commit titles within 50 characters, wrap body lines at 72 characters, and omit Conventional Commit prefixes (e.g., `feat:`, `fix:`).
- Follow this exact format (omitting the body only for trivial single-line edits):

```text
Title

Description expanding on the title
- Change 1
- Change 2
- Change 3
```
