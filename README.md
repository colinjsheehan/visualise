# Visualisations

3D visualisations for A Level Computer Science (Cambridge 9618). Plain ES modules, no build step.

- `index.html` is the front page, with a card for each one.
- `sort/algorithms.js` turns each algorithm into a list of frames. It has no graphics and is fully tested.
- `sort/view.js` draws whatever a frame says. `sort/app.js` joins the two to the page.
- `shared/` holds what every visualisation uses: stage, camera, glow, logo and styles.

Link straight to one with `/sort/#linear`, `#binary`, `#bubble`, `#insertion` or `#race`.

To test: `npm test` (needs Python 3, because it runs the Python shown on the page).
To try it: `python3 -m http.server` in this folder, then open http://localhost:8000.
