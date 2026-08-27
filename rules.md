# Bookends Hospitality — Business & System Rules

## 1. Organization Rules
- Every user belongs to an organization.
- Every outlet belongs to an organization.
- Users cannot access another organization's data.
- Outlet access must be explicitly authorized for non-admin users.

## 2. Document Rules
- Every document must have a document type.
- Outlet-specific documents must have an outlet.
- Document names cannot be empty.
- Uploaded files must pass file type and size validation.
- Documents should be versioned when replaced.
- Replacing a document must not destroy the previous version.
- Archived documents remain available to authorized users.

## 3. Expiry Rules
If expiry date is present:
- Expired: expiry date is before today.
- Expiring Soon: expiry is within the configured warning window.
- Valid: expiry is outside the warning window.
- No Expiry: expiry date is intentionally absent.

Default warning milestones:
- 30 days
- 15 days
- 7 days
- 1 day
- On expiry

The system must calculate status from the expiry date rather than relying on manually entered status.

## 4. Notification Rules
- Send notifications only to authorized users.
- Do not repeatedly send the same milestone notification.
- Record notification delivery state.
- Failed notifications should be retryable.
- Admins should receive organization-level compliance alerts.
- Outlet managers should receive alerts only for assigned outlets.

## 5. Role Rules
### Super Admin
Full organization access including users, outlets, documents, settings, and audit logs.

### Admin
Manage outlets, users where permitted, documents, document types, notifications, and reports.

### Outlet Manager
Access assigned outlet(s), upload/update documents, and view compliance status.

### Staff
View/download permitted documents and upload only where explicitly granted.

### Viewer/Auditor
Read-only access.

## 6. Deletion Rules
- Prefer archive/soft delete over permanent deletion.
- Permanent deletion requires elevated permission.
- Deleted records must remain represented in audit history.

## 7. Audit Rules
Log:
- Login/logout
- Failed login
- Upload
- Update
- Replace
- Download
- Share
- Archive
- Delete
- Restore
- Permission changes
- User changes
- Outlet changes

Audit entries must include actor, action, target, timestamp, and relevant metadata.

## 8. Upload Rules
Allowed initial formats:
- PDF
- JPG/JPEG
- PNG

The server must validate file type independently of the filename extension.

## 9. Sharing Rules
- Documents must never become publicly accessible by default.
- Shared/download URLs should be temporary and signed.
- Users can share only documents they are authorized to view.

## 10. Data Integrity
- Use foreign keys.
- Use transactions for multi-table operations.
- Prevent orphan document records.
- Preserve document versions.
- Store timestamps in UTC and render in the user's configured timezone.

## 11. Mobile Rules
- All primary actions must be reachable by touch.
- Upload must work smoothly on mobile browsers.
- Forms should minimize typing.
- Camera/scan upload should be supported where possible.
- PWA must remain usable on iPhone Safari after installation.

## 12. Compliance Principle
The system is a source of operational records, not a replacement for the issuing authority. Users remain responsible for ensuring uploaded documents are genuine, current, and applicable to the relevant outlet.
