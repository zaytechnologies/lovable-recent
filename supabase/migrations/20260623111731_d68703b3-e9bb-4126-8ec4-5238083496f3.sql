
-- Optional link from team members to an auth user for notification routing
ALTER TABLE public.team_members ADD COLUMN IF NOT EXISTS user_id uuid;

CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  type text NOT NULL,
  title text NOT NULL,
  body text,
  link text,
  task_id uuid,
  project_id uuid,
  read boolean NOT NULL DEFAULT false,
  email_sent boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own notifications" ON public.notifications
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users update own notifications" ON public.notifications
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own notifications" ON public.notifications
  FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "System inserts notifications" ON public.notifications
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE INDEX notifications_user_created_idx ON public.notifications (user_id, created_at DESC);

CREATE TRIGGER update_notifications_updated_at
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger function on tasks
CREATE OR REPLACE FUNCTION public.notify_task_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_project_id uuid;
  v_project_name text;
  v_owner_id uuid;
  v_assignee_user uuid;
  v_assignee_name text;
  v_link text;
  v_assignment_changed boolean := false;
  v_due_changed boolean := false;
BEGIN
  SELECT p.id, p.user_id, p.name
    INTO v_project_id, v_owner_id, v_project_name
  FROM public.roadmap_phases rp
  JOIN public.projects p ON p.id = rp.project_id
  WHERE rp.id = NEW.phase_id;

  v_link := '/projects';

  IF TG_OP = 'INSERT' THEN
    v_assignment_changed := NEW.assignee_id IS NOT NULL;
    v_due_changed := NEW.due_date IS NOT NULL;
  ELSE
    v_assignment_changed := COALESCE(NEW.assignee_id::text,'') <> COALESCE(OLD.assignee_id::text,'');
    v_due_changed := COALESCE(NEW.due_date::text,'') <> COALESCE(OLD.due_date::text,'');
  END IF;

  IF v_assignment_changed AND NEW.assignee_id IS NOT NULL THEN
    SELECT tm.user_id, tm.name INTO v_assignee_user, v_assignee_name
      FROM public.team_members tm WHERE tm.id = NEW.assignee_id;

    -- Notify the assignee if they map to an auth user
    IF v_assignee_user IS NOT NULL THEN
      INSERT INTO public.notifications (user_id, type, title, body, link, task_id, project_id)
      VALUES (v_assignee_user, 'task_assigned',
        'You were assigned a task',
        format('“%s” on %s', NEW.title, COALESCE(v_project_name,'a project')),
        v_link, NEW.id, v_project_id);
    END IF;

    -- Notify the project owner
    IF v_owner_id IS NOT NULL AND v_owner_id <> COALESCE(v_assignee_user, '00000000-0000-0000-0000-000000000000'::uuid) THEN
      INSERT INTO public.notifications (user_id, type, title, body, link, task_id, project_id)
      VALUES (v_owner_id, 'task_assigned',
        'Task assigned',
        format('“%s” → %s', NEW.title, COALESCE(v_assignee_name,'team member')),
        v_link, NEW.id, v_project_id);
    END IF;
  END IF;

  IF v_due_changed THEN
    IF v_assignee_user IS NOT NULL THEN
      INSERT INTO public.notifications (user_id, type, title, body, link, task_id, project_id)
      VALUES (v_assignee_user, 'task_due_changed',
        'Task due date updated',
        format('“%s” is now due %s', NEW.title, COALESCE(NEW.due_date::text,'—')),
        v_link, NEW.id, v_project_id);
    END IF;
    IF v_owner_id IS NOT NULL AND v_owner_id <> COALESCE(v_assignee_user, '00000000-0000-0000-0000-000000000000'::uuid) THEN
      INSERT INTO public.notifications (user_id, type, title, body, link, task_id, project_id)
      VALUES (v_owner_id, 'task_due_changed',
        'Task due date updated',
        format('“%s” is now due %s', NEW.title, COALESCE(NEW.due_date::text,'—')),
        v_link, NEW.id, v_project_id);
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER tasks_notify_changes
  AFTER INSERT OR UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.notify_task_changes();
