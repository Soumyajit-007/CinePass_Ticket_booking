# CinePass frontend

Next.js App Router + Tailwind CSS frontend for the CinePass movie booking API.

## Run with the API

1. From `Booking_Api`, configure `.env` and start MongoDB and the API with `npm run dev`.
2. From this folder, run `npm install`.
3. Copy `.env.local.example` to `.env.local`. Set `NEXT_PUBLIC_API_URL` if the backend is not at `http://localhost:5000/api`.
4. Run `npm run dev` and open `http://localhost:3000`.

The API `CLIENT_URL` should be `http://localhost:3000` so email verification links return to this app.

## Included screens

- Film catalogue with search and showtimes.
- Signup, email verification, and sign in.
- Ticket quantity booking, downloadable PDF confirmations, emailed ticket attachments, profile editing, booking history, cancellation, and emailed summaries.
- Admin overview, film create/edit/deactivate and poster upload, cinema and showtime management, user role changes, and booking reports.

The UI uses the existing API token as a browser session in local storage. This is appropriate for a capstone/demo; a production deployment should move auth into secure, HTTP-only cookies. Profile pictures are stored in a private GCS bucket and fetched through an authenticated API request.
