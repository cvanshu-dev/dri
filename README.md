# Dri

Dry-cleaning and laundry service starter built with Next.js App Router, TypeScript, Tailwind CSS, Prisma, and PostgreSQL.

## Run locally

1. Install Node.js 20+.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a PostgreSQL database (Neon or local PostgreSQL both work).
4. Copy `.env.example` to `.env` and set `DATABASE_URL`.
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
- Tracking API returns the order's current lifecycle status.
- Initial order lifecycle enum in Prisma: requested, confirmed, picked up, processing, ready, out for delivery, delivered, cancelled.

## Not implemented yet

Authentication and authorization, protected staff dashboard, staff/order status workflows, customer order tracking, payments, notifications, production rate limiting, and deployment configuration. Do not expose order-management endpoints until authentication and role checks are in place.

Displayed service prices are illustrative and must be replaced with approved business pricing before launch.
