# CinePass Booking API

Node.js + Express + MongoDB/Mongoose starter for the movie ticket booking capstone.

## Requirements mapped to modules

- `User`, `Role`: signup, email verification, login, profile read/edit, profile picture.
- `Movie`: admin CRUD; public catalog includes theaters and show slots.
- `Theater`: admin creation and screen/show assignment; public movie-to-theater lookup.
- `Booking`: seat reservation/release, user history, booking summary email, admin reports.
- Theater screens contain embedded show slots. Each show has its own id, movie, start/end, capacity, and available seat count; bookings refer to the show id.

## Run locally

1. Install Node.js 20+ and run `npm install` in this directory.
2. Copy `.env.example` to `.env`, set a strong `JWT_SECRET`, and configure `MONGODB_URI`.
3. Set `GCS_BUCKET_NAME` and authenticate to Google Cloud Storage (see below).
4. Configure SMTP to send email. Without SMTP, development mode logs email content (including verification links) to the terminal.
5. Run `npm run dev` (or `npm start`). The API reference is at `http://localhost:5000/api-docs`; the raw OpenAPI document is at `http://localhost:5000/api-docs.json`. The health check is `GET /api/health`.

### Profile picture storage on GCS

Create a private Cloud Storage bucket and set its name in `GCS_BUCKET_NAME`. The API stores profile images in the bucket and keeps only the object name in MongoDB. It serves each picture through an authenticated API route, so the bucket does not need public access.

Grant the API's service account the `Storage Object User` role (`roles/storage.objectUser`) on this bucket. On Google Cloud, attach that service account to the runtime and the Storage client uses Application Default Credentials. For local development, install and initialize the Google Cloud CLI, then run `gcloud auth application-default login` as the same OS user that runs the API. Do not put a service account key in the repository or frontend.

### First admin setup

1. Start the API and create a normal account with `POST /api/auth/signup`.
2. Verify its email using the link sent by SMTP (or the development mail output).
3. Stop the API, then run `npm run admin:promote -- admin@example.com` from this folder. The script only promotes an existing verified account and does not accept passwords or expose a public bootstrap endpoint.
4. Restart the API and log in again to receive a token. Existing tokens resolve the current role from MongoDB on each request, so role changes take effect immediately for subsequent requests.

## API outline

Interactive request/response documentation for every current API route is served by Swagger UI at `/api-docs`. Use **Authorize** to enter the JWT returned from login; Swagger UI sends it as a Bearer token to protected routes. The machine-readable OpenAPI 3 document is available at `/api-docs.json`.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/signup` | Public | Create user; send verification email |
| POST | `/api/auth/verify-email` | Public | Verify `{ email, token }` |
| POST | `/api/auth/login` | Public | Login; returns bearer JWT |
| GET/PATCH | `/api/auth/profile` | User | Read/update profile; PATCH accepts multipart `profilePicture` |
| GET | `/api/auth/profile-picture` | User | Read the signed-in user's private GCS profile image |
| GET | `/api/movies` | Public | List movies with theater/show details |
| POST | `/api/movies` | Admin | Add movie |
| PATCH/DELETE | `/api/movies/:id` | Admin | Edit/deactivate movie |
| GET | `/api/movies/:id/theaters` | Public | List theaters and show times for a movie |
| GET | `/api/movies/:id/poster` | Public | Serve a movie poster stored in the private GCS bucket |
| POST | `/api/movies/:id/poster` | Admin | Upload a JPEG, PNG or WebP poster to GCS |
| POST | `/api/theaters` | Admin | Create theater with `name`, `location`, `numberOfScreens` |
| GET | `/api/theaters` | Admin | List active theaters and their screens/show slots |
| POST | `/api/theaters/:id/shows` | Admin | Assign `{ screenNumber, movieId, startsAt, endsAt, capacity }` |
| POST | `/api/bookings` | User | Book `{ movieId, theaterId, showId, ticketCount }` |
| GET | `/api/bookings/:id/ticket.pdf` | Booking owner or admin | Download the generated booking confirmation PDF |
| POST | `/api/bookings/:id/email-ticket` | Booking owner or admin | Email the ticket PDF again |
| POST | `/api/bookings/:id/cancel` | Booking owner | Cancel and release seats |
| GET | `/api/bookings/history` | User | Booking history |
| POST | `/api/bookings/email-summary` | User | Email booking summary |
| GET | `/api/bookings/reports/movies` | Admin | Confirmed ticket totals by movie |
| GET | `/api/bookings/reports/theaters` | Admin | Confirmed tickets by theater/movie/show |
| GET | `/api/admin/users` | Admin | Paginated user list; optional `role`, `verified`, `search`, `page`, `limit` filters |
| PATCH | `/api/admin/users/:id/role` | Admin | Change a verified user's role with `{ "role": "admin" }` or `{ "role": "user" }` |

Protected routes use `Authorization: Bearer <token>`. Public signup always assigns the user role. Only admins can list accounts or change roles; admin assignment requires a verified email, self-role changes are blocked, and API demotion is blocked for the last admin. Role management supports only the two roles in the brief (`user` and `admin`).

When a booking is created, the API generates a one-page PDF confirmation and emails it as an attachment. If SMTP is not configured or mail delivery fails, the booking remains confirmed and the response indicates that the PDF can be downloaded from the UI or emailed again. The booking API currently confirms seat reservations only; it does not charge payment or represent a payment transaction. Configure `MAIL_FROM` to an address authorized by your SMTP provider.

## Scope and next decisions

This is a working starter, not a production deployment. It intentionally leaves out payments, seat maps, password reset, refresh tokens, email resend, booking cancellation windows/refunds, and external image storage. Admin role changes check the current admin count; for multi-instance deployments where concurrent role changes must enforce the last-admin rule strictly, move role changes into a MongoDB transaction on a replica set. Seat counts are guarded by an atomic conditional MongoDB update; booking write plus seat decrement are compensated on insert failure. For strict multi-document consistency under concurrent cancellation/failure, use a MongoDB replica set and transactions. Decide whether capacity alone is enough or you need per-seat selection and how show times/time zones should be represented.
