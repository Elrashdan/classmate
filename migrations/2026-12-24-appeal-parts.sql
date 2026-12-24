-- Hadro: قبول التظلم في تكليف مقسّم على مشاريع فرعية يعدّل درجات المشاريع نفسها، والمجموع يُحسب منها (2026-12-24)
-- كان القبول يكتب المجموع وحده ويمسح تفاصيل المشاريع الفرعية. لا يغيّر هذا الملف أي درجة مرصودة.
begin;

drop function if exists public.appeal_decide(uuid, boolean, numeric, text);

-- p_parts: [4.5, null, 3] بترتيب tasks.parts. إلزامي حين يكون التكليف مقسّمًا، ويُحسب منه المجموع (p_grade لا يُستخدم حينها)
create or replace function public.appeal_decide(aid uuid, p_accept boolean, p_grade numeric, p_reply text, p_parts jsonb default null) returns void
language plpgsql security definer set search_path = public as $$
declare a grade_appeals; t tasks; nm text; g numeric := p_grade; pp jsonb; was jsonb; x jsonb; v numeric; k int; d text;
begin
  select * into a from grade_appeals where id = aid for update;
  if a.id is null then raise exception 'not_found'; end if;
  select * into t from tasks where id = a.task_id;
  if coalesce(course_role(t.course_id), '') not in ('owner', 'ta') then raise exception 'not_allowed'; end if;
  if a.status <> 'pending' then raise exception 'appeal_decided'; end if;
  nm := coalesce((select name from enrollments where course_id = t.course_id and student_code = a.student_code), a.student_code);
  if p_accept then
    if jsonb_typeof(t.parts) = 'array' and jsonb_array_length(t.parts) > 0 then
      if p_parts is null or jsonb_typeof(p_parts) <> 'array' or jsonb_array_length(p_parts) <> jsonb_array_length(t.parts) then raise exception 'appeal_parts'; end if;
      select parts into was from submissions where task_id = t.id and student_code = a.student_code;
      g := null; pp := '[]'::jsonb;
      for k in 0 .. jsonb_array_length(t.parts) - 1 loop
        x := p_parts->k; v := nullif(x #>> '{}', '')::numeric;
        if v is not null and (v < 0 or v > (t.parts->k->>'max')::numeric) then raise exception 'grade_range'; end if;
        pp := pp || jsonb_build_array(v);
        if v is not null then g := coalesce(g, 0) + v; end if;
        if v is distinct from (was->k #>> '{}')::numeric then
          d := coalesce(d || '، ', '') || (t.parts->k->>'name') || ' ' || coalesce(trim_scale((was->k #>> '{}')::numeric)::text, '—') || ' ← ' || coalesce(trim_scale(v)::text, '—');
        end if;
      end loop;
      if g is null then raise exception 'appeal_parts'; end if;
    end if;
    if g is null or g < 0 or g > t.max_grade then raise exception 'grade_range'; end if;
    insert into submissions(task_id, student_code, grade, bonus, feedback, parts, graded_by, graded_at)
      values (t.id, a.student_code, g, 0, '', pp, my_email(), now())
    on conflict (task_id, student_code) do update set grade = excluded.grade, parts = excluded.parts, graded_by = excluded.graded_by, graded_at = excluded.graded_at;
    update grade_appeals set status = 'accepted', new_grade = g, reply = left(trim(coalesce(p_reply, '')), 1000), decided_by = my_email(), decided_at = now() where id = aid;
    perform log_audit(t.course_id, 'قبول تظلم ' || nm || ' في «' || t.title || '»: الدرجة الجديدة ' || trim_scale(g) || coalesce(' (كانت ' || trim_scale(a.old_grade) || ')', '') || coalesce(' · ' || d, ''));
    insert into notifications(student_code, kind, title, body, url)
      values (a.student_code, 'appeal', 'قُبل تظلمك في «' || t.title || '»', (select name from courses where id = t.course_id) || ' · درجتك الجديدة ' || trim_scale(g) || ' من ' || trim_scale(t.max_grade) || coalesce(' · ' || nullif(trim(p_reply), ''), ''), 'https://elrashdan.github.io/classmate/');
  else
    if length(trim(coalesce(p_reply, ''))) < 3 then raise exception 'appeal_reply'; end if;
    update grade_appeals set status = 'rejected', reply = left(trim(p_reply), 1000), decided_by = my_email(), decided_at = now() where id = aid;
    perform log_audit(t.course_id, 'رفض تظلم ' || nm || ' في «' || t.title || '»');
    insert into notifications(student_code, kind, title, body, url)
      values (a.student_code, 'appeal', 'رُفض تظلمك في «' || t.title || '»', 'السبب: ' || trim(p_reply), 'https://elrashdan.github.io/classmate/');
  end if;
end $$;

revoke all on function public.appeal_decide(uuid, boolean, numeric, text, jsonb) from public, anon;
grant execute on function public.appeal_decide(uuid, boolean, numeric, text, jsonb) to authenticated, service_role;
notify pgrst, 'reload schema';

commit;
