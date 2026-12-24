-- Hadro: بعد دمج تكليف مجموعتين يبقى لكل مجموعة موعدها وشرط حضورها (2026-12-24)
-- يضيف عمودًا واحدًا (tasks.terms)، ويعيد مواعيد التكليفات التي دُمجت من قبل من نسختها الاحتياطية. لا تتغير أي درجة.
begin;

-- terms = {"groups": {"أ": {due_at, late, mode, absent_rule, present_day, at_home}, "ب": {…}}, "who": {"كود": "المجموعة التي سُلِّم أو رُصد معها"}}
alter table public.tasks add column if not exists terms jsonb;

create or replace function public.task_terms_of(t tasks) returns jsonb language sql immutable set search_path = public as $$
  select jsonb_build_object('due_at', t.due_at, 'late', t.late, 'mode', t.mode, 'absent_rule', t.absent_rule, 'present_day', t.present_day, 'at_home', t.at_home) $$;

-- التكليف كما يسري على طالب بعينه. غير المدموج يعود كما هو
create or replace function public.task_for(t tasks, p_code text) returns tasks language plpgsql stable security definer set search_path = public as $$
declare x jsonb;
begin
  if t.terms is null then return t; end if;
  x := t.terms -> 'groups' -> coalesce(t.terms -> 'who' ->> p_code, (select e.grp from enrollments e where e.course_id = t.course_id and e.student_code = p_code));
  if x is null then return t; end if;
  return jsonb_populate_record(t, x);
end $$;
revoke all on function public.task_terms_of(tasks), public.task_for(tasks, text) from public, anon, authenticated;

create or replace function public.absent_on_due(t tasks, code text) returns boolean language sql stable security definer set search_path = public as $$
  with x as (select f.at_home, f.course_id, coalesce(f.present_day, (f.due_at at time zone 'Africa/Cairo')::date) dd from task_for(t, code) f),
       e as (select grp from enrollments where course_id = t.course_id and student_code = code)
  select (select not at_home from x) and exists (select 1 from sessions s, x, e
                 where s.course_id = x.course_id and (s.started_at at time zone 'Africa/Cairo')::date = x.dd
                   and (s.grp is null or s.grp = e.grp)
                   and (s.cancelled is null and (s.ended or s.closed_at is not null or now() >= s.ends_at)))
     and not exists (select 1 from attendance a join sessions s on s.id = a.session_id, x
                     where s.course_id = x.course_id and a.student_code = code and a.status <> 'pending'
                       and (s.started_at at time zone 'Africa/Cairo')::date = x.dd) $$;

create or replace function public.late_penalty(t tasks, s submissions) returns integer language sql stable security definer set search_path = public as $$
  select case when
    (select late_penalty_from from public.settings limit 1) is not null
    and s.submitted_at >= (select late_penalty_from from public.settings limit 1)
    and s.submitted_at > (select f.due_at from task_for(t, s.student_code) f)
    and not exists (select 1 from public.task_extensions x where x.task_id = t.id and x.student_code = s.student_code and x.active)
    and not (s.late_by is not null and not coalesce(s.late, false))
  then 10 else 0 end $$;

