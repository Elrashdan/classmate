-- يعيد الحساب كما كان قبل moved-students. العمودان يبقيان (سجل النقل لا يضر)، وحذفهما اختياري.
begin;
do $do$
declare d text := pg_get_functiondef('public.student_tasks(text)'::regprocedure);
begin execute replace(d, ' and not task_spared(t, code)', ''); end $do$;
drop trigger if exists enrollments_moved on public.enrollments;
drop function if exists public.trg_enroll_moved();
drop function if exists public.task_spared(tasks, text);
update public.enrollments set grp_moves = null, spared = null where grp_moves is not null or spared is not null;
notify pgrst, 'reload schema';
commit;
