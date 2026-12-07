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
5. Configure the admin login:
   - Set `ADMIN_EMAIL` to the administrator's email.
   - Generate a password hash with this interactive command (it prompts without echoing the password):
     ```bash
     node -e 'const {scryptSync,randomBytes}=require("node:crypto");const readline=require("node:readline");const r=readline.createInterface({input:process.stdin,output:process.stdout});r.question("Admin password: ",p=>{const salt=randomBytes(16).toString("hex");console.log(salt+":"+scryptSync(p,salt,64).toString("hex"));r.close();});'
     ```
   - Put the full output into `ADMIN_PASSWORD_HASH` in `.env`.
   - Generate `ADMIN_API_SECRET` with `openssl rand -hex 32`.
   - Never commit `.env` or share these values.
6. Apply the schema and generate Prisma Client:
   ```bash
   npx prisma migrate dev
   npx prisma generate
   ```
7. Start the app:
   ```bash
   npm run dev
   ```

Open http://localhost:3000. Admin login is at http://localhost:3000/admin.

## Implemented

- Responsive customer-facing service landing page.
- Pickup request form connected to `POST /api/pickups`.
- Server-side validation and PostgreSQL persistence for pickup requests.
- Order reference returned after a successful request.
- Customer order tracking page at `/track`, matched by order reference and booking phone.
- Tracking API returns the order's current lifecycle status.
- Admin dashboard at `/admin` with email/password sign-in, order listing/filtering, and status updates.
- Admin password is verified against a scrypt hash; sessions use a signed, HttpOnly cookie.
- Initial order lifecycle enum in Prisma: requested, confirmed, picked up, processing, ready, out for delivery, delivered, cancelled.

## Not implemented yet

Payments, notifications, production rate limiting, deployment configuration, individual staff accounts/roles, and audit logs. Admin credentials are configured through environment variables; this is a single-admin login.

Displayed service prices are illustrative and must be replaced with approved business pricing before launch.
