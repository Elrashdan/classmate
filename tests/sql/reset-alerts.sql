-- Database test for the password-reset alert to a student's staff. Throwaway Postgres only, run from the repo root:
--   createdb t && psql -d t -v ON_ERROR_STOP=1 -f tests/sql/reset-alerts.sql
do $$ begin create role anon; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
create function ok(b boolean, m text) returns text language plpgsql as $$ begin if b is not true then raise exception 'FAILED: %', m; end if; return 'ok ' || m; end $$;
set check_function_bodies = off;
create table courses (id uuid primary key, name text, owner_email text, archived boolean default false);
create table course_tas (course_id uuid, email text);
create table enrollments (course_id uuid, student_code text, name text);
create table password_resets (id uuid primary key default gen_random_uuid(), student_code text, status text default 'pending', device_label text, created_at timestamptz default now());
create table notifications (id bigserial, student_code text, kind text, title text, body text, url text, created_at timestamptz default now());
create function my_email() returns text language sql as $$ select 'l@x' $$;
-- the other kinds need tables of their own; an empty stand-in with the same first line is enough for the patch and its rollback
create function feed_course_items(cid uuid) returns setof jsonb language sql stable as $$
  select jsonb_build_object('kind', 'appeal', 'course_id', cid) where false
$$;
\set defs `node tests/sql/defs.js staff_note_meta`
:defs
create temp table was as select pg_get_functiondef('feed_course_items(uuid)'::regprocedure) f, pg_get_functiondef('staff_note_meta(notifications)'::regprocedure) m;
\i migrations/2026-12-30-reset-alerts.sql
\i migrations/2026-12-30-reset-alerts.sql
\set A '''a0000000-0000-0000-0000-000000000000'''
\set B '''b0000000-0000-0000-0000-000000000000'''
\set Z '''c0000000-0000-0000-0000-000000000000'''
insert into courses values (:A, 'أ', 'l@x', false), (:B, 'ب', 'l@x', false), (:Z, 'قديمة', 'old@x', true);
insert into course_tas values (:A, 'ta@x'), (:B, 'l@x');
insert into enrollments values (:A, 's1', 'منى'), (:B, 's1', 'منى'), (:Z, 's1', 'منى'), (:B, 's2', 'هدى');
insert into password_resets(student_code, device_label) values ('s1', 'Firefox · Windows');
select ok((select array_agg(student_code order by student_code) = array['staff:l@x', 'staff:ta@x'] from notifications), 'each lecturer and assistant once, not those of an archived course');
select ok((select bool_and(n.url like '%staff.html#reset=' || r.id and n.body = 'منى (s1)' and n.title = 'طلب استعادة كلمة السر') from notifications n, password_resets r), 'the alert names the student and opens this request');
select ok((select x ->> 'title' = 'منى' and x ->> 'code' = 's1' and x ->> 'device' = 'Firefox · Windows' and x ->> 'ref' = (select id::text from password_resets) from feed_course_items(:A) x), 'the bell has the request');
select ok((select bool_and((staff_note_meta(n) ->> 'done')::boolean) from notifications n), 'the alert is not a second line in the bell');
insert into password_resets(student_code) values ('s1'); insert into password_resets(student_code) values ('s1'); insert into password_resets(student_code) values ('s1');
select ok((select count(*) = 6 from notifications), 'the fourth request within an hour is silent') ;
select ok((select count(*) = 4 from feed_course_items(:A)), 'but it is still in the bell');
update password_resets set status = 'approved';
select ok((select count(*) = 0 from feed_course_items(:A)), 'answered: gone');
insert into password_resets(student_code, created_at) values ('s2', now() - interval '25 hours');
select ok((select count(*) = 0 from feed_course_items(:B)), 'expired: not shown');
insert into password_resets(student_code) values ('nobody');
select ok(not has_function_privilege('authenticated', 'trg_reset_notify()', 'execute'), 'permissions');
\i migrations/2026-12-30-reset-alerts-rollback.sql
select ok((select f = pg_get_functiondef('feed_course_items(uuid)'::regprocedure) and m = pg_get_functiondef('staff_note_meta(notifications)'::regprocedure) from was), 'rollback restores both functions exactly');
\echo RESET ALERTS OK
