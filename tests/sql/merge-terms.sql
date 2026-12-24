-- Database test for per-group dates in a merged task. Same rules as merge-tasks.sql (throwaway Postgres only), run from the repo root:
--   createdb t && psql -d t -v ON_ERROR_STOP=1 -f tests/sql/merge-terms.sql
\i tests/sql/merge-tasks.sql
delete from tasks; delete from task_merges; delete from submission_log; delete from audit;
set check_function_bodies = off;
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create table sessions (id uuid primary key default gen_random_uuid(), course_id uuid, grp text, started_at timestamptz, ended boolean default true, closed_at timestamptz, ends_at timestamptz default now(), cancelled timestamptz);
create table attendance (session_id uuid references sessions(id), student_code text, status text default 'approved');
create table client_errors (student_code text, at timestamptz, "where" text, msg text, info jsonb);
alter table courses add archived boolean default false, add owner_email text;
alter table submissions add fix_at timestamptz, add fix_reason text, add fix_match boolean, add fix_prev jsonb, add check_state text, add checked_at timestamptz, add rejected_at timestamptz, add rejected_by text, add graded_by text, add graded_at timestamptz;
alter table submission_log add ev text, add late boolean, add by_email text, add note text;
alter table task_extensions add reason text;
alter table task_links add key_hash text, add expires_at timestamptz default now() + interval '1 day', add opens int default 0, add last_open timestamptz;
create function student_from_token(x text) returns text language sql as $$ select x $$;
create function course_prof(c uuid) returns text language sql as $$ select 'p' $$;
create function course_role(c uuid) returns text language sql as $$ select 'owner' $$;
\set defs `node tests/sql/defs.js task_ext_until task_excused task_minus fix_reason_text student_submit student_tasks submission_set_late update_task check_task_fields course_upload_failures feed_course_items task_link_open`
:defs
\i migrations/2026-12-24-merge-tasks.sql

-- A task merged BEFORE this update: أ received on 14/11 at the lecture, ب at 31/10; s3 moved from أ to ب afterwards, s11 has no group
create function seed(k text) returns void language sql as $$
  insert into tasks(id, course_id, title, grp, mode, due_at, at_home, absent_rule, late, present_day) values
   (('a' || k || '000000-0000-0000-0000-000000000000')::uuid, 'c0000000-0000-0000-0000-000000000000', 'مشروع أ', 'أ', 'manual', '2026-11-14 10:00+02', false, 'refuse', 'accept', null),
   (('b' || k || '000000-0000-0000-0000-000000000000')::uuid, 'c0000000-0000-0000-0000-000000000000', 'مشروع ب', 'ب', 'submit', '2026-12-05 23:59+02', false, 'flag', 'close', '2026-10-31');
  insert into submissions(task_id, student_code, grade) select ('a' || k || '000000-0000-0000-0000-000000000000')::uuid, 's' || i, 60 + i from generate_series(1, 4) i;
  insert into submissions(task_id, student_code, grade, kind, url, submitted_at, version) select ('b' || k || '000000-0000-0000-0000-000000000000')::uuid, 's' || i, 60 + i, 'link', 'u', '2026-12-01', 1 from generate_series(6, 8) i $$;
insert into sessions(id, course_id, grp, started_at) values
 ('d1000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000000', 'أ', '2026-11-14 09:00+02'),
 ('d2000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000000', 'ب', '2026-10-31 09:00+02'),
 ('d3000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000000', 'ب', '2026-11-14 12:00+02');
-- أ on its day: s1 absent · ب on its day: s6 absent. On the OTHER group's day nobody of ب came (must not count)
insert into attendance(session_id, student_code) select 'd1000000-0000-0000-0000-000000000000', 's' || i from generate_series(2, 5) i;
insert into attendance(session_id, student_code) select 'd2000000-0000-0000-0000-000000000000', 's' || i from generate_series(7, 10) i;
create function rule_of(k text, c text) returns text language sql as $$ select concat_ws('|', x ->> 'due_at', x ->> 'mode', x ->> 'absent_due', x ->> 'refused', x ->> 'open') from json_array_elements(student_tasks(c) -> 'tasks') x where x ->> 'id' = (k || '000000-0000-0000-0000-000000000000') $$;