-- p_pick: {"كود الطالب": "معرّف التكليف الذي تُعتمد درجته"} لمن له درجة في التكليفين
create or replace function public.merge_tasks(p_a uuid, p_b uuid, p_title text, p_pick jsonb) returns json
language plpgsql security definer set search_path = public as $$
declare
  a tasks; b tasks; k tasks; g tasks; m tasks; r record; s submissions; w uuid;
  same_day boolean; mn jsonb := '{}'::jsonb; mnote text; old jsonb; o jsonb; v numeric; d numeric; late_now boolean; pen_added boolean := false;
  drop_k text[] := '{}'; drop_g text[] := '{}'; me text := my_email(); snap jsonb; n int; det text; who jsonb;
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

  -- كل درجة أو ملف يبقى محسوبًا بموعد المجموعة التي سُلِّم معها، حتى لو نُقل الطالب بعد ذلك
  select coalesce(jsonb_object_agg(x.student_code, case when x.task_id = k.id then k.grp else g.grp end), '{}') into who from submissions x
    where (x.task_id = k.id and x.student_code <> all(drop_k)) or (x.task_id = g.id and x.student_code <> all(drop_g));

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

  -- لكل مجموعة موعدها وشرط حضورها كما كانا (terms، وتقرؤها task_for). أما حقول التكليف نفسه
  -- فللترتيب ولمن ليس في مجموعة: آخر الموعدين، دون شرط حضور إلا إن تطابق في التكليفين
  same_day := k.at_home = g.at_home and k.absent_rule = g.absent_rule and k.present_day is not distinct from g.present_day
    and (k.at_home or k.present_day is not null or (k.due_at at time zone 'Africa/Cairo')::date = (g.due_at at time zone 'Africa/Cairo')::date);
  det := case when trim(k.details) = trim(g.details) or trim(g.details) = '' then k.details when trim(k.details) = '' then g.details
    else left('مجموعة ' || k.grp || ': ' || k.details || E'\n\n' || 'مجموعة ' || g.grp || ': ' || g.details, 4000) end;
  mnote := left(concat_ws(' · ', nullif(k.minus_note, ''), case when g.minus_note <> k.minus_note then nullif(g.minus_note, '') end), 300);

  delete from tasks where id = g.id;
  update tasks set title = trim(p_title), details = det, grp = null, terms = jsonb_build_object('groups', jsonb_build_object(k.grp, task_terms_of(k), g.grp, task_terms_of(g)), 'who', who), minus = mn, minus_note = mnote,
      due_at = case when k.mode = g.mode then greatest(k.due_at, g.due_at) else k.due_at end,
      late = case when k.mode = g.mode and g.late = 'close' then 'close' else k.late end,
      absent_rule = case when same_day then k.absent_rule else 'flag' end,
      at_home = case when same_day then k.at_home else true end,
      present_day = case when same_day then k.present_day end,
      appeal_mode = case when (k.appeal_mode, k.appeal_from, k.appeal_until) is not distinct from (g.appeal_mode, g.appeal_from, g.appeal_until) then k.appeal_mode else 'auto' end,
      appeal_from = case when k.appeal_from is not distinct from g.appeal_from and k.appeal_mode = g.appeal_mode then k.appeal_from end,
      appeal_until = case when k.appeal_until is not distinct from g.appeal_until and k.appeal_mode = g.appeal_mode then k.appeal_until end
    where id = k.id returning * into m;

  -- كل درجة تبقى على موعد مجموعتها فلا تتغير. احتياطًا: إن تغيّر الحساب لأي سبب (مثل تسليم استثنائي انتقل) تُثبَّت حالة التأخر، وما زال من خصم التأخير يصير خصمًا محددًا للطالب
  for s in select * from submissions where task_id = k.id and grade is not null and submitted_at is not null loop
    o := coalesce(old -> (case when s.student_code = any(drop_k) or not (old ? (k.id || '|' || s.student_code)) then g.id else k.id end || '|' || s.student_code), '{}');
    late_now := case when s.late_by is not null then s.late
      else s.submitted_at > (task_for(m, s.student_code)).due_at and not exists (select 1 from task_extensions e where e.task_id = k.id and e.student_code = s.student_code and e.active) end;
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

-- تعديل موعد كل مجموعة وشروطها في تكليف مدموج
create or replace function public.set_task_terms(tid uuid, p_groups jsonb) returns void language plpgsql security definer set search_path = public as $$
declare t tasks; r record; q jsonb := '{}'; x tasks;
begin
  select * into t from tasks where id = tid for update;
  if t.id is null then raise exception 'not_found'; end if;
  if not can_edit_task(t) then raise exception 'not_allowed'; end if;
  if t.terms is null then raise exception 'bad_input'; end if;
  for r in select key, value from jsonb_each(t.terms -> 'groups') loop
    if jsonb_typeof(p_groups -> r.key) is distinct from 'object' then raise exception 'bad_input'; end if;
    x := jsonb_populate_record(t, r.value || ((p_groups -> r.key) - 'mode'));
    if x.due_at is null then raise exception 'due_required'; end if;
    if coalesce(x.late, '') not in ('accept', 'close') then raise exception 'bad_late'; end if;
    if coalesce(x.absent_rule, '') not in ('flag', 'refuse') or x.at_home is null then raise exception 'bad_rule'; end if;
    q := q || jsonb_build_object(r.key, task_terms_of(x));
  end loop;
  if q = t.terms -> 'groups' then return; end if;
  update tasks set terms = jsonb_set(t.terms, '{groups}', q),
    due_at = coalesce((select max((v.value ->> 'due_at')::timestamptz) from jsonb_each(q) v where v.value ->> 'mode' = t.mode), t.due_at) where id = tid;
  perform log_audit(t.course_id, 'عدّل مواعيد المجموعات في التكليف «' || t.title || '»: '
    || (select string_agg('مجموعة ' || v.key || ' ' || to_char((v.value ->> 'due_at')::timestamptz at time zone 'Africa/Cairo', 'YYYY/MM/DD HH24:MI'), ' · ' order by v.key) from jsonb_each(q) v));
