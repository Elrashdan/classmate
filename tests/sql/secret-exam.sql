-- Database test for the secret final exam. Throwaway Postgres only, run from the repo root:
--   createdb t && psql -d t -v ON_ERROR_STOP=1 -f tests/sql/secret-exam.sql
\i tests/sql/merge-terms.sql
delete from tasks; delete from task_merges; delete from submission_log; delete from audit; delete from notifications;
alter table audit add at timestamptz default now();
\i migrations/2026-12-26-moved-students.sql
alter table tasks alter id set default gen_random_uuid();
create table course_tas (course_id uuid, email text);
create table students (student_code text primary key);
insert into students select student_code from enrollments;
update courses set owner_email = 'me', archived = false;
alter table notifications add kind text, add body text, add url text;
alter table task_extensions add by_email text, add at timestamptz default now(); alter table task_excuses add by_email text, add note text default '', add at timestamptz default now();
alter table grade_appeals add created_at timestamptz default now();
create table password_resets (id uuid, student_code text, device_label text, status text, created_at timestamptz);
create table warning_notices (course_id uuid, student_code text, level int); create table warning_announced (course_id uuid, student_code text, level int);
alter table sessions add n int; alter table attendance add at timestamptz;
create function staff_role() returns text language sql as $$ select 'prof' $$;
create function warn_level(x numeric) returns int language sql as $$ select 0 $$;
create function course_absences(c uuid, s text) returns numeric language sql as $$ select 0::numeric $$;
create function appeal_is_open(t tasks) returns boolean language sql as $$ select true $$;
create function appeal_granted(t uuid, c text) returns boolean language sql as $$ select true $$;
create function notify_course(c uuid, g text, k text, t text, b text) returns void language sql as $$ insert into notifications(student_code, kind, title, body) values ('all', k, t, b) $$;
\set defs `node tests/sql/defs.js create_task set_task_released trg_notify_task trg_notify_ext task_reject staff_task_board student_appeal_windows feed_course_items student_petition student_appeal update_task`
:defs
-- Production returns the appeal window of every assignment, announced or not
create or replace function student_appeal_windows(p_token text) returns json language plpgsql stable as $$ declare code text := p_token; begin
  return (select coalesce(json_object_agg(t.id, 1), '{}'::json) from tasks t join enrollments e on e.course_id = t.course_id and e.student_code = code); end $$;
-- and lists assignments that were not announced yet
do $$ begin execute replace(pg_get_functiondef('student_tasks(text)'::regprocedure), 'and (t.mode = ''submit'' or t.released)', ''); end $$;
drop trigger tasks_notify on tasks;
create trigger tasks_notify after insert or update of released on tasks for each row execute function trg_notify_task();
create trigger ext_notify after insert or update on task_extensions for each row execute function trg_notify_ext();
\i migrations/2026-12-31-secret-exam.sql
\i migrations/2026-12-31-secret-exam.sql

create function fails(q text, code text) returns boolean language plpgsql as $$
begin begin execute q; exception when others then if sqlerrm <> code then raise exception 'expected %, got %: %', code, sqlerrm, q; end if; return true; end; raise exception 'expected %, but it passed: %', code, q; end $$;
\set C '''c0000000-0000-0000-0000-000000000000'''
create table e as select create_exam(:C, ' امتحان نهاية الترم ', 60, 'أ', 'term') a, create_exam(:C, 'امتحان نهاية الترم', 60, 'ب', 'term') b, create_exam(:C, 'امتحان نهاية العام', 60, '', 'year') y;
create function id(k text) returns text language sql as $$ select quote_literal(case k when 'a' then a when 'b' then b else y end) from e $$;
select ok((select title = 'امتحان نهاية الترم' and mode = 'manual' and not released and at_home and exam_kind = 'term' and grp = 'أ' from tasks, e where id = e.a), 'created secret from the first moment');
select ok(fails('select create_exam(''c0000000-0000-0000-0000-000000000000'', ''x'', 60, '''', ''final'')', 'bad_input'), 'only the two kinds');

-- grading works as for any assignment
insert into submissions(task_id, student_code, grade, graded_at) select e.a, 's' || i, 40 + i, now() from e, generate_series(1, 5) i;
insert into submissions(task_id, student_code, grade, graded_at) select e.y, 's' || i, 50, now() from e, generate_series(1, 5) i;
update submissions set grade = 45, bonus = 1, feedback = 'x' where student_code = 's1' and task_id = (select a from e);
select update_task((select a from e), 'امتحان', '', 60, null, 'close', 'أ');
select ok((select title = 'امتحان' and exam_kind = 'term' from tasks, e where id = e.a), 'the name can be edited');

-- the student
insert into tasks(id, course_id, title, mode, due_at, released) values ('90000000-0000-0000-0000-000000000000', :C, 'عادي', 'manual', now(), false);
select ok(student_tasks('s1')::text like '%عادي%' and student_tasks('s1')::text not like '%امتحان%' and json_array_length(student_tasks('s1') -> 'tasks') = 1, 'the student list has the assignment and not a trace of the exams');
select ok((select count(*) = 1 from json_object_keys(student_appeal_windows('s1'))), 'nor the appeal windows');
select ok(fails(format('select student_submit(''s1'', %s, ''link'', ''https://x.co/a'', null, ''n'', null, null, null, null, '''')', id('a')), 'manual_task'), 'no upload');
select ok(fails(format('select student_petition(''s1'', %s, ''other'', ''سبب واضح'', null, null, null, null, null)', id('a')), 'manual_task'), 'no petition');

