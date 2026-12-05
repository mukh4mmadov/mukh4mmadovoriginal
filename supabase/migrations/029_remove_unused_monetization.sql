BEGIN;

DROP FUNCTION IF EXISTS public.admin_list_invites();
DROP FUNCTION IF EXISTS public.admin_review_invite(uuid, boolean, text);
DROP FUNCTION IF EXISTS public.claim_invite(text, text);
DROP FUNCTION IF EXISTS public.invite_record_sighting(uuid, text, text);
DROP FUNCTION IF EXISTS public.invite_refresh(uuid);
DROP FUNCTION IF EXISTS public.my_invite(text);
DROP FUNCTION IF EXISTS public.create_premium_request_with_credits(jsonb);
DROP FUNCTION IF EXISTS public.premium_credit_balance(uuid);
DROP FUNCTION IF EXISTS public.admin_get_user_support_messages(uuid);
DROP FUNCTION IF EXISTS public.mark_support_messages_read(uuid);

DROP TABLE IF EXISTS public.invite_sightings;
DROP TABLE IF EXISTS public.invite_codes;
DROP TABLE IF EXISTS public.invites;
DROP TABLE IF EXISTS public.premium_credit_orders;
DROP TABLE IF EXISTS public.premium_writing_requests;
DROP TABLE IF EXISTS public.donation_messages;
DROP TABLE IF EXISTS public.donation_conversations;
DROP TABLE IF EXISTS public.support_messages;

COMMIT;
