# WHCODE

WHCODE is a university-focused learning platform. The initial release is scoped
to **WHCODE Learn**; other product modules are out of scope.

## Architecture

- `frontend/` contains the React application, built and served with Vite.
- `backend/` contains the Node.js and Express API, using JavaScript ES modules.
- MongoDB will store learning content using the hierarchy
  University → Course → Branch → Semester → Subject → Unit → Topic → Notes.
- Frontend and backend are independently installable and runnable.

The frontend will use reusable UI components and feature-oriented Learn screens.
The backend will grow into route, controller, service, and model layers as
features are introduced. The visual direction takes cues from LPU UMS with a
light blush and white palette, warm-orange accents, and a sans-serif font.

## Development sequence

1. Establish the frontend and backend foundations.
2. Add university, course, branch, semester, and subject navigation.
3. Add unit/topic resources, written notes, and PDF notes.
4. Build the student dashboard and examination preparation experience.
5. Add admin content management.
6. Validate the product with tests, security hardening, and deployment setup.

## Run locally

In separate terminals:

```sh
cd backend
npm install
npm run dev
```

```sh
cd frontend
npm install
npm run dev
```

The API health check is available at `http://localhost:4000/api/health`.
