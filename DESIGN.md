# Design: Road on Sheet

The docs site is a race engineer's setup sheet lying on a desk: ruled paper, typed values, highlighter and
pen marks, and a road drawn across it that tells you where to go next. Theme code: `layouts`,
`assets/css/site.css`.

## Colour

| Token | Light | Dark | Role |
|---|---|---|---|
| `--desk` | `#DCD8CE` | `#141516` | page behind the sheet, punch holes |
| `--paper` | `#F8F6F0` | `#26282A` | the sheet |
| `--ink` | `#1C2024` | `#ECEAE3` | text, ruling, borders, filled junction numbers |
| `--muted` | `#4D535A` | `#B3B5B2` | secondary text, labels, the Slow column |
| `--rule` | `#B9BDC0` | `#55595C` | thin row rules, typed-slip lines |
| `--grid` | ink at 5 % | ink at 4.5 % | 24 px drafting grid on the paper |
| `--hl` / `--hl-solid` | `#F6CD3C` at 75 % / `#F6D35C` | `#F0C434` at 85 % / `#E2B935` | highlighter: values that matter, current chapter, Start-here sign |
| `--hl-ink` | `#1C2024` | `#1A1A1A` | text on highlighter, always dark |
| `--pen` | `#1F3F8F` | `#9FC0FF` | blue-pen notes, focus outline |
| `--redpen` | `#B0281E` | `#FF8A7E` | red-pen notes, the rubber stamp, the margin line, `$` prompts |

All text pairs meet 4.5:1 on `--paper`. Dark follows the system until the reader picks one; the choice is
kept in `localStorage`. Print always uses the light sheet.

## Typography

| Face | Role |
|---|---|
| Barlow Condensed | headings, nav, buttons, labels, table headers and label column |
| Barlow | body text |
| Courier Prime | typed values: table cells, header-block values, code, slips |
| Caveat | handwritten notes only |

| Role | Desktop | Mobile (<= 1040 px) |
|---|---|---|
| Body | Barlow 400 17/1.55 | same |
| Lede | Barlow 400 20 | 18 |
| h1 | Condensed 800 104/.9, uppercase, -.01em | 64 (title pages fit 10.5vw) |
| h2 | Condensed 800 48/1, uppercase | 36 |
| h3 | Condensed 800 30/1, uppercase | 26 |
| Nav links | Condensed 600 18/1, .03em | 17 |
| Button | Condensed 700 21/1, .04em; text link 600 20 .03em | same |
| Toggle | Condensed 600 16/1, .04em | same |
| Box label | Condensed 600 13/1, .08em, uppercase | same |
| Box value | Courier Prime 700 21/1.1 | 18 |
| th | Condensed 700 17/1, .08em, uppercase | same |
| td | Courier Prime 400 18/1.3 | 16 |
| Label column | Condensed 600 19/1.3, .02em | same |
| Note | Caveat 700 28/1.1, rotated -2deg | 25 |

Uppercase is for headings, table headers and box labels only.

## Space and shape

- 8 px base; section gaps 48-56 px; sheet padding 28/56/40/64 desktop, 40/20/28 mobile. The content column is
  1200 px, centred; the sheet (paper) fills the window with a 16 px desk margin (user, 2026-12-08).
  Prose fills the content column (no reserved margin column; user, 2026-12-11): margin notes sit inline.
- Ruling: 3 px ink under the nav and above chapters, 1.5 px ink for boxes and table heads, 1 px `--rule`
  between rows. Square corners everywhere; the only curves are punch holes, route stops and highlighter
  strokes.
- Highlighter: a slanted gradient band behind text (`.hl`), a 6 px underline for the current chapter, a
  hand-laid fill behind the Start-here sign and under the route line.
- One shadow only: the sheet lifting off the desk. (The homepage desk scene is the exception, see Desk.)

## Components

- **Sheet header block**: a row of ruled boxes, label above typed value, on chapter pages only:
  CHAPTER / SHEET (n of N) / REV (git hash) / UPDATED / READ.
- **Start-here sign**: ink double box on highlighter, "Start here" with a right-angle road arrow, then
  Install / Verify / Run rows, each with its command and an arrow.
- **Route line**: inked line on a highlighter pass, circle stops, the last one filled, an arrowhead at the
  end. Vertical on mobile.
- **Route arrow**: right-angle arrow, ink outline over an offset highlighter fill. Rises at a chapter
  entrance (beside the h1); turns down at the chapter end into the next chapter.
- **Rubber stamp**: red-pen double border, rotated -3deg, worn-ink SVG filter, a crossed circle and the rule.
- **Margin note**: Caveat in pen colour; red for warnings and "to be completed", blue for asides. Sits in
  the right margin on wide screens with a red margin line, inline on phones.
- **Setup table**: rowgroups by part, label column condensed, values typed, Fast column highlighted,
  Slow muted, a handwritten "Fast vs Slow" column. A Fast / Slow / Compare switch (checkbox-style segmented
  buttons, `aria-pressed`) filters columns; on phones rows stack as labelled pairs.
