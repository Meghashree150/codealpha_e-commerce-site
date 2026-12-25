# Oaklane Living

A complete Node.js storefront for home goods. The frontend uses plain HTML, CSS and JavaScript. Express serves the storefront and JSON API. SQLite stores products, users, sessions, orders and order items.

## Run locally

Install Node.js 24 or newer, then run

```sh
npm ci
npm start
```

Open http://localhost:3000. The database is created automatically at `data/store.sqlite` and seeded with 25 products. Registration and orders persist across local restarts. To use another port, set `PORT` in your environment. On PowerShell, use `$env:PORT = "3001"` before starting.

## Features

- Responsive product catalog with category filtering, search and sorting
- Product details, stock-aware cart and persistent browser cart
- Registration, login, logout and account order history
- Server-calculated prices and shipping, atomic inventory updates and duplicate checkout protection
- Password hashing with scrypt, HTTP-only session cookies, request validation, security headers and login rate limiting

Checkout currently uses **pay on delivery**. No card payments are collected. Shipping is $8 below $150 and free at $150 or above. Prices are in USD. Product and interior photographs are locally stored Pexels stock images. They are representative images and should be replaced with photographs of the actual merchandise before a commercial launch. See `PHOTO_CREDITS.md`.

The dedicated sign-in and registration pages are available at `/login` and `/register`.
The sign-in form also creates an account for a new, valid email address with a password of 8–128 characters. Existing accounts require their saved password. Email ownership verification is not configured.

## Verify

```sh
npm test
```

The integration test uses an in-memory database and exercises registration, authentication, checkout, stock updates and duplicate requests.

## Deploy

### Render

The included `render.yaml` defines a Node web service with a persistent disk. Connect this repository to a Render Blueprint and review the paid starter service and disk costs before creating it. The service uses HTTPS and stores the database at `/var/data/store.sqlite`. Keep a single instance because SQLite lives on the attached disk. Configure backups for the disk.

### Docker

```sh
docker build -t northline-market .
docker run --rm -p 3000:3000 -v northline-data:/app/data -e NODE_ENV=development northline-market
```

The example uses development mode for local HTTP. For an internet-facing deployment, terminate HTTPS at a reverse proxy and use `NODE_ENV=production` so session cookies require HTTPS. Set `TRUST_PROXY=1` only when exactly one trusted reverse proxy sits in front of the app. Mount a persistent volume at `/app/data`.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| PORT | 3000 | HTTP listening port |
| HOST | 0.0.0.0 | Listening address |
| DATABASE_PATH | data/store.sqlite | SQLite database file |
| NODE_ENV | unset | Set to production behind HTTPS |
| TRUST_PROXY | unset | Set to 1 for one trusted proxy |

The catalog is seeded from `src/catalog.js` on startup. Existing products and inventory are preserved. Change existing records through a controlled database migration. The project has no admin dashboard or payment provider integration. Before a commercial launch, configure backups, legal and tax handling, transactional email and operational monitoring.
