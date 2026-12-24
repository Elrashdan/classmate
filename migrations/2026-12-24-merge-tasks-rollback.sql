-- تراجع عن 2026-12-24-merge-tasks.sql: يزيل الدالة ويُبقي task_merges، ففيه النسخ الاحتياطية لما دُمج.
begin;
drop function if exists public.merge_tasks(uuid, uuid, text, jsonb);
commit;
