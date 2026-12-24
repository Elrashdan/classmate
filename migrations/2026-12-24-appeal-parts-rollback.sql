-- يعيد appeal_decide كما كانت قبل 2026-12-24-appeal-parts.sql (القبول يكتب المجموع وحده). لا يغيّر أي درجة مرصودة.
begin;
drop function if exists public.appeal_decide(uuid, boolean, numeric, text, jsonb);
create or replace function public.appeal_decide(aid uuid, p_accept boolean, p_grade numeric, p_reply text) returns void
language plpgsql security definer set search_path = public as $$
declare a grade_appeals; t tasks; nm text;
begin
  select * into a from grade_appeals where id = aid for update;
  if a.id is null then raise exception 'not_found'; end if;
  select * into t from tasks where id = a.task_id;
  if coalesce(course_role(t.course_id), '') not in ('owner', 'ta') then raise exception 'not_allowed'; end if;
  if a.status <> 'pending' then raise exception 'appeal_decided'; end if;
  nm := coalesce((select name from enrollments where course_id = t.course_id and student_code = a.student_code), a.student_code);
  if p_accept then
    if p_grade is null or p_grade < 0 or p_grade > t.max_grade then raise exception 'grade_range'; end if;
    insert into submissions(task_id, student_code, grade, bonus, feedback, graded_by, graded_at)
      values (t.id, a.student_code, p_grade, 0, '', my_email(), now())
    on conflict (task_id, student_code) do update set grade = excluded.grade, parts = null, graded_by = excluded.graded_by, graded_at = excluded.graded_at;
    update grade_appeals set status = 'accepted', new_grade = p_grade, reply = left(trim(coalesce(p_reply, '')), 1000), decided_by = my_email(), decided_at = now() where id = aid;
    perform log_audit(t.course_id, 'قبول تظلم ' || nm || ' في «' || t.title || '»: الدرجة الجديدة ' || trim_scale(p_grade) || coalesce(' (كانت ' || trim_scale(a.old_grade) || ')', ''));
    insert into notifications(student_code, kind, title, body, url)
      values (a.student_code, 'appeal', 'قُبل تظلمك في «' || t.title || '»', (select name from courses where id = t.course_id) || ' · درجتك الجديدة ' || trim_scale(p_grade) || ' من ' || trim_scale(t.max_grade) || coalesce(' · ' || nullif(trim(p_reply), ''), ''), 'https://elrashdan.github.io/classmate/');
  else
    if length(trim(coalesce(p_reply, ''))) < 3 then raise exception 'appeal_reply'; end if;
    update grade_appeals set status = 'rejected', reply = left(trim(p_reply), 1000), decided_by = my_email(), decided_at = now() where id = aid;
    perform log_audit(t.course_id, 'رفض تظلم ' || nm || ' في «' || t.title || '»');
    insert into notifications(student_code, kind, title, body, url)
      values (a.student_code, 'appeal', 'رُفض تظلمك في «' || t.title || '»', 'السبب: ' || trim(p_reply), 'https://elrashdan.github.io/classmate/');
  end if;
end $$;
revoke all on function public.appeal_decide(uuid, boolean, numeric, text) from public, anon;
grant execute on function public.appeal_decide(uuid, boolean, numeric, text) to authenticated, service_role;
notify pgrst, 'reload schema';
commit;
