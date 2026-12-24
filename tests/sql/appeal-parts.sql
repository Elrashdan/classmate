-- Database test for answering an appeal on a task split into sub-projects. Throwaway Postgres only, run from the repo root:
--   createdb t && psql -d t -v ON_ERROR_STOP=1 -f tests/sql/appeal-parts.sql
do $$ begin create role anon; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
do $$ begin create role service_role; exception when duplicate_object then null; end $$;
create table courses (id uuid primary key, name text);
create table enrollments (course_id uuid, student_code text, name text);
create table tasks (id uuid primary key, course_id uuid, title text, max_grade numeric, parts jsonb);
create table submissions (task_id uuid, student_code text, grade numeric, bonus numeric default 0, feedback text default '', parts jsonb, graded_by text, graded_at timestamptz, primary key (task_id, student_code));
create table grade_appeals (id uuid primary key, task_id uuid, student_code text, status text default 'pending', old_grade numeric, new_grade numeric, reply text, decided_by text, decided_at timestamptz);
create table notifications (student_code text, kind text, title text, body text, url text);
create table audit (msg text);
create function my_email() returns text language sql as $$ select 'l@x' $$;
create function course_role(c uuid) returns text language sql as $$ select coalesce(current_setting('t.role', true), 'owner') $$;
create function log_audit(c uuid, m text) returns void language sql as $$ insert into audit values (m) $$;
create function appeal_decide(aid uuid, p_accept boolean, p_grade numeric, p_reply text) returns void language sql as $$ select $$;
\i migrations/2026-12-24-appeal-parts.sql

\set C '''c0000000-0000-0000-0000-000000000000'''
\set S '''a0000000-0000-0000-0000-000000000000'''
\set W '''b0000000-0000-0000-0000-000000000000'''
insert into courses values (:C, 'مادة');
insert into tasks values (:S, :C, 'مقسّم', 40, '[{"name":"أ","max":20},{"name":"ب","max":20}]'), (:W, :C, 'عادي', 20, null);
insert into submissions(task_id, student_code, grade, bonus, feedback, parts) values (:S, 's1', 30, 2, 'ملاحظة', '[12, 18]'), (:W, 's1', 10, 0, '', null);
insert into grade_appeals(id, task_id, student_code, old_grade)
  select ('e000000' || i || '-0000-0000-0000-000000000000')::uuid, case when i = 3 then :W else :S end::uuid, case i when 2 then 's2' else 's1' end, 30 from generate_series(1, 5) i;
create function fails(q text, code text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then if sqlerrm <> code then raise exception 'expected %, got %', code, sqlerrm; end if; return; end;
  raise exception 'expected %, but it passed: %', code, q;
end $$;

-- a total alone, the wrong number of parts, all empty, or a part above its own maximum: refused, nothing changes
select fails($$select appeal_decide('e0000001-0000-0000-0000-000000000000', true, 35, '')$$, 'appeal_parts');
select fails($$select appeal_decide('e0000001-0000-0000-0000-000000000000', true, null, '', '[15]')$$, 'appeal_parts');
select fails($$select appeal_decide('e0000001-0000-0000-0000-000000000000', true, null, '', '[null,null]')$$, 'appeal_parts');
select fails($$select appeal_decide('e0000001-0000-0000-0000-000000000000', true, null, '', '[21,5]')$$, 'grade_range');
select fails($$select appeal_decide('e0000001-0000-0000-0000-000000000000', true, null, '', '[-1,5]')$$, 'grade_range');
set t.role = 'viewer';
select fails($$select appeal_decide('e0000001-0000-0000-0000-000000000000', true, null, '', '[15,18]')$$, 'not_allowed');
set t.role = 'owner';
do $$ begin assert (select parts = '[12, 18]' and grade = 30 from submissions where student_code = 's1' and grade = 30), 'untouched'; end $$;

-- accepted: the parts are saved, the total is their sum (whatever p_grade says), bonus and feedback stay
select appeal_decide('e0000001-0000-0000-0000-000000000000', true, 1, '', '[15.5, 18]');
do $$ declare s submissions; begin
  select * into s from submissions where student_code = 's1' and task_id = 'a0000000-0000-0000-0000-000000000000';
  assert s.grade = 33.5 and s.parts = '[15.5, 18]' and s.bonus = 2 and s.feedback = 'ملاحظة', 'parts and sum';
  assert (select new_grade = 33.5 and status = 'accepted' from grade_appeals where id = 'e0000001-0000-0000-0000-000000000000'), 'appeal row';
  assert (select body like '%33.5 من 40%' from notifications), 'notification';
  assert (select msg like '%· أ 12 ← 15.5' from audit), 'audit names only the changed part';
end $$;
select fails($$select appeal_decide('e0000001-0000-0000-0000-000000000000', true, null, '', '[15,18]')$$, 'appeal_decided');

-- student with no grade yet, one part still empty
select appeal_decide('e0000002-0000-0000-0000-000000000000', true, null, '', '[null, 9]');
do $$ begin assert (select grade = 9 and parts = '[null, 9]' from submissions where student_code = 's2'), 'new row'; end $$;
-- a task that is not split works as before, with the old 4-argument call too
select appeal_decide(aid => 'e0000003-0000-0000-0000-000000000000', p_accept => true, p_grade => 17, p_reply => '');
do $$ begin assert (select grade = 17 and parts is null from submissions where task_id = 'b0000000-0000-0000-0000-000000000000'), 'whole'; end $$;
-- rejecting needs no parts and changes no grade
select appeal_decide('e0000004-0000-0000-0000-000000000000', false, null, 'سبب واضح');
do $$ begin assert (select grade = 33.5 from submissions where student_code = 's1' and task_id = 'a0000000-0000-0000-0000-000000000000'), 'reject'; end $$;
do $$ begin assert not has_function_privilege('anon', 'appeal_decide(uuid,boolean,numeric,text,jsonb)', 'execute') and has_function_privilege('authenticated', 'appeal_decide(uuid,boolean,numeric,text,jsonb)', 'execute'), 'grants'; end $$;
\i migrations/2026-12-24-appeal-parts-rollback.sql
select appeal_decide('e0000005-0000-0000-0000-000000000000', true, 20, '');
\echo appeal-parts OK
