# Bookends Hospitality — Documents Hub PRD

## 1. Product Overview
A mobile-first web/PWA for Bookends Hospitality to centrally manage outlet-wise FSSAI licenses, statutory certificates, contracts, registrations, safety documents, tax documents, and other operational records.

## 2. Goals
- Centralize all outlet documents.
- Make documents searchable in seconds.
- Track issue and expiry dates.
- Automatically identify expired and expiring documents.
- Maintain outlet-wise compliance visibility.
- Control access through roles and permissions.
- Provide secure preview, download, upload, replacement, and audit history.

## 3. Primary Users
- Super Admin
- Admin
- Outlet Manager
- Staff
- Viewer/Auditor

## 4. Core Entities
Organization → Brands → Outlets → Document Categories → Document Types → Documents → Users → Notifications → Activity Logs.

Bookends Hospitality operates three brands — Capiche, Aiko and Beshak. Each brand
runs outlets in different locations, and documents attach at one of three scopes:

- **Outlet** — FSSAI, trade licence, fire NOC and the rest of the location-specific record.
- **Brand** — trademark and brand-wide agreements.
- **Organization** — incorporation, PAN/TAN, group insurance.

## 5. Core Features
### Authentication
- Login/logout
- Forgot password
- Password reset by email
- Session management
- Role-based authorization

### Brand & Outlet Management
- Create/edit/archive brands
- Create/edit/archive outlets under a brand
- Outlet name, code, address, contact information
- Outlet-specific document access

### Document Management
- Upload PDF/JPG/PNG
- Document metadata
- Preview
- Download
- Share
- Replace
- Archive
- Delete according to permission
- Version history

### Compliance
- Valid / Expiring Soon / Expired / No Expiry statuses
- 30/15/7/1-day reminders
- Expiry dashboard
- Outlet compliance summary

### Search & Filters
- Search by document name, outlet, document number
- Filter by category, type, status, expiry range, outlet

### Audit
Track upload, update, replacement, download, archive, delete, login, and permission changes.

## 6. Document Categories
- Licenses: FSSAI, Trade, Eating House, Shop & Establishment
- Tax: GST, PAN, TAN, Professional Tax
- Safety: Fire NOC, Fire Certificate, Health Certificate, Pest Control, Electrical Safety
- Property: Rent/Lease Agreements
- Company: Incorporation and statutory records
- Employee: Training and statutory records
- Other: Insurance, vendor agreements, contracts, miscellaneous

## 7. MVP Scope
1. Authentication
2. Dashboard
3. Outlet management
4. Document types
5. Upload and metadata
6. Document viewer
7. Search/filter
8. Expiry tracking
9. Notifications
10. Role-based access
11. Audit log

## 8. Non-Functional Requirements
- Mobile-first responsive UI
- PWA support
- HTTPS
- Fast initial load
- Secure file access
- Server-side authorization
- Database backups
- Validation for uploaded files
- Accessibility-friendly touch targets

## 9. Success Metrics
- Document retrieval under 10 seconds.
- 100% of documents mapped to an outlet or organization.
- Expiry alerts generated reliably.
- Zero unauthorized document access.
