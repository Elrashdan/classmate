-- تراجع: إعادة تعريف student_tasks الحي الأصلي حرفيًا (قبل late_manual).
-- لا يمس أي جدول أو بيانات. واجهة الطالب الجديدة تتعامل مع غياب
-- late_manual بالصيغة القديمة، فالتراجع آمن في أي ترتيب.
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
                 'size', s.size, 'submitted_at', s.submitted_at, 'late', s.late, 'version', s.version, 'note', s.note,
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
commit;
