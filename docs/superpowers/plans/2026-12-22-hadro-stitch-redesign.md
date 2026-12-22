# Hadro Stitch Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Draw Hadro's staff and student screens again as the owner's Stitch design, with every control working, without touching data or rules.

**Architecture:** New renderers in `hx/` receive a context object from `staff.html` and `index.html`, whose data loading and server calls stay. One stylesheet, `hx/hx.css`, scoped under `.hx`. A per-device switch picks old or new; unconverted screens show their old body inside the new frame.

**Tech Stack:** Vanilla HTML/CSS/JS, Supabase, service worker, `node:test` with Playwright.

**Spec:** `docs/superpowers/specs/2026-12-22-hadro-stitch-redesign-design.md`

## Global Constraints
- Look and wording come from the prototype artifact "حاضرو · نموذج Stitch". Open the matching screen in all three sizes before drawing it; values come from the spec's tables, never by eye.
- No change to `schema.sql`, `migrations/`, `supabase/` or `voice.js`. No new dependency or build step.
- Every selector in `hx/hx.css` starts with `.hx ` (old rules such as `.screen button` outrank a single class). No `!important`, except reduced motion.
- No text under 12 px (badges 11). Targets at least 44 px, 40 px from 1024 px wide.
- New Arabic strings get an entry in `i18n-en.js` in the same commit. Names use `esc()`; links use logical CSS so English (ltr) works.
- A toast that reports success is shown only after the server call resolved.
- Each new or changed asset gets a new `?v=bNNN` in the page **and** in `sw.js` `LOCAL`, and `CACHE` is raised.
- Test command: `node --test tests/*.test.js`. Baseline: 56 pass.
- Never push to `main` without the owner's yes for that phase.

## Review Focus
1. Network drops while publishing a task or saving a grade → the text stays, an error with retry appears, no success toast. (Tasks 5, 7)
2. A lecturer with no course, or a course with no students → empty states that lead to the next step, no blank screen. (Tasks 4, 8)
3. Double tap on publish or accept → one server call. (Tasks 5, 6)
4. Phone Back button from a dialog or grading → closes that layer and returns to the same list position. (Tasks 2, 7)
5. Very long course and student names, and English → no sideways overflow at 320 px. (Tasks 3, 10)

## File structure
| File | Responsibility |
|---|---|
| `hx/hx.css` | Tokens, components, frame, screens. The only new stylesheet |
| `hx/ui.js` | `HX`: switch, frame, dialog, calendar, swipe, shared pieces |
| `hx/tasks.js` | Staff assignments: model, list, create, requests, release |
| `hx/grade.js` | Skin of the work viewer, grade sheet and voice panel |
| `hx/live.js` | Start sheet, running lecture, projector |
| `hx/staff.js` | Today, courses, course, students, warnings, schedule, settings, assistant |
| `hx/student.js` | All student screens |
| `tests/hx-*.test.js` | Tests per area; `tests/hx-buttons.test.js` presses everything |

---

## Phase 1: the new frame

### Task 1: Switch, tokens and components
**Files:** Create `hx/hx.css`, `hx/ui.js`, `tests/hx-ui.test.js`. Modify `staff.html` and `index.html` heads, `sw.js`.

**Interfaces — Produces:**
- `HX.on: boolean`: from `?ui=new|old`, else `localStorage.cm_ui === "new"`, else false. When true, `<html>` has class `hx`.
- `HX.look({dark?: boolean, accent?: "lime"|"blue"|"amber"|"emerald"}): void`: stores `cm_theme` and `cm_hx_acc`, applies at once.
- `HX.dialog({title, body, actions: [{t, primary?, danger?, run: () => Promise<boolean|void>}]}): {el, close}`: bottom sheet below 600 px, centred above. Focus stays inside, Esc and Back close it. A button is disabled while its `run` is pending; the dialog closes unless `run` returns false or throws, and a throw shows its message inside the dialog.
- `HX.calendar({value: Date, lectures: Date[], onPick(date: Date)}): HTMLElement`; `HX.swipe(el, onDone)`, also usable by keyboard (Enter).
- `HX.empty({title, sub, action?: {t, attr}}): string`, `HX.badge(kind: "ok"|"warn"|"bad"|"info"|"mute", text): string`.

