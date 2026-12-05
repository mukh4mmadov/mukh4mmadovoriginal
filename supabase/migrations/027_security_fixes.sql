BEGIN;

DROP VIEW IF EXISTS public.admin_user_statistics;

ALTER VIEW IF EXISTS public.admin_user_ai_summary SET (security_invoker = true);

DO $$
BEGIN
  IF to_regclass('public.admin_user_ai_summary') IS NOT NULL THEN
    REVOKE ALL ON public.admin_user_ai_summary FROM PUBLIC, anon;
    GRANT SELECT ON public.admin_user_ai_summary TO authenticated;
  END IF;

  IF to_regprocedure('public.create_notification(uuid,text,text,text,text)') IS NOT NULL THEN
    REVOKE ALL ON FUNCTION public.create_notification(uuid, text, text, text, text) FROM PUBLIC, anon, authenticated;
    GRANT EXECUTE ON FUNCTION public.create_notification(uuid, text, text, text, text) TO service_role;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.mark_notification_read(p_notification_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.notifications
     SET is_read = true
   WHERE id = p_notification_id
     AND user_id = auth.uid();
  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.mark_notification_read(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_notification_read(uuid, uuid) TO authenticated, service_role;

COMMIT;

NOTIFY pgrst, 'reload schema';
