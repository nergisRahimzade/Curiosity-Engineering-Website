-- Backend 8: how many rows each table has. Run it on the live database and on a
-- restored backup, then compare the two lists (docs/setup/backups.md). Changes nothing.
SELECT relname AS table_name,
       (xpath('/row/n/text()', query_to_xml(format('SELECT count(*) AS n FROM public.%I', relname), false, true, '')))[1]::text::int AS rows
FROM pg_class
WHERE relkind = 'r' AND relnamespace = 'public'::regnamespace
ORDER BY relname;
