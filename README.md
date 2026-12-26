# Visualisations

3D visualisations for A Level Computer Science (Cambridge 9618). Plain ES modules, no build step.

- `index.html` is the front page, with a card for each one.
- `sort/algorithms.js` turns each algorithm into a list of frames. It has no graphics and is fully tested.
- `sort/view.js` draws whatever a frame says. `sort/app.js` joins the two to the page.
- `path/search.js` does the same for Dijkstra's algorithm and A*. `path/maps.js` holds the maps.
- `calls/calls.js` does the same for six recursive programs.
- `structures/structures.js` does the same for a stack, two queues, a linked list and a binary tree. `structures/layout.js` says where everything goes.
- `scheduling/scheduling.js` does the same for four scheduling routines and the process states. `scheduling/layout.js` says where everything goes.
- `shared/things.js` draws any list of boxes, arrows, links and labels. The data types and scheduling both use it.
- `shared/` holds what every visualisation uses: stage, camera, glow, logo, the Step and Run buttons, and styles.

Link straight to one with `/sort/#linear`, `#binary`, `#bubble`, `#insertion` or `#race`, and
`/path/#dijkstra`, `#astar` or `#compare`, and `/calls/#countdown`, `#factorial`, `#binary`, `#fibonacci`, `#hanoi` or `#endless`, and `/structures/#stack`, `#linear`,
`#circular`, `#list` or `#tree`, and `/scheduling/#fcfs`, `#sjf`, `#srt`, `#rr`, `#states` or `#compare`.

To test: `npm test` (needs Python 3, because it runs the Python shown on the page).
To try it: `python3 -m http.server` in this folder, then open http://localhost:8000.
