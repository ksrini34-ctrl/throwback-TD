# 3.22.0 — Player acquisition and friends
- Opponent player profiles include Find trade packages when the trade window is open and the player is eligible. AI acceptance uses the 3.21 evaluator and bounded search; human managers still receive offers to approve themselves.
- Free agency opens directly into a unified market browser: filter by team need, budget, position, overall, salary and active offers. Select a profile for existing negotiations/signing controls. Offline and online modes preserve the existing signing rules. Salary filters are indicative annual asks; final cap and roster checks still occur in signing.
- Friends-only direct messaging: signed-in accepted friends, persistent messages, unread counts, scrollback, plain text. A persistent invite banner has a review/play action, or a reminder to return to title when in a career. Dismiss hides the banner for the session; invitations remain in Friends.
- Chat is not available in an active match.

## Deploy
1. In the existing Supabase project, run `supabase/friend-chat.sql` after the existing friends migrations. It is additive; no existing game data is removed. The migration exposes RPCs to authenticated users only, checks friendship each time, and prevents direct table access.
2. Push the release files to your existing GitHub repository / deployment branch, then let the existing Vercel project deploy. Keep the existing publishable cloud configuration. Do not add service-role credentials to client files.
3. Test with two accepted friends and a third non-friend: send and read direct messages, inspect unread counts, try chat as non-friend and after removing a friendship, try pending invites while on title and in a career. Review the SQL migration against the actual backend before production use.
4. The single-file HTML preview is intentionally offline, so use the deployed version for real chat/invites/account testing.
