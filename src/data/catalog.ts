import type React from 'react'
import { resolveCustomerAccountEmail, updateServiceOrderStatus } from '../lib/api'
import type { ShoeDocumentation } from '../components/OperationsModules'

export type Role = 'customer' | 'staff' | 'admin'

export type Service = {
  id: string
  title: string
  copy: string
  price: string
  numericPrice: number
  duration: string
  archived?: boolean
}

export type WizardBranch = {
  id: number
  name: string
  address: string
}

export type JobOrder = {
  id: string
  customer: string
  email: string
  shoe: string
  shoeBrand?: string
  shoeModel?: string
  service: string
  branch: string
  date: string
  time: string
  price: string
  status: 'Pending Assessment' | 'In Progress' | 'Quality Check' | 'Ready for Pickup' | 'Completed'
  stageIndex: number
  specialist: string
  assessed: boolean
  assessmentNotes?: string
  conditionTags?: string[]
  beforePhoto?: string
  afterPhoto?: string
  linkedToAccount?: boolean
  docs: ShoeDocumentation
}

export type ReviewItem = {
  id: string
  author: string
  service: string
  branch: string
  rating: number
  quote: string
  date: string
}

export type CustomerProfilePrefs = {
  name?: string
  phone?: string
  branch?: string
}

export const services: Service[] = [
  { id: '01', title: 'Basic Cleaning', copy: 'Exterior clean, midsole care, and freshening.', price: '₱350', numericPrice: 350, duration: '2-3 days', archived: false },
  { id: '02', title: 'Deep Cleaning', copy: 'Full upper, sole, insole, and lace deep clean.', price: '₱650', numericPrice: 650, duration: '3-5 days', archived: false },
  { id: '03', title: 'Restoration', copy: 'Color revival, de-yellowing, and repainting.', price: 'From ₱1,200', numericPrice: 1200, duration: '7-14 days', archived: false },
  { id: '04', title: 'Shoe Repair', copy: 'Sole reglue, stitching, and damage repair.', price: 'From ₱800', numericPrice: 800, duration: '5-10 days', archived: false },
  { id: '05', title: 'Shoe Protection', copy: 'Water and stain-repellent premium coating.', price: '₱280', numericPrice: 280, duration: '1 day', archived: false },
]

export const staffBranches: string[] = [
  'WashMyKicks - Pasig City',
  'WashMyKicks - San Juan City',
  'WashMyKicks - Quezon City',
  'WashMyKicks - Pateros',
  'WashMyKicks - Montalban, Rizal',
  'WashMyKicks - Morong, Rizal',
  'WashMyKicks - Bacoor, Cavite',
]

export const wizardBranches: WizardBranch[] = [
  { id: 1, name: 'WashMyKicks - Pasig City', address: 'West Capitol Dr., Brgy. Kapitolyo, Pasig City (Flagship Store)' },
  { id: 2, name: 'WashMyKicks - San Juan City', address: '300 Col. Bonny Serrano Ave., San Juan City' },
  { id: 3, name: 'WashMyKicks - Quezon City', address: 'Tomas Morato Ave. cor. Scout Lozano, Quezon City' },
  { id: 4, name: 'WashMyKicks - Pateros', address: '402 G. De Borja St., Brgy. Aguho, Pateros' },
  { id: 5, name: 'WashMyKicks - Montalban, Rizal', address: 'E. Rodriguez Hwy, Montalban, Rizal' },
  { id: 6, name: 'WashMyKicks - Morong, Rizal', address: '2nd Floor A5R Commercial Space Rental, Manila East Road, Morong, Rizal' },
  { id: 7, name: 'WashMyKicks - Bacoor, Cavite', address: 'Cerritos Trails Molino 3, Bacoor, Cavite' },
]

export const initialOrders: JobOrder[] = []

export const initialReviews: ReviewItem[] = [
  {
    id: 'r1',
    author: 'Angela M.',
    service: 'Restoration',
    branch: 'WashMyKicks - San Juan City',
    rating: 5,
    quote: 'Brought in my beat-up white AF1s at San Juan. Midsoles came back clean and the smell is gone.',
    date: 'March 18, 2026',
  },
  {
    id: 'r2',
    author: 'Jiro R.',
    service: 'Deep Cleaning',
    branch: 'WashMyKicks - Quezon City',
    rating: 5,
    quote: 'Got before-and-after photos of my Dunk Lows before pickup at Tomas Morato. Worth the ₱650.',
    date: 'March 15, 2026',
  },
  {
    id: 'r3',
    author: 'Kaye S.',
    service: 'Shoe Repair',
    branch: 'WashMyKicks - Pasig City',
    rating: 5,
    quote: 'Sole reglue on my Jordan 4s held up through three runs already. Quick turnaround at Pasig.',
    date: 'March 11, 2026',
  },
]

export const RBAC_PERMISSIONS: Record<
  Role,
  {
    allowed: string[]
    restricted: string[]
  }