end $$;
revoke all on function public.set_task_terms(uuid, jsonb) from public, anon;
grant execute on function public.set_task_terms(uuid, jsonb) to authenticated;

-- الدوال التي تقرأ موعد التكليف لطالب: سطر واحد يتغير في كل منها، ويتوقف كل شيء إن لم يوجد السطر
do $do$
declare p record; f text;
begin
  for p in select * from (values
    ('student_submit', $a$if t.id is null then raise exception 'not_found'; end if;$a$, $b$if t.id is null then raise exception 'not_found'; end if; t := task_for(t, code);$b$),
    ('student_tasks', $a$join tasks t on t.course_id = c.id$a$, $b$join tasks t0 on t0.course_id = c.id cross join lateral task_for(t0, code) t$b$),
    ('submission_set_late', $a$if s.task_id is null or s.submitted_at is null then raise exception 'not_found'; end if;$a$, $b$if s.task_id is null or s.submitted_at is null then raise exception 'not_found'; end if; t := task_for(t, code);$b$),
    ('update_task', $a$if t.id is null or not can_edit_task(t) then raise exception 'not_allowed'; end if;$a$, $b$if t.id is null or not can_edit_task(t) then raise exception 'not_allowed'; end if; if t.terms is not null then g := null; end if;$b$),
    ('course_upload_failures', $a$join tasks t on t.course_id = cid and t.mode = 'submit' and ($a$, $b$join lateral (select f.* from tasks t0, task_for(t0, ce.student_code) f where t0.course_id = cid) t on t.mode = 'submit' and ($b$),
    ('feed_course_items', $a$not (t.absent_rule = 'refuse' and absent_on_due(t, s.student_code)$a$, $b$not ((task_for(t, s.student_code)).absent_rule = 'refuse' and absent_on_due(t, s.student_code)$b$),
    ('task_link_open', $a$'course_id', t.course_id, 'parts', t.parts),$a$, $b$'course_id', t.course_id, 'parts', t.parts, 'groups', t.terms -> 'groups'),$b$),
    ('task_link_open', $a$'absent', absent_on_due(t, e.student_code),$a$, $b$'absent', absent_on_due(t, e.student_code), 'rule', (task_for(t, e.student_code)).absent_rule,$b$)
  ) v(fn, a, b) loop
    select pg_get_functiondef(oid) into strict f from pg_proc where pronamespace = 'public'::regnamespace and proname = p.fn;
    if position(p.b in f) > 0 then continue; end if;
    if (length(f) - length(replace(f, p.a, ''))) <> length(p.a) then raise exception 'merge_terms: % does not match', p.fn; end if;
    execute replace(f, p.a, p.b);
  end loop;
end $do$;

-- التكليفات التي دُمجت قبل هذا التحديث: تعود مواعيد المجموعتين من النسخة الاحتياطية
update public.tasks t set terms = jsonb_build_object(
    'groups', jsonb_build_object(m.snapshot -> 'kept' ->> 'grp', task_terms_of(jsonb_populate_record(null::tasks, m.snapshot -> 'kept')),
                                 m.snapshot -> 'gone' ->> 'grp', task_terms_of(jsonb_populate_record(null::tasks, m.snapshot -> 'gone'))),
    'who', (select coalesce(jsonb_object_agg(x.c, x.g), '{}') from (
        select s ->> 'student_code' c, min(case when s ->> 'task_id' = m.kept_task::text then m.snapshot -> 'kept' ->> 'grp' else m.snapshot -> 'gone' ->> 'grp' end) g
          from jsonb_array_elements(m.snapshot -> 'submissions') s
         where coalesce(m.snapshot -> 'pick' ->> (s ->> 'student_code'), s ->> 'task_id') = s ->> 'task_id'
         group by 1 having count(*) = 1) x))
  from public.task_merges m where m.kept_task = t.id and t.terms is null and t.grp is null;

commit;
