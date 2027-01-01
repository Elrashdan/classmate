-- يعيد الحال كما كان قبل secret-exam. يتوقف إن وُجد امتحان سري، لأن رفع القفل يكشفه للطلبة: يُحذف أو يُصدَّر أولًا.
begin;
do $do$
declare r record; d text;
begin
  if exists (select 1 from public.tasks where exam_kind is not null) then raise exception 'secret exams exist, export and delete them first'; end if;
  for r in select * from (values
    ('public.student_tasks(text)', ' and t0.exam_kind is null'),
    ('public.student_appeal_windows(text)', ' and t.exam_kind is null'),
    ('public.staff_task_board()', ' t.exam_kind is null and'),
    ('public.feed_course_items(uuid)', ' m.exam_kind is null and'),
    ('public.merge_tasks(uuid,uuid,text,jsonb)', 'if a.exam_kind is distinct from b.exam_kind then raise exception ''merge_exam''; end if; ')
  ) v(f, x) loop
    d := pg_get_functiondef(r.f::regprocedure);
    execute replace(d, r.x, '');
  end loop;
  for r in select unnest(array['task_links', 'task_extensions', 'task_excuses', 'grade_appeals', 'appeal_grants', 'submit_petitions', 'submissions']) t loop
    execute format('drop trigger if exists exam_guard on public.%I', r.t);
  end loop;
end $do$;
drop trigger if exists tasks_exam_guard on public.tasks;
drop function if exists public.trg_exam_closed();
drop function if exists public.trg_exam_task();
drop function if exists public.create_exam(uuid, text, numeric, text, text);
alter table public.tasks drop constraint if exists tasks_exam_secret;
alter table public.tasks drop column if exists exam_kind;
notify pgrst, 'reload schema';
commit;
