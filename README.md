# AutoBase 3D (ChassisLab)

Interactive 3D structural breakdown of a base-model car, built with React, Tailwind (CDN) and Three.js r128. No build step.

## Run
Open `index.html` in a browser (internet needed for the CDN libraries and fonts). Or serve the folder:

    python3 -m http.server 8000     # then open http://localhost:8000

## Files
- `index.html`    page shell and script order
- `css/styles.css`  CAD dark theme (#0F172A, #38BDF8 cyan, #F59E0B amber)
- `js/model.js`   archetype data, build steps, parametric geometry generator, analysis maths
- `js/export.js`  JSON, CSV, SVG, DXF writers, ZIP writer, spec-sheet parser
- `js/scene.js`   Three.js viewport: orbit/pan/zoom, picking, layers, explode, x-ray, load-path pulse
- `js/app.js`     React UI: sidebars, analysis panel, build mode, export dialog, car lookup
- `js/main.js`    mounts the app

## Features
- Five archetypes (sedan, hatchback, SUV, coupe, pickup), dimension sliders, spec-sheet paste/upload, reference image overlay
- Base-trim normalisation (hides aftermarket/option parts)
- Layer toggles, exploded view, x-ray fade, wireframe, grid, rulers, click-to-inspect hardpoints
- Live analysis: wheelbase/length, overhangs, CG estimate, stability factor, package proportions, crumple space
- Five-step rebuild guide
- Export JSON / CSV / SVG / DXF (mm, ISO 8855 axes, origin at front axle on the ground)

## Notes
- Structure is generated from an archetype scaled to the dimensions. It is a teaching model, not a real car's CAD or a crash simulation.
- "Look up any car" uses the Claude artifact runtime (`window.claude.use('sample')` with web search). Outside Claude it shows a notice; everything else works. To use it standalone, replace the body of `lookup()` in `js/app.js` with a call to your own spec API and return the same JSON shape.
