# Visualisations

3D visualisations for A Level Computer Science (Cambridge 9618). Plain ES modules, no build step.

- `index.html` is the front page, with a card for each one.
- `sort/algorithms.js` turns each algorithm into a list of frames. It has no graphics and is fully tested.
- `sort/view.js` draws whatever a frame says. `sort/app.js` joins the two to the page.
- `path/search.js` does the same for Dijkstra's algorithm and A*. `path/maps.js` holds the maps.
- `calls/calls.js` does the same for six recursive programs.
- `structures/structures.js` does the same for a stack, two queues, a linked list and a binary tree. `structures/layout.js` says where everything goes.
- `scheduling/scheduling.js` does the same for four scheduling routines and the process states. `scheduling/layout.js` says where everything goes.
- `rpn/`, `pipeline/`, `packets/`, `paging/`, `logic/`, `network/` and `media/` all work the same way: a file of the same name makes the frames, `layout.js` says where everything goes and `app.js` joins them to the page.
- `map/` is a 3D map of the whole syllabus. `map/syllabus.js` lists the sections, the topics and what leads to what. `map/links.js` holds the resources, and what is in lessons now: add a line to add a link. `map/questions.js` holds past paper references, never the questions. `map/exam.js` counts the questions and their marks. `map/papers.js` links each question to its paper in the school's Drive. `map/flat.js` is the same map without 3D. `map/models.js` builds a small model for each topic from the parts in `map/kit.js`. `map/#19` opens a section and `map/#binary-search` a topic. A link from the map carries `?topic=`, and `shared/back.js` turns it into a link back to that topic.
- `shared/lesson.js` runs those seven pages. To make another, write the frames and the layout and hand them to `createLesson`.
- `shared/things.js` draws any list of boxes, gates, wires, links and labels. `shared/pieces.js` has the colours and the most used pieces.
- `shared/` holds what every visualisation uses: stage, camera, glow, logo, the Step and Run buttons, and styles.

Link straight to one with `/sort/#linear`, `#binary`, `#bubble`, `#insertion` or `#race`, and
`/path/#dijkstra`, `#astar` or `#compare`, and `/calls/#countdown`, `#factorial`, `#binary`, `#fibonacci`, `#hanoi` or `#endless`, and `/structures/#stack`, `#linear`,
`#circular`, `#list` or `#tree`, and `/scheduling/#fcfs`, `#sjf`, `#srt`, `#rr`, `#states` or `#compare`, and `/rpn/#evaluate`, `#rpn` or `#infix`,
`/pipeline/#without`, `#with`, `#stall` or `#interrupt`, `/packets/#circuit`, `#packet`, `#lost` or `#fail`,
`/paging/#pages`, `#segments` or `#thrashing`, `/logic/#half`, `#full`, `#chain`, `#nor`, `#nand` or `#jk`,
`/network/#learn`, `#use` or `#deep`, and `/media/#image` or `#sound`.

To test: `npm test` (needs Python 3, because it runs the Python shown on the page).
To try it: `python3 -m http.server` in this folder, then open http://localhost:8000.
