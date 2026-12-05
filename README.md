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