# Hadro redesign on the owner's Stitch screens: design

Status: written for the owner's approval. No app code has changed.

## Why
Repeated edits left the interface with seven stylesheets (1.1 MB) that override each other, and hid the two jobs people open Hadro for: **attendance** and **assignments**. Assignments took course list → course → tab; students could not find where to register attendance.

## Goals
- The app looks and behaves like the prototype "حاضرو · نموذج Stitch" (the owner's Stitch screens, 24 screens in three sizes, light and dark, four accents).
- One tap from anywhere to: start a lecture, assignments, register attendance.
- Every visible control does what its label says. Nothing reports success for work that did not happen.
- Phone, tablet and computer each get their own layout, not one stretched layout.

## Non-goals
- No database change, no new framework or build step, no change to voice recognition or attendance rules.
- Login, registration, team, messages, research, postgraduate and admin screens have no Stitch screen. They keep their current body inside the new frame until the owner approves designs for them.

## Would make this a failure
- A student cannot register attendance during the change.
- The live site changes before the owner has tried it on a phone.
- Voice grading becomes slower or less accurate.

## Approaches
1. **Restyle on top of the current CSS.** Fastest start, but it is what caused the damage: an eighth layer fighting seven.
2. **Rewrite the app.** Clean, but risks attendance, offline use, voice and years of rules in 9,000 lines.
3. **New screens beside the old ones, behind a switch (chosen, my call from the owner's priorities).** Data loading, permissions and server calls stay. Each screen is drawn again in new small files with one new stylesheet. The old look stays the default until the owner approves; then the old files go.

## Design rules
| Token | Light | Dark |
|---|---|---|
| frame-outer | `#16181D` | `#090A0D` |
| frame-inner | `#F6F5F1` | `#121419` |
| card / muted | `#FFFFFF` / `#ECEAE3` | `#1A1D24` / `#272C35` |
| border | `#E0DDD4` | `#2F3440` |
| ink / ink-muted | `#141519` / `#585C66` | `#F4F5F7` / `#A5ABB6` |

- Accents (accent, on-accent, light tint): lime `#C8F23A #141519 #EFF9C8` (default), blue `#2F5BEA #FFFFFF #E5ECFF`, amber `#D97706 #FFFFFF #FFF0D9`, emerald `#15803D #FFFFFF #E2F6EA`.
- White on amber is about 3.2:1, so amber buttons use bold text of at least 19 px or ink text `#141519`.
- Cairo 400/600/700/800. Radii 24 frame, 16 card, 12 control. Text at least 12 px (badges 11). Touch targets at least 44 px, 40 px on computer.
- Phone below 600 px, tablet 600–1023, computer from 1024: the app's present limits.
- App text is Modern Standard Arabic; the English interface keeps working through `i18n-en.js`.

## Navigation
- **Staff phone:** Today, Assignments, **Start** (raised centre), Courses, Schedule, plus a + for quick actions: attendance, new assignment, requests, ask Hader.
- **Staff tablet/computer:** side bar with Start on top, then Today, Assignments, Courses, Students, Schedule, Warnings, and by role Team, Messages, Research; assistant and account at the bottom.
- **Student:** Home, Assignments, **Register attendance** (raised centre), Absence, Grades. Schedule is reached from Home on the phone and has its own item on larger screens. The student app always opens on Home.
- Start means "return to the running lecture" while one is running.

## What the prototype shows but the server cannot do
These are left out, not faked. Adding them needs a database change and the owner's decision.
- Saving an assignment as a draft on the server.
- A late discount of 10% and "late with manual approval" (the server knows accept or close).
- Free conversation with the assistant. In the app it opens screens and answers from data already loaded.

## Safety
- `?ui=new` turns the new look on for that device, `?ui=old` turns it off. Default is old until the last phase.
- Each phase ends with all tests green, screenshots of each new screen in three sizes, light and dark, and the owner trying it on a phone. Reaching the live site needs the owner's yes each time.
- Offline opening and the 56 existing tests must keep passing.
