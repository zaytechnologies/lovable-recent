
DROP POLICY IF EXISTS "System inserts notifications" ON public.notifications;
REVOKE EXECUTE ON FUNCTION public.notify_task_changes() FROM PUBLIC, anon, authenticated;