- [ ] **Step 1: Failing tests** in `tests/hx-ui.test.js`:
  - `"default is the old look"`: open `staff.html`; `html` lacks class `hx`.
  - `"?ui=new is remembered"`: open with it, then `staff.html` without it; class `hx` present. `?ui=old` clears it.
  - `"dialog: a double click runs once"`: action with a 200 ms promise, `dblclick()`; counter is 1.
  - `"dialog: a failed action keeps what was typed"`: `run` throws `{message:"x"}`; dialog visible, input value unchanged, text "x" visible.
  - `"dialog: Back closes it"`: `history.back()`; dialog gone, URL unchanged.
  - `"accent applies at once"`: `HX.look({accent:"blue"})`; computed `--accent` is `#2F5BEA`.
- [ ] **Step 2:** `node --test tests/hx-ui.test.js` → fails, `HX` undefined.
- [ ] **Step 3:** Implement. Reuse the history handling at `hd.js:305-319` instead of adding a second one. Load Cairo with the page's present font link pattern. Icons are inline SVG in `HX.icon(name)`, not an icon font: the font shows words when offline.
- [ ] **Step 4:** Full suite → 62 pass (56 + 6).
- [ ] **Step 5:** Commit "Add the switch, tokens and shared pieces of the new look".

### Task 2: Staff and student frame
**Files:** Modify `hx/ui.js`, `hx/hx.css`, `staff.html` (`sShell` 1583, `sGo` 1676, `sNavOn` 1560, `render` 1866), `index.html` (`stShell` 1514, `stab` 1127). Create `tests/hx-shell.test.js`.

**Interfaces — Consumes:** `HX.on`, `HX.dialog`. **Produces:**
- `HX.shell(o): string`, same `o` as `H.shell`. Keeps `.app`, `main#hdMain`, `.pg`, `.nav`, `header.top` and `[data-sgo]`/`[data-stab]`: the fast path of `render()` finds them.
- `sGo(g)` also accepts `"tasks" | "new" | "requests" | "students" | "warnings"`; `view` gains `"tasks"`.
- `HX.quick(items: {t, icon, attr}[]): string`.

- [ ] **Step 1: Failing tests:**
  - `"assignments are one tap from every staff screen"`: at 390, 834 and 1440 wide, from home, courses, timetable and profile, one click on "التكليفات" gives `history.state.v === "tasks"`.
  - `"quick action opens a new assignment"` at 390 and 834: + then "تكليف جديد" → the field labelled "عنوان التكليف" is visible.
  - `"student opens on Home"`: `localStorage.cm_stab="grades"`, open `index.html?ui=new` as a student → "الرئيسية" has `aria-current="page"`.
  - `"Back returns to the previous screen and scroll position"`.
  - Extend `tests/routes.test.js` with the same screens at `?ui=new`.
- [ ] **Step 2:** Add student fixtures to `tests/support/mock-supabase.js`: option `student: true` sets `cm_token` and answers `student_home`, `student_tasks`, `student_timetable`, `student_notifications`, in the shapes read at `index.html:638` and `:1627`. Run → tests fail on navigation.
- [ ] **Step 3:** Implement. In the new look, `"tasks"` and `"new"` show the old assignments body until Tasks 4 and 5.
- [ ] **Step 4:** Full suite passes. Save screenshots with `SHOTS=<dir>` and compare the frame with the prototype.
- [ ] **Step 5:** Commit "Put staff and student screens in the new frame".

### Task 3: The test that presses every button
**Files:** Create `tests/hx-buttons.test.js`, `tests/support/press.js`.

**Interfaces — Produces:** `pressAll(page, {screen, skip?: RegExp}): Promise<{dead: string[], covered: string[], errors: string[]}>`. It reopens the screen for each visible enabled control, clicks its centre and compares DOM, URL, form values and server calls before and after. *Covered* means `elementFromPoint` at the centre is outside the control.

