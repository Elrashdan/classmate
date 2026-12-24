-- Database test for merge_tasks. Runs on an empty throwaway Postgres (never on production):
--   createdb t && psql -d t -v ON_ERROR_STOP=1 -f tests/sql/merge-tasks.sql
-- The tables and helpers below copy the production definitions the function depends on.
\set QUIET on
do $$ begin create role anon; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
create table settings (late_penalty_from timestamptz);
create table courses (id uuid primary key, name text);
create table enrollments (course_id uuid, student_code text, name text, grp text not null default '', primary key (course_id, student_code));
create table audit (id bigserial, actor text, course_id uuid, action text);
create table notifications (student_code text, title text);
create table tasks (id uuid primary key, course_id uuid not null references courses(id), title text not null, details text not null default '', max_grade numeric not null default 100,
  due_at timestamptz not null, late text not null default 'accept', mode text not null default 'submit', grp text, released boolean not null default true, created_by text not null default 'me',
  created_at timestamptz not null default now(), absent_rule text not null default 'flag', present_day date, at_home boolean not null default false, parts jsonb, appeal_mode text not null default 'auto',
  appeal_from timestamptz, appeal_until timestamptz, minus jsonb not null default '{}', minus_note text not null default '', is_midterm boolean not null default false);
create unique index tasks_one_midterm on tasks (course_id, coalesce(grp, '')) where is_midterm;
create table submissions (task_id uuid not null references tasks(id) on delete cascade, student_code text not null, kind text, url text, file_id text, file_name text, mime text, size bigint, md5 text,
  file_modified timestamptz, note text not null default '', submitted_at timestamptz, late boolean not null default false, version int not null default 0, grade numeric, bonus numeric not null default 0,
  feedback text not null default '', parts jsonb, fix_done_at timestamptz, late_by text, late_at timestamptz, late_note text, primary key (task_id, student_code));
create table task_excuses (task_id uuid references tasks(id) on delete cascade, student_code text, active boolean default true, primary key (task_id, student_code));
create table task_extensions (task_id uuid references tasks(id) on delete cascade, student_code text, until timestamptz, active boolean default true, primary key (task_id, student_code));
create table appeal_grants (task_id uuid references tasks(id) on delete cascade, student_code text, primary key (task_id, student_code));
create table grade_appeals (id uuid primary key default gen_random_uuid(), task_id uuid references tasks(id) on delete cascade, student_code text, status text default 'pending');
create unique index on grade_appeals (task_id, student_code) where status = 'pending';
create table submit_petitions (id uuid primary key default gen_random_uuid(), task_id uuid references tasks(id) on delete cascade, student_code text);
create table task_links (id uuid primary key default gen_random_uuid(), task_id uuid references tasks(id) on delete cascade, revoked boolean default false);
create table submission_log (id bigserial primary key, task_id uuid, student_code text);
create function my_email() returns text language sql as $$ select coalesce(nullif(current_setting('t.me', true), ''), 'me') $$;
create function can_edit_task(t tasks) returns boolean language sql as $$ select t.created_by = my_email() $$;
create function log_audit(cid uuid, act text) returns void language sql as $$ insert into audit(actor, course_id, action) values (my_email(), cid, act) $$;
create function late_penalty(t tasks, s submissions) returns integer language sql stable security definer set search_path to 'public' as $$
  select case when (select late_penalty_from from public.settings limit 1) is not null and s.submitted_at >= (select late_penalty_from from public.settings limit 1)
    and t.due_at is not null and s.submitted_at > t.due_at
    and not exists (select 1 from public.task_extensions x where x.task_id = t.id and x.student_code = s.student_code and x.active)
    and not (s.late_by is not null and not coalesce(s.late, false)) then 10 else 0 end $$;
create function notify_t() returns trigger language plpgsql as $$ begin if tg_op = 'UPDATE' and new.released and not old.released then insert into notifications values ('x', new.title); end if; return null; end $$;
create trigger tasks_notify after insert or update of released on tasks for each row execute function notify_t();
create function log_t() returns trigger language plpgsql as $$ begin
  if new.submitted_at is null or new.kind is null then return new; end if;
  if tg_op = 'UPDATE' and new.version is not distinct from old.version and new.file_id is not distinct from old.file_id and new.url is not distinct from old.url then return new; end if;
  insert into submission_log(task_id, student_code) values (new.task_id, new.student_code); return new; end $$;
create trigger submissions_log after insert or update on submissions for each row execute function log_t();
\i migrations/2026-12-24-merge-tasks.sql

create function total(tid uuid, c text) returns numeric language sql as $$
  select greatest(0, s.grade - coalesce((t.minus ->> c)::numeric, 0) - late_penalty(t, s)) + s.bonus from submissions s join tasks t on t.id = s.task_id where t.id = tid and s.student_code = c $$;