- **Junction steps**: filled ink square with the step number, condensed title, a ruled command slip.
- **Typed slip** (code): ruled box with a caption bar (kind left, command right), Courier on 34 px ruled
  lines, comments muted, `$` in red pen. Inline code is Courier Prime 700.
- **Nav**: brand mark + name, GitHub, light toggle naming the current state ("Lights on" / "Lights off"); below, the numbered
  chapter list, wrapping; current chapter highlighter-underlined.
- **Footer**: title block of three ruled boxes: NOTE / SOURCE / EDIT.

## Imagery

No photos, no stock icons, no gradients as decoration. Every graphic is drawn the way a person marks up a
sheet: ink strokes (3 px, round caps), highlighter fills, stamps. The only raster is the logo. Motion is
limited to the switch's background fade, and it is off under `prefers-reduced-motion`. The homepage desk is the
one exception (below).

## Desk (homepage)

On wide screens the homepage opens on a 3D workbench with the setup sheet lying on it (three.js, `static/js/desk.js`,
classes and fallbacks in `layouts/baseof.html` and `site.css`). The 3D lighting, shadows and motion rules here apply
to the homepage scene only; the HTML sheet, and every chapter page, keep the rules above.

- **Scene**: a wooden bench of procedural planks with a steel front edge, seen from above and in front. A warm key
  light casts soft shadows, a sky fill and a lamp off to one side; the background objects (monitor, console, keyboard,
  mouse) are drawn slightly out of focus, and the far end of the bench darkens. Lights off: a dim, lamp-lit night bench,
  the sheet in its dark colours. The theme toggle relights the scene live.
- **Sheet**: the page's first screen, painted from the live page layout onto an unlit paper plane, so it is the page's
  own `--paper` colour. Hover: the far edge lifts 45 deg, hinged on the near edge so it stays above the bench, with a warm
  glow under it. Click (or the Open button): it rises to the camera in 0.6 s, tipping 18 deg at mid-flight, and lands
  where the 1320 px HTML sheet sits; the desk then fades out (0.12 s) and the real page takes over. `#sheet` is in the
  URL while up; Esc, Put down and Back return it to the bench.
- **Props** (original shapes, no logos): stopwatch, clipboard, mug, controller. Hover tints the clickable ones and
  shows a pointer; nothing shows "Nothing here yet" any more.
  - **Stopwatch**: at rest it reads 0.000 with the hands at 12. A click times a Daytona lap: a small LCD on the face
    counts up at real speed (redrawn at about 20 Hz) to a random 45.000-46.999 s, the red second hand sweeping one
    turn a minute, and holds the final time until the next click; a click while running starts a new lap. The final
    time is announced in the live region ("Lap: 45.812"). Reduced motion: a click shows the final time at once.
  - **Clipboard**: decorative (not clickable, no button). Its page is a canvas of rough Caveat scribbles in pen blue
    and pencil grey with wobbly baselines, an underline, a crossed-out word and a circled number: race setup notes
    taken only from the public Race setup page. Fixed ink on fixed paper, so it does not change with the theme.
  - **Mug**: a click shows "You won't need it, the grinder will do all the work for you." on a paper slip in the
    middle of the screen (Caveat 48 in `--pen`, `--paper` with an ink border, rotated -2 deg); it fades in and out by
    itself over 3 s, a new click restarts it, it takes no pointer events and is announced in the live region.
    Reduced motion: shown, then hidden, no fade.
  - **Controller**: a click goes to the Race setup page (its URL comes from the layout, `data-race-setup`, so
    baseURL is respected).
  The monitor shows a canvas-drawn road. Background objects are not clickable.
- **Layout**: the built-in arrangement (`DEFAULT_LAYOUT`) is what every visitor sees. `?layout` opens a layout editor
  (drag, rotate, scale, tilt values, copy as JSON) and a saved layout is used, on a local server only
  (`localhost`, `127.0.0.1`, `::1`); the public site ignores both.
- **Fallbacks**: narrower than 1041 px, no WebGL, JS off, or the script fails to load: the plain sheet, as on any other
  page. The plain sheet always shows first; the desk fades in (0.4 s) only once its first frame with the sheet is drawn.
  A homepage link with a fragment (`/#sheet`, `/#overnight`) opens on the sheet. Crossing 1040 px switches live.
- **Reduced motion**: no idle camera drift, no hover rise or tilt (the glow only), the lift and the fade-ins jump.
- **Accessibility**: the canvas is `aria-hidden`; everything on it has an HTML equivalent. Keyboard: the theme toggle,
  "Open the setup sheet", then one control per clickable prop (visually hidden until focused, then shown bottom left,
  and the prop highlighted): "Stopwatch: time a Daytona lap", "Mug", and "Controller: race setup", which is a real
  link. Lap times and the mug's note go to the toast, a polite live region. Focus uses the dashed pen outline.
- **Theme toggle** (header and its copy on the desk): the text names the current state, "Lights on" in the light
  theme and "Lights off" in the dark one; `aria-label="Lights"` with `aria-pressed` true while the lights are on.
