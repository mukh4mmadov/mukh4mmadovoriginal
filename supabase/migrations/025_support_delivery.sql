BEGIN;

CREATE TABLE IF NOT EXISTS public.support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  contact_name text NOT NULL DEFAULT '',
  contact_email text NOT NULL DEFAULT '',
  category text NOT NULL CHECK (category IN ('bug','feature','incorrect_answer','general','support')),
  severity text NOT NULL DEFAULT 'medium' CHECK (severity IN ('low','medium','high','critical')),
  subject text NOT NULL CHECK (char_length(btrim(subject)) BETWEEN 1 AND 200),
  reproduction_steps text,
  expected_behavior text,
  actual_behavior text,
  page_url text,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','in_progress','waiting_on_learner','resolved')),
  assignee_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  idempotency_key uuid,
  legacy_feedback_id uuid UNIQUE,
  legacy_support_user_id uuid UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  CHECK (char_length(contact_name) <= 200),
  CHECK (char_length(contact_email) <= 320),
  CHECK (reproduction_steps IS NULL OR char_length(reproduction_steps) <= 10000),
  CHECK (expected_behavior IS NULL OR char_length(expected_behavior) <= 5000),
  CHECK (actual_behavior IS NULL OR char_length(actual_behavior) <= 5000),
  CHECK (page_url IS NULL OR char_length(page_url) <= 2048),
  UNIQUE (owner_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS public.support_ticket_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  sender_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  sender_type text NOT NULL CHECK (sender_type IN ('learner','admin','guest','system')),
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 10000),
  idempotency_key uuid,
  legacy_source text,
  legacy_source_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (ticket_id, sender_id, idempotency_key),
  UNIQUE (legacy_source, legacy_source_id)
);

CREATE INDEX IF NOT EXISTS support_tickets_owner_created_idx
  ON public.support_tickets(owner_id, created_at DESC);
CREATE INDEX IF NOT EXISTS support_tickets_status_category_idx
  ON public.support_tickets(status, category, created_at DESC);
CREATE INDEX IF NOT EXISTS support_ticket_messages_ticket_created_idx
  ON public.support_ticket_messages(ticket_id, created_at);

ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_ticket_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.support_tickets, public.support_ticket_messages FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE
  ON public.support_tickets, public.support_ticket_messages TO authenticated;

CREATE OR REPLACE FUNCTION public.support_ticket_has_messages(p_ticket_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.support_tickets AS t
    JOIN public.support_ticket_messages AS m ON m.ticket_id = t.id
    WHERE t.id = p_ticket_id AND t.owner_id = auth.uid()
  );
$$;
REVOKE ALL ON FUNCTION public.support_ticket_has_messages(uuid)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.support_ticket_has_messages(uuid) TO authenticated;

DROP POLICY IF EXISTS "Admins can insert admin_users" ON public.admin_users;
DROP POLICY IF EXISTS "Admins can view admin_users" ON public.admin_users;
CREATE POLICY "Admins can insert admin_users" ON public.admin_users
  FOR INSERT TO authenticated WITH CHECK (public.is_admin_user(auth.uid()));
CREATE POLICY "Admins can view admin_users" ON public.admin_users
  FOR SELECT TO authenticated USING (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS "Admins can view all chat history" ON public.ai_chat_history;
CREATE POLICY "Admins can view all chat history" ON public.ai_chat_history
  FOR SELECT TO authenticated USING (public.is_admin_user(auth.uid()));
DROP POLICY IF EXISTS "Admins can view all notifications" ON public.notifications;
CREATE POLICY "Admins can view all notifications" ON public.notifications
  FOR SELECT TO authenticated USING (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS "Admins can view all support messages" ON public.support_messages;
DROP POLICY IF EXISTS "Admins can read support messages" ON public.support_messages;
DROP POLICY IF EXISTS "Admins can reply to support messages" ON public.support_messages;
DROP POLICY IF EXISTS "Admins can update support messages" ON public.support_messages;
DROP POLICY IF EXISTS "Admins can delete support messages" ON public.support_messages;
DROP POLICY IF EXISTS "Users can insert own support messages" ON public.support_messages;
DROP POLICY IF EXISTS "Users can view own support messages" ON public.support_messages;
DROP POLICY IF EXISTS "Users can read own support messages" ON public.support_messages;
DROP POLICY IF EXISTS "Users can send own support messages" ON public.support_messages;
CREATE POLICY "Users can read own support messages" ON public.support_messages
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY "Admins can read support messages" ON public.support_messages
  FOR SELECT TO authenticated USING (public.is_admin_user(auth.uid()));
CREATE POLICY "Users can send own support messages" ON public.support_messages
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND is_from_admin = false AND admin_id IS NULL);
CREATE POLICY "Admins can reply to support messages" ON public.support_messages
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin_user(auth.uid()) AND is_from_admin = true AND admin_id = auth.uid());
CREATE POLICY "Admins can update support messages" ON public.support_messages
  FOR UPDATE TO authenticated USING (public.is_admin_user(auth.uid()))
  WITH CHECK (public.is_admin_user(auth.uid()));
