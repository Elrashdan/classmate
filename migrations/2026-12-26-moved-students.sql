-- Hadro: الطالب المنقول إلى مجموعة لا يُحسب عليه تكليف سبق موعده نقله إليها (2026-12-26)
-- يضيف عمودين إلى enrollments، ويسجّل كل نقل من الآن، ويستعيد ما سبق من سجل المادة. لا تتغير أي درجة ولا أي تسليم.
begin;

-- grp_moves = [{"from": "أ", "to": "ب", "at": وقت النقل}] · spared = تكليفات أعفاه منها المحاضر
alter table public.enrollments add column if not exists grp_moves jsonb, add column if not exists spared uuid[];
grant select (grp_moves, spared) on public.enrollments to authenticated;

-- أي طريق يغيّر المجموعة (نقل طالب، رفع كشف جديد، تقسيم المجموعات) يُسجَّل هنا
create or replace function public.trg_enroll_moved() returns trigger language plpgsql set search_path = public as $$
begin
  new.grp_moves := coalesce(old.grp_moves, '[]'::jsonb) || jsonb_build_object('from', coalesce(old.grp, ''), 'to', coalesce(new.grp, ''), 'at', now());
  return new;
end $$;
revoke all on function public.trg_enroll_moved() from public, anon, authenticated;
drop trigger if exists enrollments_moved on public.enrollments;

-- ما سبق من نقل، من سجل المادة. لا يُعتمد إلا إذا انتهى إلى مجموعة الطالب الحالية
update public.enrollments e set grp_moves = m.l from (
  select x.course_id, x.student_code, jsonb_agg(jsonb_build_object('from', x.f, 'to', x.t, 'at', x.at) order by x.at) l, (array_agg(x.t order by x.at desc))[1] last
    from (select e.course_id, e.student_code, a.at,
                 case when p[1] = 'دون مجموعة' then '' else substr(p[1], 8) end f, case when p[2] = 'دون مجموعة' then '' else substr(p[2], 8) end t
            from public.enrollments e join public.audit a on a.course_id = e.course_id and starts_with(a.action, 'نقل ' || e.name || ' من ')
            cross join lateral regexp_match(substr(a.action, length('نقل ' || e.name || ' من ') + 1), '^(دون مجموعة|مجموعة .+) إلى (دون مجموعة|مجموعة .+)$') p
           where p is not null) x
   group by 1, 2) m
 where e.course_id = m.course_id and e.student_code = m.student_code and e.grp_moves is null and coalesce(e.grp, '') = m.last;

create trigger enrollments_moved before update of grp on public.enrollments for each row
  when (coalesce(old.grp, '') is distinct from coalesce(new.grp, '')) execute function public.trg_enroll_moved();

-- نظيرة CM.notAsked في الصفحات: تكليف لمجموعته الحالية فات موعده قبل أن يُنقل إليها، ولا عمل له فيه ولا مهلة
create or replace function public.task_spared(t tasks, p_code text) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(t.grp, '') <> '' and t.due_at < now()
     and not exists (select 1 from submissions s where s.task_id = t.id and s.student_code = p_code)
     and task_ext_until(t.id, p_code) is null
     and exists (select 1 from enrollments e where e.course_id = t.course_id and e.student_code = p_code and e.grp = t.grp
                  and (t.id = any (e.spared)
                       or coalesce((select m ->> 'from' from jsonb_array_elements(e.grp_moves) m
                                     where (m ->> 'at')::timestamptz > t.due_at order by (m ->> 'at')::timestamptz limit 1), t.grp) not in ('', t.grp))) $$;
revoke all on function public.task_spared(tasks, text) from public, anon, authenticated;

-- قائمة الطالب: لا يظهر له ما لم يُطلب منه
do $do$
declare d text := pg_get_functiondef('public.student_tasks(text)'::regprocedure); a text := 'where e.student_code = code and not c.archived';
begin
  if d like '%task_spared(%' then return; end if;
  if array_length(string_to_array(d, a), 1) is distinct from 2 then raise exception 'student_tasks changed, aborting'; end if;
  execute replace(d, a, a || ' and not task_spared(t, code)');
end $do$;

-- دراسة المرئيات 5: «المشروع الثامن : رسم منزلي ٤» لم يكن في جروب أ، فلا يُطلب ممن نُقلوا منه إلى جروب ب. من سلّمه تبقى درجته
update public.enrollments e set spared = array['3e2548e2-1cce-4212-8075-83ec8fe6dc68'::uuid]
 where e.course_id = '60e0b49d-997f-49d6-b540-0feb26d3baa8' and e.grp = 'ب' and e.spared is null
   and exists (select 1 from jsonb_array_elements(e.grp_moves) m where m ->> 'from' = 'أ' and m ->> 'to' = 'ب');

notify pgrst, 'reload schema';
commit;