create function ok(v boolean, what text) returns void language plpgsql as $$ begin if v is not true then raise exception 'FAILED: %', what; end if; raise notice 'ok: %', what; end $$;
create function fails(code text, a uuid, b uuid, pick jsonb default '{}', title text default 'x') returns void language plpgsql as $$ begin
  begin perform merge_tasks(a, b, title, pick); exception when others then perform ok(sqlerrm = code, 'refused with ' || code || ' (got ' || sqlerrm || ')'); return; end; raise exception 'FAILED: expected %', code; end $$;

insert into settings values ('2026-01-01');
insert into courses values ('c0000000-0000-0000-0000-000000000000', 'تشريح');
insert into enrollments select 'c0000000-0000-0000-0000-000000000000', 's' || i, 's' || i, case when i <= 5 then 'أ' when i <= 10 then 'ب' else '' end from generate_series(1, 11) i;
-- 1) two manual sheets, no shared student (the skeleton project)
insert into tasks(id, course_id, title, grp, mode, due_at, at_home, absent_rule) values
 ('a1000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000000', 'هيكل أ', 'أ', 'manual', '2026-11-14', true, 'flag'),
 ('b1000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000000', 'هيكل ب', 'ب', 'manual', '2026-10-31', false, 'refuse');
insert into submissions(task_id, student_code, grade) select 'a1000000-0000-0000-0000-000000000000', 's' || i, 60 + i from generate_series(1, 5) i;
insert into submissions(task_id, student_code, grade) select 'b1000000-0000-0000-0000-000000000000', 's' || i, 60 + i from generate_series(6, 10) i;
select fails('title_required', 'a1000000-0000-0000-0000-000000000000', 'b1000000-0000-0000-0000-000000000000', '{}', ' ');
select fails('merge_same_task', 'a1000000-0000-0000-0000-000000000000', 'a1000000-0000-0000-0000-000000000000');
select fails('not_found', 'a1000000-0000-0000-0000-000000000000', 'b9000000-0000-0000-0000-000000000000');
set t.me = 'stranger'; select fails('not_allowed', 'a1000000-0000-0000-0000-000000000000', 'b1000000-0000-0000-0000-000000000000'); set t.me = '';
update tasks set max_grade = 50 where title = 'هيكل ب'; select fails('merge_max', 'a1000000-0000-0000-0000-000000000000', 'b1000000-0000-0000-0000-000000000000'); update tasks set max_grade = 100;
update tasks set released = false where title = 'هيكل ب'; select fails('merge_released', 'a1000000-0000-0000-0000-000000000000', 'b1000000-0000-0000-0000-000000000000'); update tasks set released = true;
delete from notifications;
update enrollments set grp = 'ج' where student_code = 's11'; select fails('merge_more_groups', 'a1000000-0000-0000-0000-000000000000', 'b1000000-0000-0000-0000-000000000000'); update enrollments set grp = '' where student_code = 's11';
select merge_tasks('a1000000-0000-0000-0000-000000000000', 'b1000000-0000-0000-0000-000000000000', ' الهيكل العظمي ', '{}');
select ok((select count(*) = 1 and bool_and(grp is null and title = 'الهيكل العظمي' and due_at = '2026-11-14' and absent_rule = 'flag' and at_home) from tasks), 'one task for the whole class, new name');
select ok((select count(*) = 10 and bool_and(grade = 60 + substr(student_code, 2)::int) from submissions), 'all ten grades kept as they were');
select ok((select jsonb_array_length(snapshot -> 'submissions') = 10 from task_merges), 'backup holds both tasks');
select ok((select count(*) = 0 from notifications), 'no announcement is sent again');
delete from tasks; delete from task_merges; delete from submission_log;

-- 2) manual + online, students in both, penalties, deductions, related rows
insert into tasks(id, course_id, title, grp, mode, due_at, late, minus, minus_note, details) values
 ('a2000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000000', 'أ', 'أ', 'submit', '2026-11-01', 'accept', '{"s1": 5}', 'خصم', 'المطلوب أ'),
 ('b2000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000000', 'ب', 'ب', 'submit', '2026-11-10', 'close', '{"s1": 7, "s6": 3}', '', 'المطلوب ب');
