-- Database test for merging one student's two names. Throwaway Postgres only, run from the repo root:
--   createdb t && psql -d t -v ON_ERROR_STOP=1 -f tests/sql/merge-students.sql
\i tests/sql/merge-terms.sql
delete from tasks; delete from attendance; delete from sessions; delete from audit; delete from enrollments; delete from notifications;
alter table audit add if not exists at timestamptz default now();
alter table notifications add if not exists kind text, add if not exists body text, add if not exists url text, add if not exists hidden_at timestamptz;
alter table enrollments add if not exists pin text, add if not exists source text not null default '', add if not exists added_at timestamptz, add if not exists grp_moves jsonb, add if not exists spared uuid[];
alter table submissions add if not exists rejected_at timestamptz, add if not exists rejected_by text, add if not exists graded_by text, add if not exists graded_at timestamptz;
create table if not exists sessions (id uuid primary key default gen_random_uuid(), course_id uuid, n int, grp text, cancelled text, ended boolean default true, closed_at timestamptz, ends_at timestamptz default now(), started_at timestamptz default now(), warned_at timestamptz);
alter table sessions add if not exists n int, add if not exists warned_at timestamptz;
create table if not exists attendance (session_id uuid, student_code text, status text, via text default '', primary key (session_id, student_code));
create table if not exists attempts (id bigserial, session_id uuid, student_code text);
create table if not exists students (student_code text primary key, device_id text);
create table if not exists student_tokens (token_hash text, student_code text);
create table if not exists enrollment_blocks (course_id uuid, student_code text, at timestamptz default now(), active boolean default true, primary key (course_id, student_code));
create table warning_pushed (course_id uuid, student_code text, level int, at timestamptz default now(), primary key (course_id, student_code, level));
create table warning_notices (like warning_pushed including all); create table warning_announced (like warning_pushed including all);
create or replace function course_role(c uuid) returns text language sql as $$ select coalesce(nullif(current_setting('t.role', true), ''), 'owner') $$;
-- production definitions (absences and warnings)
create or replace function warn_level(n int) returns int language sql immutable as $$ select case when n >= 5 then 4 when n >= 4 then 3 when n >= 3 then 2 when n >= 2 then 1 else 0 end $$;
create or replace function course_absences(cid uuid, code text) returns int language sql stable as $$
  with e as (select grp from enrollments where course_id = cid and student_code = code)
  select greatest(0, (select count(*) from sessions s, e where s.course_id = cid and s.cancelled is null and s.ended and (s.grp is null or s.grp = e.grp)
      and not exists (select 1 from attendance a where a.session_id = s.id and a.student_code = code and a.status <> 'pending'))
    - (select count(*) from sessions s, e where s.course_id = cid and s.grp is not null and s.grp <> e.grp and s.cancelled is null
      and exists (select 1 from attendance a where a.session_id = s.id and a.student_code = code and a.status <> 'pending')))::int $$;
create or replace function warn_push(cid uuid, code text) returns void language plpgsql as $$ declare l int := warn_level(course_absences(cid, code)); begin
  if l > coalesce((select max(level) from warning_pushed where course_id = cid and student_code = code), 0) then insert into warning_pushed values (cid, code, l); insert into notifications(student_code, title) values (code, 'إنذار ' || l); end if; end $$;
create or replace function warn_retract_student(cid uuid, code text) returns int language plpgsql as $$ declare p int := coalesce((select max(level) from warning_pushed where course_id = cid and student_code = code), 0); l int := warn_level(course_absences(cid, code)); begin
  if p <= l then return 0; end if; delete from warning_pushed where course_id = cid and student_code = code and level > l; insert into notifications(student_code, title) values (code, 'تصحيح'); return 1; end $$;
create function ta() returns trigger language plpgsql as $$ declare s sessions; c text := coalesce(new.student_code, old.student_code); begin select * into s from sessions where id = coalesce(new.session_id, old.session_id);
  perform warn_retract_student(s.course_id, c); if tg_op <> 'INSERT' and s.warned_at is not null then perform warn_push(s.course_id, c); end if; return null; end $$;
create trigger attendance_warn after insert or delete or update on attendance for each row execute function ta();
create function te() returns trigger language plpgsql as $$ begin if new.grp is distinct from old.grp then perform warn_retract_student(new.course_id, new.student_code); perform warn_push(new.course_id, new.student_code); end if; return null; end $$;
create trigger enrollments_warn after update of grp on enrollments for each row execute function te();
\i migrations/2026-12-31-merge-students.sql
\i migrations/2026-12-31-merge-students.sql

