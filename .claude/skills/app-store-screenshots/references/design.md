# The composition system

One system for every image so the set reads as designed. The numbers below are the ones Weight Class's 1.2 set
uses (`store/screenshots/tools/compose.cjs`); start from them for another app and change the colors and type.

## Canvas

- 1320 × 2868 px (iPhone 6.9"). The 6.5" set (1284 × 2778) is the same image resized to 1284 × 2790 and cut 6 px
  top and bottom. Write PNG24 with the alpha removed (ImageMagick: `-background <bg> -alpha remove -alpha off
  -strip PNG24:out.png`).
- Render with HTML/CSS in Playwright at `deviceScaleFactor: 1`; fonts must be installed locally (Inter and Inter
  Display here) and awaited with `document.fonts.ready`.

## Background and color

- A near-black that matches the brand (the app icon's ink, `#0d0d0e` to `#161617` top to bottom), with two soft
  radial glows in the screenshot's own color: a big one behind the phone (30% at the center) and a small one behind
  the headline (16%).
- One color per screenshot from the app's own palette (macro colors, the streak's orange), repeating at most once
  across the set and never on neighbors. Use a lighter tint of it for the headline's accent word when the base is
  too dark to read on black.

## Type

- Headline at the top left (x 96, y 150): Inter Display ExtraBold 122 px, line height 118, letter spacing -2 px,
  white, one accent word in the color. Two lines of about 16 characters at most; count before choosing words.
- The line under it: Inter Regular 46/62 px, `#a1a1a8`, at most two lines.
- Premium pill above the headline for paid features: 76 px tall, the color at 16% with a 55% border, a star and
  "PREMIUM" in 32 px bold with letter spacing. The headline moves down 104 px.

## The phone

- The screen 960 px wide (0.727 of the capture), its top at y 718, corner radius 56 pt (122 px). The phone is a
  18 px black rim with a 3 px inner and a 2 px outer gray line and a long soft shadow. Whole phone visible, 46 px
  above the bottom edge.
- Status bar over the top 62 pt, in points on a 440 pt screen (measured on iPhone 16 Pro Max screenshots): time
  at x 49.1, y 20.3, 19.8 pt semibold; signal at x 314.2, y 22 (23.3 × 15.5); Wi-Fi at x 345.3, y 22.4 (18.1 ×
  14.2); battery at x 371.1, y 22 (34 × 16.8). Black on light screens, white on the camera. Home indicator 134 × 5
  pt, 8 pt from the bottom. The time matches the screen's moment (3:45 for the afternoon set, 7:05 for evening).
- Apple's bezel (`--frame apple --bezel <png>`): the iPhone 18 Pro Max PNG is 1470 × 3000 with the screen opening
  at x 75-1394, y 66-2933 (exactly 1320 × 2868), so scale it by the same 0.727 and place the opening on the screen.
  Only for apps that run only on Apple platforms (`rules.md` → Frames).

## Callouts and labels

- **Callout**: a card cut from a real screen (crop in points), shown 1.1-1.2 times its size in the phone, clipped
  to the card's own corner radius, white, with a deep shadow and a 2 px white ring. Put it either right over the
  card it comes from (a magnifier: nothing appears twice) or over the bottom of the phone, covering the part that
  would otherwise show the same content. Use it also to cover what mustn't show (a price line).
- **Labels** on a photo: white pills at the canvas edge (100 px tall, 38 px semibold name, medium gray detail, a
  colored dot), each with a white line to a dot on the food. Draw the lines after layout (the pill's width comes
  from its text). Their text is a line the app shows (name, grams, calories); four at most.

## Checking the look

Make a contact sheet of the whole set (`montage *.png -tile 5x2 -geometry 400x869+8+8`) and look at it at the size
of a search result: the headline must read, the colors must alternate, nothing should look cut by accident (a
sliver of a card peeking under a callout, a label running off the canvas). Then look at two images at full size
for text that overlaps or a dot that misses its food.
