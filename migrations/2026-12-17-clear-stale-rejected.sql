-- Hadro: مسح علامة رفض قديمة عند قبول التماس التسليم أو رفع جديد (2026-12-17)
-- مبني على التعريفات الحية حرفيًا مع حارس بصمة لكل دالة.
-- يمسح أيضًا علامة الرفض الحالية الوحيدة الباقية بعد رفع أحدث منها، إن وجدت.
-- لا تغيير في ملفات أو درجات أو مواعيد تسليم.
begin;

do $$
declare cur text;
begin
  select md5(pg_get_functiondef(p.oid)) into cur from pg_proc p join pg_namespace n on n.oid=p.pronamespace
   where n.nspname='public' and p.proname='petition_decide' and pg_get_function_identity_arguments(p.oid)='pid uuid, p_accept boolean, p_until timestamp with time zone, p_reply text';
  if cur is distinct from '5afe5d3657cf7b93fb1f41876ab0c831' then raise exception 'petition_decide changed (%), aborting',cur; end if;
  select md5(pg_get_functiondef(p.oid)) into cur from pg_proc p join pg_namespace n on n.oid=p.pronamespace
   where n.nspname='public' and p.proname='student_submit' and pg_get_function_identity_arguments(p.oid)='p_token text, tid uuid, p_kind text, p_url text, p_file_id text, p_name text, p_mime text, p_size bigint, p_md5 text, p_modified timestamp with time zone, p_note text';
  if cur is distinct from 'd7718c6c1be15f598f3bbb1c2063d5c7' then raise exception 'student_submit changed (%), aborting',cur; end if;
end $$;

