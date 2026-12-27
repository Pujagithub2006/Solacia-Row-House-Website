# Solacia Row House Community

A responsive society website built with React, Vite, Express and PostgreSQL. Its visual direction draws on the supplied Solacia logo: garden green, soft sage, warm cream and editorial typography. The supplied entrance photograph is used on the site; the original logo and photo files are preserved.

## Live deployment

[View the Render preview](https://solacia-row-house-website.onrender.com/).

This deployment is currently a visual preview with illustrative content. Resident accounts, notices, enquiries and other PostgreSQL-backed features require database configuration. WhatsApp alerts additionally require Meta Cloud API credentials and an approved message template.

## Run locally

Requirements: Node.js 20+ and PostgreSQL 14+.

1. Create a local PostgreSQL database named `solacia_community` (or use another name and update `DATABASE_URL`).
2. Copy `.env.example` to `.env` and set `DATABASE_URL` to your local database connection. Keep `.env` private; it contains configuration and may later hold the WhatsApp access token.
3. Install dependencies, then apply the schema and sample public content:

   ```sh
   npm install
   psql "$DATABASE_URL" -f database/schema.sql
   psql "$DATABASE_URL" -f database/seed.sql
   ```

   On Windows PowerShell, `psql` may not expand `$DATABASE_URL`; use the connection string directly:

   ```powershell
   psql "postgresql://postgres:YOUR_PASSWORD@localhost:5432/solacia_community" -f database/schema.sql
   psql "postgresql://postgres:YOUR_PASSWORD@localhost:5432/solacia_community" -f database/seed.sql
   ```

4. Start the Vite website and API:

   ```sh
   npm run dev
   ```

   Open the local URL printed by Vite (normally `http://localhost:5173`). The API listens on `http://localhost:3001`; `http://localhost:3001/api/health` reports database connectivity.

## Resident access and committee admins

The notice board is private. Visitors only see the access gate; notices are returned by the authenticated `GET /api/notices` endpoint. Resident accounts require a single-use invitation code and start with the `resident` role.

1. Create the first invitation from the project folder:

   ```sh
   npm run invite:create
   ```

   This prints a random, one-time code that expires after seven days. Give it privately to the person who will establish the first committee account. Only its SHA-256 hash is stored in the database.
2. Create that account from the site using the code.
3. Promote the approved account manually in PostgreSQL:

   ```sql
   UPDATE users
   SET role = 'admin'
   WHERE LOWER(email) = LOWER('approved-admin@example.com');
   ```

   Verify the affected account before running the update. Admins can publish resident notices and create further single-use resident invitations in the site. Do not promote accounts through public signup or share admin credentials.
4. Admin-created invitations expire after seven days and can only be redeemed once. Share each code privately with its intended resident.

## WhatsApp notice alerts

WhatsApp is optional. Residents must provide a phone number in international format and explicitly check the signup consent box to receive alerts. Admin notices are broadcast only to active residents with both a stored number and opt-in. If Meta credentials are not configured, notice publishing still works and the interface reports that no WhatsApp alert was sent.

To enable delivery, configure these values locally in `.env`:

```env
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_GRAPH_API_VERSION=v22.0
WHATSAPP_TEMPLATE_NAME=community_notice
WHATSAPP_TEMPLATE_LANGUAGE=en
```

Create and get approval for the matching WhatsApp message template in Meta. It must have two body parameters in order: `{{1}}` for the notice title and `{{2}}` for its summary, with the configured template name and language. Do not commit or share the access token. Failed deliveries are recorded in `notice_notifications` and retried up to three attempts; the API does not expose recipients' phone numbers.

## Included

- Home, society overview, highlights, amenities, interactive photo gallery, private notices, events, committee placeholders, important contacts, Google Maps link, downloads and enquiry form.
- Responsive navigation, persistent light/dark themes, resident sign-in/sign-up, role-gated notice publishing, single-use invitation creation and explicit WhatsApp opt-in.
- Public information and the enquiry form use PostgreSQL through the Express API. `database/seed.sql` includes example notices for the private board; they are not exposed to logged-out visitors.
- Build the frontend with `npm run build`. For production, set `NODE_ENV=production` and run `npm start` after configuring PostgreSQL and serving the API over HTTPS.

## Sample content and launch checklist

The entrance image is supplied for Solacia; other gallery and amenity photography is illustrative stock imagery. Update sample names, notice dates, event details, phone numbers, society address, committee information and the Google Maps pin with approved details before launch. Download documents are drafts, not adopted society rules. Configure a production database, HTTPS, backups and Meta WhatsApp credentials only through the deployment's secret-management system.
