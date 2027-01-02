# Wildland

A wild island to walk, swim and fly around in the browser. Everything is worked out when the page loads: the land, its rivers and lakes, rock and soil textures, trees, grass, clouds, light and sound. There are no models, images, recordings or libraries.

It stands apart from the pinball game in this repository and shares no code with it.

## Run it

Modules and workers need a web server, so opening `index.html` as a file will not work.

```
cd wildland
python3 -m http.server 8080
```

Then open `http://localhost:8080/#1`. The number after the `#` chooses the island, from 1 to 999999, and the same number always gives the same island.

It needs WebGL 2. Detail is chosen for the device and the resolution drops by itself if frames come slowly. Both can be overruled in the menu.

## How an island is made

1. `worldgen.js`, in a worker: raises a 6 km square of land, lets rivers cut it down, scoops out lakes, roughens the crags, rains on them, then fills the hollows, traces the rivers and decides where each plant could live. It takes about 6 seconds.
2. `materials.js`: paints rock, soil, turf, leaf litter, sand, snow and bark on the graphics chip.
3. `plants.js` and `flora.js`: grow spruce, pine, oak and birch, leaf by leaf, then ferns, bushes, reeds, flowers and boulders. Distant trees are pictures of the near ones, taken from 64 sides.
4. `sky.js`: works out how air scatters sunlight, and the clouds.

## Where things are

| File | What it does |
| --- | --- |
| `main.js` | Cover, menu, map, main loop, automatic resolution |
| `engine.js` | Draws one frame from all the parts, and holds the detail settings |
| `terrain.js`, `grass.js`, `water.js`, `birds.js` | The parts of the picture |
| `shadows.js`, `post.js` | Shadows, air, temporal smoothing, exposure and tone |
| `ground.js`, `player.js`, `input.js` | The ground to stand on, movement, and controls |
| `sound.js`, `names.js` | Sound and place names |
| `gl.js`, `mat.js`, `common.js`, `noise.js`, `sun.js` | Shared tools |

A shader may read at most 16 textures. Most graphics chips stop there, though some drivers allow more, so `gl.js` refuses any program that goes over. The water uses all 16.

If the graphics chip resets or runs out of memory, the page draws the island again one level of detail lower.

The height of the ground is worked out twice, in `GROUND` (`common.js`) for drawing and in `ground.js` for walking. A change to one must be made to the other, or feet will sink or float.

`window.wildland` in the browser console gives the engine, the world, the walker and the state of the weather. Setting `wildland.hold = true` stops the loop so that frames can be drawn by hand.
