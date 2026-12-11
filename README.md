# EventHub: Event Management & Registration Platform

A full-stack platform where organizations create events, design a branded landing page, build a custom
registration form, sell seats in ticket categories, and manage participants. Visitors register on a public
page and receive a confirmation email with a unique registration ID.

## Features

| Module | What it does |
|---|---|
| Organization auth | Sign up with logo and phone, log in, JWT-secured API |
| Dashboard | Stats (events, upcoming, published, drafts, closed, registrations) and searchable event list |
| Events | Create events with banner and logo, draft/published/closed lifecycle, delete |
| Landing page builder | Sections (About, Schedule, Speakers, Sponsors, Venue, FAQs, Contact), up/down reordering, theme color and font, live preview |
| Registration form builder | Text, number, dropdown, radio, checkbox and date fields with required toggle, live preview |
| Ticket categories | Capacity plus registration start/end window per category |
| Public event page | `/event/:slug`, dynamic form, validation, atomic seat booking, confirmation screen |
| Email | Confirmation email with the registration ID, sent after the booking commits |
| Participants | Table with search, ticket and date filters, pagination, answers view and CSV export |

## Tech stack

- **Backend:** Java 17, Spring Boot 3.3, Spring Security (JWT), Spring Data JPA, Spring Mail, MySQL (PostgreSQL supported), local file storage
- **Frontend:** React 18 (Vite), Tailwind CSS 4, Axios, React Router 6

## Prerequisites

- JDK 17 or newer, Maven 3.9+ (IntelliJ bundles one)
- Node.js 18 or 20 LTS
- MySQL 8 running locally (or PostgreSQL)

## Quick start

### 1. Backend

```bash
cd backend
cp .env.example .env        # then edit DB_PASSWORD and JWT_SECRET
mvn spring-boot:run
```

The API starts on http://localhost:8080. Tables are created automatically on first start
(`spring.jpa.hibernate.ddl-auto=update`), and with MySQL the database itself is created too.
Run the app from the `backend` folder so it finds `backend/.env`.

### 2. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open http://localhost:5173.

## Environment variables

Backend (`backend/.env`, see `backend/.env.example`):

| Variable | Default | Purpose |
|---|---|---|
| `DB_URL` | local MySQL `eventhub` | JDBC URL |
| `DB_USERNAME` / `DB_PASSWORD` | `root` / `root` | Database credentials |
| `JWT_SECRET` | dev placeholder | HMAC signing key, **min 32 characters, change it** |
| `JWT_EXPIRATION_MS` | `86400000` | Token lifetime (24h) |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173` | Allowed browser origins |
| `FRONTEND_URL` | `http://localhost:5173` | Base URL used in email links |
| `UPLOAD_DIR` | `./uploads` | Where images are stored |
| `MAIL_HOST` / `MAIL_PORT` | `smtp.gmail.com` / `587` | SMTP server |
| `MAIL_USERNAME` / `MAIL_PASSWORD` | empty | SMTP login. **Empty = emails are logged to the console, not sent** |
| `MAIL_FROM` | empty | Optional "From" address |

Frontend (`frontend/.env`): `VITE_API_URL` is the backend base URL.

## Try it end to end

1. Sign up an organization at `/signup` (logo optional) and log in.
2. **Create event**, then open **Registration setup**: add a ticket category (set a window that is open now) and a few form questions.
3. Optional: **Customize page** to change colors, fonts and sections, then Save.
4. Open **Manage** and click **Publish** (needs at least one ticket category).
5. Open **View public page**, register, and note the registration ID (`EVT-XXXXXXXX`).
6. Back in **Manage**: see the participant, filter it, and **Export CSV**.

## Project structure

```
eventhub/
├── backend/src/main/java/com/eventhub/
│   ├── config/        Security, CORS, static uploads, async
│   ├── controller/    REST controllers (thin)
│   ├── dto/           Request/response records and JSON configs
│   ├── entity/        JPA entities
│   ├── exception/     Typed exceptions and one global handler
│   ├── repository/    Spring Data repositories (ownership-scoped queries)
│   ├── security/      JWT service, filter, SecurityUtils
│   └── service/       Business logic
└── frontend/src/
    ├── api/           Axios instance and API modules
    ├── components/    UI building blocks (landing, registration, manage, public)
    ├── context/       Auth state
    ├── landing/       Landing page config, theme helpers
    ├── pages/         Route pages
    ├── registration/  Form definition helpers and answer validation
    └── utils/         Formatting, dates, CSV
```

