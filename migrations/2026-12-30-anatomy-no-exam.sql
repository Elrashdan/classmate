-- Hadro: التشريح الفنى (40105) بلا امتحان: أعمال فصلية من 100 (تعديل لائحة القسم، 2026-12-30)
-- نسبة الميدترم (midterm_pct) والتكليفات والدرجات المرصودة لا تتغير. المقرر «سج 40105» (تاريخ الأزياء 1) مقرر آخر ولا يُمس.
update public.bylaw_courses set cw = 100, ex = 0 where id = 4 and code = '40105' and prefix = '';
with u as (
  update public.courses set cw_max = 100, exam_max = 0
   where bylaw_code = '40105' and not archived and academic_year = '2026/2027' and cw_max = 60 and exam_max = 40
  returning id)
insert into public.audit(actor, course_id, action)
  select 'النظام', id, 'تعديل اللائحة: المادة بلا امتحان · أعمال فصلية 100 بدل 60 · امتحان 0 بدل 40' from u;
