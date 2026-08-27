/**
 * Initial data: the organisation, its three brands, and the document catalogue
 * from prd.md §6. Outlets are intentionally NOT seeded — real locations get
 * added through the app rather than guessed at here.
 */
import type { Brand, DocumentCategory, DocumentType, Organization, Settings, User } from './types'

export const ORG_ID = 'org_bookends'
export const ROOT_USER_ID = 'usr_owner'

export const seedOrganization: Organization = {
  id: ORG_ID,
  name: 'Bookends Hospitality',
  legalName: 'Bookends Hospitality',
  createdAt: new Date(0).toISOString(),
}

export const seedSettings: Settings = {
  orgId: ORG_ID,
  warningWindowDays: 30,
  maxUploadMb: 15,
}

/** The three brands. Outlets at different locations sit under each. */
export const seedBrands: Brand[] = [
  { id: 'brand_capiche', orgId: ORG_ID, name: 'Capiche', code: 'CAP', cuisine: 'Italian & European', sortOrder: 1, archived: false, createdAt: new Date(0).toISOString() },
  { id: 'brand_aiko', orgId: ORG_ID, name: 'Aiko', code: 'AIK', cuisine: 'Pan-Asian & Japanese', sortOrder: 2, archived: false, createdAt: new Date(0).toISOString() },
  { id: 'brand_beshak', orgId: ORG_ID, name: 'Beshak', code: 'BSK', cuisine: 'Bar & Kitchen', sortOrder: 3, archived: false, createdAt: new Date(0).toISOString() },
]

export const seedUser: User = {
  id: ROOT_USER_ID,
  orgId: ORG_ID,
  name: 'Owner',
  email: 'reservation.bookends@gmail.com',
  role: 'super_admin',
  outletAccess: [],
  active: true,
  createdAt: new Date(0).toISOString(),
}

/** prd.md §6 */
export const seedCategories: DocumentCategory[] = [
  { id: 'cat_licence', name: 'Licences', icon: 'badge', sortOrder: 1 },
  { id: 'cat_tax', name: 'Tax', icon: 'receipt', sortOrder: 2 },
  { id: 'cat_safety', name: 'Safety', icon: 'shield', sortOrder: 3 },
  { id: 'cat_property', name: 'Property', icon: 'building', sortOrder: 4 },
  { id: 'cat_company', name: 'Company', icon: 'briefcase', sortOrder: 5 },
  { id: 'cat_employee', name: 'Employee', icon: 'users', sortOrder: 6 },
  { id: 'cat_other', name: 'Other', icon: 'folder', sortOrder: 7 },
]

type T = Omit<DocumentType, 'id'> & { id: string }

