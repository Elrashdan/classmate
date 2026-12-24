-- يعيد التكليفات المدموجة إلى موعد واحد مشترك كما كانت قبل merge-terms. الدوال الجديدة تعمل كالقديمة تمامًا حين يكون terms فارغًا،
-- ومواعيد المجموعتين تبقى محفوظة في task_merges.snapshot، فيمكن إعادتها بتشغيل merge-terms مرة أخرى.
update public.tasks set terms = null where terms is not null;
