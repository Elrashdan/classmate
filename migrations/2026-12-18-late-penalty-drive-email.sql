-- Hadro: خصم تأخير مستقبلي + تغيير بريد هيئة التدريس
-- لا يُنفَّذ إلا بموافقة أحمد الصريحة. وقت التفعيل = وقت تنفيذ هذا الملف، فلا أثر رجعي.
begin;
do $$
begin
  if md5(pg_get_functiondef('public.student_tasks(text)'::regprocedure)) <> 'd05d1969f74a73a4d3c8e5fbab921cd4'
     or md5(pg_get_functiondef('public.staff_me()'::regprocedure)) <> '42d4315ee067c70899d1f656c695af68'
     or md5(pg_get_functiondef('public.course_appeals(uuid)'::regprocedure)) <> '2cdfd8de2dd55296ea5c5d801dacf744' then
    raise exception 'live function fingerprint mismatch; rebuild migration from live definitions';
  end if;
end $$;

alter table public.settings add column if not exists late_penalty_from timestamptz;
update public.settings set late_penalty_from = now() where late_penalty_from is null;

create or replace function public.late_penalty(t public.tasks, s public.submissions)
returns integer language sql stable security definer set search_path to 'public' as $$
  select case when
    (select late_penalty_from from public.settings limit 1) is not null
    and s.submitted_at >= (select late_penalty_from from public.settings limit 1)
    and t.due_at is not null and s.submitted_at > t.due_at
    and not exists (select 1 from public.task_extensions x where x.task_id = t.id and x.student_code = s.student_code and x.active)
    and not (s.late_by is not null and not coalesce(s.late, false))
  then 10 else 0 end
$$;
revoke all on function public.late_penalty(public.tasks, public.submissions) from public, anon, authenticated;

create table if not exists public.staff_email_changes (
  old_email text primary key,
  new_email text not null unique,
  auth_user_id uuid not null,
  created_at timestamptz not null default now(),
  confirmed_at timestamptz
);
alter table public.staff_email_changes enable row level security;
revoke all on table public.staff_email_changes from public, anon, authenticated;

create or replace function public.staff_email_change_start(p_new text)
returns boolean language plpgsql security definer set search_path to 'public' as $$
declare old_e text := my_email(); new_e text := lower(trim(coalesce(p_new,''))); dom text;
begin
  if auth.uid() is null or staff_role() is null then raise exception 'not_allowed'; end if;
  if new_e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'bad_email'; end if;
  if new_e = old_e then raise exception 'email_same'; end if;
  select domain into dom from public.settings limit 1;
  if coalesce(dom,'') <> '' and new_e not like '%@' || dom then raise exception 'wrong_domain'; end if;
  if exists (select 1 from public.staff where email = new_e)
     or exists (select 1 from auth.users where lower(email) = new_e)
     or exists (select 1 from public.staff_email_changes where new_email = new_e and old_email <> old_e and confirmed_at is null)
  then raise exception 'email_taken'; end if;
  insert into public.staff_email_changes(old_email,new_email,auth_user_id)
  values (old_e,new_e,auth.uid())
  on conflict (old_email) do update set new_email=excluded.new_email, auth_user_id=excluded.auth_user_id, created_at=now(), confirmed_at=null;
  return true;
end $$;

create or replace function public.staff_email_sync()
returns boolean language plpgsql security definer set search_path to 'public' as $$
declare ch public.staff_email_changes; s record; nt jsonb;
begin
  if auth.uid() is null then return false; end if;
  select * into ch from public.staff_email_changes
   where new_email = my_email() and auth_user_id = auth.uid() and confirmed_at is null;
  if ch.old_email is null then return false; end if;
  if exists (select 1 from public.staff where email = ch.new_email and email <> ch.old_email) then
    raise exception 'email_taken';
  end if;
  update public.staff set email = ch.new_email where email = ch.old_email;
  update public.courses set owner_email = ch.new_email where owner_email = ch.old_email;
  delete from public.course_tas a using public.course_tas b
   where a.email = ch.old_email and b.email = ch.new_email and a.course_id = b.course_id;
  update public.course_tas set email = ch.new_email where email = ch.old_email;
  delete from public.tt_team_skip a using public.tt_team_skip b
   where a.email = ch.old_email and b.email = ch.new_email and a.course_id = b.course_id;
  update public.tt_team_skip set email = ch.new_email where email = ch.old_email;
  for s in select id, team from public.tt_slots where team::text like '%' || ch.old_email || '%' loop
    select coalesce(jsonb_agg(jsonb_set(t, '{staff}', coalesce((
      select jsonb_agg(case when p->>'e' = ch.old_email then jsonb_set(p, '{e}', to_jsonb(ch.new_email)) else p end order by o2)
      from jsonb_array_elements(t->'staff') with ordinality z(p,o2)), '[]'::jsonb)) order by o1), '[]'::jsonb)
      into nt from jsonb_array_elements(s.team) with ordinality y(t,o1);
    if nt is distinct from s.team then update public.tt_slots set team = nt where id = s.id; end if;
  end loop;
  update public.staff_email_changes set confirmed_at = now() where old_email = ch.old_email;
  perform log_audit(null, 'غيّر بريده المسجل إلى ' || ch.new_email);
  return true;
end $$;
revoke all on function public.staff_email_change_start(text) from public, anon;
revoke all on function public.staff_email_sync() from public, anon;
grant execute on function public.staff_email_change_start(text) to authenticated;
grant execute on function public.staff_email_sync() to authenticated;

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
                 'bonus', case when t.released then s.bonus end, 'late_penalty', late_penalty(t, s),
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
      'old_grade', a.old_grade, 'cur_grade', s.grade, 'sub_md5', s.md5, 'sub_file_id', s.file_id, 'cur_bonus', s.bonus, 'minus', task_minus(t.id, a.student_code), 'late_penalty', case when s.task_id is null then 0 else late_penalty(t, s) end, 'status', a.status, 'new_grade', a.new_grade, 'reply', a.reply,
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
  perform staff_email_sync();
  if staff_role() is null then return null; end if;
  select * into r from staff where email = my_email();
  if r.status = 'invited' then
    update staff set status = 'active' where email = r.email;
    perform log_audit(null, r.name || ' فعّل حسابه');
    r.status := 'active';
  end if;
  return json_build_object('email', r.email, 'name', r.name, 'role', r.role, 'status', r.status, 'must_change_pw', r.must_change_pw);
end $function$;

do $$
begin
  if not exists (select 1 from public.settings where late_penalty_from is not null) then
    raise exception 'late penalty activation missing';
  end if;
end $$;
commit;