insert into submissions(task_id, student_code, kind, url, submitted_at, late, version, grade, bonus) values
 ('a2000000-0000-0000-0000-000000000000', 's1', 'link', 'u', '2026-11-05', true, 1, 80, 2),   -- late in أ, before the joint date
 ('a2000000-0000-0000-0000-000000000000', 's2', 'link', 'u', '2026-10-30', false, 1, 70, 0),
 ('a2000000-0000-0000-0000-000000000000', 's3', 'link', 'u', '2026-10-30', false, 1, null, 0), -- in both, graded only in ب
 ('a2000000-0000-0000-0000-000000000000', 's4', 'link', 'u', '2026-11-04', true, 1, null, 0),  -- not graded yet
 ('b2000000-0000-0000-0000-000000000000', 's1', 'link', 'v', '2026-11-08', false, 1, 90, 0),
 ('b2000000-0000-0000-0000-000000000000', 's3', 'link', 'v', '2026-11-08', false, 1, 66, 0),
 ('b2000000-0000-0000-0000-000000000000', 's6', 'link', 'v', '2026-11-12', true, 1, 50, 0),    -- late in both
 ('b2000000-0000-0000-0000-000000000000', 's7', 'link', 'v', '2026-11-12', true, 1, 40, 0);
insert into task_extensions values ('b2000000-0000-0000-0000-000000000000', 's7', '2026-11-13', true), ('a2000000-0000-0000-0000-000000000000', 's7', '2026-11-02', false);
insert into task_excuses values ('b2000000-0000-0000-0000-000000000000', 's8', true);
insert into grade_appeals(task_id, student_code) values ('a2000000-0000-0000-0000-000000000000', 's1'), ('b2000000-0000-0000-0000-000000000000', 's1');
insert into submit_petitions(task_id, student_code) values ('b2000000-0000-0000-0000-000000000000', 's9');
insert into task_links(task_id) values ('b2000000-0000-0000-0000-000000000000');
create table before as select student_code c, total(task_id, student_code) v, task_id from submissions where grade is not null;
select fails('merge_appeals', 'a2000000-0000-0000-0000-000000000000', 'b2000000-0000-0000-0000-000000000000', '{"s1":"a2000000-0000-0000-0000-000000000000"}');
update grade_appeals set status = 'rejected' where task_id = 'b2000000-0000-0000-0000-000000000000';
select fails('merge_pick', 'a2000000-0000-0000-0000-000000000000', 'b2000000-0000-0000-0000-000000000000');
select ok((select count(*) = 2 from tasks) and (select count(*) = 8 from submissions), 'a refused merge changes nothing');
select merge_tasks('a2000000-0000-0000-0000-000000000000', 'b2000000-0000-0000-0000-000000000000', 'موحّد', '{"s1":"a2000000-0000-0000-0000-000000000000"}');
select ok((select count(*) = 6 from submissions), 'one row per student');
select ok((select bool_and(total('a2000000-0000-0000-0000-000000000000', c) = v) from before where c <> 's1' or task_id = 'a2000000-0000-0000-0000-000000000000'), 'every final grade is the same after the joint date');
select ok((select minus = '{"s1": 15, "s6": 3}' and minus_note = 'خصم · خصم تأخير' and due_at = '2026-11-10' and late = 'close' and details like '%المطلوب أ%المطلوب ب%' from tasks), 'deduction follows the kept row; lost late penalty becomes a deduction');
select ok((select late and late_by = 'me' from submissions where student_code = 's1'), 'the late mark stays');
select ok((select late_by is null from submissions where student_code = 's4'), 'an ungraded submission follows the joint date');
select ok((select grade = 66 and url = 'v' from submissions where student_code = 's3'), 'the graded row wins');
select ok((select active from task_extensions where student_code = 's7') and exists (select 1 from task_excuses where student_code = 's8') and (select count(*) = 2 from grade_appeals)
  and (select count(*) = 1 from submit_petitions) and (select revoked from task_links) and (select count(*) = 8 and count(distinct task_id) = 1 from submission_log), 'extensions, excuses, appeals, petitions and history moved');
select fails('not_found', 'a2000000-0000-0000-0000-000000000000', 'b2000000-0000-0000-0000-000000000000');
delete from tasks;

-- 3) manual sheet given first: the online task keeps its date and mode
insert into tasks(id, course_id, title, grp, mode, due_at, late, is_midterm) values
 ('a3000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000000', 'أ', 'أ', 'manual', '2026-12-13', 'accept', true),
 ('b3000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000000', 'ب', 'ب', 'submit', '2026-12-01', 'close', true);
select merge_tasks('a3000000-0000-0000-0000-000000000000', 'b3000000-0000-0000-0000-000000000000', 'ميدترم', null);
select ok((select id = 'b3000000-0000-0000-0000-000000000000' and mode = 'submit' and late = 'close' and due_at = '2026-12-01' and is_midterm from tasks), 'online task keeps its date; midterm kept');
select ok(not has_function_privilege('anon', 'merge_tasks(uuid,uuid,text,jsonb)', 'execute') and has_function_privilege('authenticated', 'merge_tasks(uuid,uuid,text,jsonb)', 'execute')
  and not has_table_privilege('authenticated', 'task_merges', 'select'), 'permissions');