CREATE POLICY "Admins can delete support messages" ON public.support_messages
  FOR DELETE TO authenticated USING (public.is_admin_user(auth.uid()));

DROP POLICY IF EXISTS "Ticket owners and admins read tickets" ON public.support_tickets;
DROP POLICY IF EXISTS "Learners create own tickets" ON public.support_tickets;
DROP POLICY IF EXISTS "Admins manage tickets" ON public.support_tickets;
DROP POLICY IF EXISTS "Ticket participants read messages" ON public.support_ticket_messages;
DROP POLICY IF EXISTS "Learners add own ticket messages" ON public.support_ticket_messages;
DROP POLICY IF EXISTS "Admins add ticket messages" ON public.support_ticket_messages;
DROP POLICY IF EXISTS "Admins manage ticket messages" ON public.support_ticket_messages;
DROP POLICY IF EXISTS "Admins delete ticket messages" ON public.support_ticket_messages;
CREATE POLICY "Ticket owners and admins read tickets" ON public.support_tickets
  FOR SELECT TO authenticated
  USING (owner_id = auth.uid() OR public.is_admin_user(auth.uid()));
CREATE POLICY "Learners create own tickets" ON public.support_tickets
  FOR INSERT TO authenticated
  WITH CHECK (
    owner_id = auth.uid() AND status = 'new' AND assignee_id IS NULL
    AND resolved_at IS NULL AND legacy_feedback_id IS NULL
    AND legacy_support_user_id IS NULL AND idempotency_key IS NOT NULL
  );
CREATE POLICY "Admins manage tickets" ON public.support_tickets
  FOR ALL TO authenticated
  USING (public.is_admin_user(auth.uid()))
  WITH CHECK (public.is_admin_user(auth.uid()));
CREATE POLICY "Ticket participants read messages" ON public.support_ticket_messages
  FOR SELECT TO authenticated
  USING (
    public.is_admin_user(auth.uid()) OR EXISTS (
      SELECT 1 FROM public.support_tickets t
      WHERE t.id = ticket_id AND t.owner_id = auth.uid()
    )
  );
CREATE POLICY "Learners add own ticket messages" ON public.support_ticket_messages
  FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = auth.uid() AND sender_type = 'learner'
    AND idempotency_key IS NOT NULL AND legacy_source IS NULL
    AND legacy_source_id IS NULL
    AND NOT public.support_ticket_has_messages(ticket_id)
    AND EXISTS (
      SELECT 1 FROM public.support_tickets t
      WHERE t.id = ticket_id AND t.owner_id = auth.uid()
    )
  );
CREATE POLICY "Admins add ticket messages" ON public.support_ticket_messages
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_admin_user(auth.uid()) AND sender_id = auth.uid()
    AND sender_type = 'admin' AND legacy_source IS NULL
    AND legacy_source_id IS NULL
  );
CREATE POLICY "Admins manage ticket messages" ON public.support_ticket_messages
  FOR UPDATE TO authenticated USING (public.is_admin_user(auth.uid()))
  WITH CHECK (public.is_admin_user(auth.uid()));
CREATE POLICY "Admins delete ticket messages" ON public.support_ticket_messages
  FOR DELETE TO authenticated USING (public.is_admin_user(auth.uid()));

