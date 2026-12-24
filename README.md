# WHCODE

WHCODE is a university-focused learning platform for LPU students. The current
release is scoped to **WHCODE Learn**.

## Architecture

- `frontend/` contains the React application, built and served with Vite.
- `backend/` contains the Node.js and Express API, using JavaScript ES modules.
- MongoDB stores the academic hierarchy and learning resources:
  University → Course → Branch → Semester → Subject → Unit → Topic.

The interface uses a light blush-and-white palette with warm-orange accents,
inspired by LPU UMS.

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
