-- Database test for students who change groups. Throwaway Postgres only, run from the repo root:
--   createdb t && psql -d t -v ON_ERROR_STOP=1 -f tests/sql/moved-students.sql
\i tests/sql/merge-terms.sql
delete from tasks; delete from audit; delete from enrollments;
insert into enrollments(course_id, student_code, name, grp) select 'c0000000-0000-0000-0000-000000000000', c, n, g from (values ('m1', 'منى علي', 'ب'), ('m2', 'منى علي حسن', 'ب'), ('m3', 'سارة', 'أ'), ('m4', 'هدى', 'ب'), ('m5', 'ليلى', 'أ'), ('m6', 'نور', 'أ')) v(c, n, g);
insert into audit(actor, course_id, action) select 'x', 'c0000000-0000-0000-0000-000000000000', a from unnest(array['نقل منى علي من مجموعة أ إلى مجموعة ب', 'نقل هدى من دون مجموعة إلى مجموعة ب', 'نقل سارة من مجموعة أ إلى مجموعة ب']) a;
alter table audit add if not exists at timestamptz; update audit set at = '2026-11-10';
insert into tasks(id, course_id, title, grp, mode, due_at, created_by) values
 ('71000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000000', 'ب قبل', 'ب', 'submit', '2026-11-01', 'me'),
 ('72000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000000', 'ب بعد', 'ب', 'submit', '2026-11-20', 'me'),
 ('73000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000000', 'أ قبل', 'أ', 'submit', '2026-11-01', 'me'),
 ('74000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000000', 'للكل', null, 'submit', '2026-11-01', 'me');
\i migrations/2026-12-26-moved-students.sql
\i migrations/2026-12-26-moved-students.sql
create function sees(c text) returns text language sql as $$ select string_agg(x ->> 'title', ',' order by x ->> 'title') from json_array_elements(student_tasks(c) -> 'tasks') x $$;
select ok(sees('m1') = 'ب بعد,للكل', 'moved from the log: the new group''s earlier work is not asked');
select ok((select grp_moves is null from enrollments where student_code = 'm2') and sees('m2') = 'ب بعد,ب قبل,للكل', 'a longer name that starts the same is not confused, and is counted as before');
select ok((select grp_moves is null from enrollments where student_code = 'm3'), 'a log that does not end in the current group is not used');
select ok(sees('m4') = 'ب بعد,ب قبل,للكل', 'given a first group is not a move');
update enrollments set grp = 'ب' where student_code = 'm5';
select ok((select grp_moves -> 0 ->> 'from' = 'أ' from enrollments where student_code = 'm5') and sees('m5') = 'للكل', 'a move made now is recorded and everything past in the new group is not asked');
insert into submissions(task_id, student_code, grade) values ('71000000-0000-0000-0000-000000000000', 'm5', 70);
insert into task_extensions(task_id, student_code, until) values ('72000000-0000-0000-0000-000000000000', 'm5', now() + interval '1 day');
select ok(sees('m5') = 'ب بعد,ب قبل,للكل', 'work he has, or an extension he was given, stays');
update enrollments set grp = 'أ' where student_code = 'm5';
select ok(sees('m5') like '%أ قبل%', 'moved back: his own group''s old work is asked again');
update enrollments set name = 'نور ٢', grp = 'أ' where student_code = 'm6';
select ok((select grp_moves is null from enrollments where student_code = 'm6'), 'saving the same group records nothing');
update enrollments set spared = array['73000000-0000-0000-0000-000000000000'::uuid] where student_code = 'm6';
select ok(sees('m6') = 'للكل', 'a spared assignment is not asked');
select ok(has_column_privilege('authenticated', 'enrollments', 'grp_moves', 'select') and not has_function_privilege('authenticated', 'task_spared(tasks,text)', 'execute'), 'permissions');
\i migrations/2026-12-26-moved-students-rollback.sql
select ok(sees('m1') = 'ب بعد,ب قبل,للكل', 'rollback restores the old list');
\echo MOVED OK
