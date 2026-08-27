import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppProvider, useApp } from './lib/store'
import { Spinner } from './components/ui'
import { ViewBrands } from './screens/view/ViewBrands'
import { ViewOutlets } from './screens/view/ViewOutlets'
import { ViewDocuments } from './screens/view/ViewDocuments'

/* ---------------------------------------------------------------------------
 * The admin side is parked, not deleted.
 *
 * Everything below still lives in src/screens and still typechecks on every
 * build, so it cannot rot while it is out of the router. To bring it back:
 *   1. uncomment the imports and the <Route>s in the ADMIN block below,
 *   2. wrap the admin routes in <AppShell> again (it supplies the bottom nav
 *      and the add button, and is deliberately absent from the dashboard),
 *   3. move the dashboard back under a prefix if you want / to be the admin
 *      home again.
 *
 * import { AppShell } from './components/AppShell'
 * import { Home } from './screens/Home'
 * import { Brands } from './screens/Brands'
 * import { BrandDetail } from './screens/BrandDetail'
 * import { OutletDetail } from './screens/OutletDetail'
 * import { Documents } from './screens/Documents'
 * import { DocumentDetail } from './screens/DocumentDetail'
 * import { AddDocument } from './screens/AddDocument'
 * import { Expiry } from './screens/Expiry'
 * import { Notifications } from './screens/Notifications'
 * import { More } from './screens/More'
 * import { Activity } from './screens/Activity'
 * import { People } from './screens/People'
 * import { DocumentTypes } from './screens/DocumentTypes'
 * import { Login } from './screens/Login'
 * ------------------------------------------------------------------------- */

function Gate() {
  const { loading } = useApp()

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner label="Loading…" />
      </div>
    )
  }

  return (
    <Routes>
      {/* Public dashboard: brands → outlets → documents. Read-only throughout. */}
      <Route path="/" element={<ViewBrands />} />
      <Route path="/:brandId" element={<ViewOutlets />} />
      <Route path="/:brandId/:outletId" element={<ViewDocuments />} />

      {/* ADMIN — parked. Static segments would match ahead of /:brandId.
        <Route path="/admin" element={<AppShell><Home /></AppShell>} />
        <Route path="/admin/brands" element={<AppShell><Brands /></AppShell>} />
        <Route path="/admin/brands/:brandId" element={<AppShell><BrandDetail /></AppShell>} />
        <Route path="/admin/outlets/:outletId" element={<AppShell><OutletDetail /></AppShell>} />
        <Route path="/admin/documents/new" element={<AppShell><AddDocument /></AppShell>} />
        <Route path="/admin/documents" element={<AppShell><Documents /></AppShell>} />
        <Route path="/admin/documents/:docId" element={<AppShell><DocumentDetail /></AppShell>} />
        <Route path="/admin/expiry" element={<AppShell><Expiry /></AppShell>} />
        <Route path="/admin/notifications" element={<AppShell><Notifications /></AppShell>} />
        <Route path="/admin/more" element={<AppShell><More /></AppShell>} />
        <Route path="/admin/activity" element={<AppShell><Activity /></AppShell>} />
        <Route path="/admin/people" element={<AppShell><People /></AppShell>} />
        <Route path="/admin/types" element={<AppShell><DocumentTypes /></AppShell>} />
        <Route path="/admin/login" element={<Login />} />
      */}

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <Gate />
      </AppProvider>
    </BrowserRouter>
  )
}