-- every way to tell him
select ok(fails(format('select set_task_released(%s, true)', id('a')), 'exam_secret'), 'cannot be announced');
select ok(fails(format('update tasks set released = true where id = %s', id('a')), 'exam_secret'), 'not even directly');
select ok(fails(format('update tasks set exam_kind = null where id = %s', id('a')), 'exam_fixed'), 'cannot be turned into an assignment');
select ok(fails(format('update tasks set exam_kind = null, released = true where id = %s', id('a')), 'exam_fixed'), 'nor in one step');
select ok(fails(format('update tasks set mode = ''submit'' where id = %s', id('a')), 'exam_secret'), 'nor opened for upload');
select ok(fails('update tasks set exam_kind = ''term'' where id = ''90000000-0000-0000-0000-000000000000''', 'exam_fixed'), 'and an assignment does not become an exam');
select ok(fails(format('select task_reject(%s, array[''s1''], true, '''')', id('a')), 'exam_secret'), 'no rejection message');
select ok(fails(format('insert into task_extensions(task_id, student_code, until) values (%s, ''s1'', now() + interval ''1 day'')', id('a')), 'exam_secret'), 'no extension message');
select ok(fails(format('insert into task_excuses(task_id, student_code) values (%s, ''s1'')', id('a')), 'exam_secret'), 'no excuse');
select ok(fails(format('insert into task_links(task_id) values (%s)', id('a')), 'exam_secret'), 'no public link');
select ok(fails(format('insert into appeal_grants(task_id, student_code) values (%s, ''s1'')', id('a')), 'exam_secret'), 'no appeal grant');
select ok(fails(format('insert into grade_appeals(task_id, student_code) values (%s, ''s1'')', id('a')), 'exam_secret'), 'no appeal');
select ok(fails(format('insert into submit_petitions(task_id, student_code) values (%s, ''s1'')', id('a')), 'exam_secret'), 'no petition row');
select ok(fails(format('update submissions set fix_at = now() where task_id = %s and student_code = ''s1''', id('a')), 'exam_secret'), 'no upload-again request');
select ok((select count(*) = 0 from notifications), 'nobody was notified of anything');
select ok(staff_task_board()::text not like '%امتحان%', 'not offered among the grades to announce');

-- an exam graded later does not make an earlier assignment look collect-only
insert into tasks(id, course_id, title, mode, due_at) values ('91000000-0000-0000-0000-000000000000', :C, 'مرفوع', 'submit', now() - interval '3 days');
insert into submissions(task_id, student_code, kind, url, submitted_at, version) values ('91000000-0000-0000-0000-000000000000', 's1', 'link', 'u', now() - interval '4 days', 1);
select ok(exists (select 1 from feed_course_items(:C) x where x ->> 'kind' = 'grade' and x ->> 'title' like '%مرفوع%'), 'work that needs grading is still reported');

-- merging
insert into tasks(id, course_id, title, mode, due_at, released, grp, max_grade) values ('92000000-0000-0000-0000-000000000000', :C, 'عادي ب', 'manual', now(), false, 'ب', 60);
select ok(fails(format('select merge_tasks(%s, ''92000000-0000-0000-0000-000000000000'', ''م'', null)', id('a')), 'merge_exam'), 'an exam does not merge with an assignment');
delete from tasks where id = '92000000-0000-0000-0000-000000000000';
select merge_tasks((select a from e), (select b from e), 'امتحان الفرقة', null);
select ok((select count(*) = 1 and bool_and(exam_kind = 'term' and not released and mode = 'manual') from tasks where title = 'امتحان الفرقة'), 'two groups'' exams merge and stay secret');
select ok(student_tasks('s1')::text not like '%امتحان%' and student_tasks('s6')::text not like '%امتحان%' and (select count(*) = 1 from notifications), 'still nothing for the student after the merge');

-- the normal assignment is unchanged
select set_task_released('90000000-0000-0000-0000-000000000000', true);
select ok((select released from tasks where id = '90000000-0000-0000-0000-000000000000'), 'a normal assignment is still announced');
select ok(not has_function_privilege('anon', 'create_exam(uuid,text,numeric,text,text)', 'execute') and has_function_privilege('authenticated', 'create_exam(uuid,text,numeric,text,text)', 'execute'), 'permissions');

\set ON_ERROR_STOP off
\i migrations/2026-12-31-secret-exam-rollback.sql
rollback;
\set ON_ERROR_STOP on
select ok(student_tasks('s1')::text not like '%امتحان%' and fails('update tasks set released = true where exam_kind = ''term''', 'exam_secret'), 'the rollback refuses while an exam exists');
delete from tasks where exam_kind is not null;
\i migrations/2026-12-31-secret-exam-rollback.sql
select ok(not exists (select 1 from information_schema.columns where table_name = 'tasks' and column_name = 'exam_kind') and student_tasks('s1')::text like '%عادي%', 'rollback restores the old functions');
\echo SECRET EXAM OK