## API overview

Public (no login):

| Method | Path | Description |
|---|---|---|
| POST | `/api/auth/signup`, `/api/auth/login` | Organization sign-up (multipart) and login |
| GET | `/api/public/events/{slug}` | Public page data (published or closed events only) |
| POST | `/api/public/events/{slug}/registrations` | Register a visitor |

Organization (JWT required):

| Method | Path | Description |
|---|---|---|
| GET | `/api/organizations/me` | Current organization |
| GET | `/api/dashboard/stats` | Dashboard counts |
| GET, POST | `/api/events` | List / create (multipart) |
| GET, DELETE | `/api/events/{id}` | Read / delete event and everything under it |
| PATCH | `/api/events/{id}/status` | Publish, close, unpublish |
| GET, PUT | `/api/events/{id}/landing-page` | Landing page config |
| POST | `/api/events/{id}/landing-page/images` | Upload a landing page image |
| GET, PUT | `/api/events/{id}/registration-form` | Custom form definition |
| GET, POST | `/api/events/{id}/ticket-categories` | List / create tickets |
| PUT, DELETE | `/api/events/{id}/ticket-categories/{categoryId}` | Update / delete a ticket |
| GET | `/api/events/{id}/participants` | Registrations with answers |

## Security design

- **Tenant identity comes only from the JWT.** `SecurityUtils.currentOrganizationId()` is the single source of the organization; no endpoint or DTO accepts an organization ID from the client.
- **Ownership-scoped queries.** Events are always loaded with `id AND organization_id`; ticket categories with `id AND event_id`. Someone else's event returns **404**, so IDs cannot be probed.
- **Public endpoints are separate** (`/api/public/**`), hide draft events, and re-validate everything server-side.
- **Passwords** are hashed with BCrypt. JWT secret must be 32+ characters.
- **Uploads:** only PNG/JPEG/WebP, max 5MB, content checked by magic bytes, server-generated filenames.
- **Landing page JSON** is validated against an allow-list: unknown fields rejected, lengths capped, links limited to http(s), images limited to uploaded files. React escapes all text.
- **CSV export** neutralizes spreadsheet formula injection (cells starting with `= + - @`).

## Key design decisions

- **JSON configs for flexible content.** The landing page and registration form are stored as validated JSON (one row per event). Field IDs are permanent, so answers stay linked to the right question even when labels change.
- **Race-free seat booking.** `UPDATE ticket_categories SET registered_count = registered_count + 1 WHERE id = ? AND registered_count < capacity` is atomic, so capacity can never be exceeded. The registration row is created in the same transaction; any failure releases the seat.
- **Email after commit.** The confirmation email is sent by an `@Async` `@TransactionalEventListener(AFTER_COMMIT)`, so a mail failure can never undo a registration.
- **One registration per email per event**, enforced by a database unique constraint as well as a friendly pre-check.

## Known limitations and next steps

- Schema is managed by Hibernate `ddl-auto=update`. For production use a migration tool such as Flyway.
- The participant list loads up to 10,000 rows and filters/exports in the browser. For very large events, add server-side pagination and a streaming export.
- The JWT is stored in `localStorage`. A production setup could use httpOnly cookies with refresh tokens.
- No rate limiting or CAPTCHA on the public registration endpoint.
- Uploaded files use local disk. A cloud bucket (S3, GCS) would be needed for multiple servers.
- Ticket categories have no price or payment flow.
- Automated tests are not included yet; the highest-value ones would cover `RegistrationService` (capacity and duplicates) and `LandingPageValidator`.

## Troubleshooting

| Problem | Fix |
|---|---|
| `Access denied for user 'root'` | Set `DB_PASSWORD` in `backend/.env` |
| `Communications link failure` | Start MySQL |
| `app.jwt.secret must be at least 32 bytes` | Use a longer `JWT_SECRET` |
| Browser CORS error | Check `CORS_ALLOWED_ORIGINS` matches the frontend URL exactly |
| Emails not arriving | Without `MAIL_USERNAME` they are only logged. For Gmail use an App Password |
| Frontend ignores `.env` changes | Restart `npm run dev` |
| Public page says "Event not found" | The event is still a draft: publish it from **Manage** |