# Atlas Estate Web

Advanced real estate backend (API-first) built with Next.js App Router Route Handlers and MongoDB.

## What Is Implemented (Step 1 + Step 2)

- MongoDB connection utility with connection caching for dev and serverless runtime.
- Core domain models: `User`, `Profile`, `Property`, `Listing`, `Lead`, `Tour`, `Offer`, `Transaction`, `Message`, `Notification`, `Commission`, `AuditLog`.
- Lead routing and SLA automation services for real-world operations.
- API baseline:
	- `GET /api/health`
	- `GET /api/listings/search`
	- `POST /api/leads`
- Auth and role-protected APIs:
	- `POST /api/auth/register`
	- `POST /api/auth/login`
	- `POST /api/auth/logout`
	- `GET /api/auth/me`
	- `GET /api/listings` (staff)
	- `POST /api/listings` (staff)
	- `GET /api/listings/:id`
	- `PATCH /api/listings/:id` (staff)
	- `PATCH /api/leads/:id/stage` (staff)
	- `GET /api/agents/dashboard` (staff)
	- `POST /api/tours/request`
	- `PATCH /api/tours/:id/confirm` (staff)
	- `POST /api/offers`
	- `PATCH /api/offers/:id/counter` (staff)
	- `GET /api/messages`
	- `POST /api/messages`
	- `PATCH /api/messages/:id/read`
	- `GET /api/notifications`
	- `POST /api/notifications` (brokerAdmin/superAdmin)
	- `PATCH /api/notifications/:id/read`
	- `GET /api/transactions`
	- `POST /api/transactions` (staff)
	- `GET /api/transactions/:id`
	- `PATCH /api/transactions/:id` (staff)
	- `GET /api/commissions` (staff)
	- `POST /api/commissions` (brokerAdmin/superAdmin)
	- `PATCH /api/commissions/:id/payout` (brokerAdmin/superAdmin)
	- `GET /api/admin/reports/pipeline` (brokerAdmin/superAdmin)
	- `GET /api/admin/audit-logs` (brokerAdmin/superAdmin)
	- `POST /api/jobs/leads/routing` (brokerAdmin/superAdmin)
	- `POST /api/jobs/leads/sla` (brokerAdmin/superAdmin)
- `POST /api/leads` auto-assigns to the best agent by location + current lead load.

## Step-by-Step Local Setup

1. Install dependencies.

```bash
cd web
npm install
```

2. Create local environment file.

```bash
cp .env.example .env.local
```

3. Update `.env.local` values.

```env
MONGODB_URI="mongodb+srv://username:password@cluster0.example.mongodb.net"
MONGODB_DB="advanced_real_estate"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
AUTH_SECRET="replace-with-a-random-32-char-secret"
LEAD_RESPONSE_SLA_MINUTES="30"
LEAD_RESPONSE_ESCALATION_MINUTES="60"
LEAD_SLA_DEDUPE_MINUTES="180"
```

4. Start the development server.

```bash
npm run dev
```

5. Verify API is up at `http://localhost:3000/api/health`.

## API Quick Checks

### Health

```bash
curl http://localhost:3000/api/health
```

### Search Listings

```bash
curl "http://localhost:3000/api/listings/search?city=Seattle&purpose=buy&minPrice=200000&maxPrice=1000000&page=1&limit=6"
```

### Create Lead

```bash
curl -X POST http://localhost:3000/api/leads \
	-H "Content-Type: application/json" \
	-d '{
		"fullName":"Alex Morgan",
		"email":"alex@example.com",
		"phone":"+1 555 0100",
		"interestType":"buy",
		"preferredLocation":"Belltown",
		"budgetMin":350000,
		"budgetMax":850000,
		"notes":"Need to move in within 60 days"
	}'
```

## Suggested Next Backend Steps

1. Add rate limiting and abuse protection middleware for public write endpoints.
2. Add API integration tests for transactions, commissions, messaging, and automation jobs.
3. Add stale listing freshness automation and ranking penalty jobs.
4. Add centralized metrics export for SLA breaches and routing outcomes.
5. Add monitoring dashboards for error rates, latency, and stage-conversion metrics.

## Commands

- `npm run dev`: run locally
- `npm run lint`: lint source code
- `npm run build`: production build
