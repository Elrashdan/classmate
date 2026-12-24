-- Hadro: دمج تكليف مجموعتين في تكليف واحد (2026-12-24)
-- إضافة فقط: جدول واحد للنسخ الاحتياطية ودالة واحدة. لا تتغير أي بيانات ولا أي دالة قائمة عند التنفيذ.
-- التغيير يحدث فقط حين يضغط صاحب التكليفين «دمج»، وقبله تُحفظ نسخة كاملة مما سيتغير في task_merges.
begin;

create table if not exists public.task_merges (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  kept_task uuid not null,
  gone_task uuid not null,
  title text not null,
  by_email text not null,
  at timestamptz not null default now(),
  snapshot jsonb not null
);
create index if not exists task_merges_course on public.task_merges(course_id, at desc);
-- للاسترجاع من لوحة قاعدة البيانات فقط: لا قراءة ولا كتابة من التطبيق
alter table public.task_merges enable row level security;
revoke all on public.task_merges from public, anon, authenticated;

-- p_pick: {"كود الطالب": "معرّف التكليف الذي تُعتمد درجته"} لمن له درجة في التكليفين
create or replace function public.merge_tasks(p_a uuid, p_b uuid, p_title text, p_pick jsonb) returns json
language plpgsql security definer set search_path = public as $$
declare
  a tasks; b tasks; k tasks; g tasks; m tasks; r record; s submissions; w uuid;
  same_day boolean; mn jsonb := '{}'::jsonb; mnote text; old jsonb; o jsonb; v numeric; d numeric; late_now boolean; pen_added boolean := false;
  drop_k text[] := '{}'; drop_g text[] := '{}'; me text := my_email(); snap jsonb; n int; det text;