INSERT INTO public.support_tickets (
  owner_id, contact_name, contact_email, category, severity, subject, page_url,
  status, legacy_feedback_id, created_at, updated_at, resolved_at
)
SELECT p.id, coalesce(f.name, ''), coalesce(f.email, ''),
  CASE WHEN f.message_type IN ('bug','feature','incorrect_answer','general')
       THEN f.message_type ELSE 'general' END,
  'medium', left(coalesce(nullif(btrim(f.subject), ''), 'Feedback'), 200),
  f.page_url,
  CASE WHEN f.status = 'replied' THEN 'resolved'
       WHEN f.status = 'read' THEN 'in_progress' ELSE 'new' END,
  f.id, coalesce(f.created_at, now()), coalesce(f.created_at, now()),
  CASE WHEN f.status = 'replied' THEN coalesce(f.created_at, now()) END
FROM public.feedback_messages f
LEFT JOIN public.profiles p ON p.id = f.user_id
ON CONFLICT (legacy_feedback_id) DO NOTHING;

INSERT INTO public.support_ticket_messages (
  ticket_id, sender_id, sender_type, body, legacy_source, legacy_source_id, created_at
)
SELECT t.id, p.id, CASE WHEN p.id IS NULL THEN 'guest' ELSE 'learner' END,
  left(coalesce(nullif(btrim(f.message), ''), f.subject, 'Feedback'), 10000),
  'feedback', f.id, coalesce(f.created_at, now())
FROM public.feedback_messages f
JOIN public.support_tickets t ON t.legacy_feedback_id = f.id
LEFT JOIN public.profiles p ON p.id = f.user_id
ON CONFLICT (legacy_source, legacy_source_id) DO NOTHING;

INSERT INTO public.support_tickets (
  owner_id, contact_name, contact_email, category, severity, subject, status,
  legacy_support_user_id, created_at, updated_at
)
SELECT p.id, coalesce(p.full_name, ''), coalesce(p.email, ''), 'support',
  'medium', 'Support conversation', 'new', sm.user_id,
  min(sm.created_at), max(coalesce(sm.updated_at, sm.created_at))
FROM public.support_messages sm
LEFT JOIN public.profiles p ON p.id = sm.user_id
GROUP BY p.id, p.full_name, p.email, sm.user_id
ON CONFLICT (legacy_support_user_id) DO NOTHING;

INSERT INTO public.support_ticket_messages (
  ticket_id, sender_id, sender_type, body, legacy_source, legacy_source_id, created_at
)
SELECT t.id, p.id,
  CASE WHEN sm.is_from_admin THEN 'admin'
       WHEN p.id IS NULL THEN 'guest' ELSE 'learner' END,
  left(sm.message, 10000), 'support_message', sm.id, sm.created_at
FROM public.support_messages sm
JOIN public.support_tickets t ON t.legacy_support_user_id = sm.user_id
LEFT JOIN public.profiles p
  ON p.id = CASE WHEN sm.is_from_admin THEN sm.admin_id ELSE sm.user_id END
ON CONFLICT (legacy_source, legacy_source_id) DO NOTHING;

DROP POLICY IF EXISTS "Anyone can insert feedback" ON public.feedback_messages;
DROP POLICY IF EXISTS "Authenticated users can insert own feedback" ON public.feedback_messages;
REVOKE ALL ON public.feedback_messages FROM anon;
REVOKE ALL ON public.feedback_messages FROM authenticated;
GRANT SELECT ON public.feedback_messages TO authenticated;

REVOKE ALL ON public.support_messages FROM anon;
REVOKE ALL ON public.support_messages FROM authenticated;
GRANT SELECT ON public.support_messages TO authenticated;

NOTIFY pgrst, 'reload schema';
COMMIT;

