# Hadro: UI/UX, workflow, accessibility and database audit (b189)

Date: 2026-12-01 · Scope: `index.html` (students), `staff.html` (staff), `pg.html` / `pg-admin.html` (postgraduate), `share.html`, `privacy.html`, `common.js`, CSS layers, `schema.sql`.

How it was checked: every page loaded in headless Chromium at 390 px and 1366 px, axe-core 4.10 (WCAG 2.0/2.1/2.2 A+AA + best practice), scripted keyboard tests of dialogs, and a scripted parse of `schema.sql` for overloads, duplicate columns, RLS coverage and foreign keys with no index.

**Limit:** the live Supabase backend was not reachable from the test machine, so only the signed-out screens (landing, login, onboarding) were exercised in the browser. Signed-in screens were reviewed from source only.

---

## Fixed in this change (b189)

| # | Area | Problem | Fix |
|---|------|---------|-----|
| 1 | A11y: WCAG 2.4.3, 2.1.2 | Modal dialogs (`aria-modal="true"`) did not trap focus: Tab escaped to the page behind. On close, focus fell to the top of the document. | One app-wide handler in `common.js`. Tab and Shift+Tab cycle inside the top-most open modal, and focus returns to the control that opened it. This covers every existing and future dialog with no per-dialog code. |
| 2 | A11y | Opening **Appearance** (المظهر) never moved focus into the dialog: it tried a button that is hidden in this layout. Pressing Enter again opened a second copy on top. | Focus goes to the first *visible* relevant control. Any existing copy is removed before opening. |
| 3 | A11y | Each click inside Appearance redraws its contents, which threw keyboard focus back to the top of the page. | The focused control is remembered and focused again after the redraw. |
| 4 | Accessibility / UX | The "my colours" palette accepted any background/dark pair, so a user could make the whole UI unreadable (for example 1.3:1). | Live WCAG contrast ratio under the colour pickers, with a warning below 4.5:1. |
| 5 | Copy | «فاتح ولا غامق» is colloquial, left over after the b188 move to Modern Standard Arabic. | «فاتح أم داكن». |
| 6 | Database | Three foreign keys had no index, so cascades and joins scan the whole table: `tickets.course_id`, `tt_slots.cohort_id` (the existing index leads with `tt_id`), `research_validation.session_id`. | Idempotent `create index if not exists` block at the end of `schema.sql`. **Run that block once in the Supabase SQL editor.** |
| 7 | Release | — | Asset version bumped b188 → b189 (HTML `?v=`, `sw.js` `VER`, `CM.BUILD`) so installed PWAs pick up the change. |

Verified after the fix: Tab stays inside the dialog for 40 presses, focus survives a redraw, the contrast warning appears (1.3:1), Escape returns focus to the opener, and there are no page errors.

---

## Open findings (not changed: they need a decision or a wider refactor)

### P1: privacy and data integrity
1. **Activation PIN is visible to every TA.** `enrollments.pin` (described in the schema as e.g. the last 4 digits of the national ID) is covered by `enroll_read` RLS plus `grant select … enrollments`. `staff.html:470` loads it with `select("*")`. Recommendation: change that call to an explicit column list without `pin`, then `revoke select (pin) on public.enrollments from authenticated` (or move the PIN to a locked table such as `student_tokens`).
2. **`attendance.student_code` and `submissions` have no FK to `enrollments`.** Removing a student from the roster leaves attendance rows that no longer join to a name. If keeping history is intended, document it and show "removed student" in reports. Otherwise use `on delete cascade` through a composite FK `(course_id, student_code)`.
3. **`research_validation.course_id`** is a plain `uuid` with no `references`, so it can point at deleted courses.

### P2: database debt and conflicts
4. **Overloaded functions kept as compatibility wrappers.** `student_login` (3/4 args), `student_register` (4/5), `create_course` (5/6), `update_course_info` (6/7), `create_task` (7/8), `grade_many` (2/3). None are ambiguous today because no parameter has a `default`. But adding a default to any of them later will raise *"function is not unique"* at runtime. Plan: once no cached PWA is still calling the old signatures (check `client_errors`), drop the short versions.
5. **Stale functions still defined:** `course_label(text,int,int,text)` and `check_classification(text,int,int,text)` are superseded by the 5-argument versions. They are already revoked from clients (line 876), so they are dead code.
6. **`student_submit` is defined four times** with the same signature (lines ~1877, 2746, 3385, 5987), and `grade_many(uuid,jsonb,text)` twice. The last one wins, but anyone reading the file can easily edit the wrong copy.
7. **`schema.sql` is a 7.7k-line cumulative script that cannot be re-run.** The first `create table` statements have no `if not exists`. Move to `supabase/migrations/<timestamp>_*.sql` (one file per build) so each change is reviewable and the Supabase CLI can apply it.
8. **RLS policies call `course_role(session_course(session_id))` per row.** That is fine at department scale but grows linearly. If the attendance tables get large, add a `security definer` view or cache the role in a `(select …)` sub-query.

### P2: accessibility
9. **Banner nested in main.** `common.js` gives `#app` `role="main"`, and every page renders `<header class="top">` inside it (axe `landmark-banner-is-top-level` on index, pg-admin, share). Render the header before `#app`, or put `role="main"` on the content wrapper below the header.
10. **Native `alert()` / `confirm()`** in `timetable.js` (5) and `research.js` (2). They ignore the theme and RTL styling, and their wording can't be styled for destructive actions. Route them through the app's own dialog, which now gets focus handling for free.
11. **Onboarding pager dots:** the inactive dot is almost invisible on the light background (see the staff onboarding screenshot). Non-text contrast (1.4.11) needs 3:1.

### P3: UI/UX, workflow and ease of access
12. **CSS is stacked in layers:** `ui.css` → `ui-tools.css` → `ui-legacy.css` → `ui-staff.css` on staff pages, with about 914 `!important` across all CSS (670 in `style.css`). The b182–b188 history is mostly layout fixes, which matches this. Recommendation: freeze `ui-legacy.css`, move tokens (colour, spacing, radius) into one `:root` layer, and use `@layer` so order replaces `!important`.
13. **`style.css` (327 KB) is loaded only by `share.html` and `privacy.html`,** two small pages. Point them at `ui.css` and delete the legacy sheet, which also saves cache space in the service worker.
14. **Page weight:** `staff.html` is 628 KB of inline HTML and JS, and `index.html` 167 KB. On campus mobile data the staff first load is slow. Split staff views (timetable, research and pack are already separate files; do the same for grading and roster) and lazy-load them.
15. **Workflow:** the landing page's three-way role choice (student / staff / a postgrad link) is clear. The postgrad entry is a small text link under two large buttons. If postgrad students are a meaningful group, make it a third, quieter button so it is not missed.
16. **Signed-in flows** (taking attendance, grading, warnings) were not exercised live (see the limit above). A follow-up pass against a staging Supabase project with seeded data would cover them.

---

## Next steps, in order
1. Run the new index block from the end of `schema.sql` in Supabase.
2. Fix P1-1 (PIN exposure): a small code change plus one `revoke`.
3. Fix P2-9 (landmark) and P2-10 (native dialogs).
4. Plan the CSS layering and migrations split as a separate piece of work.
