-- W5D1-BE: reminders for moved events and manual sends (Nergis, Dec 21, 2026).

-- A third kind of reminder: an officer pressed "Send reminder".
ALTER TYPE "notification_kind" ADD VALUE 'manual';

-- The event's start time each reminder was about. Added empty first, filled
-- from the event, then made required, so existing rows (if any) keep working.
ALTER TABLE "notification_log" ADD COLUMN "event_starts_at" TIMESTAMPTZ(3);

UPDATE "notification_log" AS log
SET "event_starts_at" = event."starts_at"
FROM "events" AS event
WHERE event."id" = log."event_id";

ALTER TABLE "notification_log" ALTER COLUMN "event_starts_at" SET NOT NULL;

-- The start time joins the key: one reminder of each kind per person per
-- start time, so a moved event gets reminded again.
ALTER TABLE "notification_log" DROP CONSTRAINT "notification_log_pkey",
ADD CONSTRAINT "notification_log_pkey" PRIMARY KEY ("event_id", "user_id", "kind", "event_starts_at");