CREATE OR REPLACE FUNCTION public.set_support_ticket_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status = 'resolved' THEN
      NEW.resolved_at := coalesce(NEW.resolved_at, pg_catalog.now());
    ELSIF OLD.status = 'resolved' THEN
      NEW.resolved_at := NULL;
    END IF;
  END IF;
  NEW.updated_at := GREATEST(
    pg_catalog.clock_timestamp(), OLD.updated_at + interval '1 microsecond'
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS support_tickets_set_updated_at ON public.support_tickets;
CREATE TRIGGER support_tickets_set_updated_at
  BEFORE UPDATE ON public.support_tickets
  FOR EACH ROW
  EXECUTE FUNCTION public.set_support_ticket_updated_at();

CREATE OR REPLACE FUNCTION public.reply_to_support_ticket(
  p_ticket_id uuid,
  p_body text,
  p_idempotency_key uuid
)
RETURNS public.support_ticket_messages
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  caller_id uuid := auth.uid();
  ticket_row public.support_tickets%ROWTYPE;
  message_row public.support_ticket_messages%ROWTYPE;
  normalized_body text := btrim(p_body);
BEGIN
  IF caller_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  IF p_ticket_id IS NULL OR p_idempotency_key IS NULL THEN
    RAISE EXCEPTION 'Ticket and idempotency key are required' USING ERRCODE = '22023';
  END IF;
  IF normalized_body IS NULL OR pg_catalog.char_length(normalized_body) NOT BETWEEN 1 AND 10000 THEN
    RAISE EXCEPTION 'Reply must contain 1 to 10000 characters' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO ticket_row
  FROM public.support_tickets
  WHERE id = p_ticket_id AND owner_id = caller_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ticket not found' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.support_ticket_messages
    (ticket_id, sender_id, sender_type, body, idempotency_key)
  VALUES
    (ticket_row.id, caller_id, 'learner', normalized_body, p_idempotency_key)
  ON CONFLICT (ticket_id, sender_id, idempotency_key) DO NOTHING
  RETURNING * INTO message_row;

  IF NOT FOUND THEN
    SELECT * INTO message_row
    FROM public.support_ticket_messages
    WHERE ticket_id = ticket_row.id
      AND sender_id = caller_id
      AND idempotency_key = p_idempotency_key;

    IF message_row.body IS DISTINCT FROM normalized_body THEN
      RAISE EXCEPTION 'Idempotency key was already used for a different reply'
        USING ERRCODE = '23505';
    END IF;
  END IF;

  UPDATE public.support_tickets
  SET status = CASE
        WHEN status IN ('waiting_on_learner', 'resolved') THEN 'in_progress'
        ELSE status
      END
  WHERE id = ticket_row.id;

  RETURN message_row;
END;
$$;

REVOKE ALL ON FUNCTION public.reply_to_support_ticket(uuid, text, uuid)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reply_to_support_ticket(uuid, text, uuid)
  TO authenticated;

REVOKE ALL ON FUNCTION public.set_support_ticket_updated_at() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.touch_support_ticket_after_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.support_tickets
  SET updated_at = GREATEST(
    pg_catalog.clock_timestamp(), updated_at + interval '1 microsecond'
  )
  WHERE id = NEW.ticket_id;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.touch_support_ticket_after_message()
  FROM PUBLIC, anon, authenticated, service_role;
DROP TRIGGER IF EXISTS support_ticket_messages_touch_ticket
  ON public.support_ticket_messages;
CREATE TRIGGER support_ticket_messages_touch_ticket
  AFTER INSERT ON public.support_ticket_messages
  FOR EACH ROW EXECUTE FUNCTION public.touch_support_ticket_after_message();

BEGIN;

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (
    auth.uid() = id
    AND coalesce(is_admin, false) = false
  );

CREATE OR REPLACE FUNCTION public.guard_profile_is_admin()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF coalesce(auth.role(), '') <> 'service_role' THEN
    IF TG_OP = 'INSERT' THEN
      IF coalesce(NEW.is_admin, false) THEN
        RAISE EXCEPTION 'Only service_role may create an admin profile'
          USING ERRCODE = '42501';
      END IF;
    ELSIF NEW.is_admin IS DISTINCT FROM OLD.is_admin THEN
      RAISE EXCEPTION 'Only service_role may change profiles.is_admin'
        USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_profile_is_admin() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS guard_profile_is_admin ON public.profiles;
CREATE TRIGGER guard_profile_is_admin
  BEFORE INSERT OR UPDATE OF is_admin ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_is_admin();

COMMIT;

BEGIN;

DO $publication$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_publication
    WHERE pubname = 'supabase_realtime'
  ) THEN
    RAISE EXCEPTION 'Publication supabase_realtime does not exist';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'support_tickets'
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.support_tickets';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'support_ticket_messages'
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.support_ticket_messages';
  END IF;
END;
$publication$;

COMMIT;

