import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Footer, Header } from './components/LayoutChrome'
import {
  INITIAL_INVENTORY_RECORDS,
  createDefaultDocumentation,
  type InventoryRecord,
} from './components/OperationsModules'
import {
  initialReviews,
  loadCustomerProfilePrefs,
  sameBranch,
  services,
  staffBranches,
  type JobOrder,
  type ReviewItem,
  type Role,
  type Service,
} from './data/catalog'
import {
  fetchLiveProductionData,
  loadCachedProductionData,
  saveLiveProductionInventory,
  saveLiveProductionOrders,
  signOutSession,
  verifyPersistedSessionRole,
} from './lib/api'
import { AdminDashboard } from './pages/AdminDashboard'
import { RoleLogin } from './pages/AuthPages'
import { CustomerDashboard, type CustomerDashboardTab } from './pages/CustomerDashboard'
import {
  About,
  Branches,
  Home,
  PublicShoeBookingModule,
  Reviews,
  Services,
  Track,
} from './pages/PublicPages'
import { StaffDashboard } from './pages/StaffDashboard'
import './styles.css'

const ACTIVE_SESSION_STORAGE_KEY = 'wmk-active-session-v1'

type PersistedRoleSession = {
  role: Role
  userMeta: {
    name: string
    email: string
    employeeId?: string
    branch?: string
  }
}

function loadPersistedRoleSession(): PersistedRoleSession | null {
  try {
    const raw = localStorage.getItem(ACTIVE_SESSION_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (
      parsed &&
      (parsed.role === 'customer' || parsed.role === 'staff' || parsed.role === 'admin') &&
      parsed.userMeta
    ) {
      return parsed as PersistedRoleSession
    }
    return null
  } catch {
    return null
  }
}

function savePersistedRoleSession(session: PersistedRoleSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(ACTIVE_SESSION_STORAGE_KEY)
    } else {
      localStorage.setItem(ACTIVE_SESSION_STORAGE_KEY, JSON.stringify(session))
    }
  } catch {}
}

function getBasePathPrefix(): string {
  if (typeof window === 'undefined') return ''
  return window.location.pathname.startsWith('/WASHMYKICKS-WEB') ? '/WASHMYKICKS-WEB' : ''
}

function urlPathToPage(rawPathname: string): string {
  const prefix = getBasePathPrefix()
  let path = rawPathname
  if (prefix && path.startsWith(prefix)) {
    path = path.slice(prefix.length)
  }
  const clean = (path.replace(/\/+$/, '') || '/').toLowerCase()

  switch (clean) {
    case '/':
    case '/home':
    case '/index.html':
      return 'home'
    case '/services':
      return 'services'
    case '/track':
      return 'track'
    case '/branches':
      return 'branches'
    case '/book':
      return 'book'
    case '/reviews':
      return 'reviews'
    case '/about':
      return 'about'
    case '/login':
    case '/customer/login':
    case '/portals':
    case '/select-account':
      return 'login-customer'
    case '/staff/login':
    case '/staff':
      return 'login-staff'
    case '/admin/login':
    case '/admin':
      return 'login-admin'
    case '/customer/dashboard':
    case '/dashboard':
      return 'dashboard-customer'
    case '/staff/dashboard':
      return 'dashboard-staff'
    case '/admin/dashboard':
      return 'dashboard-admin'
    default:
      return 'home'
  }
}

function pageToUrlPath(pageKey: string): string {
  const prefix = getBasePathPrefix()
  let sub = '/'
  switch (pageKey) {
    case 'home':
      sub = '/'
      break
    case 'services':
      sub = '/services'
      break
    case 'track':
      sub = '/track'
      break
    case 'branches':
      sub = '/branches'
      break
    case 'book':
      sub = '/book'
      break
    case 'reviews':
      sub = '/reviews'
      break
    case 'about':
      sub = '/about'
      break
    case 'login':
    case 'login-customer':
    case 'portals':
      sub = '/login'
      break
    case 'login-staff':
      sub = '/staff/login'
      break
    case 'login-admin':
      sub = '/admin/login'
      break
    case 'dashboard-customer':
      sub = '/customer/dashboard'
      break
    case 'dashboard-staff':
      sub = '/staff/dashboard'
      break
    case 'dashboard-admin':
      sub = '/admin/dashboard'
      break
    default:
      sub = '/'
      break
  }
  if (!prefix) return sub
  return sub === '/' ? `${prefix}/` : `${prefix}${sub}`
}

