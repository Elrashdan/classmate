// جدول قسم كامل للاختبارات: فرقتان وشعبتان، مواعيد في خمسة أيام، ويومان بلا محاضرات.
module.exports = function timetable(db, { me = "lecturer@hadro.test", mine = [], long = "تصميمات العمارة الداخلية والأثاث والمنشآت المؤقتة 5" } = {}) {
  const today = new Date().getDay(), P = [["09:00", "11:00"], ["11:00", "13:00"], ["13:00", "15:00"], ["15:00", "17:00"], ["00:00", "23:59"]].map(([from, to]) => ({ from, to }));
  const who = [{ e: me, n: "أحمد راشد", k: "prof" }, { n: "سليمان عبد الرحمن", k: "prof" }, { n: "منى عبد الحميد", k: "ta" }, { n: "خالد فاروق", k: "ta" }];
  const cohorts = [["c1", 1, "", ["أ", "ب"], 64], ["c2", 3, "عمارة داخلية", ["أ", "ب"], 42], ["c3", 3, "سينوغرافيا العرض المسرحي", ["أ"], 18]].map(([id, level, track, groups, students]) => ({ id, level, track, groups, students, off_days: id === "c3" ? [6] : [] }));
  const S = [["c1", 6, 1, 1, "تصميم 1", "مدرج 1", 1], ["c1", 0, 2, 3, "الإسقاط الهندسي 1", "مرسم 2", 2], ["c1", 1, 1, 1, "تاريخ الفن 1", "مدرج 2", 1], ["c1", 3, 3, 4, "دراسة المرئيات 1", "المعمل", 3], ["c2", 0, 1, 1, "نظريات العمارة", "مدرج 3", 1], ["c2", 2, 2, 2, "التشريح الفني", "مرسم 7", 2], ["c2", 4, 1, 2, "الرسم التنفيذي 3", "مرسم الدراسات الحرة 12", 3], ["c3", 1, 2, 3, "تصميم المناظر 2", "المسرح", 2], ["c3", 4, 3, 3, "الإضاءة المسرحية", "المسرح", 1]]
    .map(([cohort_id, day, p_from, p_to, title, room, w], i) => ({ id: "d" + i, cohort_id, day, p_from, p_to, title, room, course_id: null, groups: [], note: "", team: [{ g: null, room: "", staff: [who[w]] }] }));
  const M = mine.map(([k, p_from, p_to, course_id, title, room, g], i) => ({ id: "m" + i, cohort_id: "c2", day: (today + k) % 7, p_from, p_to, title: title || long, room, course_id, groups: g ? [g] : [], note: "", team: [{ g: g || null, room, staff: [who[0], who[3]] }] }));
  db.tt = { tt: { id: "tt1", academic_year: "2026/2027", term: 1, published: true, title: "", days: [6, 0, 1, 2, 3, 4], periods: P }, cohorts, slots: [...M, ...S.filter(s => !M.some(m => m.cohort_id === s.cohort_id && m.day === s.day && m.p_from <= s.p_to && m.p_to >= s.p_from))] };
  return db.tt;
};
