# Meet My Teacher

First implementation milestone: responsive marketing landing page and separate sign-in and sign-up screens, based on the Figma reference.

## Run locally

```sh
npm install
npm run dev
```

The Vite app runs at `http://localhost:5173`. The Express API runs separately at `http://localhost:3001`.

## Connect MongoDB Atlas

1. In Atlas, create a free cluster and a database user. Add your current IP under **Network Access**.
2. Copy the Node.js connection string from **Connect → Drivers** and replace its password placeholder with the database user's password. If the password contains special characters, URL-encode them.
3. Copy `.env.example` to `.env` and set `MONGODB_URI` to that connection string. Set `JWT_SECRET` to a random secret at least 32 characters long. Keep `.env` private; it is ignored by Git.
4. In one terminal run `npm run dev:server`; in another run `npm run dev`.
5. Visit `http://localhost:3001/api/health`. A connected database reports `{ "status": "ok", "database": "connected" }`.

Sign-up and sign-in use the API at `/api/auth`. Passwords are hashed before storing, and the API returns an HTTP-only session cookie. New users can register as students or teachers; admin is not a public sign-up option. Successful registration and regular sign-in open `/dashboard`.

## Admin access

1. Create the account that will become the administrator through the regular sign-up page.
2. From the project terminal, promote that existing account: `npm run admin:promote -- your-email@example.com`.
3. Sign in at `http://localhost:5173/admin/login`. Admin users go to `/admin`; the server checks the role on the protected overview endpoint.

The admin dashboard currently shows account totals by role. Student and teacher dashboards are starter pages; their learning and teaching features still need to be built.
