# Campus by Skool Co. — Supabase / Vercel

Converted from your existing frontend and current Apps Script business rules. The website layout, CSS, logo, and client request contract are retained. Vercel runs the backend and talks to Supabase PostgreSQL and private Storage. No requests are sent to the Google web app after cutover.

## One-time setup (do this in order)

1. **Do not deploy this update to production yet.** Save the current project and original Vercel deployment as your rollback. Stop employee edits while you export/import. Pause the old Apps Script scheduled-message trigger during cutover (restore it only if rolling back) so scheduled messages do not run against both copies. Use a preview deployment for tests.
2. In your existing Supabase project, open **SQL Editor → New query**, paste the entire `database/setup.sql`, and Run. It creates only new `campus_*_v1` tables/functions. It does not drop any existing tables. API functions/tables are restricted to the server-side service role; the public/anon clients cannot access them.
3. In your existing Google Apps Script project, append the contents of `migration/Export_Campus_Backup.gs` to the end of your current Code.gs. Save, select **exportCampusForSupabase**, then Run and authorize the Drive access. This does not deploy a new backend, reset users, or delete anything. When the run says **PRIVATE BACKUP COMPLETE**, open that Google Drive folder and download it as ZIP. Extract the folder locally. It includes sensitive workspace data and the attachment chunks; keep it private.
4. In Apps Script **Project Settings → Script properties**, find `SKOOL_SECRET`. Copy its exact existing value. Do not generate a replacement: current password verifiers and sessions depend on it.
5. In your Vercel project **Settings → Environment Variables**, confirm these server-only variables (Production + Preview as needed):
   - `SUPABASE_URL` — your existing project URL. Existing `NEXT_PUBLIC_SUPABASE_URL` or `VITE_SUPABASE_URL` is also supported.
   - `SUPABASE_SERVICE_ROLE_KEY` — legacy server key, OR use `SUPABASE_SECRET_KEY` for a new sb_secret_ key. A publishable/anon key is insufficient. Never use a NEXT_PUBLIC prefix for the secret key.
   - `SKOOL_SECRET` — exact value from step 4.
   The Google URL is no longer needed. Do not delete it until cutover tests pass.
6. In your local extracted website source folder create `.env.local` using `.env.example` and the same private settings. It is ignored by Git. Run Node 22+:

   ```sh
   node --env-file=.env.local migration/import.mjs "/path/to/extracted-private-backup"
   ```

   On Windows, use the actual extracted folder path in quotes. The import will create a private Supabase Storage bucket, copy existing file chunks, then import the database records atomically. It verifies your original secret, collection counts and a sample attachment; it refuses to overwrite previously imported data. If import errors before database commit, fix the cause and rerun. If import reports that the destination is initialized, do not rerun or wipe it; inspect the reported verification issue.

7. Deploy this entire website source to your existing Vercel project, initially as a preview. Check `/api/status`: it should report `ready:true` and provider `supabase`. Sign in using existing Palak/Kshitij/employee credentials. Confirm previous tasks, chats, private/group chat visibility, attendance, invoices, leave, brands, and attachments. Test new writes, uploads, and multi-device changes. Only then promote the preview to production and reopen the workspace to employees. If a test fails, revert to the original Vercel deployment before allowing new writes. Do not use both backends simultaneously: they do not mirror new edits.

## Scheduling and compatibility

- The browser uses the original compatibility-protocol identifier internally so the existing UI, password proofs, and session handling work without redesign. It is **not** a real Google endpoint or a Google network request.
- The backend keeps your existing password-proof and session system, not Supabase Auth. Existing sessions are imported. The original server secret is essential. Account setup codes, if still valid, retain their original expiry.
- Scheduled chat messages are checked on every workspace API request. For unattended exact-time delivery, set a long random `CRON_SECRET` in Vercel and configure a private scheduler to send `GET /api/scheduled` with `Authorization: Bearer YOUR_CRON_SECRET` each minute. No recurring plan or provider is configured automatically.
- This first compatibility port uses server-only JSONB records and a versioned atomic commit. It is suitable for your small team; it deliberately retains the original snapshots/polling rather than implementing direct Supabase Realtime or a fully normalized schema. Large chat histories may eventually need query optimization.
- Existing attachment size limits and upload protocol are unchanged. Images/attachments use private Supabase Storage; the existing backend's membership and ownership checks control downloads.
- Keep original Drive files and Apps Script available for rollback until the new deployment passes tests. The export helper copies private files and may need manual review if Google Apps Script hits execution-time limits or referenced chunks are missing.

## Tests

```sh
npm test
```

The automated tests exercise the supplied domain code against an in-memory implementation of the Supabase state contract. They do **not** deploy to or verify your live project. The setup SQL must be run and the private import completed on your project before the site will work.

## 1.0.4 update

Already migrated? **Do not run the import, change keys or create a new Supabase project.**
Deploy these code changes to the existing Vercel project. Preview first, with test
accounts and test messages; a preview with Production database settings shares live
data, so permanent deletion must never be tested on real conversations.

- Delete a conversation for yourself on all devices; no restore of prior history.
  New messages start a new conversation. Other participants retain their copies.
- Workspace administrators belonging to a group can permanently delete that group.
  Its scheduled sends are cancelled, its tasks remain assigned, and media that no
  other messages reference is removed. Storage deletes are best effort after the
  atomic database commit; failed object deletions may leave inaccessible private
  orphans, and database backups are governed by the provider's retention.
- Admin-only team attendance: today's cards, month navigation, individual day
  details, approved leave and day-off indicators; clock actions show optimistic
  saving state and use idempotent shift IDs. Attendance dates and times are IST.
- Admin-only task creation; faster foreground refresh, reduced inactive polling,
  lightweight click feedback, and a new-chat picker for starting fresh conversations.
  Actual server/network latency is still variable; direct Realtime is not enabled.

Run `npm test` before promoting the deployment. The existing database schema and
migration files remain compatible; no data import or schema change is required.
