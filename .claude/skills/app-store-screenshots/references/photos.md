# Licensed photos for screenshots

Screens with empty placeholders (a grey icon where a meal photo goes) look unused. Real photos make the app look
alive, but only photos whose license allows commercial use without asking: **CC0** or **public domain**. Check the
license on the photo's own page (not only the search result), and record title, author, license and URL in the
screenshot README even when no attribution is required.

## Find them

`scripts/find_photos.py` searches Openverse (which indexes Wikimedia Commons, Flickr, rawpixel, StockSnap and
more) for CC0 and public-domain images and makes a contact sheet:

```bash
python3 -I .claude/skills/app-store-screenshots/scripts/find_photos.py \
  --query "poke bowl" --query "salmon bowl" --orientation portrait --min-width 1500 --out /tmp/photos
```

It writes `candidates.json` and `credits.tsv` (index, title, creator, license, size, page URL, file URL),
thumbnails in `thumbs/`, and `sheet.jpg` with each thumbnail labeled by its index. Pick from the sheet, then
download the chosen ones at full size with `--get <index> [--get <index> …]` (same `--out`), which saves them in
`full/` at up to 1920 px wide.

## Choose well

- **Appetizing and plausible**: top-down or 45°, good light, one dish that the app can name item by item. A
  salmon poke bowl, a yogurt bowl with fruit, eggs on toast. The app will analyze it, so the photo must show food
  the AI can recognize.
- **Orientation**: the camera screen fills a tall phone (about 1:2), so a portrait photo (3:4) works best for a
  live camera feed; a landscape photo is cut to its middle. Meal screens show photos at 4:3, where both work.
- **Resolution**: at least 1280 px wide; 1920 is plenty (the app itself downsizes uploads).
- **Nothing that needs a release or a license**: no recognizable people, no brand names or logos (a plate printed
  "THE WESTLAND" is out), no packaging with labels, no alcohol (2.3.8), no needles.
- **Calories that make sense together**: the AI will price each photo in calories. A day of three big plates can
  put the demo person over their target; pick lighter dishes or use the app's portion buttons (½×), which is a
  real thing people do.

## Gotchas

- Wikimedia Commons serves thumbnails only at standard widths (`…/960px-Name.jpg`, 1280, 1920): other widths give
  HTTP 400. Its API and original files rate-limit hard (HTTP 429): wait a minute, retry, and prefer the 1920 px
  thumbnail over the original.
- Openverse's own thumbnail endpoint sometimes answers 424; the script falls back to the source's thumbnail.
- Send a generic User-Agent; never put the user's name, email or app in requests to these services.
- rawpixel's public-domain images are CC0 but often only 1024 px in the free download; fine for list thumbnails,
  too small for a full-width hero.
