// Hadro — دالة الحافة «push»: تُوقَظ من قاعدة البيانات (pg_net) بعد كل تنبيه جديد، فترسل الإشعارات المعلّقة إلى هواتف الطلبة.
// لا تقرأ شيئًا من الطلب نفسه؛ كل البيانات من قاعدة البيانات بمفتاح الدالة. © 2026 أحمد محمد راشد حامد.
import { send } from "./webpush.js";
import { englishTranslator } from "./i18n.js";

const URL_ = Deno.env.get("SUPABASE_URL")!, KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const rpc = async (fn: string, args: unknown) => { const r = await fetch(`${URL_}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" }, body: JSON.stringify(args) }); const t = await r.text(); if (!r.ok) throw new Error(t); return t ? JSON.parse(t) : null; };

Deno.serve(async () => {
  let sent = 0, dead = 0;
  try {
    // مفتاح VAPID الخاص محفوظ في قاعدة البيانات (app_secrets) ولا يقرؤه إلا مفتاح الدالة
    const v = await rpc("push_vapid", {});
    const VAPID = { publicKey: v.publicKey, privateJwk: v.privateJwk, subject: "https://elrashdan.github.io/classmate/" };
    // الجهاز اللي صاحبه اختار الإنجليزي بياخد الإشعار مترجم؛ لو القاموس ماوصلش يوصله بالعربي زي الأول
    let en: ((s: string) => string) | null | undefined;
    const english = async () => { if (en === undefined) { try { en = await englishTranslator(); } catch (_) { en = null; } } return en; };
    for (let round = 0; round < 5; round++) {
      const items = await rpc("push_take", { p_limit: 300 });
      if (!items || !items.length) break;
      if (items.some((x: { lang?: string }) => x.lang === "en")) await english();
      const ok: string[] = [], gone: string[] = [];
      let i = 0;
      await Promise.all(Array.from({ length: 12 }, async () => {
        while (i < items.length) {
          const it = items[i++];
          try {
            let title = it.title, body = it.body;
            if (it.lang === "en" && en) { try { title = en(title); body = en(body); } catch (_) { title = it.title; body = it.body; } }
            const st = await send(it, JSON.stringify({ title, body, url: it.url, tag: it.kind + "-" + it.id }), VAPID);
            if (st >= 200 && st < 300) { ok.push(it.endpoint); sent++; } else if (st === 404 || st === 410) { gone.push(it.endpoint); dead++; }
          } catch (_) { /* نتجاهل الخطأ المؤقت */ }
        }
      }));
      await rpc("push_result", { p_ok: [...new Set(ok)], p_dead: [...new Set(gone)] });
    }
    return new Response(JSON.stringify({ sent, dead }), { headers: { "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: String((e as Error).message || e).slice(0, 300) }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});
