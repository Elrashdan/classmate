-- Database test for the timetable relink. Runs on a throwaway Postgres that has schema.sql loaded (never on production):
--   psql -d t -v ON_ERROR_STOP=1 -f tests/sql/timetable-relink.sql
\set QUIET on
create function pg_temp.ok(v boolean, what text) returns void language plpgsql as $$ begin if v is not true then raise exception 'FAILED: %', what; end if; raise notice 'ok: %', what; end $$;
truncate staff, courses, timetables cascade;
insert into staff(email, name, role, status, title) values ('ahmed.rashed@f-arts.capu.edu.eg', 'أحمد راشد', 'admin', 'active', 'مدرس مساعد'), ('kh@x', 'خلود محمد', 'ta', 'active', 'معيد');
insert into courses(id, name, owner_email, academic_year, term, level, track, program, owner_auto, no_owner) values
  ('04991739-206e-4201-b179-7d047c2b81c5', 'تصميمات العمارة الداخلية 5', 'kh@x', '2026/2027', 1, 3, 'عمارة داخلية', 'خاص', false, false),
  ('7bd8e278-c4ff-41b1-906a-00a341ca37d3', 'تصميمات العمارة الداخلية 1', 'ahmed.rashed@f-arts.capu.edu.eg', '2026/2027', 1, 3, 'عمارة داخلية', 'عام', true, true),
  ('00000000-0000-0000-0000-0000000000a3', 'تصميمات العمارة الداخلية 3', 'kh@x', '2026/2027', 1, 2, 'عمارة داخلية', 'خاص', false, false),
  ('00000000-0000-0000-0000-0000000000b3', 'تصميم 3', 'ahmed.rashed@f-arts.capu.edu.eg', '2026/2027', 1, 2, '', 'عام', true, true);
insert into timetables(id, academic_year, term, title, periods, days, published) values ('00000000-0000-0000-0000-000000000001', '2026/2027', 1, 't', '[{},{},{},{},{}]', '{0,1,2,3,4,6}', true);
insert into tt_cohorts(id, tt_id, level, track) values ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 3, 'عمارة داخلية'), ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 2, '');
insert into tt_slots(id, tt_id, cohort_id, day, p_from, p_to, course_id, title, team)
  select x.id::uuid, '00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', x.d, 2, 3, '04991739-206e-4201-b179-7d047c2b81c5', 'تصميم ع.د ١', '[{"g":"2","staff":[{"e":"ahmed.rashed@f-arts.capu.edu.eg","k":"ta","n":"م.م.أحمد راشد"}]}]'
    from (values ('2061573a-c852-448e-9cbb-f2d2ca350fcc', 3), ('54caee3d-36c6-4100-a4e6-72761d54ae87', 4)) x(id, d);
select pg_temp.ok((select array_agg(course_id::text) = '{04991739-206e-4201-b179-7d047c2b81c5}' from course_tas where email = 'ahmed.rashed@f-arts.capu.edu.eg'), 'before: in the private-program course only');

\i migrations/2026-12-24-timetable-relink.sql
select pg_temp.ok((select array_agg(course_id::text || kind || src) = '{7bd8e278-c4ff-41b1-906a-00a341ca37d3comanual}' from course_tas where email = 'ahmed.rashed@f-arts.capu.edu.eg'), 'after: co-lecturer in the general course only');
select pg_temp.ok((select owner_email = 'kh@x' and not no_owner from courses where id = '04991739-206e-4201-b179-7d047c2b81c5'), 'the private course keeps its lecturer');
select pg_temp.ok((select no_owner from courses where id = '7bd8e278-c4ff-41b1-906a-00a341ca37d3'), 'the general course still waits for a lecturer');
select pg_temp.ok(not exists (select 1 from tt_team_skip), 'the move leaves no block that would stop the timetable adding them later');
create temp table n1 as select count(*) c from audit;
\i migrations/2026-12-24-timetable-relink.sql
select pg_temp.ok((select count(*) from audit) = (select c from n1), 'running it twice changes nothing');

insert into tt_slots(tt_id, cohort_id, day, p_from, p_to, title, team) values ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000003', 0, 1, 2, 'تصميم ٣', '[]');
select pg_temp.ok((select course_id = '00000000-0000-0000-0000-0000000000b3' from tt_slots where title = 'تصميم ٣'), 'a new slot links to the general course even when a private one has a matching name');

\i migrations/2026-12-24-timetable-relink-rollback.sql
select pg_temp.ok((select array_agg(course_id::text) = '{04991739-206e-4201-b179-7d047c2b81c5}' from course_tas where email = 'ahmed.rashed@f-arts.capu.edu.eg'), 'rollback restores the old link');
