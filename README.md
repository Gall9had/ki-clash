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

`viewer.html` works as a single file: open it straight from disk and it pulls the models from this GitHub repo (it needs an internet connection). When served with the repo, it reads `models/` instead.

The left panel is the roster. Each box is one character select icon. Each row inside it is a skin, and the chips are that skin's forms in order, with the first one as the base form. The star marks the default skin, and its base form is the icon's portrait. Drag chips to:

- reorder or move forms between skins,
- make a new skin (the "new skin" zone, or drop the chip on a character icon at the bottom),
- give a model its own icon (the "new character" zone),
- take it off the roster (Unassigned).

Double-click a name to rename it. The roster is saved in the browser. EXPORT downloads it as `kiclash-roster.json` and COPY JSON copies it, so it can go into the game.

To add a model, put the `.glb` in `models/` and add a line to `MODELS` at the top of the script in `viewer.html`.

## Stages

Pick a stage on the character select screen:

| Stage | File |
| --- | --- |
| Wasteland | built in code |
| West City | `stages/west_city.glb` |
| Island | `stages/island.glb` |

The stage models were compressed with [glTF-Transform](https://gltf-transform.dev/) (`optimize --compress meshopt --texture-compress webp`) to keep them under GitHub's file size limits. `lib/` holds the matching Three.js r128 `GLTFLoader` and meshopt decoder.

To add a stage, compress the `.glb` the same way, drop it in `stages/`, and add an entry to `STAGES` in `index.html`. Use `scale`, `x`, `y` and `z` to put the stage's fighting floor at height 0 near the centre.

## KI CLASH 2D (sprite fighter)

`fighter2d.html` is a separate 2D sprite fighter. It's one standalone file with every sprite inlined, so you can open it straight from disk with no server or internet.

- Modes: VS CPU (easy, normal or hard), 2 players on one keyboard or with gamepads, and Training (the dummy refills its health and your ki tops up).
- Goku and Vegeta, each with Base, Super Saiyan and Super Saiyan Blue forms. You transform mid-fight by spending ki.
- Moves: melee chains (Vegeta's directional combo hits come from his sheet), a rush barrage, air kicks, ki blasts and blast spam, and a beam you charge and release (Kamehameha, Galick Gun, and a full-charge Super Kamehameha or Final Flash). Pressing both buttons throws the Spirit Bomb or the Big Bang Attack. When two beams meet they lock into a beam clash, and both players mash to push.
- You can fly: jump again while in the air. Hold away from the opponent to block, and double-tap a direction to dash or back-dash.

| Action | P1 | P2 | Gamepad |
| --- | --- | --- | --- |
| Move / jump / duck | A D W S | Arrows | D-pad / stick |
| Melee (tap to chain, hold to barrage) | F | `,` or Num1 | X |
| Ki blast (tap) / beam (hold, release) | G | `.` or Num2 | Y |
| Charge ki | H | `/` or Num3 | B |
| Transform (1 ki bar) | R | `'` or Num0 | RB |
| Super sphere (2 ki bars) | F + G | `,` + `.` | X + Y |

Esc or P pauses the game.

### Sprite reference

`sprites2d.html` shows every action in the game and the exact atlas frames it plays, for each character and form. It also shows the auras, blasts, beam pieces and sphere effects each form uses. The frames where a hit can land are outlined in red, and each row has a preview playing at game speed. It's built from the same code as the game, so it always matches what the game does.

### Editing it

The source is in `2d/`. Don't edit `fighter2d.html` itself, because it's generated:

- `2d/game.html` is the game code. It has a placeholder where the sprite data goes.
- `2d/assets/` holds the in-game atlases: one strip per form, plus the effects sheets.
- `2d/reference/` holds the labelled sheets showing every animation.
- `2d/tools/anims_raw.json` maps each animation to its atlas frames. It was read off the labelled sheets by matching every labelled sprite to its frame in the atlas, pixel for pixel.
- `2d/tools/build.py` slices the atlases, works out a body anchor and a hand point for each frame, and writes `fighter2d.html` and `sprites2d.html`.

After you change anything, rebuild the file:

```sh
python3 2d/tools/build.py
```
