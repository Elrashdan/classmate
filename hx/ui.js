/*!
 * Hadro · © 2026 أحمد محمد راشد حامد (Ahmed Mohamed Rashed Hamed). جميع الحقوق محفوظة. All rights reserved.
 */
// الشكل الجديد (تصميم Stitch): المفتاح، والألوان، والقطع المشتركة. يُحمَّل بعد ملفات CSS القديمة وقبل كل السكربتات.
// ?ui=new يفتحه على هذا الجهاز ويتذكره، و?ui=old يقفله. الافتراضي: الشكل القديم.
(function () {
  const D = document, R = D.documentElement;
  const st = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} } };
  const q = /[?&]ui=(new|old)(&|$)/.exec(location.search);
  if (q) st.set("cm_ui", q[1] === "new" ? "new" : null);
  const HX = window.HX = { on: q ? q[1] === "new" : st.get("cm_ui") === "new", errText: e => String((e && e.message) || e || "") };
  if (!HX.on) return;
  R.classList.add("nu");
  D.write('<link rel="stylesheet" href="hx/hx.css?v=b437">');

  // أيقونات Material Symbols (Google، رخصة Apache 2.0) مرسومة داخل الصفحة لتظهر دون إنترنت.
  const ICONS = {
    today: "M287.39-334.79q-28-28.18-28-69t28.18-68.82q28.19-28 69-28 40.82 0 68.82 28.18 28 28.19 28 69 0 40.82-28.18 68.82-28.18 28-69 28t-68.82-28.18ZM185.09-65.87q-32.51 0-55.87-23.35-23.35-23.36-23.35-55.87v-609.82q0-32.74 23.35-56.26 23.36-23.53 55.87-23.53H245v-60h74.61v60h320.78v-60H715v60h59.91q32.74 0 56.26 23.53 23.53 23.52 23.53 56.26v609.82q0 32.51-23.53 55.87-23.52 23.35-56.26 23.35H185.09Zm0-79.22h589.82V-570H185.09v424.91Zm0-484.91h589.82v-124.91H185.09V-630Zm0 0v-124.91V-630Z",
    assignment: "M185.09-105.87q-32.68 0-55.95-23.27-23.27-23.27-23.27-55.95v-589.82q0-32.91 23.27-56.35 23.27-23.44 55.95-23.44h190.87q8.39-35 37.08-57.5 28.7-22.5 66.96-22.5 38.26 0 66.96 22.5 28.69 22.5 37.08 57.5h190.87q32.91 0 56.35 23.44 23.44 23.44 23.44 56.35v589.82q0 32.68-23.44 55.95-23.44 23.27-56.35 23.27H185.09Zm0-79.22h589.82v-589.82H185.09v589.82Zm100-100h266.78v-60H285.09v60Zm0-164.91h389.82v-60H285.09v60Zm0-164.91h389.82v-60H285.09v60Zm221.95-190.05q11.35-11.34 11.35-27.04t-11.35-27.04Q495.7-870.39 480-870.39t-27.04 11.35Q441.61-847.7 441.61-832t11.35 27.04q11.34 11.35 27.04 11.35t27.04-11.35ZM185.09-185.09v-589.82 589.82Z",
    menu_book: "M560-558.17v-48q33-14 67.5-21t72.5-7q26 0 51 4t49 10v44q-24-9-48.5-13.5t-51.5-4.5q-38 0-73 9.5t-67 26.5Zm0 220v-49q33-13.5 67.5-20.25t72.5-6.75q26 0 51 4t49 10v44q-24-9-48.5-13.5t-51.5-4.5q-38 0-73 9t-67 27Zm0-110v-48q33-14 67.5-21t72.5-7q26 0 51 4t49 10v44q-24-9-48.5-13.5t-51.5-4.5q-38 0-73 9.5t-67 26.5Zm-312 164q53.57 0 104.28 12.5 50.72 12.5 99.72 37.5v-427q-45-30-97.62-46.5-52.62-16.5-106.38-16.5-38 0-74.5 9.5t-73.5 23.5v434q31-14 70.5-20.5t77.5-6.5Zm264 50q50-25 98-37.5t102-12.5q38 0 78.5 6t69.5 16v-429q-34-17.57-71.82-25.29-37.82-7.71-76.18-7.71-54 0-104.5 16.5t-95.5 46.5v427Zm-28.77 105.26q-51.66-37.44-111.48-59.63-59.82-22.2-123.75-22.2-35.19 0-69.11 9.28-33.93 9.29-67.8 21.16-28.76 14.39-56.42-2.53Q27-199.74 27-232.91v-462.44q0-20.65 9.26-38.12 9.26-17.48 27.78-26.96 43.13-19.72 89.09-28.52 45.96-8.79 93.71-8.79 63.59 0 123.38 17.28Q430-763.17 482-727.04q51-35.57 109.78-53.13 58.79-17.57 121.38-17.57 47.4 0 93.04 9.22 45.63 9.22 88.76 28.09 18.52 9.48 28.28 26.96Q933-716 933-695.35v468.66q0 33-28.43 48.39-28.44 15.39-56.66-2-32.87-12.87-66.8-21.66-33.92-8.78-69.11-8.78-63.13 0-120.4 22.98t-108.37 58.85ZM276-473.17Z",
    groups: "M-6.78-233.22v-60.03q0-41.71 43.48-67.62 43.47-25.91 113.68-25.91 9.03 0 16.74.21 7.71.22 15.88 1.31-9.13 19.04-13.8 38.84-4.67 19.8-4.67 41.32v71.88H-6.78Zm240 0V-305q0-33.7 17.78-61.61 17.78-27.91 50.91-48.48 33.13-20.56 78.65-31.13 45.51-10.56 99.28-10.56 54.81 0 100.04 10.56 45.23 10.57 78.64 31.13 33.13 20.57 50.7 48.48 17.56 27.91 17.56 61.61v71.78H233.22Zm562.04 0v-72.02q0-22.09-4.35-41.78-4.34-19.69-12.91-38.17 8.17-1.16 16-1.38 7.83-.21 16-.21 71 0 113.89 25.62T966.78-293v59.78H795.26Zm-482.82-71.3h335.12v-6q-4.52-34.18-50.5-54.85-45.97-20.67-117.06-20.67t-117.06 20.95q-45.98 20.96-50.5 55.57v5ZM149.69-415.09q-30.39 0-52.02-21.84-21.63-21.85-21.63-52.52 0-30.85 21.73-52.49 21.73-21.63 52.24-21.63 30.69 0 52.6 21.65 21.91 21.66 21.91 52.79 0 30.22-21.76 52.13-21.77 21.91-53.07 21.91Zm660 0q-30.39 0-52.02-21.84-21.63-21.85-21.63-52.52 0-30.85 21.73-52.49 21.73-21.63 52.24-21.63 30.69 0 52.6 21.65 21.91 21.66 21.91 52.79 0 30.22-21.76 52.13-21.77 21.91-53.07 21.91Zm-329.41-71.13q-52.94 0-90-37.06t-37.06-90q0-53.55 37.06-90.03 37.06-36.47 90-36.47 53.55 0 90.02 36.47 36.48 36.48 36.48 90.03 0 52.94-36.48 90-36.47 37.06-90.02 37.06Zm.35-71.3q23.11 0 39.26-16.28t16.15-39.89q0-23.61-16.37-39.48-16.37-15.87-39.32-15.87-23.65 0-39.74 15.98-16.09 15.98-16.09 39.6 0 23.2 15.94 39.57t40.17 16.37Zm-.63 253ZM480-613Z",
    calendar_month: "M185.09-65.87q-32.51 0-55.87-23.35-23.35-23.36-23.35-55.87v-609.82q0-32.74 23.35-56.26 23.36-23.53 55.87-23.53H245v-60h74.61v60h320.78v-60H715v60h59.91q32.74 0 56.26 23.53 23.53 23.52 23.53 56.26v609.82q0 32.51-23.53 55.87-23.52 23.35-56.26 23.35H185.09Zm0-79.22h589.82V-570H185.09v424.91Zm0-484.91h589.82v-124.91H185.09V-630Zm0 0v-124.91V-630Zm294.97 233.39q-18.42 0-30.93-12.57-12.52-12.57-12.52-30.76t12.46-30.82q12.45-12.63 30.87-12.63t30.93 12.57q12.52 12.57 12.52 30.76t-12.46 30.82q-12.45 12.63-30.87 12.63Zm-190.82-12.57q-12.63-12.57-12.63-30.76t12.57-30.82q12.57-12.63 30.76-12.63t30.82 12.57q12.63 12.57 12.63 30.76t-12.57 30.82q-12.57 12.63-30.76 12.63t-30.82-12.57Zm350.82 12.57q-17.63 0-30.54-12.57t-12.91-30.76q0-18.19 12.85-30.82 12.86-12.63 30.76-12.63 17.91 0 30.54 12.57 12.63 12.57 12.63 30.76t-12.46 30.82q-12.45 12.63-30.87 12.63Zm-160 160q-18.42 0-30.93-12.85-12.52-12.86-12.52-30.76 0-17.91 12.46-30.54 12.45-12.63 30.87-12.63t30.93 12.46q12.52 12.45 12.52 30.87 0 17.63-12.46 30.54-12.45 12.91-30.87 12.91Zm-190.82-12.85q-12.63-12.86-12.63-30.76 0-17.91 12.57-30.54 12.57-12.63 30.76-12.63t30.82 12.46q12.63 12.45 12.63 30.87 0 17.63-12.57 30.54t-30.76 12.91q-18.19 0-30.82-12.85Zm350.82 12.85q-17.63 0-30.54-12.85-12.91-12.86-12.91-30.76 0-17.91 12.85-30.54 12.86-12.63 30.76-12.63 17.91 0 30.54 12.46 12.63 12.45 12.63 30.87 0 17.63-12.46 30.54-12.45 12.91-30.87 12.91Z",
    warning: "M27.56-112.65 480-894.7l452.44 782.05H27.56Zm127.18-73.57h650.52L480-748.13 154.74-186.22Zm352.17-61.43q9.35-9.53 9.35-22.92 0-13.39-9.52-22.45-9.53-9.07-22.92-9.07-13.39 0-22.73 9.24-9.35 9.24-9.35 22.63 0 13.39 9.52 22.74 9.53 9.35 22.92 9.35 13.39 0 22.73-9.52ZM454-348h60v-219.48h-60V-348Zm26-119.17Z",
    badge: "M145.09-65.87q-32.51 0-55.87-23.35-23.35-23.36-23.35-55.87v-469.82q0-32.74 23.35-56.26 23.36-23.53 55.87-23.53h230.78v-129.82q0-29.65 19.91-49.92 19.91-20.26 50.55-20.26h68.19q29.65 0 49.92 20.26 20.26 20.27 20.26 49.92v129.82h230.21q32.74 0 56.26 23.53 23.53 23.52 23.53 56.26v469.82q0 32.51-23.53 55.87-23.52 23.35-56.26 23.35H145.09Zm0-79.22h669.82v-469.82H583.57v30q-2.27 29.13-23.37 44.56-21.11 15.44-45.68 15.44h-68.48q-25.13 0-46.52-15.72-21.39-15.72-23.09-44.28v-30H145.09v469.82ZM232-241.91h239v-14q0-18-9-32t-23-19q-32-11-50-14.5t-35-3.5q-19 0-40.5 4.5t-48.5 13.5q-15 5-24 19t-9 32v14Zm336-67h170v-50H568v50Zm-175.5-65.5q15.5-15.5 15.5-38.5t-15.5-38.5q-15.5-15.5-38.5-15.5t-38.5 15.5q-15.5 15.5-15.5 38.5t15.5 38.5q15.5 15.5 38.5 15.5t38.5-15.5Zm175.5-47.5h170v-50H568v50ZM451.13-600.17h58.3v-219.26h-58.3v219.26ZM480-380Z",
    inbox: "M185.09-105.87q-32.51 0-55.87-23.35-23.35-23.36-23.35-55.87v-589.82q0-32.74 23.35-56.26 23.36-23.53 55.87-23.53h589.82q32.74 0 56.26 23.53 23.53 23.52 23.53 56.26v589.82q0 32.51-23.53 55.87-23.52 23.35-56.26 23.35H185.09Zm0-79.22h589.82v-133.74H634q-26 40-67.5 61.5t-86.5 21.5q-45 0-86.5-21.5t-67.5-61.5H185.09v133.74ZM554-319.04q33-23.22 56.11-59.79h164.8v-396.08H185.09v396.08H350q23 36.57 56.25 59.79 33.24 23.21 74 23.21 40.75 0 73.75-23.21ZM185.09-185.09h589.82-589.82Z",
    science: "M172-105.87q-51.39 0-72.67-46.91-21.29-46.92 13.93-86.26l244.61-276.05v-255.3h-39q-16.71 0-28.16-11.5t-11.45-28.29q0-16.78 11.45-28.1 11.45-11.33 28.16-11.33h322.26q16.71 0 28.44 11.5t11.73 28.29q0 16.78-11.73 28.1-11.73 11.33-28.44 11.33H602.7v255.3l244.6 276.05q34.66 39.34 13.37 86.26-21.28 46.91-72.67 46.91H172Zm-.7-79.22h617.96L522.91-485.74v-284.65h-85.82v284.65L171.3-185.09ZM478-477.74Z",
    play_circle: "M379.61-304.35 656.22-480 379.61-656.22v351.87ZM480.08-65.87q-85.47 0-161.01-32.39-75.53-32.4-131.97-88.84-56.44-56.44-88.84-131.89-32.39-75.46-32.39-160.93 0-86.47 32.39-162.01 32.4-75.53 88.75-131.5t131.85-88.62q75.5-32.65 161.01-32.65 86.52 0 162.12 32.61 75.61 32.6 131.53 88.5 55.93 55.89 88.55 131.45Q894.7-566.58 894.7-480q0 85.55-32.65 161.07-32.65 75.53-88.62 131.9-55.97 56.37-131.42 88.77-75.46 32.39-161.93 32.39Zm-.08-79.22q139.74 0 237.33-97.73 97.58-97.73 97.58-237.18 0-139.74-97.58-237.33-97.59-97.58-237.61-97.58-139.02 0-236.83 97.58-97.8 97.59-97.8 237.61 0 139.02 97.73 236.83 97.73 97.8 237.18 97.8ZM480-480Z",
    home: "M225.09-185.09h135.3v-254.52h239.22v254.52h135.3v-382.65L480-758.78 225.09-567.55v382.46Zm-79.22 79.22v-501.48L480-858.09l334.7 250.74v501.48H526.61v-260.74h-93.22v260.74H145.87ZM480-472.43Z",
    qr_code_scanner: "M65.87-700.78V-894.7h193.35v79.79H145.09v114.13H65.87Zm0 634.91v-193.35h79.22v114.13h114.13v79.22H65.87Zm634.91 0v-79.22h114.13v-114.13h79.79v193.35H700.78Zm114.13-634.91v-114.13H700.78v-79.79H894.7v193.92h-79.79ZM708-251h63v63h-63v-63Zm0-126h63v63h-63v-63Zm-63 63h63v63h-63v-63Zm-63 63h63v63h-63v-63Zm-63-63h63v63h-63v-63Zm126-126h63v63h-63v-63Zm-63 63h63v63h-63v-63Zm-63-63h63v63h-63v-63Zm252-332v252H519v-252h252ZM440-440v252H188v-252h252Zm0-332v252H188v-252h252Zm-56.22 527.78v-139.56H244.22v139.56h139.56Zm0-332v-139.56H244.22v139.56h139.56Zm331 0v-139.56H575.22v139.56h139.56Z",
    event_busy: "m383.26-215.74-47.52-47.52L433.48-360l-97.74-96.74 47.52-48.09L480-406.52l96.74-98.31 48.09 48.09L526.52-360l98.31 96.74-48.09 47.52L480-313.48l-96.74 97.74ZM185.09-65.87q-32.51 0-55.87-23.35-23.35-23.36-23.35-55.87v-609.82q0-32.74 23.35-56.26 23.36-23.53 55.87-23.53H245v-60h74.61v60h320.78v-60H715v60h59.91q32.74 0 56.26 23.53 23.53 23.52 23.53 56.26v609.82q0 32.51-23.53 55.87-23.52 23.35-56.26 23.35H185.09Zm0-79.22h589.82V-570H185.09v424.91Zm0-484.91h589.82v-124.91H185.09V-630Zm0 0v-124.91V-630Z",
    school: "M479-114.35 183.35-275.61v-240L27.56-600 479-846.22 932.44-600v323.22h-73.01v-280.87l-84.21 42.04v240L479-114.35Zm0-322.13L778.17-600 479-760.52 181.83-600 479-436.48Zm0 239.44 222.65-123.05v-152.17L479-353.78 256.35-474.26v154.17L479-197.04Zm1-239.44Zm-1 79.65Zm0 0Z",
    add: "M440.39-440.39H185.87v-79.22h254.52V-774.7h79.22v255.09H774.7v79.22H519.61v254.52h-79.22v-254.52Z",
    close: "M249-193.43 193.43-249l231-231-231-231L249-766.57l231 231 231-231L766.57-711l-231 231 231 231L711-193.43l-231-231-231 231Z",
    gavel: "M139.65-94v-66.78h499.78V-94H139.65Zm233.31-212L137.39-541.56l83.57-85.57 237.56 235.57L372.96-306Zm272.08-272.65L409.48-816.22l85.56-83.56 236.14 235.56-86.14 85.57ZM838-143.04 288.43-692.61 344-748.74l549.57 550.13L838-143.04Z",
    note_add: "M450-229.48h60v-129h130v-60H510v-130h-60v130H320v60h130v129ZM225.09-65.87q-32.51 0-55.87-23.35-23.35-23.36-23.35-55.87v-669.82q0-32.74 23.35-56.26 23.36-23.53 55.87-23.53h362.13L814.7-667.22v522.13q0 32.51-23.53 55.87-23.52 23.35-56.26 23.35H225.09Zm320.82-563.04v-186H225.09v669.82h509.82v-483.82h-189Zm-320.82-186v186-186 669.82-669.82Z",
    chevron_left: "M561-226.43 306.43-481 561-735.57 617.57-679l-198 198 198 198L561-226.43Z",
    chevron_right: "m516.43-481-198-198L375-735.57 629.57-481 375-226.43 318.43-283l198-198Z",
    check: "M378-232.43 140.43-470l57.14-57.13L378-346.7l383.43-383.43L818.57-673 378-232.43Z",
    arrow_back: "m297.18-440.39 238.95 238.96L480-145.87 145.87-480 480-814.7l56.13 56.13-238.95 238.96H814.7v79.22H297.18Z",
    shield_person: "M379.91-486.39q-40.3-40.35-40.3-99.76 0-59.42 40.3-100.05 40.31-40.63 100.09-40.63t100.09 40.63q40.3 40.63 40.3 100.05 0 59.41-40.3 99.76-40.31 40.35-100.09 40.35t-100.09-40.35Zm153.01-46.81q20.69-20.37 20.69-52.95 0-32.59-20.69-53.24T480-660.04q-32.23 0-52.92 20.65-20.69 20.65-20.69 53.24 0 32.58 20.69 52.95 20.69 20.37 52.92 20.37 32.23 0 52.92-20.37ZM479.96-66.3Q333.71-103 239.79-234.52q-93.92-131.51-93.92-288.3v-247.79L480-895.7l334.7 125.11V-523q0 156.85-94.24 288.43Q626.22-103 479.96-66.3Zm.04-413.13Zm0-331.92-254.91 96.31v191.79q0 61.55 16.93 117.64 16.94 56.09 48.37 103.39 45.44-23.87 92.09-35.8 46.65-11.94 97.67-11.94 50.45 0 97.24 11.94 46.78 11.93 92 35.8 31.65-47.3 48.59-103.39 16.93-56.09 16.93-117.64v-191.79L480-811.35Zm-74.61 536.76q-36.17 9.16-72.48 27.46 30.87 33.3 67.61 58.67 36.74 25.37 79.48 40.94 42.74-15.57 79.48-40.94 36.74-25.37 67.61-58.67-36.31-18.3-72.47-27.46-36.15-9.15-74.6-9.15-38.45 0-74.63 9.15Z",
    person_check: "M714.44-479.87 582.35-613.52l55.56-55.57 76.53 75.96 156.99-157 56.14 56.57-213.13 213.69ZM239-534.19q-45.96-45.84-45.96-118.17 0-72.34 45.96-118.29 45.96-45.96 118.46-45.96t118.45 45.96q45.96 45.95 45.96 118.29 0 72.33-45.96 118.17t-118.46 45.84q-72.49 0-118.45-45.84ZM23.04-138.52v-109.26q0-39.13 19.87-70.62 19.88-31.5 56.05-47.82 76.13-33.56 136.3-47.35 60.17-13.78 122.48-13.78 62.26 0 121.96 13.78 59.69 13.79 135.26 47.35 36.58 16.6 56.75 47.64 20.16 31.03 20.16 70.77v109.29H23.04Zm79.79-79.22h509.82v-27.78q0-15.64-9-29.84t-24-21.03q-68.74-31.31-116.32-41.24-47.59-9.93-105.87-9.93-57.16 0-106.09 9.93-48.94 9.93-116.54 41.24-15.57 6.75-23.79 20.98-8.21 14.22-8.21 29.89v27.78Zm315.71-373.92q24.11-24.09 24.11-61.1 0-37.02-24.09-60.83-24.09-23.8-61.11-23.8-37.02 0-60.82 23.82-23.8 23.83-23.8 60.85t23.78 61.09q23.78 24.06 60.8 24.06 37.02 0 61.13-24.09Zm-60.8 309.01Zm0-369.83Z"
  };
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const put = (el, html) => { if (window.CM && CM.html) CM.html(el, html); else el.innerHTML = html; };
  const icon = (HX.icon = (n, c) => `<svg class="nu-i ${c || ""}" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="${ICONS[n] || ""}"/></svg>`);

  /* ---------- الألوان ---------- */
  HX.ACCENTS = [["lime", "#C8F23A", "ليموني"], ["blue", "#2F5BEA", "أزرق"], ["amber", "#D97706", "عنبر"], ["emerald", "#15803D", "أخضر"]];
  HX.accent = () => { const a = st.get("cm_hx_acc"); return HX.ACCENTS.some(x => x[0] === a) ? a : "lime"; };
  const dark = () => { const t = st.get("cm_theme"); return t === "dark" || (t !== "light" && !!window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches); };
  const paint = () => { R.dataset.acc = HX.accent(); R.classList.toggle("dk", dark()); };
  HX.look = o => {
    if (o.accent) st.set("cm_hx_acc", o.accent);
    if (o.dark != null) { if (window.HDS) HDS.setTheme(o.dark ? "dark" : "light"); else { st.set("cm_theme", o.dark ? "dark" : "light"); R.dataset.theme = o.dark ? "dark" : "light"; } }
    paint();
  };
  paint();
  if (window.matchMedia) try { matchMedia("(prefers-color-scheme: dark)").addEventListener("change", paint); } catch (e) {}

  /* ---------- قطع صغيرة ---------- */
  HX.badge = (kind, text) => `<span class="nu-bdg ${kind}">${esc(text)}</span>`;
  HX.empty = o => `<div class="nu-emp"><b>${esc(o.title)}</b>${o.sub ? `<p>${esc(o.sub)}</p>` : ""}${o.action ? `<button type="button" class="nu-b pri" ${o.action.attr}>${esc(o.action.t)}</button>` : ""}</div>`;

  // الشكل نفسه للتحميل والخطأ. a: خاصية زر المحاولة.
  HX.loading = t => `<div class="nu-emp" role="status"><span class="nu-spin" aria-hidden="true"></span><p>${esc(t || "جارٍ التحميل")}</p></div>`;
  HX.failed = o => `<div class="nu-emp" role="alert"><b>${esc(o.title)}</b>${o.sub ? `<p>${esc(o.sub)}</p>` : ""}<button type="button" class="nu-b pri" ${o.a}>حاول مرة أخرى</button></div>`;

  /* ---------- الإطار ----------
     نفس مدخلات HDS.shell. العنصر ctr هو العمل الأول (ابدأ / سجّل حضورك): في منتصف شريط الهاتف وأعلى الشريط الجانبي.
     x6: يظهر من التابلت فأكبر. x10: على الكمبيوتر فقط. */
  const MARK = `<span class="nu-mark" aria-hidden="true"><img src="hx/mark.webp" alt=""></span>`;
  HX.mark = () => MARK;
  HX.nav = o => {
    const H = window.HDS, it = i => `<a href="#" role="button" class="${i.ctr ? "act" : ""}${i.x6 ? " x6" : ""}${i.x10 ? " x10" : ""}${i.k === o.on ? " on" : ""}"${i.k === o.on ? ' aria-current="page"' : ""} ${i.a || ""}>${i.ctr ? `<b class="nu-act-i">${icon(i.ic)}</b>` : icon(i.ic)}<span>${esc(i.l)}</span>${i.n ? `<i class="n${i.bad ? " bad" : ""}">${esc(i.n)}</i>` : ""}</a>`;
    return `<nav class="nu-nav" aria-label="التنقل"><div class="nu-brand">${MARK}<div><b>${esc(o.brand || "حاضرو")}</b><small>${esc(o.me ? o.me.name : "")}</small></div></div><div class="nu-list">${o.items.map(it).join("")}</div><div class="nu-foot">${o.help ? `<button type="button" ${o.help.a}><img src="hx/hader.webp" alt=""><span><b><em>المساعد</em> <em class="w">${window.CM && CM.lang === "en" ? "Hader" : "حاضر"}</em></b><small class="hi">اسأل عن أي إجراء</small></span></button>` : ""}${o.me ? `<button type="button" data-open="acct" aria-haspopup="menu" aria-label="الحساب: ${esc(o.me.name)}"><u>${esc(H.ini(o.me.name))}</u><span><b class="w">${esc(o.me.short || o.me.name)}</b><b class="nw">حسابي</b><small>${esc(o.me.sub || "")}</small></span></button>` : ""}</div></nav>`;
  };
  HX.shell = o => { const H = window.HDS;
    return `<div class="app nu-app">${H.topbar(o.top || {})}<main class="main" id="hdMain">${o.body}</main>${HX.nav(o.nav)}${o.quick && o.quick.length ? HX.quick(o.quick) : ""}<div class="scrim" data-close></div>${o.acct ? H.acct(Object.assign({ more: HX.more(o.nav.items.filter(i => i.x6 || i.x10)) }, o.acct)) : ""}${o.extra || ""}</div>`; };
  // زر الإجراءات السريعة: للهاتف والتابلت، لأن الكمبيوتر يعرض كل شيء في الشريط الجانبي
  HX.quick = items => `<div class="nu-fab"><div class="nu-fab-l" hidden>${items.map(i => `<a href="#" role="button" ${i.attr}><span>${esc(i.t)}</span>${icon(i.icon)}</a>`).join("")}</div><button type="button" aria-expanded="false" aria-label="إجراءات سريعة">${icon("add")}</button></div>`;
  const fab = on => D.querySelectorAll(".nu-fab").forEach(f => { f.querySelector(".nu-fab-l").hidden = !on; const b = f.querySelector(":scope>button"); b.setAttribute("aria-expanded", String(on)); });
  D.addEventListener("click", e => {
    const t = e.target.closest && e.target.closest(".nu-fab>button");
    if (t) { fab(t.getAttribute("aria-expanded") !== "true"); return; }
    if (D.querySelector('.nu-fab>button[aria-expanded="true"]')) fab(false);
  }, true);
  D.addEventListener("keydown", e => { if (e.key === "Escape") { const b = D.querySelector('.nu-fab>button[aria-expanded="true"]'); if (b) { fab(false); b.focus(); } } });

  /* ---------- النافذة: لوح سفلي على الهاتف، وفي المنتصف على الأكبر ----------
     زر الرجوع وEsc يغلقانها. كل زر يعمل مرة واحدة حتى يرد الخادم، والخطأ يظهر داخلها ولا يضيع ما كُتب.
     run: العمل نفسه (إن رجع false تبقى مفتوحة). done: ما يحدث بعد إغلاقها، مثل فتح شاشة أخرى. */
  const stack = []; let own = 0, wait = null;
  window.addEventListener("popstate", e => {
    if (own) { own--; e.stopImmediatePropagation(); const w = wait; wait = null; if (w) w(); return; }
    const d = stack[stack.length - 1]; if (d && !(e.state && e.state.nuDlg === stack.length)) { e.stopImmediatePropagation(); d.drop(); }
  });
  HX.dialog = o => {
    const el = D.createElement("dialog"), id = "nud" + Date.now().toString(36); el.className = "nu-dlg"; el.setAttribute("aria-labelledby", id);
    const acts = o.actions || [], from = D.activeElement; let shut = null;
    put(el, `<div class="nu-dlg-in"><header><h2 id="${id}">${esc(o.title)}</h2><button type="button" class="nu-ib" data-x aria-label="إغلاق">${icon("close")}</button></header><div class="nu-dlg-b">${typeof o.body === "string" ? o.body : ""}</div><p class="nu-err" role="alert" hidden></p>${acts.length ? `<footer>${acts.map((a, i) => `<button type="button" class="nu-b${a.primary ? " pri" : ""}${a.danger ? " dng" : ""}" data-i="${i}">${esc(a.t)}</button>`).join("")}</footer>` : ""}</div>`);
    if (o.body && typeof o.body !== "string") el.querySelector(".nu-dlg-b").append(o.body);
    const err = el.querySelector(".nu-err");
    const drop = () => { const i = stack.indexOf(me); if (i < 0) return; stack.splice(i, 1); el.close(); el.remove(); if (from && from.isConnected) try { from.focus({ preventScroll: true }); } catch (e) {} if (o.onClose) o.onClose(); };
    const close = () => shut || (shut = new Promise(res => { const mine = history.state && history.state.nuDlg === stack.length; drop(); if (!mine) return res(); own++; wait = res; history.back(); }));
    const me = { el, close, drop };
    el.addEventListener("cancel", e => { e.preventDefault(); close(); });
    el.addEventListener("click", async e => {
      if (e.target === el) { if (![...el.querySelectorAll("input,textarea")].some(i => i.value && i.value !== i.defaultValue)) close(); return; }
      if (e.target.closest("[data-x]")) return void close();
      const b = e.target.closest("[data-i]"); if (!b || el.dataset.busy) return;
      const a = acts[+b.dataset.i]; el.dataset.busy = "1"; err.hidden = true; b.setAttribute("aria-busy", "true"); acts.length && el.querySelectorAll("footer button").forEach(x => x.disabled = true);
      let ok = true; try { ok = a.run ? await a.run(el) : true; } catch (x) { ok = false; put(err, esc(HX.errText(x))); err.hidden = false; }
      if (ok === false) { delete el.dataset.busy; b.removeAttribute("aria-busy"); el.querySelectorAll("footer button").forEach(x => x.disabled = false); return; }
      await close(); if (a.done) a.done();
    });
    D.body.append(el); el.showModal(); stack.push(me);
    try { history.pushState(Object.assign({}, history.state, { nuDlg: stack.length }), ""); } catch (e) {}
    const f = el.querySelector("[autofocus],.nu-dlg-b input,.nu-dlg-b textarea"); if (f && !matchMedia("(hover:none)").matches) f.focus({ preventScroll: true }); else el.querySelector("[data-x]").focus({ preventScroll: true });
    return me;
  };

  /* ---------- حاضر: يفتح فوق أي شاشة، وينفّذ ما يُطلب منه أو يقول ما يستطيعه ----------
     o: {name, tips:[{t, go}], go(key), can} . المفاتيح نفسها التي يستعملها الشريط. */
  const norm = t => String(t || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");
  // الأخصّ أولًا: «تكليف جديد» قبل «تكليف»، و«التظلمات» قبل «الدرجات»
  const ROUTES = [["live", /محاضر|حضور القاعه|lecture/], ["new", /(جديد|اضيف|اضافه|انشئ|اعمل).*(تكليف|واجب)|(تكليف|واجب).*جديد|new assignment/], ["requests", /تظلم|التماس|طلبات|appeal|petition|request/], ["warnings", /انذار|حرمان|warning/], ["msgs", /رسال|رسايل|message/], ["tt", /جدول|schedule|timetable/],
    ["abs", /غياب|absen/], ["qr", /سجل.*حضور|حضور|رمز|qr|attend/], ["grades", /درجات|درجه|نتيج|grade|mark/], ["tasks", /تصحيح|صحح|تكليف|واجب|رصد|assignment/], ["students", /طلب[هة]|طالب|student/], ["team", /فريق|معيد|team/], ["courses", /مواد|ماده|مقرر|course/], ["home", /اليوم|رئيسي|home|today/]];
  HX.route = (t, allow) => { const n = norm(t), r = ROUTES.find(([k, re]) => (!allow || allow.includes(k)) && re.test(n)); return r ? r[0] : null; };
  HX.hader = o => {
    const el = D.createElement("dialog"), from = D.activeElement; let shut = false; el.className = "nu-hader"; el.setAttribute("aria-label", "المساعد حاضر");
    const hi = CM.lang === "en" ? `Hello${o.name ? " " + o.name : ""}. What do you need?` : `أهلًا${o.name ? " " + o.name : ""}. ماذا تحتاج الآن؟`;
    put(el, `<img class="nu-hd-r" src="hx/hader-point.webp" alt=""><div class="nu-hd-in"><div class="nu-hd-h"><p class="nu-hd-t" role="status">${esc(hi)}</p><button type="button" class="nu-ib" data-x aria-label="إغلاق">${icon("close")}</button></div><div class="nu-hd-a">${o.tips.map((a, i) => `<button type="button" class="nu-b" data-i="${i}">${esc(a.t)}</button>`).join("")}</div><form class="nu-hd-q"><input type="text" aria-label="اكتب ما تحتاجه" placeholder="اكتب ما تحتاجه…" enterkeyhint="go" autocomplete="off"><button class="nu-b pri">اسأل</button></form></div>`);
    const drop = () => { const i = stack.indexOf(me); if (i < 0) return; stack.splice(i, 1); el.close(); el.remove(); if (from && from.isConnected) try { from.focus({ preventScroll: true }); } catch (e) {} };
    const close = () => shut || (shut = new Promise(res => { const mine = history.state && history.state.nuDlg === stack.length; drop(); if (!mine) return res(); own++; wait = res; history.back(); }));
    const me = { el, close, drop };
    const go = k => close().then(() => o.go(k));
    el.addEventListener("cancel", e => { e.preventDefault(); close(); });
    el.addEventListener("click", e => { if (e.target === el || e.target.closest("[data-x]")) return void close(); const b = e.target.closest("[data-i]"); if (b) go(o.tips[+b.dataset.i].go); });
    el.querySelector("form").addEventListener("submit", e => { e.preventDefault(); const i = el.querySelector("input"), k = HX.route(i.value, o.keys); if (!i.value.trim()) return i.focus(); if (k) return void go(k); el.querySelector(".nu-hd-t").textContent = o.can; i.select(); });
    D.body.append(el); el.showModal(); stack.push(me);
    try { history.pushState(Object.assign({}, history.state, { nuDlg: stack.length }), ""); } catch (e) {}
    const f = el.querySelector("input"); if (!matchMedia("(hover:none)").matches) f.focus({ preventScroll: true }); else el.querySelector("[data-x]").focus({ preventScroll: true });
    return me;
  };
  // أقسام لا يسعها شريط الهاتف: تظهر أعلى قائمة الحساب على الهاتف فقط
  HX.more = items => items.length ? `<div class="nu-more">${items.map(i => `<a href="#" role="button" ${i.a} data-close>${icon(i.ic)}<span>${esc(i.l)}</span>${i.n ? `<i class="n">${esc(i.n)}</i>` : ""}</a>`).join("")}</div>` : "";

  /* ---------- التقويم: الأسبوع من السبت، ونقطة تحت أيام المحاضرات ---------- */
  HX.calendar = o => {
    const el = D.createElement("div"), key = d => d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate();
    const min = key(o.min || new Date()), lec = new Set((o.lectures || []).map(key)); let val = o.value || new Date(), y = val.getFullYear(), m = val.getMonth();
    const loc = () => (window.CM && CM.LOC) || "ar-EG-u-nu-latn";
    const draw = () => {
      const lead = (new Date(y, m, 1).getDay() + 1) % 7, n = new Date(y, m + 1, 0).getDate(), wd = Array.from({ length: 7 }, (_, i) => new Date(2023, 0, 7 + i));
      const first = key(new Date(y, m, 1)) <= min;
      put(el, `<div class="nu-cal"><div class="nu-cal-h"><button type="button" class="nu-ib" data-m="-1" aria-label="الشهر السابق" ${first ? "disabled" : ""}>${icon("chevron_right", "dir")}</button><b aria-live="polite">${new Date(y, m, 1).toLocaleDateString(loc(), { month: "long", year: "numeric" })}</b><button type="button" class="nu-ib" data-m="1" aria-label="الشهر التالي">${icon("chevron_left", "dir")}</button></div>
        <div class="nu-cal-g">${wd.map(d => `<small>${d.toLocaleDateString(loc(), { weekday: "narrow" })}</small>`).join("")}${"<i></i>".repeat(lead)}${Array.from({ length: n }, (_, i) => { const d = new Date(y, m, i + 1), k = key(d); return `<button type="button" data-day="${i + 1}" class="${lec.has(k) ? "lec" : ""}" aria-pressed="${k === key(val)}" aria-label="${d.toLocaleDateString(loc(), { weekday: "long", day: "numeric", month: "long" })}${lec.has(k) ? "، يوم محاضرة" : ""}" ${k < min ? "disabled" : ""}>${i + 1}</button>`; }).join("")}</div>${lec.size ? `<p class="nu-cal-n">النقطة تعني يوم محاضرة</p>` : ""}</div>`);
    };
    el.addEventListener("click", e => {
      const s = e.target.closest("[data-m]"); if (s) { const d = new Date(y, m + +s.dataset.m, 1); y = d.getFullYear(); m = d.getMonth(); draw(); const b = el.querySelector(`[data-m="${s.dataset.m}"]`); if (b && !b.disabled) b.focus(); return; }
      const b = e.target.closest("[data-day]"); if (b) { val = new Date(y, m, +b.dataset.day); draw(); el.querySelector(`[data-day="${b.dataset.day}"]`).focus(); o.onPick(new Date(val)); }
    });
    draw(); return el;
  };

  /* ---------- السحب للتأكيد: لا يعمل إلا بعد بلوغ النهاية، وEnter يؤكد لمن لا يسحب ---------- */
  HX.swipe = (el, label, onDone) => {
    put(el, `<div class="nu-sw"><span>${esc(label)}</span><button type="button" aria-label="${esc(label)}">${icon("arrow_back", "dir")}</button></div>`);
    const tr = el.querySelector(".nu-sw"), b = tr.querySelector("button"); let x0 = null, dx = 0, done = false;
    const sign = () => getComputedStyle(tr).direction === "rtl" ? -1 : 1, max = () => tr.clientWidth - b.offsetWidth - 8;
    const fire = () => { if (done) return; done = true; tr.classList.add("ok"); b.style.transform = `translateX(${sign() * max()}px)`; onDone(); };
    b.addEventListener("pointerdown", e => { if (done) return; x0 = e.clientX; dx = 0; b.setPointerCapture(e.pointerId); b.style.transition = "none"; });
    b.addEventListener("pointermove", e => { if (x0 == null) return; dx = Math.max(0, Math.min(max(), (e.clientX - x0) * sign())); b.style.transform = `translateX(${dx * sign()}px)`; });
    const end = () => { if (x0 == null) return; x0 = null; b.style.transition = ""; if (dx > max() * .85) fire(); else b.style.transform = ""; };
    b.addEventListener("pointerup", end); b.addEventListener("pointercancel", () => { dx = 0; end(); });
    b.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); fire(); } });
    return { reset() { done = false; tr.classList.remove("ok"); b.style.transform = ""; } };
  };
})();