- [ ] **Step 1:** Self-test on a small inline page: one dead button, one under an overlay, one that works → exactly the first two are reported.
- [ ] **Step 2:** Implement, then run on every new screen at the three sizes. Expected: `dead`, `covered` and `errors` are empty. Already selected options are allowed (`aria-pressed`, `aria-selected`, `aria-current`).
- [ ] **Step 3:** Add `"no sideways overflow"` at 320 px with a 70-letter course name, in Arabic and with `?lang=en`.
- [ ] **Step 4:** Commit. Each later task adds its screens to this list.

**Gate 1:** screenshots to the owner; on their yes, push. Only devices opened with `?ui=new` see it.

---

## Phase 2: assignments

### Every task from here: nothing in the design left out
`docs/superpowers/specs/2026-12-22-hadro-stitch-inventory.md` lists each screen, window, menu and tab of the owner's design with its task. A task is complete only when every row carrying its number is built, or listed in the spec as something the server cannot do. Compare each finished screen with its picture, side by side, in every size drawn, phone on its side (844×390) included. The section "Details inside the screens" of the same file lists states and small controls that a picture does not show; each needs a test in its task.

### Task 4: One list for all courses
**Files:** Create `hx/tasks.js`, `tests/hx-tasks.test.js`. Modify `staff.html`.

**Interfaces — Produces:**
- `HXT.build(tasks, subs, appeals, petitions, now): Row[]`, `Row = {id, cid, course, title, max, due, mode, parts, state, n, submitted, graded, appeals, petitions}`.
- `state`: `published` when `released`; else `ready` when every expected or submitted work has a grade and at least one has; else `grade` when there is ungraded work, or a manual task is past its date; else `collecting`.
- `HXT.sort(rows)`: grade, ready, collecting, published; oldest due date first inside each.
- `HXT.mount(ctx)`, `ctx = {sb, rpc, courses(), inTerm(row), openTask(cid, tid), openGrader(cid, tid, code?), openVoice(cid, tid), toast, showErr}`.

- [ ] **Step 1: Failing unit tests** for `build` (one per state, plus a split task with one part graded = `grade`) and `sort`.
- [ ] **Step 2: Failing browser tests:** `"tab counts equal the rows they show"` for each tab; `"no course yet"` → text "أضف أول مادة" and its button opens the new-course sheet; `"feed fails"` → error with "أعد المحاولة".
- [ ] **Step 3:** Implement. `staff_task_board` lists only tasks that already have a grade, so read `tasks` and the light submission columns for the active courses with `CM.fetchAll`, like `loadCourse0`. Desktop: list beside details. Tablet: cards over the grade table. Phone: cards that open the task.
- [ ] **Step 4:** Suite and `pressAll` pass. Commit "Show the assignments of all courses in one list".

### Task 4b: The rest of the frame
Phase 1 built the bars and the round button; the design also draws these around every screen.
**Files:** Modify `hx/ui.js`, `hx/hx.css`, `staff.html`, `index.html`, `tests/hx-shell.test.js`.

- [ ] **Step 0: Failing test** `"colours are the owner's"`: phase 1 used slightly different dark greys and status colours. Set them to the design: dark muted `#22262F`, border `#2B303B`, muted text `#9CA3AF`, dark lime tint `#1E280B`; dark accents blue `#7D9EFF`/`#141F3D`, amber `#FFB45E`/`#2D1D08`, emerald `#6EE7B7`/`#0E291A`; light status text `#B45309`, `#B91C1C`, `#1D4ED8`. Keep the design's value unless measured contrast is below 4.5:1, and write down each exception.
- [ ] **Step 1: Failing tests:** `"More opens a sheet"` on the phone: warnings, team, messages, research, courses, with their counts (`moreSheet`); `"account menu"`: profile, settings, department admin for those allowed, sign out (`accountMenu`); `"notifications panel"` opens beside the page on tablet and computer, as a sheet on the phone, and its count equals the unread rows (`notificationsPanel`, `notifModal`); `"Hader opens over any screen and closes back to it"` with three quick jobs for that screen (`haderSpotlightModal`; its answers come in Task 14); `"phone on its side"`: at 844×390 the page scrolls, nothing is covered by the bar; `"loading, empty and error"` each have one shared shape, used by every later task.
- [ ] **Step 2:** Implement, `pressAll` at 844×390 too, commit "Complete the frame: More, account, notifications, Hader".

