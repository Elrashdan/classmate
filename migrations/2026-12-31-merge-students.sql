-- Hadro: دمج اسمين لطالب واحد في المادة، مع اقتراح الأسماء المتشابهة (2026-12-31)
-- يوسّع الدمج القائم (b201: merge_student_core) ولا يغيّر أي بيانات عند التنفيذ. كل دمج تُحفظ قبله نسخة كاملة مما سيتغير في student_merges.
-- القاعدة: لا تضيع درجة ولا حضور. درجتان مختلفتان في تكليف واحد = يختار المحاضر، وإلا رُفض الدمج.
begin;

create table if not exists public.student_merges (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  gone_code text not null,
  kept_code text not null,
  by_email text not null,
  at timestamptz not null default now(),
  snapshot jsonb not null
);
create index if not exists student_merges_course on public.student_merges(course_id, at desc);
-- «ليسا الطالب نفسه»: لا يُقترح الاسمان معًا مرة أخرى
create table if not exists public.student_dup_skips (
  course_id uuid not null references public.courses(id) on delete cascade,
  code_a text not null,
  code_b text not null,
  by_email text not null,
  at timestamptz not null default now(),
  primary key (course_id, code_a, code_b)
);
alter table public.student_merges enable row level security;
alter table public.student_dup_skips enable row level security;
revoke all on public.student_merges, public.student_dup_skips from public, anon, authenticated;

-- «يحيى» و«يحي» و«يحيي» كلمة واحدة
create or replace function public.name_tokens(p text) returns text[]
language sql immutable as $$
  select coalesce(array_agg(regexp_replace(t, '^ال(?=..)', '') order by o), '{}')
  from unnest(string_to_array(trim(regexp_replace(regexp_replace(translate(regexp_replace(coalesce(p, ''), '[ً-ٰٟ]', '', 'g'), 'أإآةى', 'اااهي'), 'ي+', 'ي', 'g'), '\s+', ' ', 'g')), ' ')) with ordinality u(t, o)
  where t <> ''
$$;

-- درجة الطالب النهائية في تكليف: بعد الخصم والمكافأة
create or replace function public.merge_mark(t tasks, s submissions) returns numeric
language sql stable security definer set search_path = public as $$
  select greatest(0, s.grade - coalesce(nullif(t.minus ->> s.student_code, '')::numeric, 0) - late_penalty(t, s)) + s.bonus $$;

drop function if exists public.merge_student(uuid, text, text);
drop function if exists public.merge_student_core(uuid, text, text, text);

-- p_pick: {"معرّف التكليف": "الكود الذي تُعتمد درجته"} لما اختلفت فيه الدرجتان
create or replace function public.merge_student_core(cid uuid, p_from text, p_into text, p_why text, p_pick jsonb default '{}') returns void
language plpgsql security definer set search_path = public as $$
declare ef enrollments; ei enrollments; r record; t tasks; f submissions; i submissions; g submissions; o submissions; w text; me text := my_email();
  ids uuid[]; ses uuid[]; pen jsonb := '{}'::jsonb; mn jsonb; ngrp text;
