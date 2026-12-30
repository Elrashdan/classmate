-- يعيد الجرس كما كان قبل reset-alerts. الطلبات نفسها والموافقات لا تتأثر.
begin;
drop trigger if exists password_resets_notify on public.password_resets;
drop function if exists public.trg_reset_notify();
do $do$
declare d text := pg_get_functiondef('public.feed_course_items(uuid)'::regprocedure); i int := strpos(d, 'select jsonb_build_object(''kind'', ''reset'','); j int := strpos(d, 'select jsonb_build_object(''kind'', ''appeal'',');
begin if i > 0 and j > i then execute left(d, i - 1) || substr(d, j); end if; end $do$;
do $do$
declare d text := pg_get_functiondef('public.staff_note_meta(public.notifications)'::regprocedure);
begin execute replace(d, 'if n.kind = ''reset'' then return jsonb_build_object(''done'', true);' || E'\n  els', ''); end $do$;
delete from public.notifications where kind = 'reset';
notify pgrst, 'reload schema';
commit;
