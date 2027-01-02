import { generate, hillshade, N, M } from "./worldgen.js";
import { makeMicro } from "./materials.js";

onmessage = ({ data }) => {
  let last = 0;
  const world = generate(data.seed, (p) => {
    const now = Date.now();
    const picture = now - last > 120 ? hillshade(p.h, p.n, 384) : null;
    if (picture) last = now;
    postMessage({ type: "progress", stage: p.stage, at: p.at, picture }, picture ? [picture.buffer] : []);
  });
  world.micro = makeMicro(data.seed);
  world.map = hillshade(world.h, N, 1024, world.water, M);
  postMessage({ type: "done", world }, [world.h.buffer, world.water.buffer, world.flow.buffer, world.veg.buffer, world.aux.buffer, world.trees.buffer, world.micro.buffer, world.map.buffer]);
};
