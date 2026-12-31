-- التراجع عن 2026-12-31-merge-students.sql: تعود دوال b201 كما كانت. نسخ ما قبل الدمج (student_merges) تبقى، والدمج الذي تم لا يُفك.
begin;
drop function if exists public.student_dups(uuid), public.merge_student_look(uuid, text, text), public.student_dup_skip(uuid, text, text), public.merge_student(uuid, text, text, jsonb), public.merge_student_core(uuid, text, text, text, jsonb), public.merge_mark(tasks, submissions);
create or replace function public.name_tokens(p text) returns text[]
language sql immutable as $$
  select coalesce(array_agg(regexp_replace(t, '^ال(?=..)', '') order by o), '{}')
  from unnest(string_to_array(trim(regexp_replace(translate(regexp_replace(coalesce(p, ''), '[ً-ٰٟ]', '', 'g'), 'أإآةى', 'اااهي'), '\s+', ' ', 'g')), ' ')) with ordinality u(t, o)
  where t <> ''
$$;
create or replace function public.merge_student_core(cid uuid, p_from text, p_into text, p_why text) returns void
language plpgsql security definer set search_path = public as $$
declare nf text; ni text;
begin
  select name into nf from enrollments where course_id = cid and student_code = p_from;
  select name into ni from enrollments where course_id = cid and student_code = p_into;
  if nf is null or ni is null or p_from = p_into then raise exception 'not_found'; end if;
  update attendance a set student_code = p_into where a.student_code = p_from and a.session_id in (select id from sessions where course_id = cid)
    and not exists (select 1 from attendance x where x.session_id = a.session_id and x.student_code = p_into);
  delete from attendance where student_code = p_from and session_id in (select id from sessions where course_id = cid);
  update attempts set student_code = p_into where student_code = p_from and session_id in (select id from sessions where course_id = cid);
  update submissions s set student_code = p_into where s.student_code = p_from and s.task_id in (select id from tasks where course_id = cid)
    and not exists (select 1 from submissions x where x.task_id = s.task_id and x.student_code = p_into);
  delete from submissions where student_code = p_from and task_id in (select id from tasks where course_id = cid);
  update task_excuses s set student_code = p_into where s.student_code = p_from and s.task_id in (select id from tasks where course_id = cid)
    and not exists (select 1 from task_excuses x where x.task_id = s.task_id and x.student_code = p_into);
  delete from task_excuses where student_code = p_from and task_id in (select id from tasks where course_id = cid);
  update task_extensions s set student_code = p_into where s.student_code = p_from and s.task_id in (select id from tasks where course_id = cid)
    and not exists (select 1 from task_extensions x where x.task_id = s.task_id and x.student_code = p_into);
  delete from task_extensions where student_code = p_from and task_id in (select id from tasks where course_id = cid);
  update appeal_grants s set student_code = p_into where s.student_code = p_from and s.task_id in (select id from tasks where course_id = cid)
    and not exists (select 1 from appeal_grants x where x.task_id = s.task_id and x.student_code = p_into);
  delete from appeal_grants where student_code = p_from and task_id in (select id from tasks where course_id = cid);
  update grade_appeals set student_code = p_into where student_code = p_from and task_id in (select id from tasks where course_id = cid);
  update submit_petitions set student_code = p_into where student_code = p_from and task_id in (select id from tasks where course_id = cid);
  update submission_log set student_code = p_into where student_code = p_from and task_id in (select id from tasks where course_id = cid);
  delete from warning_pushed where course_id = cid and student_code = p_from;
  delete from warning_notices where course_id = cid and student_code = p_from;
  delete from warning_announced where course_id = cid and student_code = p_from;
  delete from enrollments where course_id = cid and student_code = p_from;
  perform log_audit(cid, 'دُمج «' || nf || '» (' || p_from || ') في «' || ni || '» (' || p_into || ')' || coalesce(' · ' || nullif(p_why, ''), ''));
  perform warn_retract_student(cid, p_into);
end $$;
create or replace function public.merge_student(cid uuid, p_from text, p_into text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(course_role(cid), '') <> 'owner' then raise exception 'not_allowed'; end if;
  perform merge_student_core(cid, p_from, p_into, 'دمج يدوي');
end $$;
revoke all on function public.merge_student_core(uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.merge_student(uuid, text, text) from public, anon;
grant execute on function public.merge_student(uuid, text, text) to authenticated;
notify pgrst, 'reload schema';
commit;