\set C '\'c0000000-0000-0000-0000-000000000000\''
insert into enrollments(course_id, student_code, name, grp, source) values
 (:C, '9000005', 'لميس يحيي مصطفى', 'أ', ''), (:C, '122601199', 'لميس يحي مصطفى على على الدين', '', 'form'), (:C, '122600001', 'سما احمد سعيد حلمى', 'ب', ''), (:C, '122600002', 'سما احمد سعيد محمود', 'ب', ''),
 (:C, '122600003', 'منى علي', 'ب', ''), (:C, '122600004', 'منى على حسن', 'ب', ''), (:C, '122600005', 'هدى', 'أ', ''), (:C, '122600006', 'هدى سمير', 'أ', '');
insert into sessions(id, course_id, n, grp, warned_at) select ('5000000' || (n - 1) || '-0000-0000-0000-000000000000')::uuid, :C, n, case when n in (1, 10) then null when n % 2 = 0 then 'أ' else 'ب' end, now() from generate_series(1, 10) n;
insert into warning_pushed values (:C, '9000005', 1);
alter table attendance disable trigger all;
insert into attendance(session_id, student_code, status) select id, '9000005', 'present' from sessions where n in (1, 2, 4, 7);
insert into attendance(session_id, student_code, status) select id, '122601199', 'present' from sessions where n in (9, 10);
insert into attendance(session_id, student_code, status) select id, '122601199', 'pending' from sessions where n = 1;
alter table attendance enable trigger all;
insert into student_tokens values ('x', '9000005'), ('y', '122601199');
insert into tasks(id, course_id, title, mode, due_at, minus) values
 ('e1000000-0000-0000-0000-000000000000', :C, 'رسم جسم', 'submit', '2026-11-21', '{"9000005": 5, "122601199": 5}'), ('e2000000-0000-0000-0000-000000000000', :C, 'ميدترم', 'manual', '2026-12-19', '{"9000005": 3}'),
 ('e3000000-0000-0000-0000-000000000000', :C, 'عضلات', 'manual', '2026-12-05', '{}'), ('e4000000-0000-0000-0000-000000000000', :C, 'ملف ودرجة', 'submit', '2026-12-05', '{}'), ('e5000000-0000-0000-0000-000000000000', :C, 'ملفان', 'submit', '2026-12-05', '{}');
insert into submissions(task_id, student_code, grade) values
 ('e1000000-0000-0000-0000-000000000000', '9000005', 75), ('e1000000-0000-0000-0000-000000000000', '122601199', 75), ('e2000000-0000-0000-0000-000000000000', '9000005', 67),
 ('e3000000-0000-0000-0000-000000000000', '9000005', 70), ('e3000000-0000-0000-0000-000000000000', '122601199', 40), ('e4000000-0000-0000-0000-000000000000', '9000005', 88);
insert into submissions(task_id, student_code, kind, url, submitted_at, version) values ('e4000000-0000-0000-0000-000000000000', '122601199', 'link', 'u', '2026-12-20', 1),
 ('e5000000-0000-0000-0000-000000000000', '122601199', 'link', 'old', '2026-12-01', 1), ('e5000000-0000-0000-0000-000000000000', '9000005', 'link', 'new', '2026-12-02', 1);
update tasks set terms = '{"who": {"9000005": "ب"}, "groups": {}}' where id = 'e2000000-0000-0000-0000-000000000000';
insert into grade_appeals(task_id, student_code, status) values ('e1000000-0000-0000-0000-000000000000', '9000005', 'accepted'), ('e1000000-0000-0000-0000-000000000000', '122601199', 'accepted');

create temp table d as select x.* from json_to_recordset(student_dups(:C)) x("from" text, "into" text, odd boolean);
select ok((select count(*) = 2 and bool_or("from" = '9000005' and "into" = '122601199' and odd) and bool_or("from" = '122600003' and "into" = '122600004' and not odd) from d), 'suggests the temporary number first, and one name that starts another; not two different fourth names, not a single word');
select student_dup_skip(:C, '122600004', '122600003');
select ok(json_array_length(student_dups(:C)) = 1, 'a pair marked as two people is not suggested again');
create temp table lk as select merge_student_look(:C, '9000005', '122601199') j;
select ok((select (j ->> 'att')::int = 6 and (j ->> 'marks')::int = 4 and j ->> 'grp' = 'أ' and json_array_length(j -> 'clash') = 1 and j -> 'clash' -> 0 ->> 'title' = 'عضلات' from lk), 'the preview counts what will be there and finds the one difference');

