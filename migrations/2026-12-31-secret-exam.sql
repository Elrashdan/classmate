-- Hadro: امتحان نهائي سري (نهاية الترم أو نهاية العام) للرصد وكشف الإكسل فقط (2026-12-31)
-- لا يظهر للطلبة ولا يمكن إعلانه من أي طريق. القفل هنا في قاعدة البيانات وليس في الأزرار. لا تتغير أي درجة ولا أي تكليف قائم.
begin;

-- null = تكليف عادي · term = امتحان نهاية الترم · year = امتحان نهاية العام
alter table public.tasks add column if not exists exam_kind text;
alter table public.tasks drop constraint if exists tasks_exam_secret;
alter table public.tasks add constraint tasks_exam_secret
  check (exam_kind is null or (exam_kind in ('term', 'year') and mode = 'manual' and not released and not is_midterm));
grant select (exam_kind) on public.tasks to authenticated;

-- لا إعلان، ولا تحويل امتحان إلى تكليف عادي ثم إعلانه
create or replace function public.trg_exam_task() returns trigger language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' and (old.exam_kind is null) <> (new.exam_kind is null) then raise exception 'exam_fixed'; end if;
  if new.exam_kind is not null and (new.released or new.is_midterm or new.mode <> 'manual') then raise exception 'exam_secret'; end if;
  return new;
end $$;
revoke all on function public.trg_exam_task() from public, anon, authenticated;
drop trigger if exists tasks_exam_guard on public.tasks;
create trigger tasks_exam_guard before insert or update on public.tasks for each row execute function public.trg_exam_task();

-- كل ما يرسل إشعارًا للطالب أو يفتح له بابًا على التكليف مرفوض في الامتحان
create or replace function public.trg_exam_closed() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from tasks where id = new.task_id and exam_kind is not null) then raise exception 'exam_secret'; end if;
  return new;
end $$;
revoke all on function public.trg_exam_closed() from public, anon, authenticated;
do $do$
declare x text;
begin
  foreach x in array array['task_links', 'task_extensions', 'task_excuses', 'grade_appeals', 'appeal_grants', 'submit_petitions'] loop
    execute format('drop trigger if exists exam_guard on public.%I', x);
    execute format('create trigger exam_guard before insert or update on public.%I for each row execute function public.trg_exam_closed()', x);
  end loop;
end $do$;
-- الرصد العادي لا يمر من هنا: فقط تسليم أو رفض أو طلب إعادة رفع
drop trigger if exists exam_guard on public.submissions;
create trigger exam_guard before insert or update on public.submissions for each row
  when (new.submitted_at is not null or new.url is not null or new.rejected_at is not null or new.fix_at is not null)
  execute function public.trg_exam_closed();

-- يُنشأ سريًا من أول لحظة
create or replace function public.create_exam(cid uuid, p_title text, p_max numeric, p_grp text, p_kind text) returns uuid
language plpgsql security definer set search_path = public as $$
declare tid uuid; g text := nullif(trim(coalesce(p_grp, '')), '');
begin
  if coalesce(course_role(cid), '') not in ('owner', 'ta') then raise exception 'not_allowed'; end if;
  if coalesce(p_kind, '') not in ('term', 'year') then raise exception 'bad_input'; end if;
  perform check_task_fields(p_title, p_max, now(), 'close');
  insert into tasks(course_id, title, details, max_grade, due_at, late, mode, grp, created_by, at_home, released, exam_kind)
    values (cid, trim(p_title), '', p_max, now(), 'close', 'manual', g, my_email(), true, false, p_kind) returning id into tid;
  perform log_audit(cid, 'أضاف امتحانًا سريًا «' || trim(p_title) || '» · الدرجة العظمى ' || trim_scale(p_max) || coalesce(' · مجموعة ' || g, ''));
  return tid;
end $$;
revoke all on function public.create_exam(uuid, text, numeric, text, text) from public, anon;
grant execute on function public.create_exam(uuid, text, numeric, text, text) to authenticated;

-- الدوال القائمة: سطر واحد في كل منها. إن تغيّر نصها يتوقف التحديث كله بلا أثر
do $do$
declare r record; d text;
begin
  for r in select * from (values
    -- قائمة الطالب كانت تعرض كل تكليف حتى قبل إعلانه (الاسم وأنه رُصد)
    ('public.student_tasks(text)', 'where e.student_code = code and not c.archived', 'where e.student_code = code and not c.archived and t0.exam_kind is null'),
    ('public.student_appeal_windows(text)', 'on e.course_id = t.course_id and e.student_code = code', 'on e.course_id = t.course_id and e.student_code = code and t.exam_kind is null'),
    ('public.staff_task_board()', 'where not c.archived and', 'where not c.archived and t.exam_kind is null and'),
    ('public.feed_course_items(uuid)', 'and m.mode <> ''submit'' and', 'and m.exam_kind is null and m.mode <> ''submit'' and'),
    ('public.merge_tasks(uuid,uuid,text,jsonb)', 'if a.is_midterm <> b.is_midterm then raise exception ''merge_midterm''; end if;',
       'if a.exam_kind is distinct from b.exam_kind then raise exception ''merge_exam''; end if; if a.is_midterm <> b.is_midterm then raise exception ''merge_midterm''; end if;')
  ) v(f, a, b) loop
    d := pg_get_functiondef(r.f::regprocedure);
    if d like '%exam_kind%' then continue; end if;
    if array_length(string_to_array(d, r.a), 1) is distinct from 2 then raise exception '% changed, aborting', r.f; end if;
    execute replace(d, r.a, r.b);
  end loop;
end $do$;

notify pgrst, 'reload schema';
commit;
