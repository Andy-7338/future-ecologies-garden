# Future Ecologies Research Lab

[**Explore Garden**](https://andy-7338.github.io/future-ecologies-garden/) 

The garden at NYU Shanghai is a long-term initiative aimed at developing the seventh-floor rooftop into a living laboratory for interdisciplinary research and education.

![The example garden with two wheelchair ramps, a rock pool and a vine canopy above the teaching area](docs/assets/pergola.webp)

## Example garden

The two ramps lead to a row of tea, bamboo and abelia. Past the open-air table for six, the path winds between benches, Chinese silver grass and a small rock pool edged with blue salvia. Two tables for eight sit under the vine canopy.

The medicinal beds grow wild chrysanthemum, balloon flower and fish mint near the three compost tumblers. Six beds on the other side of the teaching area hold bok choy, lettuce and mixed greens. Choose **Labels** in Overview to see the six named areas.

[Visit the garden at 20:00](https://andy-7338.github.io/future-ecologies-garden/garden.html#evening) to see 26 solar lights among the plants.

## Explore and edit

- **Explore Garden** opens the Example garden. In **Overview**, show or hide labels and people, and explore sun and shade. Use the arrows on the right to turn the view smoothly in 90° steps. When you zoom in, the camera turns around your chosen spot. **Fit** brings the whole roof back into view. The camera respects the device’s reduced motion setting.
- **Overview → Path view** lets you drop a pin on a clear part of the slab, deck or ramp. Press Enter to try the suggested spot. Drag to look around, use the arrows to turn and walk, and scroll or pinch to zoom. Tap the height below the map to switch between 1.60 m standing and 1.20 m seated. **Move pin** chooses a new spot. **Exit** or Esc restores your previous overhead view, including its zoom and position.
- **Sun & shade → Dusk** shows evening lighting for the selected date. Toggle **Evening lights** to compare. **Play through day** takes the garden from morning to evening in Shanghai. Lighting and shadows are illustrative. The model does not calculate solar charge or measured light levels.
- **Edit → Quick tutorial** highlights six starting points. Choose **Next** to continue or click a highlighted tool to use it. The garden menu at the top left lets you start with a blank roof.
- In **Edit**, choose a dark timber planter, furniture or equipment once. Click or tap each spot to place another copy with the same settings. **Undo** removes one placement at a time. Choose **Select** or press **Esc** to finish.
- **Save** keeps a named version in this browser. Use **Designs** to open or compare versions. For more than 24 designs, use the page menu or arrows to browse your library. Changing an example affects only your own working copy.

## Furniture and equipment

- **Edit → Furniture → Seating → Table for 4** places a square table with a separate seat on each side.
- **Edit → Furniture → Equipment → Vegetation canopy** adds a steel frame with four planting pockets, vines and tension wires. Choose a width, depth and height before placing it, or use **Select** to click a post and **Apply size** to adjust that canopy. The example uses a 6 × 4 m frame. Furniture under the canopy stays independently editable.

- **Edit → Furniture → Equipment → Solar stake** adds a small solar light inside a planter. Select the light or its planter to move or remove it. Each light stays with its bed when you move or rotate it.
- **Edit → Furniture → Equipment → Wheelchair ramp** highlights places along the slab edge where a ramp fits. Choose a green mark. The raised end faces the deck automatically, and the outlines show the flat spaces to keep clear.

For the 10 cm rise, the [US Access Board’s ADA Section 405](https://www.access-board.gov/ada/chapter/ch04/#405-ramps) gives a standard maximum slope of 1:12, which needs at least 1.20 m of horizontal run. The model uses a 1.50 m run (1:15, about 6.7%), 1.36 m clear width between curbs and 1.60 m of level space at each end for a straight approach. This is a planning reference. Ask campus facilities to check the actual route, drainage, wet surfaces, edge protection, fixings, roof loads and applicable Shanghai requirements before installation.

## Share a proposal

Open **Designs → Save and share** for instructions. Choose **Download file** and send the resulting `.ferl.json` file to someone. They can choose **Designs → Open file** and then **Save** to keep their own copy.

This editor has no submission service or account system. The app reads design files locally. Changes stay in your browser unless you send a file yourself. Download a backup before clearing site data or switching browsers. Check the design name and labels before sharing.

## Run locally

Use a browser with JavaScript and WebGL 2. Serve the `docs` directory with any static file server. For example, from the repository root run `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs` and visit [the local site](http://127.0.0.1:8000/). The site uses relative paths and includes the Three.js renderer and its MIT notice in the distribution.

The model is for design exploration. Sun and shade are estimates based on a rounded Shanghai location and approximate surroundings. Check dimensions and rooftop conditions on site before implementation.
