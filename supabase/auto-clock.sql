-- The clock of leagues that move on by themselves: looks every minute for a league that is due and tells the site.
-- Run once, after auto.sql, and only when api/league.js is on the live site. To stop it: select cron.unschedule('league-robot');
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('league-robot', '* * * * *', 'select public.robot_tick()');
select cron.schedule('league-robot-log', '17 9 * * *', $$delete from cron.job_run_details where end_time < now() - interval '2 days'$$); -- it never tidies up by itself