begin
  if p_from = p_into then raise exception 'not_found'; end if;
  perform 1 from enrollments where course_id = cid and student_code in (p_from, p_into) order by student_code for update;
  select * into ef from enrollments where course_id = cid and student_code = p_from;
  select * into ei from enrollments where course_id = cid and student_code = p_into;
  if ef.student_code is null or ei.student_code is null then raise exception 'not_found'; end if;
  perform 1 from tasks where course_id = cid order by id for update;
  select coalesce(array_agg(id), '{}') into ids from tasks where course_id = cid;
  select coalesce(array_agg(id), '{}') into ses from sessions where course_id = cid;
  perform 1 from submissions where task_id = any(ids) and student_code in (p_from, p_into) for update;
  if exists (select 1 from grade_appeals x join grade_appeals y on y.task_id = x.task_id and y.student_code = p_into and y.status = 'pending'
             where x.student_code = p_from and x.status = 'pending' and x.task_id = any(ids)) then raise exception 'dup_appeals'; end if;

  insert into student_merges(course_id, gone_code, kept_code, by_email, snapshot) values (cid, p_from, p_into, me, jsonb_build_object(
    'why', p_why, 'pick', coalesce(p_pick, '{}'::jsonb), 'gone', to_jsonb(ef), 'kept', to_jsonb(ei),
    'attendance', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from attendance x where session_id = any(ses) and student_code in (p_from, p_into)),
    'attempts', (select coalesce(jsonb_agg(id), '[]') from attempts where session_id = any(ses) and student_code = p_from),
    'submissions', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from submissions x where task_id = any(ids) and student_code in (p_from, p_into)),
    'minus', (select coalesce(jsonb_object_agg(id, minus), '{}') from tasks where id = any(ids) and (minus ? p_from or minus ? p_into)),
    'who', (select coalesce(jsonb_object_agg(id, jsonb_build_object(p_from, terms -> 'who' -> p_from, p_into, terms -> 'who' -> p_into)), '{}') from tasks where id = any(ids) and terms is not null),
    'excuses', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from task_excuses x where task_id = any(ids) and student_code in (p_from, p_into)),
    'extensions', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from task_extensions x where task_id = any(ids) and student_code in (p_from, p_into)),
    'grants', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from appeal_grants x where task_id = any(ids) and student_code in (p_from, p_into)),
    'gone_appeals', (select coalesce(jsonb_agg(id), '[]') from grade_appeals where task_id = any(ids) and student_code = p_from),
    'gone_petitions', (select coalesce(jsonb_agg(id), '[]') from submit_petitions where task_id = any(ids) and student_code = p_from),
    'gone_log', (select coalesce(jsonb_agg(id), '[]') from submission_log where task_id = any(ids) and student_code = p_from),
    'announced', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from warning_announced x where course_id = cid and student_code = p_from),
    'notices', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from warning_notices x where course_id = cid and student_code = p_from),
    'pushed', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from warning_pushed x where course_id = cid and student_code = p_from)));

  -- النسخة تخرج من الكشف أولًا، فلا يصل إليها إنذار ولا تصحيح أثناء النقل
  delete from warning_pushed where course_id = cid and student_code = p_from;
  delete from warning_notices where course_id = cid and student_code = p_from;
  delete from warning_announced where course_id = cid and student_code = p_from;
  delete from enrollments where course_id = cid and student_code = p_from;

  -- الحضور: الحاضر يغلب المنتظر. النقل كله في أمر واحد، فيُحسب الغياب على النتيجة النهائية
  delete from attendance x using attendance y where x.session_id = any(ses) and x.student_code = p_into and x.status = 'pending'
    and y.session_id = x.session_id and y.student_code = p_from and y.status <> 'pending';
  delete from attendance x using attendance y where x.session_id = any(ses) and x.student_code = p_from and y.session_id = x.session_id and y.student_code = p_into;
  update attendance set student_code = p_into where session_id = any(ses) and student_code = p_from;
  update attempts set student_code = p_into where session_id = any(ses) and student_code = p_from;

  -- التكليفات: سطر واحد لكل تكليف
  for t in select * from tasks where id = any(ids) loop
    f := null; i := null; w := null;
    select * into f from submissions where task_id = t.id and student_code = p_from;
    select * into i from submissions where task_id = t.id and student_code = p_into;
    if f.grade is not null and i.grade is not null then
      if f.grade is distinct from i.grade or merge_mark(t, f) is distinct from merge_mark(t, i) then
        w := p_pick ->> t.id::text;
        if w is null or w not in (p_from, p_into) then raise exception 'dup_pick'; end if;
      else w := case when i.submitted_at is null and f.submitted_at is not null then p_from else p_into end; end if;
    elsif f.grade is not null then w := p_from;
    elsif i.grade is not null then w := p_into;
    elsif f.task_id is not null and (i.task_id is null or (f.submitted_at is not null and (i.submitted_at is null or f.submitted_at > i.submitted_at))) then w := p_from;
    elsif i.task_id is not null then w := p_into; end if;
    if w = p_from then g := f; o := i; else g := i; o := f; end if;
    if g.grade is not null then pen := pen || jsonb_build_object(t.id, late_penalty(t, g)); end if;

    -- الخصم المحدد ومجموعة التسليم يتبعان صاحب الدرجة
    if t.minus ? p_from then
      mn := t.minus - p_from;
      if w = p_from or (w is null and not t.minus ? p_into) then mn := mn || jsonb_build_object(p_into, t.minus -> p_from); end if;
    elsif w = p_from then mn := t.minus - p_into;
    else mn := t.minus; end if;
    if mn is distinct from t.minus then update tasks set minus = mn where id = t.id; end if;
    if t.terms -> 'who' ? p_from then
      update tasks set terms = jsonb_set(terms, '{who}', (terms -> 'who') - p_from
        || case when w = p_from or not (terms -> 'who' ? p_into) then jsonb_build_object(p_into, terms -> 'who' -> p_from) else '{}'::jsonb end) where id = t.id;
    end if;

    if w is null then continue; end if;
    if g.grade is not null and g.submitted_at is null and o.submitted_at is not null then
      -- الدرجة على سطر بلا ملف والملف على الآخر: يبقى الملف وتنتقل إليه الدرجة كما هي
      update submissions set grade = g.grade, bonus = g.bonus, feedback = g.feedback, parts = g.parts, graded_by = g.graded_by, graded_at = g.graded_at,
        late = false, late_by = me, late_at = now(), late_note = 'درجته قبل دمج الاسمين', rejected_at = null, rejected_by = null
        where task_id = t.id and student_code = o.student_code;
      delete from submissions where task_id = t.id and student_code = g.student_code;
    elsif o.task_id is not null then
      delete from submissions where task_id = t.id and student_code = o.student_code;
    end if;
    update submissions set student_code = p_into where task_id = t.id and student_code = p_from;
  end loop;

  -- العذر والمهلة وإذن التظلم: المفعّل يغلب
  delete from task_excuses x using task_excuses y where x.task_id = any(ids) and x.student_code = p_into and y.task_id = x.task_id and y.student_code = p_from and y.active and not x.active;
  delete from task_excuses x using task_excuses y where x.task_id = any(ids) and x.student_code = p_from and y.task_id = x.task_id and y.student_code = p_into;
  update task_excuses set student_code = p_into where task_id = any(ids) and student_code = p_from;
  delete from task_extensions x using task_extensions y where x.task_id = any(ids) and x.student_code = p_into and y.task_id = x.task_id and y.student_code = p_from
    and (y.active, y.until) > (x.active, x.until);
  delete from task_extensions x using task_extensions y where x.task_id = any(ids) and x.student_code = p_from and y.task_id = x.task_id and y.student_code = p_into;
  update task_extensions set student_code = p_into where task_id = any(ids) and student_code = p_from;
  delete from appeal_grants x using appeal_grants y where x.task_id = any(ids) and x.student_code = p_from and y.task_id = x.task_id and y.student_code = p_into;
  update appeal_grants set student_code = p_into where task_id = any(ids) and student_code = p_from;
  update grade_appeals set student_code = p_into where task_id = any(ids) and student_code = p_from;
  update submit_petitions set student_code = p_into where task_id = any(ids) and student_code = p_from;
  update submission_log set student_code = p_into where task_id = any(ids) and student_code = p_from;

  -- المجموعة: مجموعة الاسم الباقي، فإن لم تكن له فمجموعة الآخر
  ngrp := case when coalesce(ei.grp, '') = '' then coalesce(ef.grp, '') else ei.grp end;
  update enrollments set grp = ngrp, spared = case when ef.spared is null then spared else (select array_agg(distinct u) from unnest(coalesce(spared, '{}') || ef.spared) u) end
    where course_id = cid and student_code = p_into;

  -- موعد مجموعته لا يُنقص درجة رُصدت من قبل
  for r in select s.task_id, (pen ->> s.task_id::text)::numeric was, late_penalty(k, s) now_pen from submissions s join tasks k on k.id = s.task_id
           where s.task_id = any(ids) and s.student_code = p_into and s.grade is not null loop
    if r.now_pen > r.was then
      update submissions set late = false, late_by = me, late_at = now(), late_note = 'درجته قبل دمج الاسمين' where task_id = r.task_id and student_code = p_into;
      if r.was > 0 then update tasks set minus = minus || jsonb_build_object(p_into, coalesce(nullif(minus ->> p_into, '')::numeric, 0) + r.was) where id = r.task_id; end if;
    end if;
  end loop;

  -- الكود المدموج لا يعود من استمارة، ويخرج حسابه من الهاتف إن لم تبق له مادة
  insert into enrollment_blocks(course_id, student_code) values (cid, p_from) on conflict (course_id, student_code) do update set active = true, at = now();
  if not exists (select 1 from enrollments where student_code = p_from) then delete from student_tokens where student_code = p_from; end if;
  perform log_audit(cid, 'دُمج «' || ef.name || '» (' || p_from || ') في «' || ei.name || '» (' || p_into || ')' || coalesce(' · ' || nullif(p_why, ''), ''));
  perform warn_retract_student(cid, p_into);
