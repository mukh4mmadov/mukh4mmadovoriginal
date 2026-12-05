CREATE TABLE IF NOT EXISTS public.xp_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('reading_passage', 'drill_round', 'reading_mock', 'listening_test', 'writing_task', 'full_mock')),
  ref text NOT NULL CHECK (char_length(ref) BETWEEN 1 AND 120),
  started_at timestamptz NOT NULL DEFAULT now(),
  awarded_at timestamptz
);
CREATE INDEX IF NOT EXISTS xp_sessions_user_started_idx ON public.xp_sessions (user_id, started_at DESC);
ALTER TABLE public.xp_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.xp_sessions FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS public.xp_events (
  id bigserial PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('reading_passage', 'drill_round', 'reading_mock', 'listening_test', 'writing_task', 'full_mock', 'word_saved', 'missions_day')),
  ref text CHECK (ref IS NULL OR char_length(ref) <= 120),
  points integer NOT NULL CHECK (points BETWEEN 1 AND 200),
  study_day date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS xp_events_user_created_idx ON public.xp_events (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS xp_events_day_idx ON public.xp_events (study_day, user_id);
ALTER TABLE public.xp_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.xp_events FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.xp_events TO authenticated;
DROP POLICY IF EXISTS "Learners read own xp events" ON public.xp_events;
CREATE POLICY "Learners read own xp events"
  ON public.xp_events FOR SELECT TO authenticated
  USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Admins read xp events" ON public.xp_events;
CREATE POLICY "Admins read xp events"
  ON public.xp_events FOR SELECT TO authenticated
  USING (public.is_admin_user(auth.uid()));

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS leaderboard_opt_in boolean NOT NULL DEFAULT false;

DROP POLICY IF EXISTS "Users can insert own achievements" ON public.achievements;
DROP POLICY IF EXISTS "Users can update own achievements" ON public.achievements;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.achievements FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.xp_study_day(p_at timestamptz DEFAULT now())
RETURNS date
LANGUAGE sql
STABLE
AS $function$
  SELECT (p_at AT TIME ZONE 'Asia/Tashkent')::date;
$function$;

CREATE OR REPLACE FUNCTION public.xp_level(p_xp integer)
RETURNS integer
LANGUAGE sql
IMMUTABLE
AS $function$
  SELECT greatest(1, floor((-1 + sqrt(9 + 4 * greatest(p_xp, 0) / 25.0)) / 2)::integer);
$function$;

CREATE OR REPLACE FUNCTION public.xp_require_learner()
RETURNS uuid
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_user uuid := auth.uid();
BEGIN
  IF v_user IS NULL OR coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Sign in to earn XP';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = v_user AND coalesce(is_guest, false) = false) THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'Sign in to earn XP';
  END IF;
  RETURN v_user;
END;
$function$;

CREATE OR REPLACE FUNCTION public.xp_streak(p_user uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_today date := public.xp_study_day();
  v_current integer := 0;
  v_longest integer := 0;
  v_run integer := 0;
  v_prev date;
  v_day date;
BEGIN
  FOR v_day IN SELECT DISTINCT study_day FROM public.xp_events WHERE user_id = p_user AND kind <> 'word_saved' ORDER BY study_day LOOP
    IF v_prev IS NOT NULL AND v_day = v_prev + 1 THEN v_run := v_run + 1; ELSE v_run := 1; END IF;
    v_longest := greatest(v_longest, v_run);
    v_prev := v_day;
  END LOOP;
  IF v_prev IS NOT NULL AND v_prev >= v_today - 1 THEN v_current := v_run; END IF;
  RETURN jsonb_build_object('current', v_current, 'longest', v_longest);
END;
$function$;

CREATE OR REPLACE FUNCTION public.xp_unlock_badges(p_user uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_counts jsonb;
  v_total integer;
  v_streak jsonb;
  v_new jsonb := '[]'::jsonb;
  v_badge record;
BEGIN
  SELECT coalesce(jsonb_object_agg(kind, n), '{}'::jsonb) INTO v_counts
  FROM (SELECT kind, count(*) AS n FROM public.xp_events WHERE user_id = p_user GROUP BY kind) counts;
  SELECT coalesce(sum(points), 0) INTO v_total FROM public.xp_events WHERE user_id = p_user;
  v_streak := public.xp_streak(p_user);
  FOR v_badge IN
    SELECT * FROM (VALUES
      ('first-passage', 'First passage', 'Finish your first Reading passage.', coalesce((v_counts ->> 'reading_passage')::integer, 0) >= 1),
      ('passages-25', 'Bookworm', 'Finish 25 Reading passages.', coalesce((v_counts ->> 'reading_passage')::integer, 0) >= 25),
      ('first-mock', 'Mock ready', 'Finish a full Reading mock.', coalesce((v_counts ->> 'reading_mock')::integer, 0) >= 1),
      ('mocks-5', 'Mock regular', 'Finish 5 Reading mocks.', coalesce((v_counts ->> 'reading_mock')::integer, 0) >= 5),
      ('listening-5', 'Good listener', 'Finish 5 Listening tests.', coalesce((v_counts ->> 'listening_test')::integer, 0) >= 5),
      ('first-writing', 'First essay', 'Get feedback on a Writing task.', coalesce((v_counts ->> 'writing_task')::integer, 0) >= 1),
      ('drills-20', 'Drill sergeant', 'Finish 20 question-type drills.', coalesce((v_counts ->> 'drill_round')::integer, 0) >= 20),
      ('full-mock', 'Exam day rehearsal', 'Finish a full IELTS mock.', coalesce((v_counts ->> 'full_mock')::integer, 0) >= 1),
      ('streak-7', 'One week strong', 'Study 7 days in a row.', (v_streak ->> 'longest')::integer >= 7),
      ('streak-30', 'Unstoppable', 'Study 30 days in a row.', (v_streak ->> 'longest')::integer >= 30),
      ('level-5', 'Level 5', 'Reach level 5.', public.xp_level(v_total) >= 5),
      ('level-10', 'Level 10', 'Reach level 10.', public.xp_level(v_total) >= 10)
    ) AS badges(id, title, description, earned)
  LOOP
    CONTINUE WHEN NOT v_badge.earned;
    INSERT INTO public.achievements (user_id, achievement_id, title, description)
    VALUES (p_user, v_badge.id, v_badge.title, v_badge.description)
    ON CONFLICT (user_id, achievement_id) DO NOTHING;
    IF FOUND THEN v_new := v_new || jsonb_build_object('id', v_badge.id, 'title', v_badge.title); END IF;
  END LOOP;
  RETURN v_new;
END;
$function$;

CREATE OR REPLACE FUNCTION public.xp_grant(p_user uuid, p_kind text, p_ref text, p_points integer)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_day date := public.xp_study_day();
  v_today integer;
  v_points integer;
  v_total integer;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('xp:' || p_user::text));
  SELECT coalesce(sum(points), 0) INTO v_today FROM public.xp_events WHERE user_id = p_user AND study_day = v_day;
  v_points := least(p_points, 400 - v_today);
  IF v_points <= 0 THEN
    RETURN jsonb_build_object('awarded', false, 'reason', 'daily_cap');
  END IF;
  INSERT INTO public.xp_events (user_id, kind, ref, points, study_day) VALUES (p_user, p_kind, p_ref, v_points, v_day);
  SELECT coalesce(sum(points), 0) INTO v_total FROM public.xp_events WHERE user_id = p_user;
  RETURN jsonb_build_object('awarded', true, 'points', v_points, 'total', v_total, 'level', public.xp_level(v_total), 'badges', public.xp_unlock_badges(p_user));
END;
$function$;

CREATE OR REPLACE FUNCTION public.start_xp_session(p_kind text, p_ref text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_user uuid := public.xp_require_learner();
  v_id uuid;
BEGIN
  IF p_kind NOT IN ('reading_passage', 'drill_round', 'reading_mock', 'listening_test', 'writing_task', 'full_mock') THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Unknown activity';
  END IF;
  DELETE FROM public.xp_sessions WHERE user_id = v_user AND started_at < now() - interval '2 days';
  IF (SELECT count(*) FROM public.xp_sessions WHERE user_id = v_user AND started_at > now() - interval '1 day') >= 60 THEN
    RAISE EXCEPTION USING ERRCODE = '54000', MESSAGE = 'Too many activities started today';
  END IF;
  INSERT INTO public.xp_sessions (user_id, kind, ref) VALUES (v_user, p_kind, left(coalesce(nullif(trim(p_ref), ''), p_kind), 120)) RETURNING id INTO v_id;
  RETURN v_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.award_xp_session(p_session uuid, p_score_percent integer DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_user uuid := public.xp_require_learner();
  v_session public.xp_sessions%ROWTYPE;
  v_day date := public.xp_study_day();
  v_min integer;
  v_cap integer;
  v_points integer;
  v_last timestamptz;
  v_max interval;
  v_score integer := greatest(0, least(100, coalesce(p_score_percent, 0)));
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('xp:' || v_user::text));
  SELECT * INTO v_session FROM public.xp_sessions WHERE id = p_session AND user_id = v_user FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('awarded', false, 'reason', 'no_session'); END IF;
  IF v_session.awarded_at IS NOT NULL THEN RETURN jsonb_build_object('awarded', false, 'reason', 'already_awarded'); END IF;

  v_min := CASE v_session.kind WHEN 'reading_passage' THEN 240 WHEN 'drill_round' THEN 90 WHEN 'reading_mock' THEN 1200 WHEN 'listening_test' THEN 1200 WHEN 'writing_task' THEN 480 ELSE 5400 END;
  v_cap := CASE v_session.kind WHEN 'reading_passage' THEN 10 WHEN 'drill_round' THEN 10 WHEN 'reading_mock' THEN 3 WHEN 'listening_test' THEN 4 WHEN 'writing_task' THEN 3 ELSE 1 END;
  v_points := CASE v_session.kind WHEN 'reading_passage' THEN 20 + CASE WHEN v_score >= 80 THEN 10 ELSE 0 END WHEN 'drill_round' THEN 15 WHEN 'reading_mock' THEN 60 WHEN 'listening_test' THEN 50 WHEN 'writing_task' THEN 40 ELSE 150 END;

  IF now() - v_session.started_at < make_interval(secs => v_min) THEN
    RETURN jsonb_build_object('awarded', false, 'reason', 'too_fast');
  END IF;
  v_max := CASE WHEN v_session.kind = 'full_mock' THEN interval '1 day' ELSE interval '6 hours' END;
  IF now() - v_session.started_at > v_max THEN
    RETURN jsonb_build_object('awarded', false, 'reason', 'expired');
  END IF;
  IF v_session.kind <> 'full_mock' THEN
    SELECT max(created_at) INTO v_last FROM public.xp_events
    WHERE user_id = v_user AND kind IN ('reading_passage', 'drill_round', 'reading_mock', 'listening_test', 'writing_task');
    IF v_last IS NOT NULL AND now() - v_last < make_interval(secs => v_min) THEN
      RETURN jsonb_build_object('awarded', false, 'reason', 'too_fast');
    END IF;
  END IF;
  IF (SELECT count(*) FROM public.xp_events WHERE user_id = v_user AND study_day = v_day AND kind = v_session.kind) >= v_cap THEN
    RETURN jsonb_build_object('awarded', false, 'reason', 'kind_cap');
  END IF;
  IF v_session.kind IN ('reading_passage', 'reading_mock', 'listening_test', 'writing_task')
     AND EXISTS (SELECT 1 FROM public.xp_events WHERE user_id = v_user AND study_day = v_day AND kind = v_session.kind AND ref = v_session.ref) THEN
    RETURN jsonb_build_object('awarded', false, 'reason', 'repeat_today');
  END IF;
  IF v_session.kind = 'writing_task' AND NOT EXISTS (
    SELECT 1 FROM public.ai_usage WHERE user_id = v_user AND kind = 'writing' AND usage_date >= current_date - 1 AND used > 0 AND updated_at > now() - interval '15 minutes'
  ) THEN
    RETURN jsonb_build_object('awarded', false, 'reason', 'no_feedback');
  END IF;

  UPDATE public.xp_sessions SET awarded_at = now() WHERE id = v_session.id;
  RETURN public.xp_grant(v_user, v_session.kind, v_session.ref, v_points);
END;
$function$;

CREATE OR REPLACE FUNCTION public.award_xp_action(p_kind text, p_ref text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_user uuid := public.xp_require_learner();
  v_day date := public.xp_study_day();
  v_ref text := left(lower(trim(coalesce(p_ref, ''))), 120);
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('xp:' || v_user::text));
  IF p_kind = 'word_saved' THEN
    IF v_ref = '' THEN RETURN jsonb_build_object('awarded', false, 'reason', 'no_word'); END IF;
    IF EXISTS (SELECT 1 FROM public.xp_events WHERE user_id = v_user AND kind = 'word_saved' AND ref = v_ref) THEN
      RETURN jsonb_build_object('awarded', false, 'reason', 'repeat');
    END IF;
    IF (SELECT count(*) FROM public.xp_events WHERE user_id = v_user AND study_day = v_day AND kind = 'word_saved') >= 10 THEN
      RETURN jsonb_build_object('awarded', false, 'reason', 'kind_cap');
    END IF;
    IF EXISTS (SELECT 1 FROM public.xp_events WHERE user_id = v_user AND kind = 'word_saved' AND created_at > now() - interval '5 seconds') THEN
      RETURN jsonb_build_object('awarded', false, 'reason', 'too_fast');
    END IF;
    RETURN public.xp_grant(v_user, 'word_saved', v_ref, 2);
  ELSIF p_kind = 'missions_day' THEN
    IF EXISTS (SELECT 1 FROM public.xp_events WHERE user_id = v_user AND study_day = v_day AND kind = 'missions_day') THEN
      RETURN jsonb_build_object('awarded', false, 'reason', 'repeat_today');
    END IF;
    IF (SELECT count(*) FROM public.xp_events WHERE user_id = v_user AND study_day = v_day AND kind IN ('reading_passage', 'drill_round', 'reading_mock', 'listening_test', 'writing_task', 'full_mock')) < 2 THEN
      RETURN jsonb_build_object('awarded', false, 'reason', 'not_enough_activity');
    END IF;
    RETURN public.xp_grant(v_user, 'missions_day', NULL, 25);
  END IF;
  RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Unknown activity';
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_my_xp()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_user uuid := public.xp_require_learner();
  v_day date := public.xp_study_day();
  v_week date := date_trunc('week', public.xp_study_day()::timestamp)::date;
  v_total integer;
BEGIN
  SELECT coalesce(sum(points), 0) INTO v_total FROM public.xp_events WHERE user_id = v_user;
  RETURN jsonb_build_object(
    'total', v_total,
    'level', public.xp_level(v_total),
    'today', (SELECT coalesce(sum(points), 0) FROM public.xp_events WHERE user_id = v_user AND study_day = v_day),
    'week', (SELECT coalesce(sum(points), 0) FROM public.xp_events WHERE user_id = v_user AND study_day >= v_week),
    'streak', public.xp_streak(v_user),
    'badges', (SELECT coalesce(jsonb_agg(jsonb_build_object('id', achievement_id, 'unlocked_at', unlocked_at) ORDER BY unlocked_at), '[]'::jsonb) FROM public.achievements WHERE user_id = v_user),
    'opted_in', (SELECT leaderboard_opt_in FROM public.profiles WHERE id = v_user),
    'leaderboard_enabled', coalesce((SELECT (value ->> 'enabled')::boolean FROM public.site_settings WHERE key = 'leaderboard'), false)
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.set_leaderboard_opt_in(p_value boolean)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_user uuid := public.xp_require_learner();
BEGIN
  UPDATE public.profiles SET leaderboard_opt_in = coalesce(p_value, false) WHERE id = v_user;
  RETURN coalesce(p_value, false);
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_leaderboard(p_period text DEFAULT 'week')
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_user uuid := public.xp_require_learner();
  v_admin boolean := public.is_admin_user(v_user);
  v_enabled boolean := coalesce((SELECT (value ->> 'enabled')::boolean FROM public.site_settings WHERE key = 'leaderboard'), false);
  v_from date := CASE WHEN p_period = 'all' THEN '2000-01-01'::date ELSE date_trunc('week', public.xp_study_day()::timestamp)::date END;
  v_rows jsonb;
  v_me jsonb;
BEGIN
  IF NOT v_enabled AND NOT v_admin THEN
    RETURN jsonb_build_object('enabled', false);
  END IF;
  WITH totals AS (
    SELECT e.user_id, sum(e.points)::integer AS xp
    FROM public.xp_events e
    WHERE e.study_day >= v_from
    GROUP BY e.user_id
  ), visible AS (
    SELECT t.user_id, t.xp, p.full_name, p.leaderboard_opt_in
    FROM totals t JOIN public.profiles p ON p.id = t.user_id
    WHERE coalesce(p.is_guest, false) = false AND (p.leaderboard_opt_in OR v_admin)
  ), ranked AS (
    SELECT v.*, rank() OVER (ORDER BY v.xp DESC) AS place FROM visible v
  )
  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'rank', place,
    'name', CASE
      WHEN coalesce(trim(full_name), '') = '' THEN 'Learner'
      WHEN strpos(trim(full_name), ' ') = 0 THEN trim(full_name)
      ELSE split_part(trim(full_name), ' ', 1) || ' ' || upper(left(split_part(trim(full_name), ' ', 2), 1)) || '.'
    END,
    'xp', xp,
    'is_me', user_id = v_user,
    'opted_in', leaderboard_opt_in
  ) ORDER BY place, user_id), '[]'::jsonb)
  INTO v_rows
  FROM (SELECT * FROM ranked ORDER BY place LIMIT 50) top;

  WITH mine AS (
    SELECT coalesce(sum(points), 0)::integer AS xp FROM public.xp_events WHERE user_id = v_user AND study_day >= v_from
  )
  SELECT jsonb_build_object(
    'xp', mine.xp,
    'rank', CASE WHEN mine.xp = 0 THEN NULL ELSE 1 + (
      SELECT count(*) FROM (
        SELECT e.user_id FROM public.xp_events e JOIN public.profiles p ON p.id = e.user_id
        WHERE e.study_day >= v_from AND p.leaderboard_opt_in AND e.user_id <> v_user AND coalesce(p.is_guest, false) = false
        GROUP BY e.user_id HAVING sum(e.points) > mine.xp
      ) ahead
    ) END,
    'opted_in', (SELECT leaderboard_opt_in FROM public.profiles WHERE id = v_user)
  ) INTO v_me FROM mine;

  RETURN jsonb_build_object('enabled', v_enabled, 'period', CASE WHEN p_period = 'all' THEN 'all' ELSE 'week' END, 'rows', v_rows, 'me', v_me);
END;
$function$;

REVOKE ALL ON FUNCTION public.xp_require_learner() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.xp_streak(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.xp_unlock_badges(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.xp_grant(uuid, text, text, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.start_xp_session(text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.award_xp_session(uuid, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.award_xp_action(text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_my_xp() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.set_leaderboard_opt_in(boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_leaderboard(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_xp_session(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.award_xp_session(uuid, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.award_xp_action(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_xp() TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_leaderboard_opt_in(boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_leaderboard(text) TO authenticated;
