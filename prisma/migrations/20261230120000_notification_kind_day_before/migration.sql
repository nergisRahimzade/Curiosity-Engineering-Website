-- Backend 4: day-before reminders replace the 30- and 5-minute ones (Vercel and
-- Supabase finish plan, Dec 24, 2026). Only adds an allowed value: the old
-- kinds stay, because existing notification_log rows use them.
ALTER TYPE "notification_kind" ADD VALUE 'day_before';
