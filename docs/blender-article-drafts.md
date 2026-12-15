# Blender in Gitropolis: drafts

Facts used below come from the repo (`tools/blender/`, `game/assets/`, git history). Items in [brackets] are things only you know: fill them in or delete the line.

---

## Medium article

**Title options**
1. I replaced every cube in my 3D city with Blender models. Here's what I learned.
2. Headless Blender + three.js: how a one-person WebGL city got a glow-up in 3 days
3. From boxes to buildings: shipping Blender assets to the browser as plain JSON

**Subtitle:** Gitropolis turns every developer's GitHub commits into a tower. The first version was boxes and cones. This is how it stopped looking like a prototype.

### Draft

Gitropolis is a 3D city where every developer is a tower, and the tower's height comes from their public commits. It runs in the browser on three.js.

The first version was built entirely from code: boxes for buildings, cones for antennas, cubes for trees, a box with wheels for a car. It worked. It also looked like a prototype, and a prototype doesn't make anyone share a screenshot.

Over three days (Dec 6 to 8) I replaced almost every one of those shapes with models built in Blender. Here is the setup and the lessons.

**The setup: Blender as a build step, not a runtime dependency**

Each asset family has one Python script in `tools/blender/`: towers, crowns, a helicopter, a blimp, cars and pedestrians, trees and a fountain, street lamps, clouds, a plain house. You run it headless:

```
blender --background --python tools/blender/build_towers.py
```

It does three things: writes a JSON file with the geometry, writes a `.glb` with all the parts laid out side by side (so you can open it in any viewer), and renders preview PNGs.

The browser never sees Blender. The engine imports the JSON directly: positions, normals and vertex colours, turned into a `BufferGeometry`. No glTF loader, no async loading, no extra dependency. In total that is 8 scripts, about 2,300 lines of Python, 31 models and roughly 32,000 triangles across 7 JSON files (about 5 MB).

**Lesson 1: author only what can keep a fixed shape**

The tower's height depends on the developer's commit count, so the shaft has to stay procedural. What I could author in Blender was everything with a fixed shape: rooftop crowns, antenna masts, lobby entrances, facade fins. Tiers 1 and 2 get a parapet, a stair bulkhead, a water tank and AC units. Tier 3 gets a stepped crown with a lit band. Tiers 4 and 5 get a columned crown with a lit ring. Three antenna heights, one per tier.

Splitting "data-driven" from "authored" is the whole trick. Procedural code handles what varies, Blender handles what doesn't.

**Lesson 2: split every model into three meshes**

Every model is exported as `body`, `accent` and `glow`:

- `body` has fixed vertex colours (concrete, metal).
- `accent` is white, and the engine tints it per developer.
- `glow` is emissive and drawn unlit, so windows and beacons stay bright at night.

That gave me per-developer colour and a working day/night cycle without a single texture file.

**Lesson 3: the winding bug**

My first export made some models look inside-out: lighting was reversed on the surface. I had swapped the triangle winding while converting from Blender (Z-up, front at -Y) to three.js (Y-up, front at +Z). That conversion is a pure rotation, so it needs no winding change. Swapping it made the engine draw back faces. The fix was to keep the winding and force outward normals in Blender. If your model looks dark where it should be lit, check this first.

**Lesson 4: crowns are a gameplay feature**

The top 10 developers get a floating marker. I replaced the flat ring with proper crowns: an eight-point gold crown with a jewelled band and crossed arches for #1, a six-point silver crown for #2, a bronze circlet for #3, and a halo with prongs and a faceted gem for 4 to 10. It is a small change, but it is the first thing people look at.

**Lesson 5: look at it in the engine, not only in Blender**

Blender previews can look perfect while the in-engine result is a few pixels wide. I checked both, in day and night, and I try to say what I did not check. For a crown that is tiny on screen, a close-up is the only honest test.

**Working with an AI pair**

I did this with Claude Code. I gave direction ("make the towers better with Blender", "work on crowns too") and reviewed screenshots; it wrote the Blender scripts and the engine glue. The part that worked best was keeping each asset family in its own script with a shared `common.py`, so a new model was one function, not a new pipeline. [Add your honest take: what it got right, what you had to correct.]

**What changed**

[Add before/after screenshots, frame-rate numbers if you measured them, and one sentence about how people reacted.]

Gitropolis: gitropolis.space

---

## LinkedIn post: generic, learnings only (no project named)

**Version A: numbered learnings**

5 things I learned shipping Blender models to a browser 3D app:

1. Treat Blender as a build step, not a runtime dependency.
One Python script per asset family, run headless, export plain JSON, import it straight into three.js. No loader, no async loading, no extra dependency.

2. Author only what keeps a fixed shape.
Anything driven by data (a height, a size, a count) stays procedural. Blender handles the parts that never change: details, props, ornaments.

3. Split every model into three meshes: body, accent, glow.
Body keeps fixed colours. Accent is white and gets tinted per instance. Glow is emissive and drawn unlit. You get per-item colours and a day/night cycle with zero textures.

4. Never flip triangle winding when converting axes.
Blender is Z-up, three.js is Y-up. That conversion is a pure rotation. If your model looks inside-out or lit backwards, you probably "fixed" something that wasn't broken. Keep the winding, force outward normals.

5. Judge the model in the engine, not in Blender.
A Blender preview can look perfect while the real thing is a few pixels wide on screen. Check it in the engine, day and night, from the distance users will actually see.

Bonus: with an AI pair, one script per asset family plus a shared helpers file turned each new model into a single function instead of a new pipeline.

What's the one mistake you made moving 3D assets to the web?

#threejs #blender #webgl #3d #buildinpublic

**Version B: story-light, still generic**

The fastest way my 3D app stopped looking like a prototype was not learning more modelling. It was changing where Blender sits in the workflow.

Blender became a build step: a script per asset, run headless, output as JSON the browser imports directly.

Three rules came out of it:
- Data-driven parts stay procedural, fixed-shape parts get authored.
- Every model ships as body / accent / glow meshes, so colour and night lighting need no textures.
- Look at the result in the engine early. Previews lie about what a few pixels look like.

And one bug worth knowing: don't flip triangle winding when converting Blender's axes to three.js. It's just a rotation.

What would you add to the list?

---

## Questions that would make this better

1. Which LinkedIn version do you prefer (A: numbered list, B: shorter)?
2. For Medium: do you have before/after screenshots and any frame-rate numbers? Claims like "faster" need a measurement.
3. Do you want to mention Claude Code explicitly, and how much?
4. Should the Medium piece mention the thita.ai sponsor and helicopter, or keep it to the city's look?
