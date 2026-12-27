# WHCODE

WHCODE is a university-focused learning platform for LPU students. The current
release is scoped to **WHCODE Learn**.

## Architecture

- `frontend/` contains the React application, built by Vite and served by Express in production.
- `backend/` contains the Node.js and Express API, using JavaScript ES modules.
- MongoDB stores the academic hierarchy and learning resources:
  University → Course → Branch → Semester → Subject → Unit → Topic.
- Uploaded PDF files are stored on the backend's private filesystem; MongoDB
  stores their metadata.

The interface uses a light blush-and-white palette with warm-orange accents,
inspired by LPU UMS.

## Project structure

```text
WHCODE/
├── frontend/
│   ├── index.html                 # Vite HTML entry
│   └── src/
│       ├── main.jsx               # Mounts the React application
│       ├── App.jsx                # Session check and role-based view selection
│       ├── api.js                 # Shared JSON API client
│       ├── AuthPanel.jsx          # Sign-in, registration, and preview entry
│       ├── AdminPanel.jsx         # Admin management interface
│       ├── StudentWorkspace.jsx   # Student learning interface
│       ├── data/                  # Sample preview content
│       └── styles.css             # Application styles
└── backend/
    ├── src/
    │   ├── server.js              # Environment checks, MongoDB, HTTP startup
    │   ├── app.js                 # Express middleware and API route mounting
    │   ├── auth.js                # Authentication helpers and role guards
    │   ├── models.js              # Mongoose schemas and academic hierarchy
    │   ├── routes-auth.js         # Registration, login, session, profile
    │   ├── routes-academic.js     # Academic hierarchy endpoints
    │   ├── routes-students.js     # Admin student management
    │   ├── routes-resources.js    # Learning resources and PDF uploads
    │   ├── errors.js              # API error handling
    │   └── bootstrap-admin.js     # One-time first-admin setup
    └── test/                      # Backend API tests
```

## Application flow

1. Express serves the React build in production. During development Vite proxies `/api`
   requests to the backend at `http://localhost:4000`.
2. `App.jsx` checks `GET /api/auth/me` on startup. The backend verifies the
   HttpOnly session cookie and returns the signed-in user, if any.
3. Signed-out users see the authentication panel. They can sign in or register
   as students; the sample preview opens local demo content without an account.
4. The app selects the admin or student workspace from the user's role.
   Administrators manage the academic hierarchy, enroll students, and publish
   resources. Students browse resources within their assigned branch's academic
   hierarchy.
5. Frontend API calls go through `api.js` to Express. The backend applies
   security, CORS, body parsing, authentication, and role checks before
   calling route handlers. Handlers validate input, read or update MongoDB,
   and access private PDF storage when needed.
6. API results use a `{ "data": ... }` envelope; errors use an `{ "error": ... }`
   envelope. `api.js` unwraps successful results and surfaces API errors to the
   React interface.

The backend connects to MongoDB before it starts listening. Academic records
are linked through their parent IDs in this order:
`University → Course → Branch → Semester → Subject → Unit → Topic`. Student
accounts are assigned a branch and current semester by an administrator.

## Run locally

The frontend and backend run in separate terminals. Start MongoDB first.

### Backend

Copy `backend/.env.example` to `backend/.env`, then set a private MongoDB URI
and a random `JWT_SECRET` of at least 32 characters. Keep `.env` local.

```powershell
cd backend
npm install
npm test
npm run dev
```

Create the first administrator once by following the bootstrap instructions in
[`backend/README.md`](./backend/README.md). Administrators then create the
university hierarchy, assign student course details, and manage learning
resources through the admin panel. Student signup asks only for name, email,
and password.

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

The API health check is available at `http://localhost:4000/api/health`.
Frontend API requests are proxied to the local backend by Vite.

## Deploy one Render Web Service

Use the repository root on the existing Node Web Service. Keep the separate
Static Site intact. Send users to the Web Service URL once verified. Remove
any backend-only build filter so frontend changes also trigger deployments.

| Render setting | Value |
| --- | --- |
| Branch | `main` |
| Root Directory | Leave blank |
| Build Command | `npm ci --prefix backend && npm ci --prefix frontend --include=dev && npm run build --prefix frontend` |
| Start Command | `npm start --prefix backend` |
| Health Check Path | `/api/health/ready` |

Set these in the Web Service environment. Keep secrets out of Git and all
`VITE_*` variables. The frontend uses relative URLs and needs no environment file.

| Variable | Setting |
| --- | --- |
| NODE_ENV | `production` enables the built app and Secure cookies. |
| NODE_VERSION | `22.x` to use a patched Node 22 release. |
| PORT | Leave to Render. The development default is 4000. |
| MONGODB_URI | Private Atlas SRV URI with database name and URL-encoded credentials. Allow the service's outbound addresses in Atlas. |
| JWT_SECRET | A stable random secret of at least 32 characters. Changing it invalidates sessions. |
| CORS_ORIGINS | Leave unset for same-origin only. Optional comma-separated extra trusted origins must include scheme and port if nonstandard, without trailing slashes. Remove development and old Static Site origins. |
| UPLOAD_DIR | Leave unset for private `backend/uploads` or set to a private persistent disk mount such as `/var/data/whcode`. Keep outside `frontend/dist`. |
| MONGODB_DNS_SERVERS | Leave unset on Render. Development only, optional comma-separated resolvers for local SRV lookup issues. |

Express trusts one proxy hop on Render for HTTPS detection and login rate
limiting. Use HTTPS for all production browser tests. Open the Web Service
URL, sign in, refresh, and check that `/api/auth/me` returns the signed-in
user. Newly registered students need an admin to assign a branch and semester
before they can access course materials. Check a PDF download after enrollment.

### PDF persistence

Render Free storage is ephemeral. Restarts, spin-downs and redeploys can
erase PDFs while Atlas retains the metadata. Downloads then return
`FILE_NOT_FOUND`. Back up existing files before changing the deployment.
For durable storage with the current code, mount a paid persistent disk at
`UPLOAD_DIR` and restore the files with their stored names. Private object
storage is another option that requires a separate migration and code changes.

### Production checks on Windows

Build first so the static asset test runs. For the optional integration test,
start local MongoDB on port 27017. The test creates and removes a unique local
database and a temporary upload directory. It never uses the Atlas URI.

```powershell
npm run build --prefix frontend
$env:WHCODE_TEST_MONGO = "1"
npm test --prefix backend
Remove-Item Env:WHCODE_TEST_MONGO
```
