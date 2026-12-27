# WHCODE backend

Express 5 / ES modules API backed by MongoDB and Mongoose. No sample academic
records are seeded; academic paths must be created by an administrator.

## Setup

Use Node.js 22. See the [single-service deployment guide](../README.md#deploy-one-render-web-service). Copy `.env.example` to `.env`, set `MONGODB_URI`, a
random `JWT_SECRET` of at least 32 characters, and the exact comma-separated
frontend origins in `CORS_ORIGINS`. The API refuses to start without MongoDB or
a valid JWT secret, and waits for the database connection before listening.
`UPLOAD_DIR` defaults to `backend/uploads`; keep it on a persistent private
filesystem and outside any public static hosting directory.

```powershell
npm install
npm test
npm run dev
```

### First administrator (one time only)

Set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in the environment (or
temporarily in the local `.env`), then run:

```powershell
npm run bootstrap-admin
```

The command refuses to proceed if an admin already exists and uses a database
lock to prevent concurrent first-admin runs. Remove the bootstrap credentials
from the environment after it succeeds. Additional admin creation is not
available through public registration or the student-management API.

## API conventions

Successful responses use `{ "data": ... }`; errors use
`{ "error": { "code": "...", "message": "...", "details": ... } }`. Lists
return `{ "data": [] }`. IDs are JSON strings and Mongoose dates serialize as
ISO strings. Authentication is a signed eight-hour JWT in an HttpOnly,
SameSite=Lax cookie; HTTPS deployments set Secure. Logout increments
`tokenVersion`, invalidating the old cookie token. Browser CORS requires an
exact origin match and credentials. JSON bodies are capped at 1 MB.

### Authentication

- `POST /api/auth/register` — accepts only `name,email,password`; accounts are created as students without academic enrollment. An administrator assigns the student's branch and semester through student management. `role` and other extra fields are rejected.
- `POST /api/auth/login` — student login; `POST /api/auth/admin/login` — admin login. Login attempts are limited to 10 per 15 minutes per client.
- `POST /api/auth/logout`, `GET /api/auth/me`, `PATCH /api/auth/me` — authenticated. `me` returns `{data:{user:{id,name,email,role,studentId?,branchId?,currentSemester?}}}`. Self-updates may change name, email, password, school, and profile, but not role/enrollment.

### Academic data

Public reads: `GET /api/academic/universities`, then `courses?universityId=`,
`branches?courseId=`, `semesters?branchId=`, `subjects?semesterId=`,
`units?subjectId=`, and `topics?unitId=`. Items use `id,name,code?` plus the
explicit parent key (`universityId,courseId,branchId,semesterId,subjectId,unitId`)
appropriate to that entity; semester items also have `number,academicYear?`,
subjects may have `credits?`, and units/topics include `title` and optional
`order`. All collection reads return arrays, including when empty.

`GET /api/academic/me/path` requires a student session and returns
`{data:{university,course,branch,semester}}`, resolved from the user's branch
and current semester. Each path item includes `id,name,code?`; semester also
includes `number` and `academicYear?`. Missing/incomplete academic data returns
`404 ACADEMIC_PATH_NOT_FOUND`.

Admins manage academic records at
`GET/POST /api/admin/academic/:entity` and
`PATCH/DELETE /api/admin/academic/:entity/:id`, with entities
`universities,courses,branches,semesters,subjects,units,topics`. Parent IDs are
validated against the immediately preceding level. Deletion returns 409
`DEPENDENCY_EXISTS` while child records, resources, or student enrollments
depend on the record.

### Students and resources

Admin student management: `GET/POST /api/admin/students` and
`PATCH/DELETE /api/admin/students/:id`. Created and edited accounts remain
students; submitted passwords are hashed and hashes are never serialized.

Authenticated `GET /api/resources?subjectId=&unitId=&topicId=&type=&limit=`
sorts newest first (`limit` is optional, 1–100). Admins can read all matching
resources; students see resources only within their assigned branch.
Items include `id,type,title,body,subjectId,unitId,topicId,fileName,createdAt`,
with populated `subjectName`, `unitTitle`, and `topicTitle` where available.
Types: `note,pdf,important-question,previous-year-question,exam-prep`. Admin
writes use `POST/PATCH/DELETE /api/admin/resources[/:id]`.
Text notes require `body`; PDF resources require multipart field `file` and
are limited to 10 MB. Uploads are checked for PDF content and receive random
server-generated names; original paths are never used. Authenticated users
download PDFs through `GET /api/resources/:id/file`.

Health checks: `GET /api/health` reports live process/database state;
`GET /api/health/ready` returns 503 until MongoDB is ready.
