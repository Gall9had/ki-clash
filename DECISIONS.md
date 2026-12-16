# KI CLASH: decisions so far

Everything settled for the game up to 16 Dec 2026, gathered from our conversations. Open questions are listed at the end.

## Working rules

- **No phone or mobile versions**, for this or any project, unless you ask for one. Existing mobile code stays in place, untouched.
- **Deliverables come as the HTML file itself**, never a zip of the project.
- **Look before changing:** when a fix touches many models, render every case first so you can review them together.
- **Leave alone what already looks right:** only change the costumes and forms that actually show the problem.
- **Judge by eye, not by measurement:** a model should look right. Matching eye heights or chin heights exactly doesn't matter.

## Art direction

- **FighterZ (DBFZ) models are the house style.** Xenoverse 2 models don't fit in, and Goku's Xenoverse and Sparking Zero models were removed. Whether they go for the other characters is still open.
- **BT3 models stay as a retro skin.** Their mismatched PS2 look is part of the charm. Goku's BT3 halos were removed.
- **Every form should look like base transforming:** skin, clothing and belt colours match across a costume's forms, so nothing jumps when he powers up.
- **Eyebrows always match the hair colour** of each form.
- **Swap whole heads, not faces.** Every costume uses the same FighterZ head for each form, so faces are consistent.
- **SSJ4 is always shirtless.** On the other costumes it's the SSJ4 upper body on that costume's legs. The SSJ4 sash and wristbands take the costume's own colours.
- **Tails must move like real tails:** they drag behind motion, swing with momentum and settle back. This isn't built yet.

## Roster structure

- **Slot:** one icon on character select. Each slot has a **default costume** and **its own list of forms**. Example: the GT Goku slot is base, SSJ, SSJ2, SSJ3 and SSJ4.
- **Costumes are open to every slot:** any costume can be worn on any slot. A slot keeps its form when you change costume. If the costume doesn't have that form, it shows the slot's own model.
- **The roster editor in `viewer.html` decides what's in the game.** It exports `kiclash-roster.json` for the game to read.
- **Space-saving storage:** costume × form models are stored as shared headless bodies plus one small head per form (`models/parts/`), joined when they load.

## Goku

**Forms:** Base, Kaioken, Partial SSJ, SSJ, SSJ2, SSJ3, SSG, SSB, SSB Kaioken (blue Kaioken), UI Sign, MUI and SSJ4.

- **Partial SSJ is only a transition:** it shows mid-transformation, starts in the old form's hair colour and switches to the new form's colour partway through. Examples:
  - Base → SSJ stays black until the end.
  - SSJ → SSJ2 is gold.
  - SSJ → SSG starts gold and turns red partway.
- **Kaioken is its own form:** the base form in Kaioken colours (pink skin, red wash over the outfit), on every costume.
- **UI Sign and MUI are available on every costume** except Daima and BT3. Their heads come whole from the Whis Gi UI and MUI models.
- **Golden SSJ4 is kept but not in the game** until we decide where it goes.
- **Daima SSJ4 is meant to look the way it does.**

**Costumes:**

| Costume | Forms | Notes |
|---|---|---|
| GOKU (DBFZ gi) | all | default costume |
| Saiyan Saga | all | painted onto the DBFZ forms (Kame chest, King Kai back) |
| Capsule Corp | all | the real CC SSB outfit, not a repaint; the gi's blue parts are black |
| Battle Suit | all | |
| SAB | all | no coat skirt on SSJ4, gi pants instead; jacket on or taken off before the fight is undecided |
| Whis Gi | all | matches the rest; no mirroring of hair or symbol |
| Daima | base, SSJ, SSJ3, SSJ4 | hair matches the other SSJ and SSJ3 hair |
| GT | base, SSJ, SSJ2, SSJ3, SSJ4, UI Sign, MUI | GT slot: base to SSJ4, using the standalone GT SSJ4; the blue belt sits under the gi top; the torn-looking gi top stays |
| Xeno | base, SSJ, SSJ2, SSJ3, SSJ4, UI Sign, MUI | Xeno SSJ4 has red forearm fur and gold eyes |
| Grand Priest | all | new costume |
| Yardrat | all | |
| Torn Gi | all | formerly "SSGSS UI God"; keeps its ripped pieces |
| Battle Damage | all | its own costume, since its shirt rip is different |
| BT3 / BT3 Early | base (+ SSJ on BT3) | retro look, no halos; Early is folded in as a costume |