CREATE OR REPLACE FUNCTION public.petition_decide(pid uuid, p_accept boolean, p_until timestamp with time zone, p_reply text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare p submit_petitions; t tasks; nm text;
begin
  select * into p from submit_petitions where id = pid for update;
  if p.id is null then raise exception 'not_found'; end if;
  select * into t from tasks where id = p.task_id;
  if coalesce(course_role(t.course_id), '') not in ('owner', 'ta') then raise exception 'not_allowed'; end if;
  if p.status <> 'pending' and not (p_accept and p.status = 'accepted') then raise exception 'appeal_decided'; end if;
  if p.status = 'accepted' and exists (select 1 from submissions s where s.task_id = p.task_id and s.student_code = p.student_code and s.submitted_at is not null) then raise exception 'appeal_decided'; end if;  -- مدّ مهلة: بس لو لسه ماسلّمش
  nm := coalesce((select name from enrollments where course_id = t.course_id and student_code = p.student_code), p.student_code);
  if p_accept then
    if p_until is null or p_until <= now() or p_until > now() + interval '60 days' then raise exception 'bad_until'; end if;
    insert into task_extensions(task_id, student_code, until, reason, by_email, at, active)
      values (t.id, p.student_code, p_until, left('التماس مقبول' || case when p.kind = 'sick' then ' (عذر مرضي)' else '' end, 300), my_email(), now(), true)
    on conflict (task_id, student_code) do update set until = excluded.until, reason = excluded.reason, by_email = excluded.by_email, at = now(), active = true;
    update submissions set rejected_at = null, rejected_by = null where task_id = p.task_id and student_code = p.student_code and rejected_at is not null;
    update submit_petitions set status = 'accepted', until = p_until, reply = left(trim(coalesce(p_reply, '')), 500), decided_by = my_email(), decided_at = now() where id = pid;
    perform log_audit(t.course_id, 'قبل التماس تسليم ' || nm || ' في «' || t.title || '» حتى ' || to_char(p_until at time zone 'Africa/Cairo', 'YYYY-MM-DD HH24:MI'));
  else
    if length(trim(coalesce(p_reply, ''))) < 3 then raise exception 'appeal_reply'; end if;
    update submit_petitions set status = 'rejected', reply = left(trim(p_reply), 500), decided_by = my_email(), decided_at = now() where id = pid;
    insert into notifications(student_code, kind, title, body, url)
      values (p.student_code, 'petition', 'رُفض التماس التسليم · «' || t.title || '»', left(trim(p_reply), 300), 'https://elrashdan.github.io/classmate/');
    perform log_audit(t.course_id, 'رفض التماس تسليم ' || nm || ' في «' || t.title || '»');
  end if;
end $function$;

CREATE OR REPLACE FUNCTION public.student_submit(p_token text, tid uuid, p_kind text, p_url text, p_file_id text, p_name text, p_mime text, p_size bigint, p_md5 text, p_modified timestamp with time zone, p_note text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare code text := student_from_token(p_token); t tasks; e enrollments; s submissions; lt boolean; u text := trim(coalesce(p_url, '')); ext timestamptz; fx boolean; mt boolean; nm text;
begin
  if code is null then raise exception 'not_signed_in'; end if;
  select * into t from tasks where id = tid;
  if t.id is null then raise exception 'not_found'; end if;
  if t.mode <> 'submit' then raise exception 'manual_task'; end if;
  select * into e from enrollments where course_id = t.course_id and student_code = code;
  select * into s from submissions where task_id = tid and student_code = code;
  fx := s.task_id is not null and s.fix_at is not null and s.fix_done_at is null;
  ext := task_ext_until(tid, code);
  if e.student_code is null or (t.grp is not null and t.grp <> e.grp and s.task_id is null and ext is null)
     or (select archived from courses where id = t.course_id) then raise exception 'not_found'; end if;
  lt := now() > t.due_at and ext is null;
  if not fx then
    if lt and t.late = 'close' then raise exception 'task_closed'; end if;
    if ext is null and t.absent_rule = 'refuse' and absent_on_due(t, code) and not task_excused(tid, code) then raise exception 'absent_on_due'; end if;
    if s.grade is not null then raise exception 'already_graded'; end if;
  end if;
  if coalesce(s.version, 0) >= 30 then raise exception 'too_many_versions'; end if;
  if p_kind = 'drive' then
    if u !~ '^https://(drive|docs)\.google\.com/' or coalesce(p_file_id, '') !~ '^[A-Za-z0-9_-]{10,200}$'
       or coalesce(p_md5, '') !~ '^[0-9a-f]{32}$' then raise exception 'bad_file'; end if;
  elsif p_kind = 'link' then
    if u !~ '^https://[^\s/$.?#][^\s]*$' or length(u) > 1000 then raise exception 'bad_link'; end if;
    p_file_id := null; p_md5 := null; p_size := null; p_mime := null; p_modified := null;
  else raise exception 'bad_file'; end if;
  if fx then
    mt := case when s.md5 is null or p_md5 is null then null else s.md5 = p_md5 end;
    update submissions set kind = p_kind, url = u, file_id = p_file_id, file_name = left(trim(coalesce(p_name, '')), 300), mime = left(p_mime, 200),
      size = p_size, md5 = p_md5, file_modified = p_modified, note = coalesce(nullif(left(trim(coalesce(p_note, '')), 1000), ''), note),
      version = version + 1, check_state = null, checked_at = null,
      fix_done_at = now(), fix_match = mt,
      fix_prev = jsonb_build_object('file_id', s.file_id, 'url', s.url, 'md5', s.md5, 'size', s.size, 'file_name', s.file_name, 'grade', s.grade, 'bonus', s.bonus, 'feedback', s.feedback, 'graded_by', s.graded_by),
      grade = null, bonus = 0, parts = null, feedback = '', graded_by = null, graded_at = null, rejected_at = null, rejected_by = null
     where task_id = tid and student_code = code;
    nm := coalesce(e.name, code);
    insert into notifications(student_code, kind, title, body, url)
      select 'staff:' || x, 'fixed', 'أصلح ملفه · «' || t.title || '»',
             nm || ' (' || code || ') أعاد رفع ملفه. ' || case when mt then 'البصمة متطابقة: هو الملف نفسه الذي سُلِّم في الموعد.' when mt is false then 'الملف مختلف عن الذي سُلِّم في الموعد؛ يُرجى مراجعته.' else 'لا توجد بصمة سابقة للمقارنة.' end,
             'https://elrashdan.github.io/classmate/staff.html'
        from (select owner_email x from courses where id = t.course_id union select email from course_tas where course_id = t.course_id) y;
    perform log_audit(t.course_id, nm || ' أعاد رفع ملفه في «' || t.title || '» بعد طلب الإصلاح · ' || case when mt then 'البصمة متطابقة' when mt is false then 'ملف مختلف عن الأصل' else 'بدون مقارنة' end);
    return json_build_object('submitted_at', s.submitted_at, 'late', s.late, 'version', s.version + 1, 'fixed', true, 'match', mt);
  end if;
  insert into submissions(task_id, student_code, kind, url, file_id, file_name, mime, size, md5, file_modified, note, submitted_at, late, version)
    values (tid, code, p_kind, u, p_file_id, left(trim(coalesce(p_name, '')), 300), left(p_mime, 200), p_size, p_md5, p_modified,
            left(trim(coalesce(p_note, '')), 1000), now(), lt, 1)
  on conflict (task_id, student_code) do update set
    kind = excluded.kind, url = excluded.url, file_id = excluded.file_id, file_name = excluded.file_name, mime = excluded.mime,
    size = excluded.size, md5 = excluded.md5, file_modified = excluded.file_modified, note = excluded.note,
    submitted_at = excluded.submitted_at, late = excluded.late, version = submissions.version + 1,
    check_state = null, checked_at = null, rejected_at = null, rejected_by = null;
  return json_build_object('submitted_at', now(), 'late', lt, 'version', coalesce(s.version, 0) + 1);
end $function$;

do $$
declare n int;
begin
  select count(*) into n from submissions where rejected_at is not null and submitted_at > rejected_at;
  if n > 1 then raise exception 'expected at most one stale rejected flag, found %, aborting',n; end if;
  update submissions set rejected_at=null, rejected_by=null where rejected_at is not null and submitted_at > rejected_at;
end $$;

do $$
declare d text; sec boolean; own text; acl text;
begin
  select pg_get_functiondef(p.oid),p.prosecdef,r.rolname,coalesce(array_to_string(p.proacl,','),'') into d,sec,own,acl
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace join pg_roles r on r.oid=p.proowner
  where n.nspname='public' and p.proname='petition_decide' and pg_get_function_identity_arguments(p.oid)='pid uuid, p_accept boolean, p_until timestamp with time zone, p_reply text';
  if position('update submissions set rejected_at = null, rejected_by = null where task_id = p.task_id' in d)=0 or not sec or own<>'postgres'
     or acl<>'postgres=X/postgres,authenticated=X/postgres,service_role=X/postgres' then raise exception 'petition_decide post-check failed'; end if;
  select pg_get_functiondef(p.oid),p.prosecdef,r.rolname,coalesce(array_to_string(p.proacl,','),'') into d,sec,own,acl
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace join pg_roles r on r.oid=p.proowner
  where n.nspname='public' and p.proname='student_submit' and pg_get_function_identity_arguments(p.oid)='p_token text, tid uuid, p_kind text, p_url text, p_file_id text, p_name text, p_mime text, p_size bigint, p_md5 text, p_modified timestamp with time zone, p_note text';
  if (length(d)-length(replace(d,'rejected_at = null, rejected_by = null','')))/length('rejected_at = null, rejected_by = null') <> 2
     or not sec or own<>'postgres'
     or acl<>'postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres' then raise exception 'student_submit post-check failed'; end if;
  if exists(select 1 from submissions where rejected_at is not null and submitted_at > rejected_at) then raise exception 'stale rejected flag remains'; end if;
end $$;

commit;