create or replace function late_penalty(t tasks, s submissions) returns integer language sql stable as $$ select 0 $$;
select seed('1');
\i migrations/2026-12-24-merge-terms.sql
create table was as select 's' || i c, rule_of(case when i <= 5 then 'a1' else 'b1' end, 's' || i) v from generate_series(1, 10) i;
-- merge with the OLD rules (terms removed), then run the migration again: this is what the three live merges need
select merge_tasks('b1000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000', 'مشروع', null);
select ok((select bool_and(rule_of('b1', c) = v) from was), 'after a merge every student keeps the date, mode, absence and refusal of his own group');
create table fresh as select terms from tasks;
update tasks set terms = null;
select ok((select not bool_and(rule_of('b1', c) = v) from was), 'without the saved dates it was lost');
\i migrations/2026-12-24-merge-terms.sql
select ok((select t.terms = f.terms from tasks t, fresh f), 'old merges get exactly the same dates back from the backup');
select ok((select bool_and(rule_of('b1', c) = v) from was), 'and every student is as before the merge');
select ok(absent_on_due(t, 's1') and absent_on_due(t, 's6') and not absent_on_due(t, 's2') and not absent_on_due(t, 's7'), 'absent = missed the lecture of his own group only') from tasks t;
select ok((select count(*) = 7 and bool_and(grade = 60 + substr(student_code, 2)::int) from submissions), 'grades untouched');
-- moved student keeps the terms his grade came with
update enrollments set grp = 'ب' where student_code = 's3';
select ok((select (task_for(t, 's3')).due_at = '2026-11-14 10:00+02' from tasks t), 'a moved student keeps the date of the group he handed in with');
select ok((select (task_for(t, 's11')).due_at = t.due_at and not absent_on_due(t, 's11') from tasks t), 'a student with no group follows the last date and is never absent');
update enrollments set grp = 'أ' where student_code = 's3';
-- the manual group cannot upload; the other can
create function sub(c text) returns text language plpgsql as $$ begin perform student_submit(c, 'b1000000-0000-0000-0000-000000000000', 'link', 'https://x.co/a', null, 'n', null, null, null, null, ''); return 'ok'; exception when others then return sqlerrm; end $$;
select ok(sub('s5') = 'manual_task', 'a group graded by hand cannot upload');
-- edit
select set_task_terms('b1000000-0000-0000-0000-000000000000', '{"أ": {"due_at": "2026-11-21T10:00:00+02:00", "mode": "submit"}, "ب": {"due_at": "2027-02-01T10:00:00+02:00", "late": "accept"}}');
select ok((select due_at = '2027-02-01 10:00+02' and terms -> 'groups' -> 'أ' ->> 'mode' = 'manual' and terms -> 'groups' -> 'أ' ->> 'absent_rule' = 'refuse' and terms -> 'groups' -> 'ب' ->> 'late' = 'accept' and terms ? 'who' from tasks), 'each group date is edited on its own');
select ok(sub('s9') = 'ok', 'the online group uploads until its own date');
select ok((select count(*) = 1 from audit where action like 'عدّل مواعيد المجموعات%'), 'the change is logged');
create function bad(j jsonb) returns text language plpgsql as $$ begin perform set_task_terms('b1000000-0000-0000-0000-000000000000', j); return 'ok'; exception when others then return sqlerrm; end $$;
select ok(bad('{"أ": {}}') = 'bad_input' and bad('{"أ": {"due_at": null}, "ب": {}}') = 'due_required' and bad('{"أ": {"late": "x"}, "ب": {}}') = 'bad_late', 'bad input is refused');
set t.me = 'stranger'; select ok(bad('{"أ": {}, "ب": {}}') = 'not_allowed', 'only who can edit the task'); set t.me = '';
select update_task('b1000000-0000-0000-0000-000000000000', 'اسم', '', 100, null, 'close', 'أ');
select ok((select grp is null and title = 'اسم' and terms is not null from tasks), 'editing the name keeps the task for the whole class');
select submission_set_late('b1000000-0000-0000-0000-000000000000', 's6', 'auto', '') is not null;
insert into task_links(task_id, key_hash) select id, encode(extensions.digest('k', 'sha256'), 'hex') from tasks;
select ok((select (task_link_open('k') -> 'task' -> 'groups') is not null and (select x ->> 'rule' = 'refuse' from json_array_elements(task_link_open('k') -> 'rows') x where x ->> 'code' = 's1')), 'download link carries the group dates');
select ok(course_upload_failures('c0000000-0000-0000-0000-000000000000') is not null, 'failed uploads list runs');
select ok(not has_function_privilege('anon', 'set_task_terms(uuid,jsonb)', 'execute') and not has_function_privilege('authenticated', 'task_for(tasks,text)', 'execute'), 'permissions');

-- late penalty follows the group's own date, so no grade changes with a merge
delete from tasks; delete from task_merges;
insert into tasks(id, course_id, title, grp, due_at) values ('a2000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000000', 'أ', 'أ', '2026-11-01'), ('b2000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000000', 'ب', 'ب', '2026-11-10');
insert into submissions(task_id, student_code, submitted_at, late, grade) values ('a2000000-0000-0000-0000-000000000000', 's1', '2026-11-05', true, 80), ('b2000000-0000-0000-0000-000000000000', 's6', '2026-11-05', false, 80);
select merge_tasks('b2000000-0000-0000-0000-000000000000', 'a2000000-0000-0000-0000-000000000000', 'م', null);
select ok((select late_penalty(t, s) = 10 and late_by is null from tasks t, submissions s where student_code = 's1') and (select late_penalty(t, s) = 0 from tasks t, submissions s where student_code = 's6'), 'late is still counted from the student''s own group date');
\echo ALL OK
