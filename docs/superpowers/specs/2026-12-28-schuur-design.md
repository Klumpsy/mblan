# MBLAN: de schuur (redesign)

Approved in conversation by Bart on 2026-12-28 (mockup walked through and signed off, "then you can start building").

## Why
Hype before the LAN, convenience during, reliving old editions after.

## What
- `/` is a 3D barn. Every edition is its own world around the same barn: own colours, type, scenery and game. You pick the edition outside only.
- "Ik doe mee" walks you through the door, behind Arti, into the barn. Inside is the menu: Programma, Toernooien, Editiespel, Foto's, Pizza, Ranglijst, Prijzenkast, Nieuws. The same items are always in a plain bar at the bottom.
- The interior follows the real barn (2024 photos): concrete, brick columns, dark trusses, orange tarp with screen, pallet desks, party bulbs.
- Prijzenkast: one shelf per edition, all editions visible from any barn.
- Dark gamer style everywhere: cut corners, two neon colours per edition. No pixel look, no white cards.
- Movement starts and stops softly, and never follows the mouse inside.

## Rules
- Nothing already stored may be lost. Migrations only add; no column or row is dropped.
- A game belongs to one edition. While that edition is active its results count. Once archived the ranking is locked and later runs go to a separate replay board.
- Photos, names and scores stay behind login.
- Returning visitors skip the walk. `prefers-reduced-motion` skips all movement. No WebGL2: still image plus the normal menu.
- Real data only. Empty states say so.
- `master` auto-deploys: work stays on `feature/schuur` until Bart has checked it locally and live data is backed up.

## Approaches considered
1. Every edition its own world (chosen). 2. One new style, editions differ in colour only: that is today's site. 3. New front, old inside: the pages used all weekend would stay dated.

## Order
1. Scores, maze and trophies. 2. Barn as front page and hub with real data. 3. Remaining pages in the new style. 4. Archive filled with live data.

## Decisions made by the builder
three.js, loaded only on the barn page. MBLAN24 and MBLAN25 get no game. Trophies come from concluded tournaments automatically and can be added by hand.
