# PixelSprout Sprite Studio

PixelSprout is a browser-based pixel art and sprite animation editor for beginner game developers. Draw a sprite, animate it by hand or with Motion Maker, and export it for your game. Tiny Knight is the default starter, and **Quick guide → Start interactive tutorial** walks you through drawing, animating, and exporting on a practice canvas.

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

- **Draw pixel art.** Use Pencil, Fill, Eyedropper, Line, Rectangle, Circle, and Ellipse. Choose a brush size and opacity, mirror strokes across one or both axes, and work with layers you can duplicate, merge, or fade.
- **Edit selections and frames.** Box-select, trace with Lasso, or use Magic Wand. Move or copy pixels between frames and layers. Use the left sidebar to add, duplicate, and reorder frames. Check multiple frames to rotate them together or set their opacity from **Artwork colors**. On phones, open **Frames and animations** from the tool rail.
- **Animate characters.** Keep named clips in one project, preview them with onion skin, or create editable motion from one frame with **Motion Maker**. **File → Sprite generator** opens the character builder and templates. Change linked character colors and gear across animations in **Character**.
- **Build environments.** Open terrain and prop starters from **File → New project**, or use **Environment** to place tiles and edit individual assets. Animate props with presets or individual frames. Export tileset PNGs, map JSON, or individual tile PNGs and metadata.
- **Manage colors.** Create, rename, and reorder custom palettes in the bottom dock. Import GPL, PAL, hex text, or image colors, and export GIMP Palette (`.gpl`) files. **Artwork colors** shows colors from the current frame or the whole project and lets you replace matching colors across frames.
- **Import and export.** Open individual images, import animated GIFs as editable frames, or slice a sprite sheet. Export a single PNG, a PNG sheet in a strip or grid, an animated GIF, or an editable `.pixelsprout.json` project.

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
| `Ctrl/Cmd+Z` | Undo |
| `?` | Open the quick guide |

## Saving your work

Projects and palettes are saved in the current browser. Open **File → Project library** to reopen a project, make a backup, or restore an earlier version. To move a project to another device or keep an external copy, use **Export → Editable project**. Use **Export GPL** in the palette editor to transfer a custom palette.

PixelSprout runs on React, Vite, and the Canvas API. Drawing, character generation, and export run in the browser with no account or API key.