### Task 5: New assignment
**Files:** Modify `hx/tasks.js`, `staff.html` (`wireTaskForm` 3514–3580), `tests/hx-tasks.test.js`.

**Interfaces — Produces:** `saveTask(cid, form, existing?): Promise<string>` taken out of `wireTaskForm` and used by both looks, with the same calls in the same order. `HXT.create({cid?, tid?})`.

- [ ] **Step 1: Failing tests:** `"publish creates it once and shows it first"`: fill the title, double-click publish → one `create_task` with that title, and the row is first; `"parts must be complete"`: parts 30 + 70 set the total to 100, an empty part name is marked and nothing is sent; `"due date comes from the calendar"`: pick next month's 4th at 21:00 → that ISO time in `p_due`; `"publishing offline keeps the form"`: `failRpc:["create_task"]` → title still there, error shown, no success toast; `"leaving with text asks first"`.
- [ ] **Step 2:** Move the save code first, run the old tests, then build the screen. Late choices are only the server's two: accept and mark late, or close. Phone sheets from the design: course, date with lecture dots, publish by swipe, leave (keep or discard). Editing uses the same form.
- [ ] **Step 3:** Suite and `pressAll` pass. Commit "Add the new assignment screen".

### Task 6: Appeals, petitions and announcing grades
**Files:** Modify `hx/tasks.js`, `tests/hx-tasks.test.js`.

- [ ] **Step 1: Failing tests:** `"accept needs a grade from 0 to the maximum"`: 101 → "اكتب رقمًا من 0 إلى 100" and no call; 80 → `appeal_decide {p_accept:true, p_grade:80}` once, count falls by one; `"reject needs a reason"` → `p_reply` holds it; `"petition accept asks until when"` → `petition_decide` with `p_until`; `"announce asks, then shows the new state"` → `set_task_released {p_released:true}` and the row becomes `published`.
- [ ] **Step 1b: Failing tests:** `"attachment opens beside the decision"` with zoom, and the student's previous works in the same window with a way back; `"assignment menu"`: edit, extend 48 hours, open the sheet, delete, the last one asks first.
- [ ] **Step 2:** Implement with `appeal_decide`, `petition_decide`, `set_task_released`. The server has no undo for a decision, so ask before sending and show no Undo, unlike the prototype.
- [ ] **Step 3:** Suite and `pressAll` pass. Commit "Add requests and announcing grades".

### Task 7: Grading, grade sheet and voice panel
**Files:** Create `hx/grade.js`, `tests/hx-grade.test.js`. Modify `staff.html` render functions only (`drawGrader`, `gbHtml`, voice panel markup).

- [ ] **Step 1: Failing tests:** `"approve saves and moves to the next student"`; `"a failed save stays on the same student"` with the grade still in the box; `"Back from the viewer returns to the same list position"`; `"unsaved sheet changes are counted"`: change 2 → "تغييران لم يُحفظا".
- [ ] **Step 1b: Failing tests:** `"phone sheet is circles"`: one circle per assignment, tap opens its grade and note; `"column menu sorts and filters"`; `"import shows what it read before saving"` and export to Excel and PDF from the same window; `"previous works open with a quick note"`; `"split voice fills each part"`.
- [ ] **Step 2:** Run `tests/voice*.test.js` in both looks: the same tests, same timings. They must pass without editing them.
- [ ] **Step 3:** Implement the skin. Keep every id and `data-` name that `voice.js` and the voice code read.
- [ ] **Step 4:** Suite and `pressAll` pass. Commit "Restyle grading, the grade sheet and voice".

**Gate 2:** the owner grades one real assignment by hand and one by voice, on their phone.

---

## Phase 3: attendance for staff

### Task 8: Start and running lecture
**Files:** Create `hx/live.js`, `tests/hx-live.test.js`. Modify `staff.html` (`renderSession` 2169, `_renderLive`).