> = {
  customer: {
    allowed: ['Homepage', 'Book Appointment', 'Track Order', 'Notifications', 'Service History', 'Reviews', 'Profile'],
    restricted: ['Inventory', 'Reports', 'User Management', 'Staff Assignment'],
  },
  staff: {
    allowed: [
      'Job Orders',
      'Assessments',
      'Documentation',
      'Status Updates',
      'Inventory',
      'Assigned Services',
      'Customers',
      'Notifications',
    ],
    restricted: ['System Settings', 'User Management', 'Revenue Reports'],
  },
  admin: {
    allowed: ['All Modules', 'Branches', 'Inventory', 'CRM', 'Job Orders', 'Reports', 'Audit Trail', 'User Management', 'Settings'],
    restricted: [],
  },
}

const CUSTOMER_PREFS_STORAGE_KEY = 'wmk-customer-prefs-v1'
const BRANCH_PREFIX_RE = /^wash\s*my\s*kicks\s*[\u2013-]\s*/i

export function formatBranchShortName(name: string): string {
  return String(name || '').replace(BRANCH_PREFIX_RE, '').trim()
}

export function sameBranch(a?: string, b?: string): boolean {
  const norm = (value?: string) => formatBranchShortName(value || '').replace(/,/g, '').toLowerCase()
  const left = norm(a)
  const right = norm(b)
  if (!left || !right) return false
  return left === right
}

export function loadCustomerProfilePrefs(email?: string): CustomerProfilePrefs | null {
  const key = (email || '').trim().toLowerCase()
  if (!key) return null
  try {
    const map = JSON.parse(localStorage.getItem(CUSTOMER_PREFS_STORAGE_KEY) || '{}')
    return map && typeof map === 'object' ? (map[key] as CustomerProfilePrefs) || null : null
  } catch {
    return null
  }
}

export function saveCustomerProfilePrefs(email: string, prefs: CustomerProfilePrefs): void {
  const key = (email || '').trim().toLowerCase()
  if (!key) return
  try {
    const map = JSON.parse(localStorage.getItem(CUSTOMER_PREFS_STORAGE_KEY) || '{}')
    const next = map && typeof map === 'object' ? { ...map, [key]: prefs } : { [key]: prefs }
    localStorage.setItem(CUSTOMER_PREFS_STORAGE_KEY, JSON.stringify(next))
  } catch {}
}

export function findBranchIdByName(branchName?: string): number {
  if (!branchName) return 1
  const match = wizardBranches.find((b) => sameBranch(b.name, branchName))
  return match ? match.id : 1
}

export async function applyOrderStatusUpdate({
  id,
  nextStatus,
  orders,
  setOrders,
  showToast,
  actorName,
}: {
  id: string
  nextStatus: JobOrder['status']
  orders: JobOrder[]
  setOrders: React.Dispatch<React.SetStateAction<JobOrder[]>>
  showToast: (msg: string) => void
  actorName?: string
}): Promise<void> {
  const stageMap: Record<JobOrder['status'], number> = {
    'Pending Assessment': 2,
    'In Progress': 3,
    'Quality Check': 4,
    'Ready for Pickup': 5,
    Completed: 5,
  }
  const targetOrder = orders.find((o) => o.id === id)
  setOrders((prev) =>
    prev.map((o) =>
      o.id === id
        ? {
            ...o,
            status: nextStatus,
            stageIndex: stageMap[nextStatus],
            specialist:
              actorName &&
              (!o.specialist ||
                o.specialist === 'Carlo Mendoza' ||
                o.specialist === 'Pending Specialist Assessment' ||
                o.specialist === 'Assigned Specialist')
                ? actorName
                : o.specialist,
          }
        : o
    )
  )

  const resolvedEmail = resolveCustomerAccountEmail(targetOrder?.email, targetOrder?.customer)
  showToast(
    nextStatus === 'Ready for Pickup'
      ? `Order ${id} marked Ready for Pickup. Sending notification email...`
      : `Order ${id} status updated to "${nextStatus}".`
  )

  const res = await updateServiceOrderStatus({
    orderNumber: id,
    nextStatus,
    customerEmail: resolvedEmail || targetOrder?.email,
    customerName: targetOrder?.customer,
    shoeName: targetOrder?.shoe,
    serviceName: targetOrder?.service,
    branchName: targetOrder?.branch,
    price: targetOrder?.price,
  })

  if (nextStatus === 'Ready for Pickup') {
    if (res.emailSent && res.sentTo) {
      showToast(`Order ${id} is Ready for Pickup. Email sent to ${res.sentTo} (${formatBranchShortName(targetOrder?.branch || '') || 'branch'}).`)
    } else if (!resolvedEmail) {
      showToast(`Order ${id} marked Ready for Pickup (no customer email on file).`)
    } else {
      showToast(`Order ${id} marked Ready for Pickup (email failed: ${res.emailError || 'SMTP error'}).`)
    }
  } else if (res.emailSent && res.sentTo) {
    showToast(`Order ${id} updated to "${nextStatus}". Email update sent to ${res.sentTo}.`)
  }
}