begin
  if p_a is null or p_b is null or p_a = p_b then raise exception 'merge_same_task'; end if;
  perform 1 from tasks where id in (p_a, p_b) order by id for update;
  select * into a from tasks where id = p_a;
  select * into b from tasks where id = p_b;
  if a.id is null or b.id is null then raise exception 'not_found'; end if;
  if a.course_id <> b.course_id or not can_edit_task(a) or not can_edit_task(b) then raise exception 'not_allowed'; end if;
  if length(trim(coalesce(p_title, ''))) = 0 then raise exception 'title_required'; end if;
  if length(trim(p_title)) > 200 then raise exception 'merge_title_long'; end if;
  if coalesce(a.grp, '') = '' or coalesce(b.grp, '') = '' or a.grp = b.grp then raise exception 'merge_same_group'; end if;
  if exists (select 1 from enrollments where course_id = a.course_id and coalesce(grp, '') not in ('', a.grp, b.grp)) then raise exception 'merge_more_groups'; end if;
  if a.max_grade <> b.max_grade then raise exception 'merge_max'; end if;
  if a.parts is distinct from b.parts then raise exception 'merge_parts'; end if;
  if a.released <> b.released then raise exception 'merge_released'; end if;
  if a.is_midterm <> b.is_midterm then raise exception 'merge_midterm'; end if;
  if exists (select 1 from grade_appeals x join grade_appeals y on y.student_code = x.student_code
             where x.task_id = a.id and y.task_id = b.id and x.status = 'pending' and y.status = 'pending') then raise exception 'merge_appeals'; end if;

  -- يبقى سطر التكليف الذي يسلّمه الطلبة إلكترونيًّا (موعده وشروطه)، وينتقل إليه ما في الآخر
  if a.mode <> 'submit' and b.mode = 'submit' then k := b; g := a; else k := a; g := b; end if;
  perform 1 from submissions where task_id in (k.id, g.id) for update;

  snap := jsonb_build_object('kept', to_jsonb(k), 'gone', to_jsonb(g),
    'submissions', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from submissions x where task_id in (k.id, g.id)),
    'excuses', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from task_excuses x where task_id in (k.id, g.id)),
    'extensions', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from task_extensions x where task_id in (k.id, g.id)),
    'grants', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from appeal_grants x where task_id in (k.id, g.id)),
    'gone_appeals', (select coalesce(jsonb_agg(id), '[]') from grade_appeals where task_id = g.id),
    'gone_petitions', (select coalesce(jsonb_agg(id), '[]') from submit_petitions where task_id = g.id),
    'gone_links', (select coalesce(jsonb_agg(id), '[]') from task_links where task_id = g.id),
    'live_links', (select coalesce(jsonb_agg(id), '[]') from task_links where task_id in (k.id, g.id) and not revoked),
    'gone_log', (select coalesce(jsonb_agg(id), '[]') from submission_log where task_id = g.id), 'pick', coalesce(p_pick, '{}'::jsonb));

  -- حال كل طالب مرصودة درجته قبل الدمج، حتى لا يغيّر الموعد الموحّد درجته ولا حالة تأخره
  select coalesce(jsonb_object_agg(x.task_id || '|' || x.student_code, jsonb_build_object('pen', late_penalty(t, x),
      'late', x.submitted_at is not null and case when x.late_by is not null then x.late
        else x.submitted_at > t.due_at and not exists (select 1 from task_extensions e where e.task_id = t.id and e.student_code = x.student_code and e.active) end)), '{}')
    into old from submissions x join tasks t on t.id = x.task_id where x.task_id in (k.id, g.id) and x.grade is not null;

  -- طالب له سطر في التكليفين (نُقل بين المجموعتين): يبقى سطر واحد
  for r in select x.student_code code, x.grade kg, y.grade gg, x.submitted_at ks, y.submitted_at gs
           from submissions x join submissions y on y.student_code = x.student_code and y.task_id = g.id where x.task_id = k.id loop
    if r.kg is not null and r.gg is not null then
      w := nullif(p_pick ->> r.code, '')::uuid;
      if w is null or w not in (k.id, g.id) then raise exception 'merge_pick'; end if;
    elsif r.kg is not null then w := k.id;
    elsif r.gg is not null then w := g.id;
    elsif r.gs is not null and (r.ks is null or r.gs > r.ks) then w := g.id;
    else w := k.id; end if;
    if w = k.id then drop_g := drop_g || r.code; else drop_k := drop_k || r.code; end if;
  end loop;

  -- الخصم المحدد لطالب يتبع سطره الباقي
  for r in select c.code from (select jsonb_object_keys(k.minus) code union select jsonb_object_keys(g.minus)) c loop
    if r.code = any(drop_k) then v := nullif(g.minus ->> r.code, '')::numeric;
    elsif r.code = any(drop_g) then v := nullif(k.minus ->> r.code, '')::numeric;
    elsif exists (select 1 from submissions where task_id = g.id and student_code = r.code) then v := nullif(g.minus ->> r.code, '')::numeric;
    elsif exists (select 1 from submissions where task_id = k.id and student_code = r.code) then v := nullif(k.minus ->> r.code, '')::numeric;
    else v := greatest(nullif(k.minus ->> r.code, '')::numeric, nullif(g.minus ->> r.code, '')::numeric); end if;
    if v > 0 then mn := mn || jsonb_build_object(r.code, v); end if;
  end loop;

  delete from submissions where task_id = k.id and student_code = any(drop_k);
  delete from submissions where task_id = g.id and student_code = any(drop_g);
  update submissions set task_id = k.id where task_id = g.id;

  -- العذر والتسليم الاستثنائي وإذن التظلم: المفعّل يغلب، وإلا فسطر التكليف الباقي
  delete from task_excuses x using task_excuses y where x.task_id = k.id and y.task_id = g.id and y.student_code = x.student_code and y.active and not x.active;
  update task_excuses x set task_id = k.id where task_id = g.id and not exists (select 1 from task_excuses y where y.task_id = k.id and y.student_code = x.student_code);
  delete from task_extensions x using task_extensions y where x.task_id = k.id and y.task_id = g.id and y.student_code = x.student_code
    and (y.active, y.until) > (x.active, x.until);
  update task_extensions x set task_id = k.id where task_id = g.id and not exists (select 1 from task_extensions y where y.task_id = k.id and y.student_code = x.student_code);
  update appeal_grants x set task_id = k.id where task_id = g.id and not exists (select 1 from appeal_grants y where y.task_id = k.id and y.student_code = x.student_code);
  update grade_appeals set task_id = k.id where task_id = g.id;
  update submit_petitions set task_id = k.id where task_id = g.id;
  update submission_log set task_id = k.id where task_id = g.id;
  -- رابط التنزيل أُرسل لمجموعة واحدة، فلا يكشف المجموعة الأخرى بعد الدمج
  update task_links set revoked = true where task_id in (k.id, g.id) and not revoked;
  update task_links set task_id = k.id where task_id = g.id;

  -- شرط الحضور يوم التسليم مرتبط بيوم محاضرة المجموعة: يبقى إن تطابق في التكليفين، وإلا يُلغى
  same_day := k.at_home = g.at_home and k.absent_rule = g.absent_rule and k.present_day is not distinct from g.present_day
    and (k.at_home or k.present_day is not null or (k.due_at at time zone 'Africa/Cairo')::date = (g.due_at at time zone 'Africa/Cairo')::date);
  det := case when trim(k.details) = trim(g.details) or trim(g.details) = '' then k.details when trim(k.details) = '' then g.details
    else left('مجموعة ' || k.grp || ': ' || k.details || E'\n\n' || 'مجموعة ' || g.grp || ': ' || g.details, 4000) end;
  mnote := left(concat_ws(' · ', nullif(k.minus_note, ''), case when g.minus_note <> k.minus_note then nullif(g.minus_note, '') end), 300);

  delete from tasks where id = g.id;
  update tasks set title = trim(p_title), details = det, grp = null, minus = mn, minus_note = mnote,
      due_at = case when k.mode = g.mode then greatest(k.due_at, g.due_at) else k.due_at end,
      late = case when k.mode = g.mode and g.late = 'close' then 'close' else k.late end,
      absent_rule = case when same_day then k.absent_rule else 'flag' end,
      at_home = case when same_day then k.at_home else true end,
      present_day = case when same_day then k.present_day end,
      appeal_mode = case when (k.appeal_mode, k.appeal_from, k.appeal_until) is not distinct from (g.appeal_mode, g.appeal_from, g.appeal_until) then k.appeal_mode else 'auto' end,
      appeal_from = case when k.appeal_from is not distinct from g.appeal_from and k.appeal_mode = g.appeal_mode then k.appeal_from end,
      appeal_until = case when k.appeal_until is not distinct from g.appeal_until and k.appeal_mode = g.appeal_mode then k.appeal_until end
    where id = k.id returning * into m;

  -- الدرجات المرصودة لا تتغير بتغيّر الموعد: تُثبَّت حالة التأخر، وما زال من خصم التأخير يصير خصمًا محددًا للطالب
  for s in select * from submissions where task_id = k.id and grade is not null and submitted_at is not null loop
    o := coalesce(old -> (case when s.student_code = any(drop_k) or not (old ? (k.id || '|' || s.student_code)) then g.id else k.id end || '|' || s.student_code), '{}');
    late_now := case when s.late_by is not null then s.late
      else s.submitted_at > m.due_at and not exists (select 1 from task_extensions e where e.task_id = k.id and e.student_code = s.student_code and e.active) end;
    if late_penalty(m, s) > (o ->> 'pen')::numeric or late_now <> (o ->> 'late')::boolean then
      update submissions set late = (o ->> 'late')::boolean and late_penalty(m, s) <= (o ->> 'pen')::numeric, late_by = me, late_at = now(),
        late_note = 'حالته قبل دمج التكليفين' where task_id = k.id and student_code = s.student_code returning * into s;
    end if;
    d := (o ->> 'pen')::numeric - late_penalty(m, s);
    if d > 0 then mn := mn || jsonb_build_object(s.student_code, coalesce((mn ->> s.student_code)::numeric, 0) + d); pen_added := true; end if;
  end loop;
  if pen_added then update tasks set minus = mn, minus_note = left(concat_ws(' · ', nullif(mnote, ''), 'خصم تأخير'), 300) where id = k.id; end if;

  insert into task_merges(course_id, kept_task, gone_task, title, by_email, snapshot) values (k.course_id, k.id, g.id, trim(p_title), me, snap);
  select count(*) into n from submissions where task_id = k.id and grade is not null;
  perform log_audit(k.course_id, 'دمج التكليفين «' || a.title || '» (مجموعة ' || a.grp || ') و«' || b.title || '» (مجموعة ' || b.grp || ') في «' || trim(p_title) || '» · ' || n || ' درجة'
    || case when cardinality(drop_k) + cardinality(drop_g) > 0 then ' · ' || (cardinality(drop_k) + cardinality(drop_g)) || ' طالب كان في التكليفين' else '' end);
  return json_build_object('id', k.id, 'graded', n);
end $$;

revoke all on function public.merge_tasks(uuid, uuid, text, jsonb) from public, anon;
grant execute on function public.merge_tasks(uuid, uuid, text, jsonb) to authenticated;

commit;
