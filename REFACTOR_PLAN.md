# Relationship Atlas refactor

Start from V6 on `main` (reviewed at `b890ab6`). Keep the current design, character data and interactions. The one intended behaviour change is the focus camera fix below. Keep each step independently reviewable and run the checks after each extraction.

## 1. Establish a baseline and fix focus

- Run `npm.cmd run typecheck`, `npm.cmd run validate` and `npm.cmd run build -- --outDir dist/refactor`. The separate output directory preserves the saved V4–V6 prototypes. Avoid `npm run prototype` during this work because it clears the default build directory and writes to the V4 filename.
- Capture the current overview, Anastasia's dossier and a relationship dossier at desktop and phone widths. Use the same viewport, data, fonts and avatar availability for comparisons. With default filters the overview has 99 characters, 93 relationship records and 87 drawn curves.
- Reproduce at 1440 × 900 with default filters. Press `/`, search for Anastasia, press Enter, click **Focus circle**, then **Exit focus**. V6 fits all 99 characters when only six are visible. On exit it fits those six and leaves 84 of the 99 off-screen.
- In `src/components/GraphCanvas.tsx` around lines 909–917, the delayed callback captures the previous render's nodes. The focus ref then prevents the updated nodes from triggering a correction. Fit once when the layout for the requested view is ready. Keep explicit search centring higher priority when a search also exits focus. Avoid arbitrary delays and repeated fitting on force ticks or dragging.
- Verify that focus frames the six characters and exit restores the full overview. Repeat using the focus banner, Escape and Fit all. Test switching focus quickly and searching outside the focused group. Add a regression check for the stale camera target.

## 2. Extract the graph calculations first

`src/components/GraphCanvas.tsx` is 1,594 lines. Keep it as the component that connects the graph state, input handlers and SVG layers. Suggested files under `src/components/graph/` follow. Line references are for the original V6 file.

| File | Responsibility |
| --- | --- |
| `types.ts` | Shared node and link types. Merge the identical cluster badge and specification interfaces. |
| `clusters.ts` | Group definitions, district mapping and force targets, currently around lines 89–256. Keep existing colours and coordinates. |
| `layout.ts` | Node sizing, ring placement, clustered positions and portrait rotation, around lines 244–444 and 486–500. |
| `relationships.ts` | Pair grouping, curve geometry and highlighting, around lines 445–484 and 1009–1071. |
| `annotations.ts` | Selected name placement, label visibility and collision checks for the small relationship symbols, around lines 1073–1150. |

Move existing algorithms before simplifying them. Test that reversing a relationship preserves the curve, two perspectives of one type share a line, different types stay separate, and portrait rotation swaps both positions and ellipse radii. Keep individual records available to the simulation, text labels and dossiers.

## 3. Separate graph behaviour and rendering

- Extract `useGraphLayout` for the position cache, pinned nodes, layout switching, reset and D3 simulation. Stop old simulations on cleanup. Reuse link construction where possible, accounting for D3 mutating link endpoints.
- Extract `useGraphCamera` for pan, zoom, fit, centring and animation cleanup. Review the delayed requests in `src/App.tsx` alongside this hook. A stale request must never override a newer selection or manual pan.
- Isolate pointer handling for click versus drag. Preserve pointer capture, the four-pixel threshold, pinning and the rule that selecting a visible portrait leaves the camera alone unless the dossier would cover it.
- Extract SVG layers in their current paint order so names and symbols stay readable. Keep group ellipses, curves, portraits, name pills, relationship symbols and the gold selection ring in that order. Keep keyboard activation, hover and image fallbacks. Avoid splitting tiny elements into separate files.

## 4. Separate the dossiers and simplify shared data

- Split the 437-line `src/components/InspectorDrawer.tsx` into a small selection wrapper, `CharacterDossier`, `RelationshipDossier` and shared `AvatarCircle` and `HeartMeter` components. Move pair lookup and ordering out of the inline function inside the relationship JSX. Keep the selected perspective first and reset the active tab when changing characters.
- Consolidate relationship definitions from `src/components/Icons.tsx` and `src/data/constants.ts`. Preserve V6's distinct map, legend and dossier icon and colour choices as explicit variants. Derive the enabled set from the same eight keys and keep the existing legend order. Remove unused universe badge fields only after checking all references.
- Extract the visible-graph calculation from `src/App.tsx` into a pure function. Build district membership once per filter change. Preserve the current inclusion of directly connected neighbours, owner filtering, mentioned characters, solo characters and focus behaviour. Leave the dataset intact.

## Acceptance checks

- Type checking, dataset validation and the isolated production build pass. The project currently has no test script. Use small tests for the pure functions and record the interaction checks performed.
- Compare the same screens before and after at 1440 × 900, 548 × 840 and 390 × 840. At 548px the footer should retain five items above three. Check **Show all** with a dossier open.
- Exercise both layouts, drag and reset, zoom and pan, search, focus and exit, relationship filters, text labels, keyboard selection, all three character tabs and both directions of a relationship.
- Report the files changed, test results and any remaining issues. Leave the earlier prototype branches, standalone exports, deployment configuration and visual design untouched.