export const seedDocumentTypes: T[] = [
  // Licences — the outlet-level statutory core.
  { id: 'dt_fssai', categoryId: 'cat_licence', name: 'FSSAI Licence', expires: true, defaultValidityMonths: 12, defaultScope: 'outlet', statutory: true },
  { id: 'dt_trade', categoryId: 'cat_licence', name: 'Trade Licence', expires: true, defaultValidityMonths: 12, defaultScope: 'outlet', statutory: true },
  { id: 'dt_eating', categoryId: 'cat_licence', name: 'Eating House Licence', expires: true, defaultValidityMonths: 12, defaultScope: 'outlet', statutory: true },
  { id: 'dt_shop', categoryId: 'cat_licence', name: 'Shop & Establishment', expires: true, defaultValidityMonths: 12, defaultScope: 'outlet', statutory: true },
  { id: 'dt_liquor', categoryId: 'cat_licence', name: 'Liquor Licence', expires: true, defaultValidityMonths: 12, defaultScope: 'outlet', statutory: true },
  { id: 'dt_music', categoryId: 'cat_licence', name: 'Music / PPL Licence', expires: true, defaultValidityMonths: 12, defaultScope: 'outlet', statutory: false },
  { id: 'dt_signage', categoryId: 'cat_licence', name: 'Signage Licence', expires: true, defaultValidityMonths: 12, defaultScope: 'outlet', statutory: false },

  // Tax
  { id: 'dt_gst', categoryId: 'cat_tax', name: 'GST Registration', expires: false, defaultScope: 'organization', statutory: true },
  { id: 'dt_pan', categoryId: 'cat_tax', name: 'PAN', expires: false, defaultScope: 'organization', statutory: true },
  { id: 'dt_tan', categoryId: 'cat_tax', name: 'TAN', expires: false, defaultScope: 'organization', statutory: true },
  { id: 'dt_ptax', categoryId: 'cat_tax', name: 'Professional Tax', expires: true, defaultValidityMonths: 12, defaultScope: 'outlet', statutory: true },

  // Safety
  { id: 'dt_firenoc', categoryId: 'cat_safety', name: 'Fire NOC', expires: true, defaultValidityMonths: 12, defaultScope: 'outlet', statutory: true },
  { id: 'dt_firecert', categoryId: 'cat_safety', name: 'Fire Safety Certificate', expires: true, defaultValidityMonths: 12, defaultScope: 'outlet', statutory: true },
  { id: 'dt_health', categoryId: 'cat_safety', name: 'Health / Sanitary Certificate', expires: true, defaultValidityMonths: 12, defaultScope: 'outlet', statutory: true },
  { id: 'dt_pest', categoryId: 'cat_safety', name: 'Pest Control Certificate', expires: true, defaultValidityMonths: 3, defaultScope: 'outlet', statutory: false },
  { id: 'dt_electrical', categoryId: 'cat_safety', name: 'Electrical Safety Certificate', expires: true, defaultValidityMonths: 12, defaultScope: 'outlet', statutory: true },
  { id: 'dt_water', categoryId: 'cat_safety', name: 'Water Test Report', expires: true, defaultValidityMonths: 6, defaultScope: 'outlet', statutory: false },
  { id: 'dt_lift', categoryId: 'cat_safety', name: 'Lift / Equipment Certificate', expires: true, defaultValidityMonths: 12, defaultScope: 'outlet', statutory: false },

  // Property
  { id: 'dt_lease', categoryId: 'cat_property', name: 'Rent / Lease Agreement', expires: true, defaultValidityMonths: 36, defaultScope: 'outlet', statutory: false },
  { id: 'dt_noc_owner', categoryId: 'cat_property', name: 'Owner NOC', expires: false, defaultScope: 'outlet', statutory: false },
  { id: 'dt_property_tax', categoryId: 'cat_property', name: 'Property Tax Receipt', expires: true, defaultValidityMonths: 12, defaultScope: 'outlet', statutory: false },

  // Company
  { id: 'dt_incorp', categoryId: 'cat_company', name: 'Certificate of Incorporation', expires: false, defaultScope: 'organization', statutory: true },
  { id: 'dt_moa', categoryId: 'cat_company', name: 'MOA / AOA', expires: false, defaultScope: 'organization', statutory: true },
  { id: 'dt_board', categoryId: 'cat_company', name: 'Board Resolution', expires: false, defaultScope: 'organization', statutory: false },
  { id: 'dt_udyam', categoryId: 'cat_company', name: 'Udyam / MSME Registration', expires: false, defaultScope: 'organization', statutory: false },
  { id: 'dt_trademark', categoryId: 'cat_company', name: 'Trademark Registration', expires: true, defaultValidityMonths: 120, defaultScope: 'brand', statutory: false },

  // Employee
  { id: 'dt_pf', categoryId: 'cat_employee', name: 'PF Registration', expires: false, defaultScope: 'organization', statutory: true },
  { id: 'dt_esic', categoryId: 'cat_employee', name: 'ESIC Registration', expires: false, defaultScope: 'organization', statutory: true },
  { id: 'dt_food_handler', categoryId: 'cat_employee', name: 'Food Handler Medical Certificate', expires: true, defaultValidityMonths: 12, defaultScope: 'outlet', statutory: true },
  { id: 'dt_training', categoryId: 'cat_employee', name: 'FoSTaC / Training Certificate', expires: true, defaultValidityMonths: 24, defaultScope: 'outlet', statutory: false },

  // Other
  { id: 'dt_insurance', categoryId: 'cat_other', name: 'Insurance Policy', expires: true, defaultValidityMonths: 12, defaultScope: 'outlet', statutory: false },
  { id: 'dt_vendor', categoryId: 'cat_other', name: 'Vendor Agreement', expires: true, defaultValidityMonths: 12, defaultScope: 'outlet', statutory: false },
  { id: 'dt_contract', categoryId: 'cat_other', name: 'Contract', expires: true, defaultValidityMonths: 12, defaultScope: 'outlet', statutory: false },
  { id: 'dt_misc', categoryId: 'cat_other', name: 'Miscellaneous', expires: false, defaultScope: 'outlet', statutory: false },
]
