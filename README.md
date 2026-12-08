# KI CLASH

Arena fighter prototype that runs in the browser, built on Three.js r128.

## Play

The 3D stages are loaded from `stages/`, which browsers block when the page is opened straight from disk. Serve the folder over http instead:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

GitHub Pages works too. Opened as a plain file, only the Wasteland stage is available.

## Model viewer and roster editor

`viewer.html` works as a single file: open it straight from disk and it pulls the models from this GitHub repo, which needs an internet connection and the repo to be public. When served with the repo, it reads `models/` instead. To use models from your own computer (offline, or with the repo private), click LOAD MODELS and pick the folder, or drag the folder or `.glb` files onto the page. Files the viewer doesn't know appear under Unassigned.

The left panel is the roster. Each box is one character select icon. Each row inside it is a skin, and the chips are that skin's forms in order, with the first one as the base form. The star marks the default skin, and its base form is the icon's portrait. Drag chips to:

- reorder or move forms between skins,
- make a new skin (the "new skin" zone, or drop the chip on a character icon at the bottom),
- give a model its own icon (the "new character" zone),
- take it off the roster (Unassigned).

Double-click a name to rename it. The roster is saved in the browser. EXPORT downloads it as `kiclash-roster.json` and COPY JSON copies it, so it can go into the game.

To add a model, put the `.glb` in `models/` and add a line to `MODELS` at the top of the script in `viewer.html`.

The costume × form Goku models (Capsule Corp, Battle Suit, SAB, GT, Xeno, Whis Gi and DBFZ UI/MUI) are stored split in `models/parts/`: one shared headless body per costume look (`body_<hash>.glb`) plus a small `head_<model>.glb` per form. The viewer joins them when it loads, so these models still go by their usual names. `tools/split_parts.mjs` makes the split; the `PARTS` table in `viewer.html` maps each model to its body. When loading models from your computer, include the `parts` folder.

## Costumes

A costume is a recipe in `COSTUMES` in `viewer.html`, not a model: the symbols for the chest and back gi emblems (images in `costumes/<character>/`) plus optional colour swaps. When a form loads, the viewer paints the recipe onto that form's texture sheet, so every costume works on every form of the character. The Goku forms carry blank emblem circles, and the chest emblem is its own piece (material `Outfit_Chest`) so chest and back can differ. Each character box in the roster editor has COSTUMES toggles for which costumes that slot offers.

## Stages

Pick a stage on the character select screen:

| Stage | File |
| --- | --- |
| Wasteland | built in code |
| West City | `stages/west_city.glb` |
| Island | `stages/island.glb` |

The stage models were compressed with [glTF-Transform](https://gltf-transform.dev/) (`optimize --compress meshopt --texture-compress webp`) to keep them under GitHub's file size limits. `lib/` holds the matching Three.js r128 `GLTFLoader` and meshopt decoder.

To add a stage, compress the `.glb` the same way, drop it in `stages/`, and add an entry to `STAGES` in `index.html`. Use `scale`, `x`, `y` and `z` to put the stage's fighting floor at height 0 near the centre.
