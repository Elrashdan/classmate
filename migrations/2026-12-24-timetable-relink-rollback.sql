-- تراجع عن 2026-12-24-timetable-relink.sql
begin;
create or replace function public.tt_autolink(p_tt uuid, p_course uuid) returns int
language plpgsql security definer set search_path = public as $$
declare s record; m uuid[]; a int; n int := 0; cand uuid[]; more uuid[];
begin
  for s in select sl.id, sl.title, sl.course_id, sl.more_courses, co.level, co.track, t.academic_year, t.term
             from tt_slots sl join timetables t on t.id = sl.tt_id and t.published join tt_cohorts co on co.id = sl.cohort_id
            where (p_tt is null or sl.tt_id = p_tt) and coalesce(trim(sl.title), '') <> ''
              and (sl.course_id is null or sl.title ~ '\(.*/.*\)') loop
    m := '{}';
    for a in 1..greatest(1, coalesce(array_length(string_to_array(coalesce(substring(s.title from '\((.*)\)'), s.title), '/'), 1), 1)) loop
      cand := array(select c.id from courses c
                     where not c.archived and c.academic_year = s.academic_year and c.term = s.term and c.level = s.level
                       and tt_track_ok(s.track, c.track) and tt_course_alt(s.title, c.name) = a);
      if cardinality(cand) = 1 then m := m || cand; end if;
    end loop;
    if cardinality(m) = 0 or (p_course is not null and not p_course = any(m)) then continue; end if;
    if s.course_id is not null then
      if not s.course_id = any(m) then continue; end if;
      more := array(select distinct x from unnest(s.more_courses || array(select y from unnest(m) y where y <> s.course_id)) x);
      if (select count(*) from unnest(more)) = cardinality(s.more_courses) then continue; end if;
      update tt_slots set more_courses = more where id = s.id;
      insert into audit(actor, course_id, action) select 'الجدول الدراسي', x, 'رُبطت المادة تلقائيًّا بخانة «' || s.title || '» في الجدول الدراسي' from unnest(more) x where not x = any(s.more_courses);
    else
      update tt_slots set course_id = m[1], more_courses = m[2:] where id = s.id;
      insert into audit(actor, course_id, action) select 'الجدول الدراسي', x, 'رُبطت المادة تلقائيًّا بخانة «' || s.title || '» في الجدول الدراسي' from unnest(m) x;
    end if;
    n := n + 1;
  end loop;
  return n;
end $$;

update public.tt_slots set course_id = '04991739-206e-4201-b179-7d047c2b81c5'
 where id in ('2061573a-c852-448e-9cbb-f2d2ca350fcc', '54caee3d-36c6-4100-a4e6-72761d54ae87')
   and course_id = '7bd8e278-c4ff-41b1-906a-00a341ca37d3';
delete from public.course_tas where course_id = '7bd8e278-c4ff-41b1-906a-00a341ca37d3' and email = 'ahmed.rashed@f-arts.capu.edu.eg' and src = 'manual';
commit;