end $$;

create or replace function public.merge_student(cid uuid, p_from text, p_into text, p_pick jsonb default '{}') returns void
language plpgsql security definer set search_path = public as $$
begin
  if course_role(cid) is distinct from 'owner' then raise exception 'not_allowed'; end if;
  perform merge_student_core(cid, p_from, p_into, 'دمج يدوي', p_pick);
end $$;

-- الأسماء المتشابهة: الاسم الأقصر بداية الأطول (كلمتان على الأقل). odd = كود خارج تسلسل أكواد المادة
create or replace function public.student_dups(cid uuid) returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if course_role(cid) is distinct from 'owner' then return '[]'::json; end if;
  return (with e as materialized (select student_code code, name, name_tokens(name) tk, length(student_code) || left(student_code, 3) shape from enrollments where course_id = cid),
    s as (select shape from e group by 1 order by count(*) desc, 1 limit 1),
    x as (select a.code sc, a.name sn, b.code lc, b.name ln, a.shape <> s.shape so, b.shape <> s.shape lo
            from e a join e b on a.code <> b.code and cardinality(a.tk) >= 2 and cardinality(b.tk) >= cardinality(a.tk) and b.tk[1:cardinality(a.tk)] = a.tk
             and (cardinality(b.tk) > cardinality(a.tk) or a.code < b.code) cross join s
           where not exists (select 1 from student_dup_skips k where k.course_id = cid and k.code_a = least(a.code, b.code) and k.code_b = greatest(a.code, b.code)))
    select coalesce(json_agg(case when lo and not so then json_build_object('from', lc, 'from_name', ln, 'into', sc, 'into_name', sn, 'odd', true)
                                  else json_build_object('from', sc, 'from_name', sn, 'into', lc, 'into_name', ln, 'odd', so and not lo) end order by (so <> lo) desc, sn), '[]')
      from (select * from x order by (so <> lo) desc, sn limit 20) x);
