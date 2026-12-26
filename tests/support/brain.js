// يحمّل common.js و hx/brain.js و hx/ask.js في Node من غير متصفح، مع بيانات تجريبية للطالب وللمحاضر
const fs = require("fs"), vm = require("vm"), path = require("path"), root = path.join(__dirname, "../..");
const el = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => "" : el(), apply: () => el(), set: () => true });
const NOW = new Date(2026, 9, 11, 9, 0).getTime();   // الأحد 9 صباحًا
const at = (d, h = 12, m = 0) => new Date(2026, 9, 11 + d, h, m).toISOString();
function load(lang) {
  const w = { document: el(), navigator: {}, localStorage: { getItem: k => k === "cm_lang" ? lang : null, setItem() {}, removeItem() {} }, addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }), MutationObserver: class { observe() {} }, NodeFilter: {}, Event: class {}, setTimeout, clearTimeout, setInterval() {}, console, URL, URLSearchParams, location: { href: "http://x/", search: "", hash: "", pathname: "/" }, performance, scrollY: 0, innerWidth: 1200, innerHeight: 800, requestAnimationFrame() {}, IntersectionObserver: class { observe() {} }, ResizeObserver: class { observe() {} }, getComputedStyle: () => el() };
  w.window = w; vm.createContext(w); const run = f => vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), w, { filename: f });
  if (lang === "en") run("i18n-en.js"); run("common.js"); run("hx/brain.js"); run("hx/ask.js"); return w;
}
const periods = [["09:30", "11:00"], ["11:15", "12:45"], ["13:00", "14:30"], ["14:45", "16:15"]].map(([from, to]) => ({ from, to }));
const slot = (day, p, title, course_id, room, ...staff) => ({ day, p_from: p, p_to: p, title, course_id, room, staff: staff.map(n => ({ n })) });
const slots = [slot(0, 2, "تصميمات العمارة الداخلية 5", "c1", "مرسم 4", "د. خلود سامي", "م. ندى فؤاد"), slot(1, 1, "تاريخ الأثاث", "c2", "مدرج 2", "د. هاني عزت"), slot(1, 3, "تكنولوجيا الخامات", "c3", "معمل 1", "د. منى راضي"), slot(3, 2, "الرسم المعماري", "c4", "", "د. سامح لطفي")];
const T = (id, course_id, course, title, due, max, mine) => ({ id, course_id, course, title, due_at: due, max, mode: "submit", mine });
const student = () => {
  const courses = [{ id: "c1", name: "تصميمات العمارة الداخلية 5", grp: "أ", label: "المستوى الثالث", absences: 1, missed: [{ n: 2, at: at(-7) }] }, { id: "c2", name: "تاريخ الأثاث", grp: "أ", label: "المستوى الثالث", absences: 3, missed: [{ n: 1, at: at(-20) }, { n: 2, at: at(-13) }, { n: 3, at: at(-6) }] }, { id: "c3", name: "تكنولوجيا الخامات", grp: "ب", label: "المستوى الثالث", absences: 0, missed: [] }, { id: "c4", name: "الرسم المعماري", grp: "أ", label: "المستوى الثالث", absences: 0, missed: [] }];
  const tasks = [T("t1", "c1", courses[0].name, "مشروع الواجهة الداخلية", at(2, 23), 20), T("t2", "c1", courses[0].name, "لوحات التصميم المجمّعة", at(-10), 20, { submitted_at: at(-11), grade: 17, graded: true, feedback: "عمل منظم" }), T("t3", "c3", courses[2].name, "بحث الخامات والإضاءة", at(5), 10), T("t4", "c2", courses[1].name, "ملخص الطرز", at(-3), 10, { submitted_at: at(-4) }), T("t5", "c2", courses[1].name, "كرسي العرش", at(-15), 10, { submitted_at: at(-16), grade: 6, graded: true })];
  const cat = t => t.mine && t.mine.grade != null ? "graded" : t.mine && t.mine.submitted_at ? "done" : new Date(t.due_at) > NOW ? "todo" : "missed";
  return { who: "student", now: NOW, name: "سلمى عادل", code: "20230145", courses, tasks: async () => tasks, cat, state: t => ({ graded: "أُعلنت الدرجة", done: "سُلّم", todo: "مطلوب", missed: "فات موعده" })[cat(t)], tot: m => m.grade, tt: async () => ({ periods, slots }), canAppeal: t => t.id === "t2", appeals: () => [], notes: () => [{ title: "تكليف جديد", body: "بحث الخامات", created_at: at(-1) }], route: () => null };
};
const staff = () => {
  const courses = [{ id: "c1", name: "تصميمات العمارة الداخلية 5", label: "المستوى الثالث", mine: true }, { id: "c2", name: "تاريخ الأثاث", label: "المستوى الثالث", mine: true }, { id: "c9", name: "فن الجرافيك", label: "المستوى الأول", mine: false }];
  const names = ["سلمى عادل حسن", "أحمد محمود علي", "يوسف طارق أمين", "مريم إبراهيم سعد", "كريم هشام فتحي", "نورهان خالد عمر"];
  const enroll = names.map((name, i) => ({ course_id: "c1", student_code: "2023010" + i, name, grp: i < 3 ? "أ" : "ب" }));
  const S = (id, n, d, x = {}) => ({ id, course_id: "c1", n, grp: null, started_at: at(d, 10), ends_at: at(d, 11), ended: true, ...x });
  const sessions = [S("s1", 1, -21), S("s2", 2, -14), S("s3", 3, -7)], att = { s1: {}, s2: {}, s3: {} };
  enroll.forEach((e, i) => { const absent = [0, 3, 1, 0, 2, 0][i]; ["s3", "s2", "s1"].forEach((s, j) => { if (j >= absent) att[s][e.student_code] = { status: "present" }; }); });
  const tasks = [{ id: "t1", course_id: "c1", title: "مشروع الواجهة الداخلية", max_grade: 20, mode: "submit", due_at: at(2) }, { id: "t2", course_id: "c1", title: "لوحات التصميم المجمّعة", max_grade: 20, mode: "submit", due_at: at(-10), released: true }];
  const subs = { t1: { "20230100": { submitted_at: at(-1) }, "20230101": { submitted_at: at(-1) } }, t2: {} }; enroll.slice(0, 5).forEach((e, i) => subs.t2[e.student_code] = { submitted_at: at(-11), grade: 18 - i });
  const F = { enroll, sessions, att, tasks, subs };
  return { who: "staff", now: NOW, cur: "c1", admin: true, courses, tasks: async () => tasks.concat([{ id: "t8", course_id: "c2", title: "ملخص الطرز", max_grade: 10, mode: "submit", due_at: at(-3) }]), facts: async id => id === "c1" ? F : { enroll: [], sessions: [], att: {}, tasks: [], subs: {} }, total: (t, c, s) => s.grade,
    students: async (ws, code, any) => enroll.filter(e => code ? e.student_code === ws[0] : ws[any ? "some" : "every"](w => global.B.norm(e.name).split(" ").some(x => global.B.like(w, x) >= .75))), student: async () => ({ sessions, att, tasks, subs: Object.fromEntries(tasks.map(t => [t.id, {}])) }),
    tt: async () => ({ periods, slots: slots.slice(0, 2).map(s => ({ ...s, myGroups: ["أ"] })) }), feed: async () => ({ mine: [{ kind: "grade", course_id: "c1", course: "تصميمات العمارة الداخلية 5", ref: "t2", title: "تصحيح «لوحات التصميم المجمّعة»", n: 7 }, { kind: "appeal", course_id: "c2", course: "تاريخ الأثاث", ref: "t8", title: "تظلم «ملخص الطرز»", n: 2 }, { kind: "warn", course_id: "c1", course: "تصميمات العمارة الداخلية 5", n: 2, title: "" }], admin: { requests: 3, tickets: 1 } }), live: async () => [], team: async () => ({ owner: "د. خلود سامي", tas: [{ name: "م. ندى فؤاد" }] }), route: () => null };
};
module.exports = { load, student, staff, NOW };
