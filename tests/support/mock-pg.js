// The postgraduate side of the mocked server: programs, courses, terms, professors' places and registrations.
// It follows the rules of pg_register in schema.sql closely enough to test what a person sees.
const PROG = [
  ["D-IA", "diploma", "IA", "دبلوم الديكور · العمارة الداخلية", 48, 4, 30, 14, 0, 9, 15], ["D-ST", "diploma", "ST", "دبلوم الديكور · ديكور المسرح والسينما والتليفزيون", 48, 4, 30, 14, 0, 9, 15],
  ["M-IA", "master", "IA", "ماجستير الديكور · العمارة الداخلية", 38, 4, 16, 10, 8, 9, 16], ["M-ST", "master", "ST", "ماجستير الديكور · ديكور المسرح والسينما والتليفزيون", 38, 4, 16, 10, 8, 9, 16],
  ["P-IA", "phd", "IA", "دكتوراه الفلسفة في الديكور · العمارة الداخلية", 36, 0, 0, 14, 22, 0, 14], ["P-ST", "phd", "ST", "دكتوراه الفلسفة في الديكور · ديكور المسرح والسينما والتليفزيون", 36, 0, 0, 14, 22, 0, 14]
].map((r, i) => ({ id: r[0], stage: r[1], track: r[2], name: r[3], total_hours: r[4], general_hours: r[5], mandatory_hours: r[6], elective_hours: r[7], thesis_hours: r[8], load_min: r[9], load_max: r[10], sort: i + 1 }));
const COURSE = [["6101", "حاسب آلي", 2, "general"], ["6102", "لغة أجنبية متخصصة", 2, "general"], ["6203", "مادة التخصص (1)", 8, "mandatory"], ["6204", "مادة التخصص (2)", 8, "mandatory", "6203"], ["6205", "فنون الديكور المعاصرة", 3, "mandatory"], ["6208", "طرز", 4, "mandatory"], ["6310", "الفنون الشعبية", 2, "elective"], ["6312", "إضاءة", 2, "elective"], ["6313", "صوتيات", 2, "elective"]];
const code = (p, n) => `ديك ${p.endsWith("IA") ? "ع" : "س"} ${n}`;
const EMAIL = "sara.mahmoud@f-arts.capu.edu.eg";
const make = () => {
  const courses = PROG.flatMap(p => COURSE.map((c, i) => ({ program_id: p.id, code: code(p.id, c[0]), name: c[1], hours: c[2], kind: c[3], prereq: c[4] ? code(p.id, c[4]) : null, sort: i + 1 })));
  const terms = [{ id: "t2", name: "الفصل الدراسي الأول 2026/2027", status: "open", created_at: "2026-09-01T08:00:00Z" }, { id: "t1", name: "الفصل الدراسي الثاني 2025/2026", status: "closed", created_at: "2026-02-01T08:00:00Z" }];
  const off = (id, term_id, n, professor, capacity, staff_email = null, program_id = "D-IA") => ({ id, term_id, program_id, code: code(program_id, n), professor, staff_email, capacity });
  const offerings = [off("o1", "t2", "6102", "أ.د. منى عبد الرحمن", 20), off("o2", "t2", "6204", "أ.د. كريم المنصور", 12, "karim@hadro.test"), off("o3", "t2", "6204", "د. نورة السالم", 2), off("o4", "t2", "6205", "د. هالة فتحي", 15), off("o5", "t2", "6310", "د. ياسر حلمي", 10), off("o6", "t2", "6312", "أ.د. كريم المنصور", 10), off("o0", "t1", "6203", "أ.د. كريم المنصور", 15), off("o9", "t1", "6101", "د. ياسر حلمي", 15)];
  const students = [[EMAIL, "سارة محمود حسن علي", "2411007"], ["omar.adel@f-arts.capu.edu.eg", "عمر عادل إبراهيم سعيد", "2411012"], ["huda.samir@f-arts.capu.edu.eg", "هدى سمير فؤاد أمين", ""], ["nada.ali@f-arts.capu.edu.eg", "ندى علي كمال رضوان", "2411031"]].map(([email, full_name, student_no]) => ({ email, full_name, program_id: "D-IA", student_no, phone: "", created_at: "2026-09-02T08:00:00Z" }));
  const reg = (id, offering_id, email) => ({ id, offering_id, email, at: "2026-09-05T09:00:00Z" });
  const regs = [reg("r1", "o0", EMAIL), reg("r2", "o9", EMAIL), reg("r3", "o1", EMAIL), reg("r4", "o3", students[1].email), reg("r5", "o3", students[2].email), reg("r6", "o1", students[1].email), reg("r7", "o4", students[1].email)];
  return { email: EMAIL, programs: PROG.map(p => ({ ...p })), courses, terms, offerings, students, regs, staff: [{ email: "karim@hadro.test", name: "أ.د. كريم المنصور" }, { email: "nora@hadro.test", name: "د. نورة السالم" }], n: 100 };
};
module.exports = function (db, name, a) {
  const d = db.pg || (db.pg = make()), taken = o => d.regs.filter(r => r.offering_id === o.id).length, bad = m => ({ __error: m }), C = (p, c) => d.courses.find(x => x.program_id === p && x.code === c), me = d.students.find(s => s.email === d.email), open = d.terms.find(t => t.status === "open");
  const row = r => { const o = d.offerings.find(x => x.id === r.offering_id), t = d.terms.find(x => x.id === o.term_id), c = C(o.program_id, o.code); return { id: r.id, offering_id: o.id, term_id: t.id, term: t.name, code: o.code, name: c.name, hours: c.hours, kind: c.kind, professor: o.professor, at: r.at }; };
  switch (name) {
    case "pg_me": { const P = d.programs.map(({ id, name, stage, track }) => ({ id, name, stage, track })); if (!me) return { email: d.email, profile: null, programs: P };
      const p = d.programs.find(x => x.id === me.program_id);
      return { email: d.email, profile: { full_name: me.full_name, program_id: me.program_id, student_no: me.student_no, phone: me.phone }, program: p, programs: P, courses: d.courses.filter(c => c.program_id === p.id), term: open ? { id: open.id, name: open.name } : null,
        offerings: open ? d.offerings.filter(o => o.term_id === open.id && o.program_id === p.id).map(o => ({ ...C(p.id, o.code), id: o.id, professor: o.professor, capacity: o.capacity, taken: taken(o) })) : [], regs: d.regs.filter(r => r.email === d.email).map(row) }; }
    case "pg_save_profile": if (me) Object.assign(me, { full_name: a.p_name, program_id: a.p_program, student_no: a.p_no, phone: a.p_phone }); else d.students.push({ email: d.email, full_name: a.p_name, program_id: a.p_program, student_no: a.p_no, phone: a.p_phone }); return null;
    case "pg_register": { const o = d.offerings.find(x => x.id === a.p_offering), c = C(o.program_id, o.code), p = d.programs.find(x => x.id === o.program_id), mine = d.regs.filter(r => r.email === d.email).map(row), now = mine.filter(r => r.term_id === open.id);
      if (mine.some(r => r.code === o.code)) return bad("pg_already"); if (taken(o) >= o.capacity) return bad("pg_full"); if (now.reduce((s, r) => s + r.hours, 0) + c.hours > p.load_max) return bad("pg_load_max:" + p.load_max);
      const miss = c.kind === "elective" && d.offerings.filter(x => x.term_id === open.id && x.program_id === p.id).map(x => C(p.id, x.code)).find(x => x.kind === "mandatory" && !mine.some(r => r.code === x.code)); if (miss) return bad("pg_mandatory_first:" + miss.name);
      d.regs.push({ id: "r" + d.n++, offering_id: o.id, email: d.email, at: new Date().toISOString() }); return {}; }
    case "pg_unregister": d.regs = d.regs.filter(r => r.id !== a.p_reg); return null;
    case "pg_admin_data": return { programs: d.programs, courses: d.courses, terms: d.terms, offerings: d.offerings.map(o => ({ ...o, taken: taken(o) })), students: d.students, regs: d.regs, staff: d.staff };
    case "pg_save_term": { if (a.p_status === "open") d.terms.forEach(t => { if (t.status === "open") t.status = "closed"; }); const t = d.terms.find(x => x.id === a.p_id); if (t) { t.name = a.p_name; t.status = a.p_status; return t.id; } const id = "t" + d.n++; d.terms.unshift({ id, name: a.p_name, status: a.p_status, created_at: new Date().toISOString() }); return id; }
    case "pg_save_offering": { const o = d.offerings.find(x => x.id === a.p_id); if (o) { if (a.p_capacity < taken(o)) return bad("pg_capacity_below:" + taken(o)); o.capacity = a.p_capacity; return o.id; } const id = "o" + d.n++; d.offerings.push({ id, term_id: a.p_term, program_id: a.p_program, code: a.p_code, professor: a.p_professor, staff_email: a.p_staff, capacity: a.p_capacity }); return id; }
    case "pg_remove_offering": { const o = d.offerings.find(x => x.id === a.p_id); if (taken(o)) return bad("pg_has_regs"); d.offerings = d.offerings.filter(x => x !== o); return null; }
    case "pg_admin_drop": d.regs = d.regs.filter(r => r.id !== a.p_reg); return null;
    case "pg_set_limits": Object.assign(d.programs.find(p => p.id === a.p_program), { load_min: a.p_min, load_max: a.p_max }); return null;
  }
  return null;
};
module.exports.make = make;