- [ ] **Step 1: Failing tests:** `"start from any screen"`: Start → course → start → `start_session` with that course; `"location refused"` → the two choices the app has today, retry or start without checking; `"no students"` → button to upload the list, Start disabled; `"while running, Start returns to it"`; `"manual registration"` → `mark_manual` and the counter rises after the answer; `"ending needs a full swipe"`: half a swipe sends nothing.
- [ ] **Step 1b: Failing tests:** `"start window picks the lecture due now from the schedule"`; `"live list opens and marks a student"` (`rosterModal`); `"scan a student card without internet"` (`scannerModal`, over the present `scan_student`).
- [ ] **Step 2:** Implement; the code and QR timers (`fetchCode`, `fetchQr`, `tick`) stay as they are.
- [ ] **Step 3:** Suite and `pressAll` pass. Commit "Restyle starting and running a lecture".

### Task 9: Projector
**Files:** Modify `hx/live.js`, `tests/hx-live.test.js`.

- [ ] **Step 1: Failing tests:** at 1920×1080 the QR is at least 480 px wide and the code at least 96 px high; the QR stays dark on white in dark mode; when a new code cannot be fetched for 30 s a visible notice says so.
- [ ] **Step 2:** Implement, suite passes, commit "Restyle the projector screen".

**Gate 3:** one real lecture with a few students, old look one tap away.

---

## Phase 4: students

### Task 10: Home and registering attendance
**Files:** Create `hx/student.js`, `tests/hx-student.test.js`. Modify `index.html` (`stHomeTab`, `openQr`, scanner and code entry).

- [ ] **Step 1: Failing tests** at 320, 390, 834 and 1440 wide: `"an open lecture is the first thing on Home"` and its button is above the fold; `"six digits send once"` → one `student_check_in`; `"camera refused"` → the code field gets focus; `"outside the hall"` → the server's reason shown in words with the next step; `"no open lecture"` → says when the next one is.
- [ ] **Step 2:** Implement. `checkIn` and the scanner logic stay. Offline: the attendance card opens (extend `tests/offline.test.js` with `?ui=new`).
- [ ] **Step 3:** Suite and `pressAll` pass. Commit "Restyle student Home and attendance".

### Task 11: Student assignments
**Files:** Modify `hx/student.js`, `index.html` (`renderTask` 1747), `tests/hx-student.test.js`.

- [ ] **Step 1: Failing tests:** `"deadline order"`: due soonest first, submitted ones below; `"submit a link"` → `student_submit` once, row shows "سُلِّم" and "استبدل الملف"; `"submit fails"` → link still in the field; `"closed task offers a petition"`; `"appeal shows only while its window is open"`.
- [ ] **Step 2:** Implement over the present submit, Drive, appeal and petition calls. Commit "Restyle student assignments".

### Task 12: Absence, grades, schedule and account
**Files:** Modify `hx/student.js`, `tests/hx-student.test.js`.

- [ ] **Step 1: Failing tests:** `"warning level matches the app's rule"` using `CM.lvl` at each limit; `"an unannounced grade is not shown"`; `"colour, dark mode, language and text size are kept after reload"`; `"sign out asks first"`.
- [ ] **Step 2:** Implement. The prototype's absence excuse has no server call, so the screen explains how to contact the lecturer instead. Commit "Restyle the remaining student screens".

### Task 12b: Student entrance
**Files:** Create `hx/enter.js`, `tests/hx-enter.test.js`. Modify `index.html` (`renderAuth`, welcome, `setupGate`). Designs: 1440_900_1, 2, 12 to 16 and their other sizes, phone landscape included.

- [ ] **Step 1: Failing tests:** `"each choice in Who are you opens its own login"`; `"wrong password keeps the code"`; `"another phone shows the move screen with the server's real waiting time"`; `"the biometric step cannot be passed by the bar"`; `"a phone without biometrics is not locked out"`.
- [ ] **Step 2:** Implement over the present login, register, recovery and device calls. Waiting times come from the server, not from the drawing. Commit "Restyle the student entrance".

**Gate 4:** three students try it: register, submit, find an absence, without help.

---

## Phase 5: the rest, then the switch

### Task 13: Today, courses, course page, students, warnings
**Files:** Create `hx/staff.js`, `tests/hx-staff.test.js`. Modify `staff.html` (`homeHtml` 1157, `coursesHtml` 1190, `courseBody` 1781, `renderRoster`, `renderReport`).

