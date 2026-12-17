-- Hadro: إكمال إعادة حساب «متأخر» عند الطالب (2026-12-17)
-- التغيير الوحيد: student_tasks ترجع late_manual (هل الحالة معدّلة يدويًا؟)
-- من دون كشف هوية المعدِّل. لا تغيير في أي جدول أو بيانات أو درجات.
-- مبني على تعريف الدالة الحي حرفيًا، مع حارس بصمة: لو تغيّر التعريف
-- الحي عن البصمة المتوقعة يتوقف التنفيذ ولا يُلمس شيء.
begin;

do $$
declare cur text;
begin
  select md5(pg_get_functiondef(p.oid)) into cur
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname = 'student_tasks'
    and pg_get_function_identity_arguments(p.oid) = 'p_token text';
  if cur is null then
    raise exception 'student_tasks(p_token text) not found';
  end if;
  if cur <> '39bc4645cb62eccc71b30ddd21339626' then
    raise exception 'student_tasks definition changed since preparation (md5 %), aborting', cur;
  end if;
end $$;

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

-- فحص بعد التنفيذ داخل نفس المعاملة: الحقل الجديد موجود، والتوقيع
-- والمالك وSECURITY DEFINER والصلاحيات كما كانت، وإلا تراجع كامل.
do $$
declare d text; sec boolean; own text; acl text;
begin
  select pg_get_functiondef(p.oid), p.prosecdef, r.rolname,
         coalesce(array_to_string(p.proacl, ','), '')
    into d, sec, own, acl
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  join pg_roles r on r.oid = p.proowner
  where n.nspname = 'public' and p.proname = 'student_tasks'
    and pg_get_function_identity_arguments(p.oid) = 'p_token text';
  if position('''late_manual'', s.late_by is not null' in d) = 0 then
    raise exception 'late_manual missing after replace, rolling back';
  end if;
  if not sec or own <> 'postgres' then
    raise exception 'owner/security changed, rolling back';
  end if;
  if acl not like '%anon=X/postgres%' or acl not like '%authenticated=X/postgres%' then
    raise exception 'execute grants changed, rolling back';
  end if;
end $$;

commit;
