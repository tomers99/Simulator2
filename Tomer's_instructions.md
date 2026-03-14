# Tomer's Instructions (Raw)

_The original, unedited text of Tomer's messages throughout the project.
See "condensed_Tomer_instructions.md" for Claude's summaries._

---

## Message #1 — 2026-03-13 (Project start)

I want to create an interactive simulator with the following characteristics:

The simulation world is a finite square grid (a lattice, i.e. graph, isomorphic to a finite part of Z^2) of edge size k (so the total number of nodes is k^2, ofc). (Edge size = number of nodes laying on the edge, not their pixel size to be described later on).

The app screen will be divided to two: on the right side, a menu bar with various gliders, buttons and options; on The left hand side, the square lattice (with everything that happens inside it), represented graphically. The lattice should be represented by small squares of size m*m pixels.

3. The simulator runs through time: it should run q ticks per second. Each lattice square x (the nodes in the lattice graph; From now on, whenever I say "square" without further specification, I mean THOSE squares, not the large square), is associated with a certain positive (or 0) real number, its *clor*, denoted clor(x) (clor, not color). At tick n+1, the new clor(x) = avg. clor of its neighbors at tick n.

4. Each clor is associated with a color: near 0 it should have "cold" colors (like blue, green), and as it grow it should attain "warm" colors (like yellow, orange, red). I guess you know this standard cold-warm display scale better than me - I'll let you handle its details.

5. I should have a *warm brush* and *cold brush* (think of photoshop/paint brushes), whose "energy" (how much warmth/ cold they per second of click) I should control. I should also control their size (the affected area shape should be a plain circle). Note that their energy and size should be a continious scale (of positive real numbers - a positive "cold" = taking clor until it reaches 0), and the clicks are intended to be continuous as well (not discrete - so if I click for 1.4 seconds, it should produce the apropriate effect). I should also have a "reset simulator" button, and pause/resume button.

6. If I change parameters like square size/ number of squares during the simulation, it should continiuoue to run while immediately affecting the changes - e.g. remain the same simulation (with the same dynamics) but with larger squares, or add/remove new squraes *from the boundary of the simulation world square*.

7. You should create and mentain a "project plan" file for yourself, to help you design this project; In it you formulate your designs, goals, decisions, etc. , read it at the beginning of any action, and update it accordinigly. It should help you see "what's going on" without having to re-understand the code from scratch anytime.

Also, you should create ANOTHER FILE, "Tomer's instructions", in which you shall document my intstructions (like this one) throughtout the project, with appropriate metadata (like date, or breif notes about the state of the project during that point of time).

Good luck!

---

## Message #2 — 2026-03-13 (Post first build)

You did an amazing job. Well done. However: 1. You recognized that it's supposed to be a heat diffusion simulator. I want to make sure that you didn't write up the simulation math accordingly, and that it's actually controlled by the process I described (replace clor with mean of neighbhors), and not by other math you insereted to acheive the goal. If that's the case, no changes to the project are needed. 2. Should create another file, "condensed Tomer insturctions", and move into it what you currently wrote as "Tomer instructions", which is in reality a condensed version you created of the RAW text I wrote you (like this message). So we'd save all 3: your "project plan", the RAW Tomer Instructions (without the word RAW), and my "condensed" instructions which you summeraize. Finally, two questions: 1. Why isn't the grid square? it's rectangular (at least visually); 2. If I increase the browswer display size (mouse toggle or ctrl and +), the grid size changes - so what does "pixels" really mean in our sidebar? (not that it's necessarily a problem, I just wana understand. But the app seems very good as is).

---

## Message #3 — 2026-03-13

Nice. Ok. Now add keyboard key for each slider/button (so that, if I want to choose the "energy" slidebar, I click e or something, etc. . 2 click on key should return to deafult), allow arrow control for everything (either the selected slidebar, or, by deafult, the brush at the simulation screen). Also, add simulation time (number of ticks elapsed. Resets at resets). Also, I noted something weird - sometimes, but not often, the avg. clor actually grows/shrinks a little tiny bit (which is supposed to be mathematically impossible...). It's an exteremely minor effect, but it exists (it usually stabilizes with time. But again, extremely minor effect). Also, extend the manue with icebergs and lava blocks, with appropriate graphical representations. There produce constant amount or clor/cold per tick.

---

## Message #4 — 2026-03-13

Some changes. First, the lavas/ice's radius circle should be toggable (I don't wana see it unless I click a deliberate button, which makes them all visible/invisible). Also, there should be a "delete" brush. The *speed* at which click arrowkeys changes the value of slidebars should be x2.5 faster. The up and down arrows should always nevigate the manu bar. (Not values of slidebars, that's left and right, I mean the manu bar itself). The deafult state of the "Auto-scale to current max" option should be "off".

---

## Message #5 — 2026-03-13

You missed quite a few things. The Lava/icebergs should always be visible, but have no circle around them (the circle should be toggable, not the small lava/iceberg icons themselves). The delete brush should delete only lavas/icebergs (and in the future, entities like them), not raw heat/cold. The up/down arrows should automatically move us between different sidebars/buttons (one at a time), so it should not skip buttons, and it should also move the user view on the right hand side of the screen. Ctrl and shift work only in some bars (I didn't notice them first; Since they exist, you can let the default speed resume to its original value). The keys del and v don't work.

---

_[Further raw messages will be appended here as the project evolves.]_
