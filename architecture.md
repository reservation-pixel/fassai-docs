# Bookends Hospitality — Technical Architecture

## 1. Architecture
Recommended architecture:

PWA Frontend → API → Application Services → PostgreSQL
                         ↓
                  Object Storage
                         ↓
              Notification/Email Service

## 2. Frontend
Recommended:
- React
- TypeScript
- Vite
- Tailwind CSS
- PWA service worker
- Responsive/mobile-first components

Responsibilities:
- UI
- Client-side validation
- Authentication state
- API communication
- Upload UX
- Document preview
- Notifications

## 3. Backend
Recommended:
- Node.js
- TypeScript
- Express or Fastify
- Prisma ORM

Modules:
- auth
- users
- roles
- brands
- outlets
- document-categories
- document-types
- documents
- document-versions
- notifications
- audit
- search

## 4. Database
PostgreSQL.

Core tables:
- organizations
- users
- roles
- permissions
- user_outlet_access
- brands
- outlets
- document_categories
- document_types
- documents
- document_versions
- notifications
- audit_logs

## 5. File Storage
Do not store PDF/image binaries directly in PostgreSQL.

Store files in object storage and keep:
- storage key
- original filename
- MIME type
- size
- checksum
- version
- uploaded_by

Use signed/private URLs for access.

## 6. Authentication
- Email/password
- Secure password hashing
- Short-lived access/session token
- Secure refresh/session strategy
- Password reset email
- Server-side role checks

## 7. Authorization
Every document request must verify:
1. authenticated user
2. organization membership
3. outlet access
4. permission for requested action

## 8. API Structure
Example:
- POST /auth/login
- POST /auth/forgot-password
- POST /auth/reset-password
- GET /brands
- POST /brands
- GET /outlets
- POST /outlets
- GET /documents
- POST /documents
- GET /documents/:id
- PATCH /documents/:id
- POST /documents/:id/replace
- GET /documents/:id/download
- GET /notifications
- GET /audit-logs

## 9. Background Jobs
Use a queue worker for:
- expiry reminders
- email notifications
- push notifications
- file processing
- scheduled compliance checks

## 10. Security
- HTTPS everywhere
- Rate limiting
- Input validation
- MIME/type validation
- File size limits
- Malware scanning where available
- Private object storage
- Signed URLs
- Audit logging
- Soft deletion
- Database backups

## 11. Deployment
PWA frontend can be deployed separately from the API. Backend, PostgreSQL, object storage, email, and worker services should be independently configurable through environment variables.

## 12. Observability
Track:
- API errors
- authentication failures
- upload failures
- job failures
- storage failures
- notification failures
- request latency
