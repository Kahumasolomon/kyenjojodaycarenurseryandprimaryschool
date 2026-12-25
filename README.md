# Lords Care Junior School — Website (Phase 1b, Batch 1)

Public homepage + admin CMS (settings + news). Staff and gallery CRUD arrive in Batch 2.

## First-time setup

    pnpm install
    pnpm prisma generate
    pnpm db:push
    pnpm db:seed
    pnpm dev

Open http://localhost:3000. Admin: http://localhost:3000/admin
Sign in with SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD from .env.

## Useful commands

    pnpm db:studio    # visual database browser
    pnpm build        # production build
    pnpm start        # run production build

## Test before hosting

- [ ] Homepage loads with no console errors
- [ ] Admin login works; wrong password rejected
- [ ] Settings save updates homepage (phone, email, motto, etc.)
- [ ] News create/edit/delete updates homepage
- [ ] Mobile menu opens at 360px
- [ ] Gallery pauses on hover; respects "reduce motion"
- [ ] pnpm build completes with no errors

## Automatic term invoicing (Vercel)

Bulk invoicing supports an admin preview/confirmation flow and a daily scheduled run. Invoices use the full term fee from the matching fee structure. Fee matching prefers the selected academic year's exact boarding category, then the general `ALL` category. Learners must have an active enrollment for that academic year.

### Production setup

1. Use a PostgreSQL database and set `DATABASE_URL` in the Vercel project's Production environment. The Prisma datasource in `prisma/schema.prisma` is PostgreSQL.
2. Add `SESSION_SECRET` and `CRON_SECRET` to the Vercel project's Production environment. Generate separate long random values; never commit real secrets. Vercel uses `CRON_SECRET` to authorize the scheduled request.
3. Apply the updated Prisma schema to the production database during a planned deployment window, after taking a database backup and reviewing existing invoice data:

       pnpm install --frozen-lockfile
       pnpm prisma db push

   Then deploy the application. The normal build runs `prisma generate` before `next build`.
4. In the admin dashboard, mark the correct academic year as current. Open **Finance → Term Schedule** and configure the invoice-generation date for each term. Automatic billing remains inactive for terms without a saved schedule.
5. For existing learners in the current academic year, use **Initialize missing enrollments** once on the Term Schedule page. This adds only missing enrollments and does not create invoices.
6. Confirm that each class has a fee structure for each term and boarding category before the scheduled date.

The Vercel cron checks daily at 02:00 UTC (05:00 in Uganda, Africa/Kampala). It generates invoices for enabled schedules whose date has arrived. A schedule is marked generated after its run succeeds. Failed runs remain pending and can be retried on the next daily check. The endpoint is protected by the `CRON_SECRET` bearer token.

New admissions are enrolled in the current academic year but are not invoiced automatically at admission. Admins can invoice them manually. If they are admitted after a term's scheduled run has completed, use the admin bulk/manual invoice flow for that term.

### Before production billing

- Back up the production database.
- Review legacy invoices with a null academic year and assign the correct year where known before running bulk generation; do not guess missing historical year values.
- Test a preview with a small class, confirm the expected amounts, then run the full term.
- Verify the first scheduled run in Finance and the Vercel function logs.
