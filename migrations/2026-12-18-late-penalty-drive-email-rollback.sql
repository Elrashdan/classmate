-- Rollback: يعيد الدوال الأصلية ويحذف إضافات الترحيل. لا يعيد بريدًا تغيّر فعليًا.
begin;
CREATE OR REPLACE FUNCTION public.student_tasks(p_token text)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare code text := student_from_token(p_token);
begin
  if code is null then raise exception 'not_signed_in'; end if;
  return json_build_object('now_ms', floor(extract(epoch from now()) * 1000)::bigint, 'tasks', coalesce((
    select json_agg(json_build_object(
      'id', t.id, 'course_id', c.id, 'course', c.name, 'prof', course_prof(c.id), 'title', t.title, 'details', t.details,
      'max', t.max_grade, 'due_at', t.due_at, 'late', t.late, 'mode', t.mode, 'grp', t.grp, 'released', t.released,
      'parts', t.parts,
      'open', (now() <= t.due_at or t.late = 'accept' or task_ext_until(t.id, code) is not null
              or exists (select 1 from submissions f where f.task_id = t.id and f.student_code = code and f.fix_at is not null and f.fix_done_at is null)),
      'ext_until', task_ext_until(t.id, code),
      'ext_reason', (select x.reason from task_extensions x where x.task_id = t.id and x.student_code = code and x.active and x.until > now()),
      'absent_rule', t.absent_rule, 'present_day', t.present_day, 'at_home', t.at_home, 'absent_due', absent_on_due(t, code),
      'refused', (t.absent_rule = 'refuse' and absent_on_due(t, code) and not task_excused(t.id, code) and task_ext_until(t.id, code) is null),
      'excused', task_excused(t.id, code),
      'minus', task_minus(t.id, code), 'minus_note', case when t.minus ? code then t.minus_note end,
      'mine', (select json_build_object('kind', s.kind, 'url', s.url, 'file_id', s.file_id, 'file_name', s.file_name, 'mime', s.mime,
                 'size', s.size, 'submitted_at', s.submitted_at, 'late', s.late, 'late_manual', s.late_by is not null, 'version', s.version, 'note', s.note,
                 'graded', s.grade is not null, 'rejected', s.rejected_at is not null,
                 'fix', s.fix_at is not null and s.fix_done_at is null, 'fix_reason', case when s.fix_at is not null and s.fix_done_at is null then fix_reason_text(s.fix_reason) end, 'fix_done', s.fix_done_at,
                 'grade', case when t.released then s.grade end,
                 'parts', case when t.released then s.parts end,
                 'bonus', case when t.released then s.bonus end,
                 'feedback', case when t.released then s.feedback end)
               from submissions s where s.task_id = t.id and s.student_code = code)
    ) order by t.due_at)
    from enrollments e join courses c on c.id = e.course_id join tasks t on t.course_id = c.id
    where e.student_code = code and not c.archived
      and (t.grp is null or t.grp = e.grp or exists (select 1 from submissions x where x.task_id = t.id and x.student_code = code)
           or task_ext_until(t.id, code) is not null)), '[]'::json));
end $function$;

CREATE OR REPLACE FUNCTION public.course_appeals(cid uuid)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if course_role(cid) is null then raise exception 'not_allowed'; end if;
  return coalesce((select json_agg(json_build_object('id', a.id, 'task_id', a.task_id, 'task', t.title, 'max', t.max_grade, 'student_code', a.student_code,
      'name', e.name, 'grp', e.grp, 'reason', a.reason, 'note', a.note, 'file_url', a.file_url, 'file_id', a.file_id, 'file_name', a.file_name,
      'old_grade', a.old_grade, 'cur_grade', s.grade, 'sub_md5', s.md5, 'sub_file_id', s.file_id, 'cur_bonus', s.bonus, 'status', a.status, 'new_grade', a.new_grade, 'reply', a.reply,
      'decided_by', staff_name(a.decided_by), 'decided_at', a.decided_at, 'created_at', a.created_at) order by (a.status = 'pending') desc, a.created_at desc)
    from grade_appeals a join tasks t on t.id = a.task_id
    left join enrollments e on e.course_id = t.course_id and e.student_code = a.student_code
    left join submissions s on s.task_id = a.task_id and s.student_code = a.student_code
    where t.course_id = cid and (a.status = 'pending' or a.created_at > now() - interval '120 days') and a.status <> 'withdrawn'), '[]'::json);
end $function$;

CREATE OR REPLACE FUNCTION public.staff_me()
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r staff;
begin
  if staff_role() is null then return null; end if;
  select * into r from staff where email = my_email();
  if r.status = 'invited' then
    update staff set status = 'active' where email = r.email;
    perform log_audit(null, r.name || ' فعّل حسابه');
    r.status := 'active';
  end if;
  return json_build_object('email', r.email, 'name', r.name, 'role', r.role, 'status', r.status, 'must_change_pw', r.must_change_pw);
end $function$;

drop function if exists public.staff_email_change_start(text);
drop function if exists public.staff_email_sync();
drop table if exists public.staff_email_changes;
drop function if exists public.late_penalty(public.tasks, public.submissions);
alter table public.settings drop column if exists late_penalty_from;
commit;
