# Dri

Dry-cleaning and laundry service starter built with Next.js App Router, TypeScript, Tailwind CSS, Prisma, and PostgreSQL.

## Run locally

1. Install Node.js 20+.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a PostgreSQL database (Neon or local PostgreSQL both work).
4. Copy `.env.example` to `.env`, set `DATABASE_URL`, and set `ADMIN_API_SECRET` to a unique random secret of at least 32 characters. Do not commit `.env` or share this secret.
5. Apply the schema and generate Prisma Client:
   ```bash
   npx prisma migrate dev --name init
   npx prisma generate
   ```
6. Start the app:
   ```bash
   npm run dev
   ```

Open http://localhost:3000.

## Implemented

- Responsive customer-facing service landing page.
- Pickup request form connected to `POST /api/pickups`.
- Server-side validation and PostgreSQL persistence for pickup requests.
- Order reference returned after a successful request.
- Customer order tracking page at `/track`, matched by order reference and booking phone.
- Tracking API returns the order's current lifecycle status.\n- Staff dashboard at `/admin` with shared-secret sign-in, order listing/filtering, and status updates.\n- Admin APIs require a signed, HttpOnly session cookie.
- Initial order lifecycle enum in Prisma: requested, confirmed, picked up, processing, ready, out for delivery, delivered, cancelled.

## Not implemented yet

Payments, notifications, production rate limiting, deployment configuration, staff accounts/roles, and audit logs. The current admin access is a single shared secret; use a strong unique secret and replace it with individual staff accounts before scaling.

Displayed service prices are illustrative and must be replaced with approved business pricing before launch.