create function refuses(what text, f text, i text, pick jsonb default '{}') returns void language plpgsql as $$ begin
  begin perform merge_student('c0000000-0000-0000-0000-000000000000', f, i, pick); exception when others then perform ok(sqlerrm = what, 'refused with ' || what || ' (got ' || sqlerrm || ')'); return; end; raise exception 'FAILED: expected %', what; end $$;
select refuses('dup_pick', '9000005', '122601199'); select refuses('dup_pick', '9000005', '122601199', '{"e3000000-0000-0000-0000-000000000000": "zz"}'); select refuses('not_found', '9000005', '9000005'); select refuses('not_found', '9000005', 'none');
set t.role = 'ta'; select refuses('not_allowed', '9000005', '122601199'); select ok(student_dups(:C)::text = '[]', 'an assistant is suggested nothing'); set t.role = '';
select ok((select count(*) from enrollments) = 8 and (select count(*) from student_merges) = 0, 'a refusal changes nothing');

select merge_student(:C, '9000005', '122601199', '{"e3000000-0000-0000-0000-000000000000": "9000005"}');
select ok((select grp = 'أ' and name like '%الدين' from enrollments where student_code = '122601199') and not exists (select 1 from enrollments where student_code = '9000005'), 'one name is left, with the group of the other');
select ok((select count(*) = 6 and bool_and(status = 'present') from attendance where student_code = '122601199') and course_absences(:C, '122601199') = 0, 'every attendance is kept, and absences are right');
create function tot(tid text) returns numeric language sql as $$ select merge_mark(t, s) from tasks t join submissions s on s.task_id = t.id where t.id = (tid || '000000-0000-0000-0000-000000000000')::uuid and s.student_code = '122601199' $$;
select ok(tot('e1') = 70 and tot('e2') = 64 and tot('e3') = 70, 'marks and their deductions are kept, and the chosen one wins');
select ok(tot('e4') = 88 and (select url = 'u' from submissions where task_id::text like 'e4%'), 'a mark on one side and a late file on the other: both stay, nothing is deducted');
select ok((select url = 'new' from submissions where task_id::text like 'e5%'), 'two files with no mark: the later one');
select ok(not exists (select 1 from submissions where student_code = '9000005') and not exists (select 1 from tasks where minus ? '9000005' or terms -> 'who' ? '9000005') and (select terms -> 'who' ->> '122601199' = 'ب' from tasks where id::text like 'e2%'), 'nothing is left under the old number');
select ok((select count(*) = 2 from grade_appeals where student_code = '122601199'), 'appeals move');
select ok(not exists (select 1 from notifications), 'no warning or correction reaches anyone because of the merge');
select ok((select array_agg(student_code) = '{122601199}' from student_tokens) and exists (select 1 from enrollment_blocks where student_code = '9000005' and active), 'the old number is signed out and does not come back by itself');
select ok((select jsonb_array_length(snapshot -> 'attendance') = 7 and jsonb_array_length(snapshot -> 'submissions') = 9 and snapshot -> 'gone' ->> 'name' = 'لميس يحيي مصطفى' from student_merges), 'a full copy from before is saved');
select ok((select count(*) = 1 from audit where action like 'دُمج%'), 'the course log says so');
select ok(has_function_privilege('authenticated', 'merge_student(uuid,text,text,jsonb)', 'execute') and not has_function_privilege('anon', 'merge_student(uuid,text,text,jsonb)', 'execute') and not has_function_privilege('authenticated', 'merge_student_core(uuid,text,text,text,jsonb)', 'execute') and not has_table_privilege('authenticated', 'student_merges', 'select'), 'permissions');
\i migrations/2026-12-31-merge-students-rollback.sql
select ok(to_regprocedure('merge_student(uuid,text,text)') is not null and to_regprocedure('student_dups(uuid)') is null and (select count(*) = 1 from student_merges), 'rollback restores the old functions and keeps the copies');
\echo MERGE STUDENTS OK
