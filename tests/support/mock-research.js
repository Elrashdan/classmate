// The research panel's numbers and surveys, as research_stats and admin_surveys return them.
module.exports = function (db, name, a) {
  const d = db.research || (db.research = { surveys: [{ id: "sv1", audience: "all", allow_decline: true, active: false, n: 41, declined: 3, created_at: "2026-11-02T09:00:00Z", closed_at: "2026-11-20T09:00:00Z" }] });
  switch (name) {
    case "admin_surveys": return d.surveys;
    case "admin_survey_start": d.surveys.unshift({ id: "sv2", audience: a.p_audience, allow_decline: a.p_allow_decline, active: true, n: 0, declined: 0, created_at: new Date().toISOString(), closed_at: null }); return "sv2";
    case "admin_survey_close": d.surveys.forEach(s => { if (s.id === a.sid) { s.active = false; s.closed_at = new Date().toISOString(); } }); return null;
    case "admin_survey_responses": case "research_validations": case "research_sessions": return [];
    case "research_stats": return { meta: { courses: 3, students: 160, enrollments: 412, staff_active: 9, levels: [1, 2], staff_roles: { lecturer: 4, ta: 5 } },
      attendance: { sessions_app: 38, sessions_imported: 2, checkins: 4120, by_method: { qr: 3900, code: 150, manual: 70 }, per_session: [{ n: 110, p50: 1.4, p90: 3.2 }, { n: 96, p50: 1.2, p90: 2.9 }], dist_m: { p50: 18, p90: 52, n: 3900 }, acc_m: { p50: 11, p90: 30, n: 3900 }, rate: { present: 4120, expected: 4800, present_imp: 0, expected_imp: 0 } },
      integrity: { attempts_total: 90, by_reason: { replayed_qr: 40, out_of_range: 22 }, students_with_rejections: 31 }, warnings: { reached: {}, notifications: { sent: 200, read: 170 }, push_students: 120 },
      submissions: { tasks: 12, expected: 1200, submitted: 1080, late: 90, hour_of_day: { 22: 200 }, checks: { checked: 900, ok: 890, missing: 2 }, fix: {}, kind: {}, lead_h: {} }, grading: { graded: 1010, sec_per_grade: { p50: 8.4, n: 760 }, turnaround_h: {} }, appeals: { total: 14, decide_p50_h: 20 }, workload: { events: 5400, after_hours: 1300 }, support: { tickets: 6, faq: [] } };
  }
  return null;
};
