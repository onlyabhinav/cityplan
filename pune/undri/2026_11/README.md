# PMC Draft DP Viewer – Undri, Planning Sector 4 (Sheets 13 + 14)

An interactive, unofficial reference viewer for the PMC Draft Development Plan (Extended Limit 9 Villages, published u/s 28(4)). It combines **sheets 13/27 and 14/27** into one zoomable map. Reservations, M4 modifications and survey numbers can be searched.

> Indicative only. The published PMC sheets prevail.

## Features

| Feature | How |
|---|---|
| Seamless combined map (13 + 14) | Pan / zoom; dashed line shows the sheet join |
| Search | `4/12`, `12`, `M4/19`, `S.No 22`, `PS`, `garden`, `deleted` |
| Filters | Type (reservation / modification / survey no.), Use (G, PS, MP…), Status (proposed / modified / new / deleted) |
| Show all matches | e.g. Use = G → "Show matches on map" highlights every garden |
| Modification schedule | *Modifications* tab: full M4/1–M4/19 text, with "Locate" for each |
| Popups | Reservation code + full form, M4 note, link to the schedule text |
| Deep links | `…/#4/12`, `…/#M4/10`, `…/#sn22`, `…/#index` ("copy link" in popups) |
| Index sheet | *Index sheet* view; click sheet 13 or 14 to jump into the plan |
| Measure | 📏 or `M`: click points for length; 3+ points also gives enclosed area (≈0.339 m/px) |
| Sheet info | Legend, Notes 1–10, M General 11–14, title block, abbreviations page |
| Keyboard | `/` search · `M` measure · `H` fit · `Esc` close |

## Deploy on GitHub Pages

1. Create a repo (e.g. `pmc-dp-viewer`) and copy the **contents** of this folder to the repo root.
2. Commit and push to `main`.
3. In the repo, go to **Settings → Pages → Build and deployment → Source: Deploy from a branch**. Choose `main` / `root`.
4. After about a minute the site is at `https://<user>.github.io/pmc-dp-viewer/`.

No build step and no CDN: Leaflet 1.9.4 is included in `lib/`. `.nojekyll` skips Jekyll processing, which keeps deploys fast.

Size: about 20 MB, about 2,300 files (mostly WebP tiles), well within GitHub Pages limits.

## Structure

```
index.html            Viewer
app.js                Viewer logic (Leaflet, CRS.Simple)
style.css
data.js               Features, modification schedule, abbreviations, metadata
abbreviations.html    Stand-alone abbreviation reference
lib/                  Leaflet 1.9.4
tiles/combined/{z}/{x}/{y}.webp   Stitched plan, z0–z6 (7700×10600 px source)
tiles/index/{z}/{x}/{y}.webp      Index sheet, z0–z5 (50% resolution)
panels/               Legend, notes, title-block crops
tools/                Scripts used to align sheets and cut tiles
```

## How the data was produced

1. **Extract**: each PDF holds one scanned RGB image of about 11,840 × 7,250 px (300 dpi, 1:4000). There is no text layer.
2. **Align**: SIFT feature matching over the overlap strip, then a similarity transform. Result: rotation 0.92°, scale 1.0003, about 1 px error. Both sheets were straightened so north is up.
3. **Stitch**: cut at the dashed match line just south of the Gaothan; trim the empty margins.
4. **Features**: colour-separated layers (red = reservations, blue = M4, black = survey nos.), circle detection and OCR give candidates. **Every value was then checked by eye** against the map.
5. **Schedule**: OCR of the "Schedule of Modification" tables, then cleaned by hand.

**Counts:** 91 reservation markers (incl. deleted, shifted and new positions), 33 M4 markers, 56 survey-number labels.

**Known gaps:**
- Resv. **4/23** and **4/50** were not found on these sheets.
- 4/50 is referred to in M4/19f.
- Survey nos. 8–11 are not labelled within these sheets.

## Data format (`data.js`)

```js
features: [
  {t:"res", id:"4/12", code:"CPG", status:"modified", note:"… (M4/19b)", x:3255, y:2056, sheet:13},
  {t:"mod", id:"M4/10", x:4647, y:4872, sheet:13},
  {t:"sn",  id:"22", x:5934, y:2499, sheet:13}
]
```

`x`, `y` are pixel positions in the stitched image (max zoom 6). To correct or add an item, hover over the spot and copy the `px x, y` from the bottom-left readout, then edit `data.js`.

`status`: `""` proposed · `modified` · `new` (drawn in blue as an M4 change) · `deleted` (struck-through / shifted).

## Adding more sheets (e.g. sheet 27 or another sector)

```bash
pip install pymupdf opencv-python pillow
# 1. extract the scan from the PDF (PyMuPDF: doc[0].get_images() -> Pixmap -> PNG)
# 2. align neighbouring sheets (tools/align_sheets.py – adjust overlap strip coords)
# 3. cut tiles
python tools/make_tiles.py combined.png tiles/<name>
```

Then add a tile layer and its features in `app.js` / `data.js`.

## Source

- [Sheet 13](https://webadmin.pmc.gov.in/sites/default/files/DP-Plan/11-villages-section-28-maps/sheet-13-28-05-11-2026.PDF)
- [Sheet 14](https://webadmin.pmc.gov.in/sites/default/files/DP-Plan/11-villages-section-28-maps/sheet-14-28-05-11-2026.PDF)
- [Index sheet](https://webadmin.pmc.gov.in/sites/default/files/DP-Plan/11-villages-section-28-maps/index-sheet-28.PDF)
