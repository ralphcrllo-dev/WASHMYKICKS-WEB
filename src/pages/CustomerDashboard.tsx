import React, { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Calendar,
  Check,
  ChevronRight,
  Clock3,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  MoreHorizontal,
  Package,
  Search,
  Sparkles,
  Star,
  User,
  X,
} from 'lucide-react'
import { CustomerBookAppointmentWizard } from '../components/BookingWizard'
import { Brand } from '../components/LayoutChrome'
import { ServiceStatusTimeline, StatusBadge } from '../components/OperationsModules'
import {
  findBranchIdByName,
  formatBranchShortName,
  loadCustomerProfilePrefs,
  saveCustomerProfilePrefs,
  services,
  staffBranches,
  type JobOrder,
  type ReviewItem,
  type Service,
} from '../data/catalog'
import { submitCustomerCrmInteraction } from '../lib/api'

export type CustomerDashboardTab =
  | 'Dashboard'
  | 'Book Appointment'
  | 'Track Shoes'
  | 'Notifications'
  | 'Service History'
  | 'Reviews'
  | 'Profile'

export function CustomerDashboard({
  userMeta,
  onUpdateUserMeta,
  orders,
  setOrders,
  reviews,
  setReviews,
  servicesCatalog = services,
  setPage,
  onLogout,
  initialTab = 'Dashboard',
  preselectedBranchId = 1,
  preselectedFromMap = false,
}: {
  userMeta: { name: string; email: string; branch?: string }
  onUpdateUserMeta?: (patch: { name?: string; branch?: string }) => void
  orders: JobOrder[]
  setOrders: React.Dispatch<React.SetStateAction<JobOrder[]>>
  reviews: ReviewItem[]
  setReviews: React.Dispatch<React.SetStateAction<ReviewItem[]>>
  servicesCatalog?: Service[]
  setPage: (p: string) => void
  onLogout: () => void
  initialTab?: CustomerDashboardTab
  preselectedBranchId?: number
  preselectedFromMap?: boolean
}) {
  const [tab, setTab] = useState<CustomerDashboardTab>(initialTab)

  useEffect(() => {
    setTab(initialTab)
  }, [initialTab])

  const [searchQuery, setSearchQuery] = useState('')
  const [toast, setToast] = useState('')
  const toastTimerRef = useRef<number | null>(null)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [selectedOrderId, setSelectedOrderId] = useState(orders[0]?.id || '')

  useEffect(() => {
    if (!mobileNavOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileNavOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [mobileNavOpen])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
    }
  }, [])

  const savedPrefs = loadCustomerProfilePrefs(userMeta.email)

  const [reviewRating, setReviewRating] = useState(5)
  const [reviewService, setReviewService] = useState('Deep Cleaning')
  const [reviewBranch, setReviewBranch] = useState(savedPrefs?.branch || userMeta.branch || staffBranches[0])
  const [reviewQuote, setReviewQuote] = useState('')

  const [profileName, setProfileName] = useState(savedPrefs?.name || userMeta.name)
  const [profileEmail, setProfileEmail] = useState(userMeta.email)
  const [profilePhone, setProfilePhone] = useState(savedPrefs?.phone || '')
  const [profileBranch, setProfileBranch] = useState(savedPrefs?.branch || userMeta.branch || staffBranches[0])

  useEffect(() => {
    const prefs = loadCustomerProfilePrefs(userMeta.email)
    setProfileEmail(userMeta.email)
    setProfileName(prefs?.name || userMeta.name)
    setProfilePhone(prefs?.phone || '')
    setProfileBranch(prefs?.branch || userMeta.branch || staffBranches[0])
  }, [userMeta.email, userMeta.name, userMeta.branch])

  const preferredBranchId = findBranchIdByName(profileBranch)
  const activeServices = servicesCatalog.filter((s) => !s.archived)
  const selectedReviewService = activeServices.some((s) => s.title === reviewService)
    ? reviewService
    : activeServices[0]?.title || ''

  const customerOrders = orders.filter(
    (o) => !userMeta.email || o.email.trim().toLowerCase() === userMeta.email.trim().toLowerCase()
  )
  const normalizedSearch = searchQuery.trim().toLowerCase()
  const filteredOrders = normalizedSearch
    ? customerOrders.filter((o) =>
        [o.id, o.shoe, o.service, o.branch, o.status].some((v) =>
          String(v || '').toLowerCase().includes(normalizedSearch)
        )
      )
    : customerOrders

  const activeOrders = customerOrders.filter((o) => o.status !== 'Completed')
  const completedOrders = customerOrders.filter((o) => o.status === 'Completed')
  const trackedOrder = customerOrders.find((o) => o.id === selectedOrderId) || customerOrders[0]
  const nextAppointment = activeOrders[0] || null

  const customerNotifications = customerOrders.map((o) => ({
    id: o.id,
    title:
      o.status === 'Ready for Pickup'
        ? `Ready for Pickup at ${formatBranchShortName(o.branch)} - ${o.id}`
        : `${o.service} (${o.status}) - ${o.id}`,
    body:
      o.status === 'Ready for Pickup'
        ? `Your ${o.shoe} (${o.service}) is ready for pickup at ${formatBranchShortName(o.branch)}. We sent a pickup email to ${o.email || userMeta.email}.`
        : `Your ${o.shoe} at ${formatBranchShortName(o.branch)} is in stage: ${o.status}. Scheduled drop-off: ${o.date} at ${o.time}.`,
    time: o.date,
    branch: o.branch,
    service: o.service,
    status: o.status,
    shoe: o.shoe,
    unread: o.status !== 'Completed',
  }))
  const filteredNotifications = normalizedSearch
    ? customerNotifications.filter((n) =>
        [n.id, n.title, n.body, n.time, n.branch, n.service, n.status, n.shoe].some((v) =>
          String(v || '').toLowerCase().includes(normalizedSearch)
        )
      )
    : customerNotifications
  const unreadNotifCount = customerNotifications.filter((n) => n.unread).length

  const avatarInitials =
    profileName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'CU'

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  const sidebarItems: {
    key: CustomerDashboardTab
    icon: React.ReactNode
    badge?: number
  }[] = [
    { key: 'Dashboard', icon: <LayoutDashboard size={17} aria-hidden="true" /> },
    { key: 'Book Appointment', icon: <Calendar size={17} aria-hidden="true" /> },
    { key: 'Track Shoes', icon: <Package size={17} aria-hidden="true" /> },
    {
      key: 'Notifications',
      icon: <Bell size={17} aria-hidden="true" />,
      badge: unreadNotifCount > 0 ? unreadNotifCount : undefined,
    },
    { key: 'Service History', icon: <History size={17} aria-hidden="true" /> },
    { key: 'Reviews', icon: <Star size={17} aria-hidden="true" /> },
    { key: 'Profile', icon: <User size={17} aria-hidden="true" /> },
  ]

  const showToast = (msg: string) => {
    setToast(msg)
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(''), 4000)
  }

  return (
    <section className="dashboard">
      {mobileNavOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}
      <aside
        id="customer-sidebar-nav"
        aria-label="Customer portal navigation"
        role={mobileNavOpen ? 'dialog' : undefined}
        aria-modal={mobileNavOpen ? true : undefined}
        className={`sidebar dark-sidebar ${mobileNavOpen ? 'mobile-open' : ''}`}
      >
        <div className="sidebar-top-row">
          <Brand onClick={() => setPage('home')} />
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <span className="portal-label">CUSTOMER PORTAL</span>
        {sidebarItems.map((item) => (
          <button
            key={item.key}
            type="button"
            aria-current={tab === item.key ? 'page' : undefined}
            className={`sidebar-btn ${tab === item.key ? 'selected' : ''}`}
            onClick={() => {
              setTab(item.key)
              setMobileNavOpen(false)
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          >
            {item.icon}
            <span>{item.key}</span>
            {item.badge && <span className="sidebar-badge">{item.badge}</span>}
          </button>
        ))}
        <button
          type="button"
          className="sidebar-btn"
          onClick={() => {
            setMobileNavOpen(false)
            setPage('home')
          }}
        >
          <ArrowLeft size={17} aria-hidden="true" />
          <span>Public Homepage</span>
        </button>
        <button
          type="button"
          className="sidebar-btn logout"
          onClick={() => {
            setMobileNavOpen(false)
            onLogout()
          }}
        >
          <LogOut size={17} aria-hidden="true" />
          <span>Log out</span>
        </button>
      </aside>

      <div className="dash-main">
        <header className="dash-header">
          <button
            type="button"
            className="dash-menu-btn"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileNavOpen}
            aria-controls="customer-sidebar-nav"
          >
            <Menu size={20} aria-hidden="true" />
          </button>
          <div className="dash-search">
            <Search size={15} aria-hidden="true" />
            <input
              aria-label="Search your orders"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search your orders..."
            />
            {searchQuery && (
              <button
                type="button"
                className="wmk-search-clear-btn"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
          <div className="dash-user">
            <button
              type="button"
              className="dash-bell-btn"
              aria-label="Notifications"
              onClick={() => setTab('Notifications')}
            >
              <Bell size={17} aria-hidden="true" />
              {unreadNotifCount > 0 && <span className="badge-dot">{unreadNotifCount}</span>}
            </button>
            <button
              type="button"
              className="dash-avatar"
              aria-label="Open profile settings"
              onClick={() => setTab('Profile')}
            >
              {avatarInitials}
            </button>
            <div className="dash-user-info">
              <b>{profileName}</b>
              <small>Customer · {formatBranchShortName(profileBranch)}</small>
            </div>
          </div>
        </header>

        <nav className="dash-mobile-tabs" aria-label="Customer portal tabs">
          {sidebarItems.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-current={tab === item.key ? 'page' : undefined}
              className={`dash-mobile-tab ${tab === item.key ? 'active' : ''}`}
              onClick={() => {
                setTab(item.key)
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
            >
              {item.icon}
              <span>{item.key}</span>
              {item.badge && <span className="dash-mobile-tab-badge">{item.badge}</span>}
            </button>
          ))}
        </nav>

        <main className="dash-content">
          {toast && (
            <div className="wmk-toast" role="status" aria-live="polite">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Check size={15} aria-hidden="true" />
                {toast}
              </span>
              <button
                type="button"
                className="wmk-icon-btn"
                aria-label="Dismiss notification"
                onClick={() => setToast('')}
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
          )}

          {tab === 'Dashboard' && (
            <>
              <div className="wmk-breadcrumb">
                <b>Dashboard</b> &gt; Welcome, {profileName.split(' ')[0]}.
              </div>
              <h1 style={{ marginTop: 4 }}>Welcome, {profileName.split(' ')[0]}.</h1>
              <p>
                {formatBranchShortName(profileBranch)} branch · {todayFormatted}
              </p>

              <div className="wmk-inv-kpi-grid">
                <button type="button" className="wmk-kpi-btn" onClick={() => setTab('Track Shoes')}>
                  <div className="wmk-inv-kpi-icon dark">
                    <Package size={18} aria-hidden="true" />
                  </div>
                  <div className="wmk-inv-kpi-body">
                    <span>Current Orders</span>
                    <b>{activeOrders.length} orders</b>
                    <small>{activeOrders.length === 0 ? 'No active orders yet' : `${activeOrders.length} in active care`}</small>
                  </div>
                </button>

                <button type="button" className="wmk-kpi-btn" onClick={() => setTab('Book Appointment')}>
                  <div className="wmk-inv-kpi-icon red">
                    <Clock3 size={18} aria-hidden="true" />
                  </div>
                  <div className="wmk-inv-kpi-body">
                    <span>Upcoming Appointments</span>
                    <b>{nextAppointment ? nextAppointment.date : 'None'}</b>
                    <small>
                      {nextAppointment
                        ? `${nextAppointment.time} · ${formatBranchShortName(nextAppointment.branch)}`
                        : 'No scheduled drop-offs'}
                    </small>
                  </div>
                </button>

                <button type="button" className="wmk-kpi-btn" onClick={() => setTab('Service History')}>
                  <div className="wmk-inv-kpi-icon green">
                    <Check size={18} aria-hidden="true" />
                  </div>
                  <div className="wmk-inv-kpi-body">
                    <span>Completed Services</span>
                    <b>{completedOrders.length} pairs</b>
                    <small>{completedOrders.length === 0 ? 'No completed pairs yet' : 'Quality checked'}</small>
                  </div>
                </button>

                <button type="button" className="wmk-kpi-btn" onClick={() => setTab('Notifications')}>
                  <div className="wmk-inv-kpi-icon dark">
                    <Bell size={18} aria-hidden="true" />
                  </div>
                  <div className="wmk-inv-kpi-body">
                    <span>Recent Notifications</span>
                    <b>{unreadNotifCount} unread</b>
                    <small>{unreadNotifCount === 0 ? 'All caught up' : 'Needs attention'}</small>
                  </div>
                </button>
              </div>

              <div className="wmk-action-banner">
                <div>
                  <h3>Quick Actions</h3>
                </div>
                <div className="wmk-action-banner-btns">
                  <button type="button" className="primary" onClick={() => setTab('Book Appointment')}>
                    <Calendar size={15} aria-hidden="true" /> Book Appointment
                  </button>
                  <button type="button" className="outline" onClick={() => setTab('Track Shoes')}>
                    <Package size={15} aria-hidden="true" /> Track Order
                  </button>
                  <button type="button" className="outline" onClick={() => setTab('Reviews')}>
                    <Star size={15} aria-hidden="true" /> Leave Review
                  </button>
                </div>
              </div>

              <div className="wmk-dash-split">
                <div className="wmk-queue-card">
                  <div className="wmk-queue-head">
                    <div>
                      <h3>Active &amp; recent queue</h3>
                    </div>
                    <button type="button" className="wmk-link-btn" onClick={() => setTab('Track Shoes')}>
                      View all
                    </button>
                  </div>

                  <div className="wmk-table-wrap">
                    <table className="wmk-queue-table">
                      <thead>
                        <tr>
                          <th>Job order</th>
                          <th>Customer</th>
                          <th>Shoe</th>
                          <th>Service</th>
                          <th>Branch</th>
                          <th>Priority</th>
                          <th>Status</th>
                          <th aria-label="Actions" />
                        </tr>
                      </thead>
                      <tbody>
                        {filteredOrders.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="wmk-empty-state">
                              {normalizedSearch ? (
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                                  <span>No orders match &ldquo;{searchQuery.trim()}&rdquo;.</span>
                                  <button type="button" className="outline wmk-btn-xs" onClick={() => setSearchQuery('')}>
                                    Clear search
                                  </button>
                                </div>
                              ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                                  <span>No orders yet. Book a drop-off to start tracking your pairs.</span>
                                  <button type="button" className="primary wmk-btn-xs" onClick={() => setTab('Book Appointment')}>
                                    Book Appointment
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ) : (
                          filteredOrders.slice(0, 5).map((o, idx) => (
                            <tr key={o.id}>
                              <td>
                                <b>{o.id}</b>
                              </td>
                              <td>{o.customer}</td>
                              <td>{o.shoe.split('·')[0].trim()}</td>
                              <td>{o.service}</td>
                              <td>{formatBranchShortName(o.branch)}</td>
                              <td>
                                <span className={`wmk-priority-tag ${idx === 0 ? 'high' : 'normal'}`}>
                                  {idx === 0 ? 'High' : 'Normal'}
                                </span>
                              </td>
                              <td>
                                <StatusBadge status={o.status} />
                              </td>
                              <td>
                                <button
                                  type="button"
                                  className="wmk-dots-btn"
                                  aria-label={`Track ${o.id}`}
                                  title="Track order"
                                  onClick={() => {
                                    setSelectedOrderId(o.id)
                                    setTab('Track Shoes')
                                  }}
                                >
                                  <MoreHorizontal size={16} aria-hidden="true" />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="wmk-updates-card">
                  <div className="wmk-updates-head">
                    <h3>Order updates</h3>
                    <button type="button" className="wmk-link-btn" onClick={() => setTab('Notifications')}>
                      View all
                    </button>
                  </div>

                  <div className="wmk-update-list">
                    {customerOrders.length === 0 ? (
                      <div className="wmk-empty-state">
                        No order updates yet. Book an appointment to start tracking.
                      </div>
                    ) : (
                      customerOrders.slice(0, 3).map((o) => (
                        <button
                          key={o.id}
                          type="button"
                          className="wmk-update-item"
                          onClick={() => {
                            setSelectedOrderId(o.id)
                            setTab('Track Shoes')
                          }}
                        >
                          <div className="wmk-update-icon">
                            <Sparkles size={15} aria-hidden="true" />
                          </div>
                          <div className="wmk-update-body">
                            <b>{o.status}</b>
                            <span>
                              {o.id} · {o.date}
                            </span>
                          </div>
                          <ChevronRight size={15} className="wmk-update-arrow" aria-hidden="true" />
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'Book Appointment' && (
            <CustomerBookAppointmentWizard
              initialBranchId={preselectedFromMap ? preselectedBranchId : preferredBranchId}
              preselectedFromMap={preselectedFromMap}
              existingOrders={orders}
              servicesCatalog={servicesCatalog}
              defaultEmail={userMeta.email || profileEmail}
              accountEmail={userMeta.email || profileEmail}
              accountName={profileName || userMeta.name}
              onCancel={() => setTab('Dashboard')}
              onCompleteBooking={(newOrder) => {
                const enrichedOrder: JobOrder = {
                  ...newOrder,
                  customer: profileName || newOrder.customer,
                  email: userMeta.email || profileEmail || newOrder.email,
                }
                setOrders((prev) => [enrichedOrder, ...prev])
                setSelectedOrderId(enrichedOrder.id)
                showToast(
                  `Drop-off booked. Job Order ${enrichedOrder.id} created for ${enrichedOrder.date} at ${enrichedOrder.time}. Confirmation sent to ${enrichedOrder.email}.`
                )
                setTab('Track Shoes')
              }}
            />
          )}

          {tab === 'Track Shoes' && (
            <>
              <h1>Track Shoes</h1>
              <p>Live status updates and specialist documentation for your pairs.</p>

              {trackedOrder ? (
                <>
                  <div className="dash-panel" style={{ marginBottom: 18 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                      <div>
                        <h2 style={{ margin: '0 0 4px' }}>{trackedOrder.shoe}</h2>
                        <p style={{ fontSize: 13, margin: 0 }}>
                          Order: <b>{trackedOrder.id}</b> · Service: <b>{trackedOrder.service}</b> · Branch:{' '}
                          <b>{formatBranchShortName(trackedOrder.branch)}</b> · Drop-off: {trackedOrder.date} ({trackedOrder.time})
                        </p>
                      </div>
                      <StatusBadge status={trackedOrder.status} />
                    </div>

                    <ServiceStatusTimeline currentStatus={trackedOrder.status} />

                    {trackedOrder.assessmentNotes && (
                      <div className="wmk-inset-surface" style={{ marginTop: 14 }}>
                        <b style={{ fontSize: 12.5, display: 'block', marginBottom: 4 }}>
                          Specialist Assessment Notes ({trackedOrder.specialist}):
                        </b>
                        <p style={{ fontSize: 12.5, margin: 0 }}>{trackedOrder.assessmentNotes}</p>
                      </div>
                    )}

                    <div className="dash-actions">
                      <button type="button" className="primary" onClick={() => setTab('Reviews')}>
                        Leave a Review <ArrowRight size={15} aria-hidden="true" />
                      </button>
                      <button type="button" className="outline" onClick={() => setTab('Book Appointment')}>
                        Book Another Pair
                      </button>
                    </div>
                  </div>

                  <div className="dash-panel">
                    <div className="wmk-table-wrap">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Job Order</th>
                            <th>Sneaker Pair</th>
                            <th>Service</th>
                            <th>Branch</th>
                            <th>Date</th>
                            <th>Total</th>
                            <th>Status</th>
                            <th>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredOrders.length === 0 ? (
                            <tr>
                              <td colSpan={8} className="wmk-empty-state">
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                                  <span>No orders match &ldquo;{searchQuery.trim()}&rdquo;.</span>
                                  <button type="button" className="outline wmk-btn-xs" onClick={() => setSearchQuery('')}>
                                    Clear search
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ) : (
                            filteredOrders.map((o) => {
                              const isCurrent = trackedOrder.id === o.id
                              return (
                                <tr
                                  key={o.id}
                                  style={isCurrent ? { background: 'var(--wmk-accent-soft, #fdf2f2)' } : undefined}
                                >
                                  <td>
                                    <b>{o.id}</b>
                                  </td>
                                  <td>{o.shoe}</td>
                                  <td>{o.service}</td>
                                  <td>{formatBranchShortName(o.branch)}</td>
                                  <td>{o.date}</td>
                                  <td>
                                    <b>{o.price}</b>
                                  </td>
                                  <td>
                                    <StatusBadge status={o.status} />
                                  </td>
                                  <td>
                                    <button
                                      type="button"
                                      className="confirm-change"
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 4,
                                        ...(isCurrent ? { fontWeight: 800, textDecoration: 'underline' } : {}),
                                      }}
                                      onClick={() => {
                                        setSelectedOrderId(o.id)
                                        window.scrollTo({ top: 0, behavior: 'smooth' })
                                      }}
                                    >
                                      {isCurrent ? (
                                        <>
                                          <Check size={13} aria-hidden="true" /> Tracking
                                        </>
                                      ) : (
                                        'Track / View'
                                      )}
                                    </button>
                                  </td>
                                </tr>
                              )
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              ) : (
                <div className="dash-panel wmk-empty-state" style={{ padding: 28 }}>
                  <p style={{ marginBottom: 14 }}>No job orders yet.</p>
                  <button type="button" className="primary" onClick={() => setTab('Book Appointment')}>
                    Book Your First Appointment <ArrowRight size={15} aria-hidden="true" />
                  </button>
                </div>
              )}
            </>
          )}

          {tab === 'Notifications' && (
            <>
              <h1>Notifications</h1>
              <p>Updates on assessments, cleaning stages, and pickup readiness.</p>

              <div className="dash-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {customerNotifications.length === 0 ? (
                  <div className="wmk-empty-state" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                    <span>No notifications yet. Updates appear once you book an appointment.</span>
                    <button type="button" className="primary wmk-btn-xs" onClick={() => setTab('Book Appointment')}>
                      Book Appointment
                    </button>
                  </div>
                ) : filteredNotifications.length === 0 ? (
                  <div className="wmk-empty-state" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                    <span>No notifications match &ldquo;{searchQuery.trim()}&rdquo;.</span>
                    <button type="button" className="outline wmk-btn-xs" onClick={() => setSearchQuery('')}>
                      Clear search
                    </button>
                  </div>
                ) : (
                  filteredNotifications.map((n) => (
                    <div key={n.id} className={`wmk-notif-card ${n.unread ? 'is-unread' : ''}`} style={{ marginBottom: 0 }}>
                      <div style={{ flex: '1 1 240px', minWidth: 0 }}>
                        <b style={{ fontSize: 13.5, display: 'block', marginBottom: 4 }}>{n.title}</b>
                        <p style={{ fontSize: 12.5, margin: '0 0 4px' }}>{n.body}</p>
                        <small style={{ fontSize: 11.5 }}>{n.time}</small>
                      </div>
                      <button
                        type="button"
                        className="outline wmk-btn-xs"
                        onClick={() => {
                          setSelectedOrderId(n.id)
                          setTab('Track Shoes')
                        }}
                      >
                        View Order
                      </button>
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {tab === 'Service History' && (
            <>
              <h1>Service History</h1>
              <p>Archive of your past and active WashMyKicks job orders.</p>

              <div className="dash-panel">
                <div className="wmk-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Job Order</th>
                        <th>Sneaker Pair</th>
                        <th>Service</th>
                        <th>Branch</th>
                        <th>Date</th>
                        <th>Total</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOrders.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="wmk-empty-state">
                            {normalizedSearch ? (
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                                <span>No orders match &ldquo;{searchQuery.trim()}&rdquo;.</span>
                                <button type="button" className="outline wmk-btn-xs" onClick={() => setSearchQuery('')}>
                                  Clear search
                                </button>
                              </div>
                            ) : (
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                                <span>No service history yet. Book a drop-off to get started.</span>
                                <button type="button" className="primary wmk-btn-xs" onClick={() => setTab('Book Appointment')}>
                                  Book Appointment
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ) : (
                        filteredOrders.map((o) => (
                          <tr key={o.id}>
                            <td>
                              <b>{o.id}</b>
                            </td>
                            <td>{o.shoe}</td>
                            <td>{o.service}</td>
                            <td>{formatBranchShortName(o.branch)}</td>
                            <td>{o.date}</td>
                            <td>
                              <b>{o.price}</b>
                            </td>
                            <td>
                              <StatusBadge status={o.status} />
                            </td>
                            <td>
                              <button
                                type="button"
                                className="confirm-change"
                                onClick={() => {
                                  setSelectedOrderId(o.id)
                                  setTab('Track Shoes')
                                }}
                              >
                                Track / View
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {tab === 'Reviews' && (
            <>
              <h1>Reviews</h1>
              <p>Share how your pair turned out with our team.</p>

              <div className="wizard-grid-2" style={{ alignItems: 'start' }}>
                <form
                  className="dash-panel"
                  style={{ marginTop: 0 }}
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (!reviewQuote.trim()) return
                    void submitCustomerCrmInteraction({
                      customerId: 1,
                      interactionType: 'REVIEW',
                      customerMessage: reviewQuote,
                      rating: reviewRating,
                    }).catch(() => null)
                    const dateLabel = new Date().toLocaleDateString('en-US', {
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                    })
                    setReviews((prev) => [
                      {
                        id: `r-${Date.now()}`,
                        author: profileName,
                        service: selectedReviewService || 'Sneaker Care',
                        branch: reviewBranch,
                        rating: reviewRating,
                        quote: reviewQuote,
                        date: dateLabel,
                      },
                      ...prev,
                    ])
                    setReviewQuote('')
                    showToast('Review published. Thanks for the feedback.')
                  }}
                >
                  <h2>Leave a Review</h2>

                  <div style={{ fontSize: 12, fontWeight: 700, margin: '14px 0 6px' }}>Star Rating</div>
                  <div className="wmk-review-stars-row" role="radiogroup" aria-label="Star rating">
                    {[1, 2, 3, 4, 5].map((num) => (
                      <button
                        key={num}
                        type="button"
                        role="radio"
                        aria-checked={reviewRating === num}
                        aria-label={`${num} out of 5 stars`}
                        className={`wmk-star-btn ${reviewRating >= num ? 'is-active' : ''}`}
                        onClick={() => setReviewRating(num)}
                      >
                        <Star size={16} fill={reviewRating >= num ? 'currentColor' : 'none'} aria-hidden="true" />
                      </button>
                    ))}
                    <span style={{ fontSize: 12.5, fontWeight: 700, marginLeft: 4 }}>{reviewRating} / 5</span>
                  </div>

                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, margin: '14px 0 6px' }}>
                    Service Received
                    <select
                      className="wmk-field-input"
                      value={selectedReviewService}
                      onChange={(e) => setReviewService(e.target.value)}
                      style={{ marginTop: 6 }}
                    >
                      {activeServices.map((s) => (
                        <option key={s.id} value={s.title}>
                          {s.title}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, margin: '14px 0 6px' }}>
                    Branch
                    <select
                      className="wmk-field-input"
                      value={reviewBranch}
                      onChange={(e) => setReviewBranch(e.target.value)}
                      style={{ marginTop: 6 }}
                    >
                      {staffBranches.map((b) => (
                        <option key={b} value={b}>
                          {formatBranchShortName(b)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, margin: '14px 0 6px' }}>
                    Your Feedback
                    <textarea
                      required
                      rows={3}
                      className="wmk-field-input"
                      value={reviewQuote}
                      onChange={(e) => setReviewQuote(e.target.value)}
                      placeholder="How did your kicks turn out?"
                      style={{ marginTop: 6 }}
                    />
                  </label>

                  <button type="submit" className="primary" style={{ marginTop: 12 }}>
                    Submit Review <ArrowRight size={15} aria-hidden="true" />
                  </button>
                </form>

                <div className="dash-panel" style={{ marginTop: 0 }}>
                  <h2>Customer Stories</h2>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 12 }}>
                    {reviews.map((r) => (
                      <div key={r.id} className="wmk-inset-surface">
                        <div
                          aria-label={`${r.rating} out of 5 stars`}
                          style={{ display: 'flex', gap: 2, color: 'var(--wmk-accent, #c81e1e)' }}
                        >
                          {Array.from({ length: r.rating }).map((_, idx) => (
                            <Star key={idx} size={14} fill="currentColor" aria-hidden="true" />
                          ))}
                        </div>
                        <p style={{ fontWeight: 600, fontSize: 13.5, margin: '6px 0' }}>&ldquo;{r.quote}&rdquo;</p>
                        <small style={{ fontSize: 12 }}>
                          {r.author} · {r.service} · {formatBranchShortName(r.branch)}
                        </small>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'Profile' && (
            <>
              <h1>Profile</h1>
              <p>Manage your personal information and preferred drop-off branch.</p>

              <form
                className="dash-panel"
                style={{ maxWidth: 620 }}
                onSubmit={(e) => {
                  e.preventDefault()
                  const targetEmail = userMeta.email || profileEmail
                  saveCustomerProfilePrefs(targetEmail, {
                    name: profileName.trim(),
                    phone: profilePhone.trim(),
                    branch: profileBranch,
                  })
                  onUpdateUserMeta?.({
                    name: profileName.trim() || userMeta.name,
                    branch: profileBranch,
                  })
                  showToast(
                    `Profile saved. Preferred pickup branch: ${formatBranchShortName(profileBranch)} (notifications go to ${targetEmail}).`
                  )
                }}
              >
                <div className="wizard-grid-2">
                  <label style={{ fontSize: 12, fontWeight: 700 }}>
                    Full Name
                    <input
                      className="wmk-field-input"
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      style={{ marginTop: 6 }}
                    />
                  </label>
                  <label style={{ fontSize: 12, fontWeight: 700 }}>
                    Login Email (Pickup Notifications)
                    <input
                      className="wmk-field-input"
                      value={profileEmail}
                      readOnly={Boolean(userMeta.email)}
                      onChange={(e) => setProfileEmail(e.target.value)}
                      style={{
                        marginTop: 6,
                        background: userMeta.email ? 'var(--wmk-surface-muted, #f8f7f4)' : undefined,
                      }}
                    />
                  </label>
                  <label style={{ fontSize: 12, fontWeight: 700 }}>
                    Mobile Number
                    <input
                      className="wmk-field-input"
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                      style={{ marginTop: 6 }}
                    />
                  </label>
                  <label style={{ fontSize: 12, fontWeight: 700 }}>
                    Preferred Branch
                    <select
                      className="wmk-field-input"
                      value={profileBranch}
                      onChange={(e) => setProfileBranch(e.target.value)}
                      style={{ marginTop: 6 }}
                    >
                      {staffBranches.map((b) => (
                        <option key={b} value={b}>
                          {formatBranchShortName(b)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="dash-actions">
                  <button type="submit" className="primary">
                    Save Profile Changes
                  </button>
                </div>
              </form>
            </>
          )}
        </main>
      </div>
    </section>
  )
}
