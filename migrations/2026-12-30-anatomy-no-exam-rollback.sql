-- يعيد التشريح الفنى (40105) إلى أعمال فصلية 60 وامتحان 40
update public.bylaw_courses set cw = 60, ex = 40 where id = 4 and code = '40105' and prefix = '';
with u as (
  update public.courses set cw_max = 60, exam_max = 40
   where bylaw_code = '40105' and not archived and academic_year = '2026/2027' and cw_max = 100 and exam_max = 0
  returning id)
insert into public.audit(actor, course_id, action)
  select 'النظام', id, 'التراجع عن تعديل اللائحة: أعمال فصلية 60 · امتحان 40' from u;