- **Removed:** Goku's Xenoverse and Sparking Zero models, the extra forms except UI, and "UI (my version)". The armoured Battle Suit variant is in `archive/`.

**Neck and face fixes (this week):**

- The FighterZ head is lowered 0.024 on the 61 forms where the neck cut showed:
  - every form of CC, Battle Suit, Whis Gi, Battle Damage and GT,
  - base-costume UI/MUI,
  - SSJ2/UI/MUI on Torn Gi and Yardrat,
  - UI/MUI on Xeno,
  - Grand Priest SSJ2.
- No patches or skin-coloured tubes at the neck. Your rule: if it doesn't fit, it doesn't go in.
- The face's tone is lifted to match the neck on 49 forms. UI/MUI, Grand Priest, SAB, Yardrat and Xeno looked right already and were left as they are.

## Other characters

- **Vegeta:** the Whis Armor multi-form model is the keeper, and it still needs its Whis symbol on the chest plate. The separate DBFZ Vegeta was unneeded. He's next in line for the costume treatment Goku got.
- **Gohan Black** (not Goku Black): you liked Rosé's brighter pink with the new shading, and left it as it is.
- **Gohan:**
  - Beast Gohan gets Gohan Black's skin tone, with brows matched to his hair.
  - The teen Beast upload became **SSJ2 Teen Gohan** in Super Saiyan colours.
  - Teen Gohan also has no-cape base, SSJ and SSJ2.
  - The BT3 Gohans were split into separate skins.
- **Gogeta:** the model that came with Kamehameha pieces was the problem.
- **Jiren** was only added in case; he stays out.
- **Naruto** stays in the files.
- **Dragon Fist** is an ultimate move, not a character.
- **XPS characters** were deleted, since they had broken eyes and better versions exist. They can be restored from git history if wanted.
- **Kept but not used:** the blinking face sets.
- **Classic fighters:** the old built-in fighters become alternate costumes:
  - Kaito for Goku
  - Vex for Vegeta
  - Riven for Gohan
  - Gorr for Piccolo
  - Nyx for Frieza
- **Approach:** new character mods are done one character at a time.

## In the game (`index.html`)

- **Goku is playable as his 3D model,** with Kaito as the CLASSIC costume. The stick figure runs the moves underneath and drives the model's skeleton.
- **Goku powers up through his real chain:** SSJ → SSJ2 → SSJ3 → SSG → SSB, one press per step; pressing at SSB powers down. Classic Kaito keeps Super Spirit 1–3.
  - Costs and drain: SSJ 1 bar (drain 10), SSJ2 1 bar (17.5), SSJ3 2 bars (24), SSG 1 bar (12; calm god ki), SSB 2 bars (20).
  - Partial SSJ shows during every power-up, as decided: its hair starts in the old form's colour and switches to the new one partway; from base it stays black and snaps at the end.
- **The game doesn't use the costume system yet:** Goku plays in the DBFZ gi. The viewer's costumes come in later.
- **Damage states (planned):** damaged gis like Torn Gi and Battle Damage could appear when a fighter takes enough damage, instead of only being picked.
- **Stages:** Wasteland, West City, Island, Space, Galactic Arena, Destroyed Planet and World Tournament.

## Open questions

- **Damage-state cut-offs:** one stage at 50% HP, or two (around 60% and 30%)?
- **SAB jacket:** keep it on all fight, or play an animation of taking it off first?
- **Remove the Xenoverse and Sparking Zero models from the other characters too,** or only Goku's?
- **Battle Damage SSJ4:** the "legs cut off" issue is waiting on your call.
- **Where Golden SSJ4 goes.**
- **Remaining Goku mods** to import, then Vegeta.
