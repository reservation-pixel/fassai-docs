# Bookends Hospitality — Mobile-First UI/UX Specification

## 1. Design Direction
Premium, clean, corporate hospitality aesthetic. The interface should feel like a modern compliance/productivity app rather than a generic file manager.

## 2. Primary Navigation
Bottom navigation:
- Home
- Outlets
- Documents
- More

A floating + button provides quick document upload.

## 3. Home
Header:
- Bookends Hospitality logo
- Notifications
- Profile

Content:
- Greeting
- Global search
- 4 KPI cards: Outlets, Documents, Expiring Soon, Expired
- Needs Attention card
- Recent Documents
- Quick Add action

## 4. Brands & Outlets
The Outlets tab lists the three brands — Capiche, Aiko, Beshak. Tapping a brand
shows its outlets; tapping an outlet opens its detail tabs.

Each brand card displays:
- Brand name and code
- Outlet count
- Total documents
- Valid / expiring / expired counts

Each outlet card displays:
- Outlet name
- Location
- Total documents
- Valid count
- Expiring count
- Expired count

Outlet detail tabs:
- Overview
- Documents
- Activity

## 5. Documents
- Search bar
- Status chips: All, Valid, Expiring, Expired
- Filter button
- Document cards with icon, type, outlet, expiry, status
- Sort by newest, expiry, name

## 6. Document Detail
Show:
- Document preview
- Name/type
- Outlet
- Document number
- Issue date
- Expiry date
- Status
- Uploaded by
- Uploaded date
- Download
- Share
- Replace
- Version history

## 7. Add Document
Fields:
- Document type
- Outlet
- Document name
- Issue date
- Expiry date
- File upload
- Notes

Actions:
- Upload from device
- Camera/scan
- Save

## 8. Expiry Screen
Sections:
- Expired
- Expiring within 30 days
- Expiring within 90 days
- Upcoming

## 9. Visual System
- Warm neutral background (#FAF8F5)
- White cards (#FFFFFF)
- Bookends blue accent (#00249C, sampled from the logo)
- Rounded cards, 14–18px
- Minimal shadows
- Strong typography
- 44px+ touch targets

Status:
- Green = Valid
- Orange = Expiring Soon
- Red = Expired
- Neutral = No Expiry

## 10. Responsive Rules
Mobile is the primary experience. Desktop expands the same information architecture into a sidebar/table layout without changing core workflows.

## 11. UX Principles
- Search before browsing.
- One-tap access to critical documents.
- Never hide expiry status.
- Minimize typing.
- Confirm destructive actions.
- Preserve context when opening documents.
- Optimize uploads for mobile.
