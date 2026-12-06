# Contributing · المساهمة

Thank you for helping clinics! Doctors, developers and translators are all welcome.
شكراً لمساعدتك للعيادات! نرحب بالأطباء والمبرمجين والمترجمين.

## Ways to help · طرق المساعدة

- **Doctors and clinic staff:** report problems and suggest features using the [issue forms](../../issues/new/choose). Tell us your specialty and what would save you time.
- **Developers:** pick an issue labelled `good first issue` or `help wanted`, or propose a change in an issue first for anything large.
- **Translators:** all interface text lives in `src/lib/i18n/en.ts` and `src/lib/i18n/ar.ts`.

## Never share real patient data · لا تشارك بيانات مرضى حقيقية

Don't put real patient names, phone numbers, national IDs or medical details in issues, screenshots, test data or commits.

## Development setup

Requirements: Node.js 22 and PostgreSQL 17 (or Docker).

```bash
git clone https://github.com/athanassiosfaraj/clinic-emr.git
cd clinic-emr
npm install
cp .env.example .env
# For local development add:
#   DATABASE_URL=postgres://postgres:postgres@localhost:5432/clinic
docker run -d --name clinic-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=clinic -p 5432:5432 postgres:17-alpine
node --env-file=.env scripts/migrate.mjs
npm run dev
```

Open http://localhost:3000 and create the first account.

## Project layout

| Path | What's there |
|---|---|
| `src/app/(app)/` | Pages behind sign-in (dashboard, patients, appointments, billing, ...) |
| `src/app/actions/` | Server actions: every write to the database, each one checks permissions with `requireUser(capability)` |
| `src/db/schema.ts` | Database tables (Drizzle ORM) |
| `drizzle/` | Generated SQL migrations, applied on start-up |
| `src/lib/permissions.ts` | What each role can do |
| `src/lib/i18n/` | Arabic and English text |

## Rules for changes

1. **Permissions:** every server action and route must call `requireUser(...)` with the right capability, and record sensitive actions with `audit(...)`.
2. **Both languages:** add every new string to both `en.ts` and `ar.ts` (TypeScript will fail if one is missing). Use logical CSS (`ms-`, `pe-`, `text-start`) so layouts work right-to-left.
3. **Database changes:** edit `src/db/schema.ts`, then run `npx drizzle-kit generate --name short_description` and commit the new migration. Never edit a migration that was already released.
4. **Before opening a pull request:** `npx tsc --noEmit && npm run lint && npm run build`. CI runs the same checks.
5. Keep pull requests small and focused. Describe how you tested, in both languages if the UI changed.

## Commit messages

Short imperative summary, e.g. `Add lab request form`, `Fix invoice total rounding`.

## Licence

By contributing you agree that your contributions are licensed under the [MIT licence](LICENSE).
