import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { AppProvider, useApp } from './lib/store'
import { Spinner } from './components/ui'
import { Home } from './screens/Home'
import { Brands } from './screens/Brands'
import { BrandDetail } from './screens/BrandDetail'
import { OutletDetail } from './screens/OutletDetail'
import { Documents } from './screens/Documents'
import { DocumentDetail } from './screens/DocumentDetail'
import { AddDocument } from './screens/AddDocument'
import { Expiry } from './screens/Expiry'
import { Notifications } from './screens/Notifications'
import { More } from './screens/More'
import { Activity } from './screens/Activity'
import { People } from './screens/People'
import { DocumentTypes } from './screens/DocumentTypes'
import { Login } from './screens/Login'
import { ViewBrands } from './screens/view/ViewBrands'
import { ViewOutlets } from './screens/view/ViewOutlets'
import { ViewDocuments } from './screens/view/ViewDocuments'

function Gate() {
  const { loading } = useApp()
  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner label="Loading Bookends…" />
      </div>
    )
  }
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/brands" element={<Brands />} />
        <Route path="/brands/:brandId" element={<BrandDetail />} />
        <Route path="/outlets/:outletId" element={<OutletDetail />} />
        {/* Static segment before the :docId route so /documents/new is not read as an id. */}
        <Route path="/documents/new" element={<AddDocument />} />
        <Route path="/documents" element={<Documents />} />
        <Route path="/documents/:docId" element={<DocumentDetail />} />
        <Route path="/expiry" element={<Expiry />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/more" element={<More />} />
        <Route path="/activity" element={<Activity />} />
        <Route path="/people" element={<People />} />
        <Route path="/types" element={<DocumentTypes />} />
        <Route path="/login" element={<Login />} />
        {/* Read-only surface: brands → outlets → documents, each its own page. */}
        <Route path="/view" element={<ViewBrands />} />
        <Route path="/view/:brandId" element={<ViewOutlets />} />
        <Route path="/view/:brandId/:outletId" element={<ViewDocuments />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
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
