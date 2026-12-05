BEGIN;

CREATE TABLE IF NOT EXISTS public.ai_usage (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('coach', 'writing', 'speaking')),
  usage_date date NOT NULL,
  used integer NOT NULL DEFAULT 0 CHECK (used >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, kind, usage_date)
);

ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Learners read own AI usage" ON public.ai_usage;
CREATE POLICY "Learners read own AI usage" ON public.ai_usage
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin_user(auth.uid()));

REVOKE ALL ON public.ai_usage FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.ai_usage TO authenticated;
GRANT ALL ON public.ai_usage TO service_role;

CREATE OR REPLACE FUNCTION public.consume_ai_quota(p_kind text, p_limit integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_day date := (now() AT TIME ZONE 'Asia/Tashkent')::date;
  v_used integer;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Sign in to use AI features' USING ERRCODE = '28000';
  END IF;
  IF COALESCE((auth.jwt() ->> 'is_anonymous')::boolean, false)
     OR EXISTS (SELECT 1 FROM public.profiles WHERE id = v_user AND is_guest IS TRUE) THEN
    RAISE EXCEPTION 'Guest accounts cannot use AI features' USING ERRCODE = '28000';
  END IF;
  IF p_kind IS NULL OR p_kind NOT IN ('coach', 'writing', 'speaking') THEN
    RAISE EXCEPTION 'Unknown AI usage kind' USING ERRCODE = '22023';
  END IF;
  IF p_limit IS NULL OR p_limit < 1 OR p_limit > 500 THEN
    RAISE EXCEPTION 'Invalid AI usage limit' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.ai_usage AS usage (user_id, kind, usage_date, used)
  VALUES (v_user, p_kind, v_day, 1)
  ON CONFLICT (user_id, kind, usage_date)
  DO UPDATE SET used = usage.used + 1, updated_at = now()
  WHERE usage.used < p_limit
  RETURNING usage.used INTO v_used;

  IF v_used IS NULL THEN
    RETURN -1;
  END IF;
  RETURN p_limit - v_used;
END;
$$;

CREATE OR REPLACE FUNCTION public.release_ai_quota(p_kind text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN;
  END IF;
  UPDATE public.ai_usage
     SET used = used - 1, updated_at = now()
   WHERE user_id = auth.uid()
     AND kind = p_kind
     AND usage_date = (now() AT TIME ZONE 'Asia/Tashkent')::date
     AND used > 0;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_ai_quota(text, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.release_ai_quota(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consume_ai_quota(text, integer) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.release_ai_quota(text) TO authenticated, service_role;

COMMIT;

NOTIFY pgrst, 'reload schema';
