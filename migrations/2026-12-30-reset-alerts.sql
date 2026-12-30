-- Hadro: طلب استعادة كلمة السر يظهر في جرس فريق المادة ويصل إشعارًا إلى هواتفهم (2026-12-30)
-- لا يغيّر طريقة الطلب ولا الموافقة ولا أي حساب. يُطبَّق بعد نشر الصفحات (الصفحة القديمة لا تعرف النوع الجديد).
begin;

-- الجرس: كل طلب معلّق خلال يوم عنصر مستقل في كل مادة للطالب (والصفحة تجمع المكرر)
do $do$
declare d text := pg_get_functiondef('public.feed_course_items(uuid)'::regprocedure); a text := 'select jsonb_build_object(''kind'', ''appeal'',';
begin
  if d like '%''reset''%' then return; end if;
  if array_length(string_to_array(d, a), 1) is distinct from 2 then raise exception 'feed_course_items changed, aborting'; end if;
  execute replace(d, a, $a$select jsonb_build_object('kind', 'reset', 'course_id', cid, 'ref', r.id::text, 'title', e.name, 'code', r.student_code, 'device', r.device_label, 'n', 1, 'since', r.created_at)
    from password_resets r join enrollments e on e.student_code = r.student_code and e.course_id = cid
    where r.status = 'pending' and r.created_at > now() - interval '1 day'
  union all
  $a$ || a);
end $do$;

-- إشعار الهاتف لا يتكرر سطرًا في سجل الجرس: الطلب نفسه معروض فوقه ببطاقته
do $do$
declare d text := pg_get_functiondef('public.staff_note_meta(public.notifications)'::regprocedure); a text := 'if n.kind = ''appeal'' then';
begin
  if d like '%''reset''%' then return; end if;
  if array_length(string_to_array(d, a), 1) is distinct from 2 then raise exception 'staff_note_meta changed, aborting'; end if;
  execute replace(d, a, 'if n.kind = ''reset'' then return jsonb_build_object(''done'', true);' || E'\n  els' || a);
end $do$;

-- الإشعار: لمحاضري الطالب ومعيديه في مواده غير المؤرشفة. ثلاثة طلبات في الساعة للطالب على الأكثر، حتى لا يزعج أحدٌ الفريق بتكرار الطلب
create or replace function public.trg_reset_notify() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from password_resets where student_code = new.student_code and created_at > now() - interval '1 hour') > 3 then return null; end if;
  insert into notifications(student_code, kind, title, body, url)
    select 'staff:' || x.email, 'reset', 'طلب استعادة كلمة السر', min(e.name) || ' (' || new.student_code || ')', 'https://elrashdan.github.io/classmate/staff.html#reset=' || new.id
      from enrollments e join courses c on c.id = e.course_id and not c.archived
      cross join lateral (select c.owner_email email union select t.email from course_tas t where t.course_id = c.id) x
     where e.student_code = new.student_code and x.email is not null
     group by x.email;
  return null;
end $$;
revoke all on function public.trg_reset_notify() from public, anon, authenticated;
create or replace trigger password_resets_notify after insert on public.password_resets for each row execute function public.trg_reset_notify();

notify pgrst, 'reload schema';
commit;