end $$;

-- ما سيحدث قبل الدمج
create or replace function public.merge_student_look(cid uuid, p_from text, p_into text) returns json
language plpgsql stable security definer set search_path = public as $$
declare ef enrollments; ei enrollments;
begin
  if course_role(cid) is distinct from 'owner' then raise exception 'not_allowed'; end if;
  select * into ef from enrollments where course_id = cid and student_code = p_from;
  select * into ei from enrollments where course_id = cid and student_code = p_into;
  if ef.student_code is null or ei.student_code is null or p_from = p_into then raise exception 'not_found'; end if;
  return (with a as (select x.student_code c, x.session_id s from attendance x join sessions z on z.id = x.session_id where z.course_id = cid and x.student_code in (p_from, p_into) and x.status <> 'pending'),
    m as (select x.student_code c, t.id, t.title, t.created_at, x.grade, merge_mark(t, x) v from submissions x join tasks t on t.id = x.task_id where t.course_id = cid and x.student_code in (p_from, p_into) and x.grade is not null)
    select json_build_object('att_from', (select count(*) from a where c = p_from), 'att_into', (select count(*) from a where c = p_into), 'att', (select count(distinct s) from a),
      'marks_from', (select count(*) from m where c = p_from), 'marks_into', (select count(*) from m where c = p_into), 'marks', (select count(distinct id) from m),
      'grp', case when coalesce(ei.grp, '') = '' then coalesce(ef.grp, '') else ei.grp end,
      'clash', (select coalesce(json_agg(json_build_object('id', f.id, 'title', f.title, 'from', f.v, 'into', i.v) order by f.created_at), '[]')
                  from m f join m i on i.id = f.id and i.c = p_into where f.c = p_from and (f.v is distinct from i.v or f.grade is distinct from i.grade))));
end $$;

create or replace function public.student_dup_skip(cid uuid, p_a text, p_b text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if course_role(cid) is distinct from 'owner' then raise exception 'not_allowed'; end if;
  if p_a = p_b or (select count(*) from enrollments where course_id = cid and student_code in (p_a, p_b)) <> 2 then raise exception 'not_found'; end if;
  insert into student_dup_skips(course_id, code_a, code_b, by_email) values (cid, least(p_a, p_b), greatest(p_a, p_b), my_email()) on conflict do nothing;
end $$;

revoke all on function public.merge_mark(tasks, submissions), public.merge_student_core(uuid, text, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.merge_student(uuid, text, text, jsonb), public.student_dups(uuid), public.merge_student_look(uuid, text, text), public.student_dup_skip(uuid, text, text) from public, anon;
grant execute on function public.merge_student(uuid, text, text, jsonb), public.student_dups(uuid), public.merge_student_look(uuid, text, text), public.student_dup_skip(uuid, text, text) to authenticated;
notify pgrst, 'reload schema';

commit;
