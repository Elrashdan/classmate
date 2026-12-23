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
- No Stitch drawing exists for the messages list, admin log and requests, the whole-course attendance register, the shared-link page and the privacy page; they are built from the same components and shown to the owner first. Everything else is in `2026-12-22-hadro-stitch-inventory.md`, each row with its task.

**Correction (2026-12-22):** an earlier version said login, registration, research, postgraduate and admin had no Stitch screen. They do. The prototype only used 24 of the owner's screens. The whole inventory is in `claude_code_handoff.md` in the owner's Stitch export, and every screen there is in scope. These are, by export folder on the computer (1440×900): staff login 22, who are you 16, student login 15, register 14, account ready 13, recovery 12, move account to another phone 2, biometric gate 1, department admin 23, postgraduate home 21, papers and assignments 20, attendance 19, grades and thesis 18, thesis 6, research measurements 5, consent and survey 4, tour `tour_guide_*`. Student, sign-in and research screens also have a phone landscape size (844×390).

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
| frame-inner | `#F5F5F5` | `#121419` |
| card / muted | `#FFFFFF` / `#EAEAEA` | `#1A1D24` / `#22262F` |
| border | `#DEDEDE` | `#2B303B` |
| ink / ink-muted | `#141519` / `#585C66` | `#F4F5F7` / `#9CA3AF` |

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
- Marking a lecture as "late" or "absent with excuse" for one student (the server keeps present, manual or pending).
- Saving a student's check-in without internet to send later (the code expires; staff can scan a card without internet).
- Reading grades from a photo or PDF; import stays Excel.
- Exempting a student from a warning; changing warning limits, code change time or grace period from the admin policy tab; staff workload hours.
- A coursework grade typed directly for a student (grades belong to assignments), an absence excuse sent by the student.
- A written message to one student or to a chosen group of absentees. The app has warnings (`warning_notify`), not free messages, so the message window waits for the owner's decision and the warning window uses the present call.
- Inviting a student to a course by e-mail (adding by code works; inviting staff by e-mail works).
- Research paper drafts, meetings and reviewers for postgraduate students.
- University single sign-on on the login screen.
- Postgraduate attendance, assignments, grades and thesis progress: today the postgraduate page only signs in, keeps a profile and registers for courses.
- Research measurements shown as live numbers unless the app already records them.
- Free conversation with the assistant. In the app it opens screens and answers from data already loaded.

## Safety
- `?ui=new` turns the new look on for that device, `?ui=old` turns it off. Default is old until the last phase.
- Each phase ends with all tests green, screenshots of each new screen in three sizes, light and dark, and the owner trying it on a phone. Reaching the live site needs the owner's yes each time.
- Offline opening and the 56 existing tests must keep passing.

## Writing fields and backgrounds (measured in the pictures)

Page `#F5F5F5`, cards `#FFFFFF`. Writing fields are white with a `#DEDEDE` border, radius 12. The warm grey `#EAEAEA` is for fields of the assignment form, grade boxes and the phone student windows only. The export's code gives most fields the grey class, but its CSS library paints them white, so follow the pictures, not the class name. No other pale tone may appear in the new look.
