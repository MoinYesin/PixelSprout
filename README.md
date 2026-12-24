# PixelSprout Sprite Studio

PixelSprout is a browser-based pixel art and animation editor for beginner game developers. Draw sprites, turn a single frame into editable animations with Motion Maker, and export sprites and tilesets for your game.

## Start your first sprite

The editor opens with **Tiny Knight**, a ready-to-edit sprite with an idle animation. Choose **Quick guide → Start interactive tutorial** to practice drawing, animating, and exporting. To start from scratch or pick a terrain or prop template, choose **File → New project**.

## Find your way around

The editor uses near-black panels, pastel accents, and pixel details around a soft-black canvas. Compact toolbars leave more room to draw, and **Fit canvas** (`0`) centers your artwork and scales it to the available space.

- **Left sidebar.** Access drawing tools, quick brush sizes, canvas settings, and the frame list. On phones, open **Frames** from the tool rail.
- **Right sidebar.** Find the live preview, character and environment settings, layers, and animations. Layer controls and the **Layer opacity** slider sit above the layer list. **Animations** holds your clips, FPS, Motion Maker, and **Play preview**.
- **Bottom dock.** Switch palettes, pick colors sampled from the current frame or project, and adjust **Frame opacity** for the current frame or selected frames.

## Run locally

Use Node.js 22.12+ and npm. [Vite requirements](https://vite.dev/guide/)

~~~sh
npm ci
npm run dev
~~~

Open the local URL Vite prints in your terminal. Build and preview the production version with the following commands.

~~~sh
npm run build
npm run preview
~~~

The production build goes to `dist/`.

## What you can do

- **Draw pixel art.** Use Pencil, Fill, Eyedropper, Line, Rectangle, Circle, and Ellipse. Choose a brush size and opacity, mirror strokes with four-way symmetry, and work with layers you can duplicate, merge, or fade.
- **Edit selections and frames.** Box-select, trace with Lasso, or use Magic Wand. Drag selected pixels to move them, or copy, cut, and paste them. Add, duplicate, and drag to reorder frames. Use **Canvas settings** to flip or rotate frames, or add transparent space with new dimensions or **Equal padding**.
- **Animate characters.** Save named clips in one project and switch between them in **Animations**. Generate editable walk, run, jump, or attack clips from a single frame with **Motion Maker**. Use onion skin to see the previous and next frames as you draw. **File → Sprite generator** opens the character builder and templates. Change linked character colors and gear across animations in **Character**.
- **Build environments.** Open terrain and prop starters from **File → New project**, or use **Environment** to place tiles and edit individual assets. Animate props with presets or individual frames. Export tileset PNGs, map JSON, or individual tile PNGs and metadata.
- **Manage colors.** Create, rename, and reorder custom palettes in the bottom dock. Import GPL, PAL, hex text, or image colors, and export GIMP Palette (`.gpl`) files. **Artwork colors** shows colors from the current frame or the whole project and lets you replace matching colors across frames.
- **Import and export.** Open individual images, import animated GIFs as editable frames, or slice a sprite sheet. Export a single PNG, a PNG sheet in a strip or grid, an animated GIF, or an editable `.pixelsprout.json` project.

## Fine-tune a generated animation

In **Motion Maker**, choose a preset, adjust **Motion amount** and **Speed**, and drag **Preview frame** to inspect individual poses. Walk and run detect the legs automatically. Use **Leg guides** if a costume or a wide silhouette makes the split inaccurate. Jump and attack presets vary the time spent on each pose so takeoffs, landings, and strikes read clearly.

Choose **Save as animation** to keep the clip separately, or **Insert frames** to add its poses to the current clip. Saved clips keep their timing in the editor and in animated GIF exports. Choose an FPS in the Animations panel to give every frame in the active clip the same duration.

## Handy shortcuts

| Shortcut | Action |
| --- | --- |
| `B` / `E` / `G` / `I` | Pencil / Eraser / Fill / Eyedropper |
| `L` / `R` / `O` / `C` | Line / Rectangle / Ellipse / Circle |
| `M` / `Q` / `W` | Rectangular select and move / Lasso / Magic Wand |
| `[` / `]` | Decrease / increase brush size |
| Right-click | Paint with the secondary color, which starts transparent |
| `Ctrl/Cmd+C`, `Ctrl/Cmd+X`, `Ctrl/Cmd+V` | Copy, cut, or paste pixels in the editor |
| `Shift+D` | Duplicate the current frame |
| `Shift` + click a frame | Select a range of frames |
| `T` + scroll over the canvas | Rotate checked frames, or the current frame, in 90° steps |
| `0` | Fit the artwork to the canvas area |
| `Ctrl/Cmd+Z` | Undo |
| `?` | Open the quick guide |

## Saving your work

Projects and palettes are saved in the current browser. Open **File → Project library** to reopen a project, make a backup, or restore an earlier version. To move a project to another device or keep an external copy, use **Export → Editable project**. Use **Export GPL** in the palette editor to transfer a custom palette.

PixelSprout runs on React, Vite, and the Canvas API. Drawing, character generation, and export run in the browser with no account or API key.