- [ ] **Step 1: Failing tests:** `"Today ranks by job"`: running or next lecture, then work to grade, then requests, then warnings; `"each Today number equals the list it opens"`; `"filters show what their count says"`; `"viewers get no edit controls"` (role `viewer`).
- [ ] **Step 1b: Failing tests, the student window:** opens from the list with attendance, absence and grade, then: attendance log, manual attendance, warning by swipe (present `warning_notify`), each with a way back to the window; writing a message is left out until the owner decides on the database, not shown as a dead button. Also add a student, warn those due a warning together, edit or delete a lecture date (`lecturesModal`), and the four-step filter term, level, section, course.
- [ ] **Step 1c: Failing tests, the course page:** its four tabs: lectures, students, assignments, team; the team tab lists people with what each may do and invites an assistant (`tab-team`), over the present team calls.
- [ ] **Step 2:** Implement, `pressAll`, commit "Restyle Today, courses, students and warnings".

### Task 14: Schedule, settings and assistant
**Files:** Modify `hx/staff.js`, `tests/hx-staff.test.js`.

- [ ] **Step 1: Failing tests:** settings are kept after reload; `HXA.route(text): {go, args}|null` sends "ابدأ محاضرة" → live, "تكليف جديد" → new, "افتح الإنذارات" → warnings, "تظلمات" → requests, and returns null for unknown text, for which the assistant says what it can do. The robot videos come from `art/h-*.webm`; reduced motion uses the still pictures.
- [ ] **Step 2:** Implement, `pressAll`, commit "Restyle schedule and settings, add the assistant".

### Task 15: Department admin, staff login and tour
**Files:** Create `hx/admin.js`, `tests/hx-admin.test.js`. Modify `staff.html` (login, `renderAdmin`). Designs: 1440_900_22, 1440_900_23, `tour_guide_*`, and their other sizes.

- [ ] **Step 1: Failing tests:** `"wrong password says so and keeps the email"`; `"head sees the department only, admin sees all tabs"`; `"every present admin tab is still reachable"` (courses, staff, requests, inbox, report, log, research, postgraduate); `"the tour can be skipped and does not return"`.
- [ ] **Step 1b: Failing tests, the design's four admin tabs:** courses (sections window), staff (workload window), policy, reports; help and forgotten password windows on the login. Requests, messages and log have no drawing: they use the shared list and are shown to the owner.
- [ ] **Step 2:** Implement over the present calls. No single sign-on button: the server has none. `pressAll`, commit "Restyle admin, staff login and the tour".

**Gate 5:** screenshots to the owner.

---

## Phase 6: postgraduate and research, then the switch

### Task 16: Postgraduate and research
**Files:** Create `hx/pg.js`, `tests/hx-pg.test.js`. Modify `pg.html`, `pg-admin.html`, `staff.html` (`openResearch`), `common.js` (`survey`). Designs: 1440_900_4, 5, 6, 18 to 21 and their other sizes.

- [ ] **Step 1: Failing tests:** `"sign in, profile and course registration work as before"`; `"no number is shown that the server did not send"`; `"declining the study sends nothing else"`.
- [ ] **Step 2:** Implement what has data today. Attendance, assignments, grades and thesis progress wait for the owner's decision on the database. `pressAll`, commit "Restyle postgraduate and research".

### Task 17: New look for everyone
**Files:** Modify `hx/ui.js`, `staff.html`, `index.html`, `sw.js`, `tests/hx-ui.test.js`.

- [ ] **Step 1:** Change the default test to "default is the new look; `?ui=old` returns to the old one". Implement and run the full suite in both looks.
- [ ] **Step 2:** Push after the owner's yes. Keep the old look available for two weeks of lectures.
- [ ] **Step 3:** In a separate commit, after a second yes: remove the switch and the old renderers and rules that no screen uses. Screens without a Stitch design still use theirs, so check each removal with `routes` screenshots before and after.

**Gate 6:** owner's final yes.

## After this plan
No drawing exists for: the messages list, the admin log and staff requests, the attendance register of a whole course, the page a shared link opens, the privacy page, `editor.html`. They are built from the same components in Tasks 13, 15 and 16, and the owner sees them first. Postgraduate attendance, assignments, grades and thesis: a separate plan if the owner wants the database extended.
