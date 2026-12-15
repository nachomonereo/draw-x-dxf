# DRAW-X // Hand-Sketch & Photo to 1:1 CNC .DXF Studio

**Live Web App (GitHub Pages):** [https://hersoewoodx.github.io/draw-x-dxf/](https://hersoewoodx.github.io/draw-x-dxf/)  
**GitHub Repository:** [https://github.com/hersoewoodx/draw-x-dxf](https://github.com/hersoewoodx/draw-x-dxf)  
**Collaboration:** **IAAC** (Institute for Advanced Architecture of Catalonia) × **HERSO** — European **eWoodX / CIRCULOOS** Project  
**Supported UI Languages:** English (`EN`) · Spanish (`ES`) · Dutch (`NL`)

DRAW-X is a standalone, zero-build, 100% client-side computer-vision and CAD web application (Vanilla ES Modules + Canvas + SVG + native 1:1 `.DXF` exporter), developed in collaboration between **IAAC (Institute for Advanced Architecture of Catalonia)** and **HERSO** within the European **eWoodX** project under the **CIRCULOOS** Horizon Europe programme. Workshop operators and designers can snap a photo or upload a hand-drawn sketch (marker or pencil, even on lined notebook paper or multi-part furniture elevations), lock real-world millimeter dimensions and corner angles directly on the drawing, and export or share a production-ready **1:1 `.DXF`** file for circular wood remanufacturing, CNC routing, and CAD.

---

## 1. Quick Start for Developers

No build tools, bundlers, external dependencies, or `npm install` are required — the entire vision and CAD engine runs locally in the browser.

### Project Files
| File | Role |
|---|---|
| `index.html` | Swiss-grid desktop workspace & ultra-minimal full-screen mobile UI (`01 Upload`, `02 Real Size`, `03 Quick Settings`, collapsible Pro/Developer drawer, `Plan / PDF` modal, `DXF Inspector` modal, and `SHARE / EXPORT` destination sheet). |
| `vision.js` | Client-side computer vision engine: local adaptive thresholding, Zhang-Suen skeleton T-joint/L-corner gap bridging for open pencil strokes, per-component morphological spur/speckle removal, topological frame air-cavity filtering, multi-scale corner & curve simplification, circle recognition, 4-point homography perspective warp, and G0-exact circular `ARC` + `LINE` fitting. |
| `dxf.js` | 1:1 millimeter CAD model builder, multi-layer ASCII `.DXF` R12/2000 generator (`POLYLINE` with Bulge `42`, native `CIRCLE` + center marks, `ARC`, `LINE`), `.DXF` parser/verifier, and interactive SVG technical blueprint renderer. |
| `app.js` | Main controller: trilingual `I18N` (`es`/`en`/`nl`), independent red-locked segment dimension solver, amber-locked vertex angle solver, multi-touch 2-finger pinch-to-zoom & pan, unified mobile Photo/CAD toggle, `localStorage` settings persistence, and native `SHARE` / Save `.DXF` / `.PDF` export. |
| `styles.css` | Architectural Swiss-grid styling (`#141414`, `#FFFFFF`, `#F5F1E8`, `#C83228`), high-legibility typography, touch hit zones, full-screen mobile workspace, and `@media print` A3 landscape blueprint rules. |
| `DRAW-X-OFFLINE.html` | Single self-contained offline HTML bundle (zero server required — opens directly via double-click on any PC). |
| `build-portable.ps1` | PowerShell packaging script that compiles `DRAW-X-OFFLINE.html` and builds `DRAW-X-PORTABLE.zip`. |
| `INICIAR-DRAW-X.bat` | One-click Windows launcher. |
| `INSTALAR-EN-ESCRITORIO.bat` | Copies the portable app to the Windows PC and creates a Desktop shortcut. |

### Run Locally
```bash
# Inside the drawing-to-dxf folder:
python -m http.server 8090
# Open http://localhost:8090/
```
*(On Windows, you can also simply double-click `DRAW-X-OFFLINE.html` or `INICIAR-DRAW-X.bat` without Python or internet.)*

### Deploy Updates to GitHub Pages
```bash
git clone https://github.com/hersoewoodx/draw-x-dxf.git
cd draw-x-dxf
# Verify JS syntax and rebuild offline/portable bundles:
node --check vision.js
node --check dxf.js
node --check app.js
powershell -ExecutionPolicy Bypass -File build-portable.ps1
git add -A
git commit -m "Describe your update"
git push origin main
```

---

## 2. Workshop Workflow (Desktop & Phone)

1. **Snap Photo or Upload Sketch**:
   - Click `UPLOAD OR TAKE PHOTO` (or `PHOTO` on mobile), drag & drop an image, or paste from clipboard (`Ctrl+V`).
   - Works with felt-tip marker drawings, graphite/charcoal pencil sketches, lined notebook paper, and multi-piece furniture sketches.
2. **Lock Real Dimensions & Corner Angles**:
   - Tap any edge or dimension badge directly on the softened tracing-paper drawing and enter its real measurement (`mm`, `cm`, or `m`).
   - The first measurement calibrates global 1:1 scale; subsequent measurements adjust individual edges independently. Every locked dimension turns **bold red (`#C83228`)** and stays strictly fixed while editing adjacent sides.
   - Tap any control vertex to set an exact interior angle (`45°`, `90°`, `120°`, `135°`, or custom degrees) — edited vertices highlight in **amber (`#E07A00`)** without accidental vertex dragging.
3. **Quick Settings**:
   - **`AUTO 90°`** — Rectifies orthogonal squares, rectangles, and L-shapes or preserves raw hand-drawn angles.
   - **`AUTO CIRCLE`** — Detects circular contours and exports native DXF `CIRCLE` entities with visible `+` center crosshairs.
   - **`ARCS & LINES (CAD CURVES)`** — Fits true circular arcs and straight lines to curved parts (exports DXF `POLYLINE` with bulge `42` or native `ARC` + `LINE` entities).
   - **`Fidelity (1–10)`** — Higher values add more control points along curves; lower values simplify strictly toward primary sharp corners.
   - **`Min curve angle` & `Close lines (tol.)`** — Fine-tune curve segmentation density and open-stroke gap bridging.
   - **Control Points & Deletion** — Use `+ Add point` (or double-click an edge) to insert a vertex; select any vertex or piece and press `Delete` (`Ctrl+Z` to undo). Deleted pieces remain excluded even when adjusting sliders.
4. **Full-Screen Mobile Mode**:
   - On phones and touch devices, settings stay tucked inside a slide-up bottom drawer (`⚙`) so the detected drawing fills the entire screen.
   - Supports **2-finger pinch-to-zoom**, **1-finger drag-to-pan**, direct tap-to-edit values, a top-left toggle dot to switch between **Light Photo + CAD** and **Clean CAD Sheet** in place, and a one-tap **`SHARE`** sheet (`Share to an App...`, `Save .DXF File`, or `Save .PDF Plan`).

---

## 3. 1:1 Multi-Layer `.DXF` Specification

All exported `.DXF` files use metric millimeter units (`$INSUNITS = 4`) with clean layer separation compatible with AutoCAD, Rhino, Fusion 360, VCarve, Aspire, and industrial CNC routers:

| Layer | Color | Contents |
|---|---|---|
| `01_CUT_EXTERIOR` | Blue (`5`) | Closed outer part contours (`POLYLINE`, `CIRCLE`, `ARC` / `LINE`). |
| `02_CUT_INTERIOR` | Red (`1`) | Interior cutouts, pockets, and through-holes. |
| `04_PART_LABELS` | Green (`3`) | Optional part numbers and overall millimeter bounding dimensions. |
| `05_CENTER_MARKS` | Amber (`30`) | Circle center `POINT` entities and `+` crosshair `LINE` marks. |
| `00_STOCK_BOARD` | Gray (`8`) | Optional `2440 × 1220 mm` reference stock sheet frame. |

---

## 4. Credits & European Research Context (`eWoodX` · `CIRCULOOS`)

This project was developed in collaboration between:
- **IAAC — Institute for Advanced Architecture of Catalonia** (Barcelona, Spain)
- **HERSO** (Circular Woodworkers, Netherlands)

Developed within the framework of the **eWoodX** project (*Extended Wood Remanufacturing for the CIRCULOOS Wood Pilot*), part of the European **CIRCULOOS** initiative funded under the European Union's **Horizon Europe** research and innovation programme, dedicated to scaling circular wood recovery, digital traceability, and accessible CAD/CNC remanufacturing workflows.