function App() {
  const initialSavedSession = loadPersistedRoleSession()
  const initialRoutePage = (() => {
    if (typeof window === 'undefined') return 'home'
    const requested = urlPathToPage(window.location.pathname)
    if (requested === 'dashboard-customer' && initialSavedSession?.role !== 'customer') {
      return 'login-customer'
    }
    if (requested === 'dashboard-staff' && initialSavedSession?.role !== 'staff') {
      return 'login-staff'
    }
    if (requested === 'dashboard-admin' && initialSavedSession?.role !== 'admin') {
      return 'login-admin'
    }
    return requested
  })()

  const [page, setPageState] = useState(initialRoutePage)
  const [activeRole, setActiveRole] = useState<Role | null>(initialSavedSession?.role || null)
  const [preselectedBranchId, setPreselectedBranchId] = useState<number>(1)
  const [preselectedFromMap, setPreselectedFromMap] = useState<boolean>(false)
  const [customerInitialTab, setCustomerInitialTab] = useState<CustomerDashboardTab>('Dashboard')

  const [userMeta, setUserMeta] = useState<{
    name: string
    email: string
    employeeId?: string
    branch?: string
  }>(
    initialSavedSession?.userMeta || {
      name: 'Customer',
      email: '',
      employeeId: '',
      branch: staffBranches[0],
    }
  )

  const setPage = (nextPage: string) => {
    const normalized = nextPage === 'login' ? 'login-customer' : nextPage
    setPageState(normalized)
    if (typeof window !== 'undefined') {
      const targetUrl = pageToUrlPath(normalized)
      if (window.location.pathname !== targetUrl) {
        window.history.pushState({ page: normalized }, '', targetUrl)
      }
    }
  }

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (initialSavedSession?.role) {
      verifyPersistedSessionRole(initialSavedSession.role)
        .then((check) => {
          if (!check.valid && !check.unreachable) {
            savePersistedRoleSession(null)
            setActiveRole(null)
            setPageState((curr) =>
              curr.startsWith('dashboard-') ? `login-${initialSavedSession.role}` : curr
            )
          }
        })
        .catch(() => {})
    }
    const expectedUrl = pageToUrlPath(page)
    if (window.location.pathname !== expectedUrl) {
      window.history.replaceState({ page }, '', expectedUrl)
    }

    const handlePopState = () => {
      const session = loadPersistedRoleSession()
      const requested = urlPathToPage(window.location.pathname)
      if (requested === 'dashboard-customer' && session?.role !== 'customer') {
        setPageState('login-customer')
        window.history.replaceState({ page: 'login-customer' }, '', pageToUrlPath('login-customer'))
        return
      }
      if (requested === 'dashboard-staff' && session?.role !== 'staff') {
        setPageState('login-staff')
        window.history.replaceState({ page: 'login-staff' }, '', pageToUrlPath('login-staff'))
        return
      }
      if (requested === 'dashboard-admin' && session?.role !== 'admin') {
        setPageState('login-admin')
        window.history.replaceState({ page: 'login-admin' }, '', pageToUrlPath('login-admin'))
        return
      }
      setPageState(requested)
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const [orders, setOrders] = useState<JobOrder[]>(() => {
    const cached = loadCachedProductionData()
    return cached.orders.map((o: Partial<JobOrder>) => ({
      ...(o as JobOrder),
      docs: o.docs || createDefaultDocumentation(),
    }))
  })
  const [reviews, setReviews] = useState<ReviewItem[]>(initialReviews)
  const [inventory, setInventory] = useState<InventoryRecord[]>(() => {
    const cached = loadCachedProductionData()
    return cached.inventory.length > 0 ? (cached.inventory as InventoryRecord[]) : INITIAL_INVENTORY_RECORDS
  })
  const [servicesCatalog, setServicesCatalog] = useState<Service[]>(services)

  useEffect(() => {
    fetchLiveProductionData(activeRole === 'customer' ? userMeta.email : undefined)
      .then((live) => {
        if (live.orders.length > 0) {
          const staffUsers = (live.users || []).filter((u) =>
            String(u.role || '').toLowerCase().includes('staff')
          )
          setOrders(
            live.orders.map((o: Partial<JobOrder>) => {
              let resolvedSpec = o.specialist
              if (
                !resolvedSpec ||
                resolvedSpec === 'Carlo Mendoza' ||
                resolvedSpec === 'Assigned Specialist'
              ) {
                const branchStaff =
                  staffUsers.find((s) => sameBranch(s.branch, o.branch)) || staffUsers[0]
                if (o.assessed || o.assessmentNotes || o.status !== 'Pending Assessment') {
                  resolvedSpec = branchStaff?.name || 'Branch Specialist'
                } else {
                  resolvedSpec = branchStaff?.name || 'Pending Specialist Assessment'
                }
              }
              return {
                ...(o as JobOrder),
                specialist: resolvedSpec,
                docs: o.docs || createDefaultDocumentation(),
              }
            })
          )
        }
        if (live.inventory.length > 0) {
          setInventory(live.inventory as InventoryRecord[])
        }
      })
      .catch(() => {})
  }, [activeRole, userMeta.email])

  useEffect(() => {
    if (orders.length > 0) saveLiveProductionOrders(orders)
  }, [orders])

  useEffect(() => {
    if (inventory.length > 0) saveLiveProductionInventory(inventory)
  }, [inventory])

  const handleBookBranchFromMap = (_branchName: string, branchId: number) => {
    setPreselectedBranchId(branchId)
    setPreselectedFromMap(true)
    if (activeRole === 'customer') {
      setCustomerInitialTab('Book Appointment')
      setPage('dashboard-customer')
    } else {
      setCustomerInitialTab('Book Appointment')
      setPage('book')
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleLoginSuccess = (
    role: Role,
    meta: { email: string; employeeId?: string; branch?: string; name?: string }
  ) => {
    const fallbackName =
      (meta.email || '')
        .split('@')[0]
        .replace(/[0-9._-]+/g, ' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ') || (role === 'customer' ? 'Customer' : role === 'staff' ? 'Staff Specialist' : 'Administrator')
    const savedPrefs = role === 'customer' ? loadCustomerProfilePrefs(meta.email) : null
    const nextMeta = {
      name: savedPrefs?.name || meta.name || fallbackName,
      email: meta.email,
      employeeId: meta.employeeId,
      branch: savedPrefs?.branch || meta.branch,
    }
    setActiveRole(role)
    setUserMeta(nextMeta)
    savePersistedRoleSession({ role, userMeta: nextMeta })
    if (role === 'customer' && preselectedFromMap) {
      setCustomerInitialTab('Book Appointment')
    } else {
      setCustomerInitialTab('Dashboard')
    }
    setPage(`dashboard-${role}`)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleLogout = () => {
    const previousRole = activeRole
    void signOutSession(userMeta.email).catch(() => null)
    savePersistedRoleSession(null)
    setActiveRole(null)
    setCustomerInitialTab('Dashboard')
    if (previousRole === 'staff') {
      setPage('login-staff')
    } else if (previousRole === 'admin') {
      setPage('login-admin')
    } else {
      setPage('login-customer')
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (page === 'login' || page.startsWith('login-')) {
    const role = (page === 'login' ? 'customer' : page.replace('login-', '')) as Role
    return <RoleLogin role={role} setPage={setPage} onLoginSuccess={handleLoginSuccess} />
  }

  if (page === 'dashboard-customer') {
    return (
      <CustomerDashboard
        userMeta={userMeta}
        onUpdateUserMeta={(patch) => {
          const updated = { ...userMeta, ...patch }
          setUserMeta(updated)
          savePersistedRoleSession({ role: 'customer', userMeta: updated })
        }}
        orders={orders}
        setOrders={setOrders}
        reviews={reviews}
        setReviews={setReviews}
        servicesCatalog={servicesCatalog}
        setPage={setPage}
        onLogout={handleLogout}
        initialTab={customerInitialTab}
        preselectedBranchId={preselectedBranchId}
        preselectedFromMap={preselectedFromMap}
      />
    )
  }

  if (page === 'dashboard-staff') {
    return (
      <StaffDashboard
        userMeta={userMeta}
        orders={orders}
        setOrders={setOrders}
        inventory={inventory}
        setInventory={setInventory}
        onLogout={handleLogout}
      />
    )
  }

  if (page === 'dashboard-admin') {
    return (
      <AdminDashboard
        userMeta={userMeta}
        orders={orders}
        setOrders={setOrders}
        inventory={inventory}
        setInventory={setInventory}
        servicesCatalog={servicesCatalog}
        setServicesCatalog={setServicesCatalog}
        onLogout={handleLogout}
      />
    )
  }

  const content =
    page === 'home' ? (
      <Home setPage={setPage} onBookBranch={handleBookBranchFromMap} servicesCatalog={servicesCatalog} />
    ) : page === 'services' ? (
      <Services setPage={setPage} servicesCatalog={servicesCatalog} />
    ) : page === 'track' ? (
      <Track orders={orders} setPage={setPage} />
    ) : page === 'branches' ? (
      <Branches onBookBranch={handleBookBranchFromMap} />
    ) : page === 'book' ? (
      <PublicShoeBookingModule
        initialBranchId={preselectedBranchId}
        preselectedFromMap={preselectedFromMap}
        existingOrders={orders}
        servicesCatalog={servicesCatalog}
        activeCustomerEmail={activeRole === 'customer' ? userMeta.email : ''}
        activeCustomerName={activeRole === 'customer' ? userMeta.name : ''}
        onCompleteBooking={(newOrder) =>
          setOrders((prev) => [newOrder, ...prev.filter((o) => o.id !== newOrder.id)])
        }
        setPage={setPage}
      />
    ) : page === 'reviews' ? (
      <Reviews reviews={reviews} />
    ) : page === 'about' ? (
      <About />
    ) : (
      <Home setPage={setPage} onBookBranch={handleBookBranchFromMap} servicesCatalog={servicesCatalog} />
    )

  return (
    <>
      <Header page={page} setPage={setPage} activeRole={activeRole} />
      <main>{content}</main>
      <Footer setPage={setPage} />
    </>
  )
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
