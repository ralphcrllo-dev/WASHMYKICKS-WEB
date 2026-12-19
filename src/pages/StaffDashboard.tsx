import React, { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  Bell,
  Briefcase,
  Camera,
  Check,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  Download,
  LayoutDashboard,
  LogOut,
  Menu,
  MoreHorizontal,
  Package,
  Search,
  Settings as SettingsIcon,
  Sparkles,
  Users,
  Wrench,
  X,
} from 'lucide-react'
import { Brand } from '../components/LayoutChrome'
import {
  BeforeAfterDocumentationModule,
  InventoryManagementModule,
  StaffAssignedServicesModule,
  StaffShoeAssessmentModule,
  StatusBadge,
  StatusSelect,
  getInventoryStatus,
  type InventoryRecord,
  type ShoeAngleKey,
} from '../components/OperationsModules'
import {
  applyOrderStatusUpdate,
  formatBranchShortName,
  sameBranch,
  staffBranches,
  type JobOrder,
} from '../data/catalog'
import { uploadAssessmentPhotoToStorage, upsertShoeAssessmentRecord } from '../lib/api'
import { downloadExcel, exportDateStamp, pesoToNumber } from '../lib/excelExport'

export type StaffDashboardTab =
  | 'Dashboard'
  | 'Job Orders'
  | 'Shoe Assessment'
  | 'Before & After Documentation'
  | 'Assigned Services'
  | 'Inventory'
  | 'Customers'
  | 'Notifications'

export function StaffDashboard({
  userMeta,
  orders,
  setOrders,
  inventory,
  setInventory,
  onLogout,
}: {
  userMeta: { name: string; email: string; employeeId?: string; branch?: string }
  orders: JobOrder[]
  setOrders: React.Dispatch<React.SetStateAction<JobOrder[]>>
  inventory: InventoryRecord[]
  setInventory: React.Dispatch<React.SetStateAction<InventoryRecord[]>>
  onLogout: () => void
}) {
  const [tab, setTab] = useState<StaffDashboardTab>('Dashboard')
  const [selectedOrderId, setSelectedOrderId] = useState<string>(orders[0]?.id || '')
  const [searchQuery, setSearchQuery] = useState('')
  const [toast, setToast] = useState('')
  const toastTimerRef = useRef<number | null>(null)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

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

  const staffBranchLabel = userMeta.branch || 'WashMyKicks - Pasig City'
  const normalizedSearch = searchQuery.trim().toLowerCase()
  const filteredOrders = normalizedSearch
    ? orders.filter((o) =>
        [o.id, o.customer, o.email, o.shoe, o.service, o.branch, o.status].some((v) =>
          String(v || '').toLowerCase().includes(normalizedSearch)
        )
      )
    : orders

  const staffPendingCount = orders.filter((o) => o.status === 'Pending Assessment').length
  const staffInProgressCount = orders.filter((o) => o.status === 'In Progress' || o.status === 'Quality Check').length
  const staffCompletedCount = orders.filter((o) => o.status === 'Completed').length
  const staffLowStockItems = inventory.filter(
    (i) => (!userMeta.branch || sameBranch(i.branch, userMeta.branch)) && getInventoryStatus(i.stock, i.target) !== 'Healthy'
  )

  const staffAlerts: { id: string; title: string; body: string; targetTab: StaffDashboardTab; orderId?: string }[] = [
    ...orders
      .filter((o) => o.status !== 'Completed')
      .map((o) => ({
        id: `order-${o.id}`,
        title:
          o.status === 'Pending Assessment'
            ? `New Drop-Off Assigned - ${o.id}`
            : `Service Update Needed (${o.status}) - ${o.id}`,
        body:
          o.status === 'Pending Assessment'
            ? `${o.customer} dropped off ${o.shoe} for ${o.service} at ${formatBranchShortName(o.branch)}. Complete initial Shoe Assessment.`
            : `${o.shoe} (${o.service}) is in "${o.status}". Update 4-Angle Documentation or service status.`,
        targetTab: (o.status === 'Pending Assessment' ? 'Shoe Assessment' : 'Before & After Documentation') as StaffDashboardTab,
        orderId: o.id,
      })),
    ...staffLowStockItems.map((item) => ({
      id: `inv-${item.id}`,
      title: `Branch Inventory Low Alert - ${formatBranchShortName(item.branch)}`,
      body: `${item.name} is down to ${item.stock} / ${item.target} units. Open Inventory to restock or transfer.`,
      targetTab: 'Inventory' as StaffDashboardTab,
    })),
  ]
  const filteredStaffAlerts = normalizedSearch
    ? staffAlerts.filter((alert) =>
        [alert.title, alert.body, alert.orderId || '', alert.targetTab].some((v) =>
          String(v || '').toLowerCase().includes(normalizedSearch)
        )
      )
    : staffAlerts
  const staffUnreadCount = staffAlerts.length
  const staffInitials =
    userMeta.name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'ST'
  const staffTodayStr = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  const sidebarItems: { key: StaffDashboardTab; icon: React.ReactNode; badge?: number }[] = [
    { key: 'Dashboard', icon: <LayoutDashboard size={17} aria-hidden="true" /> },
    { key: 'Job Orders', icon: <ClipboardCheck size={17} aria-hidden="true" /> },
    { key: 'Shoe Assessment', icon: <Wrench size={17} aria-hidden="true" /> },
    { key: 'Before & After Documentation', icon: <Camera size={17} aria-hidden="true" /> },
    { key: 'Assigned Services', icon: <Briefcase size={17} aria-hidden="true" /> },
    { key: 'Inventory', icon: <Package size={17} aria-hidden="true" /> },
    { key: 'Customers', icon: <Users size={17} aria-hidden="true" /> },
    {
      key: 'Notifications',
      icon: <Bell size={17} aria-hidden="true" />,
      badge: staffUnreadCount > 0 ? staffUnreadCount : undefined,
    },
  ]

  const showToast = (msg: string) => {
    setToast(msg)
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(''), 4000)
  }

  const updateOrderStatus = (id: string, nextStatus: JobOrder['status']) => {
    void applyOrderStatusUpdate({
      id,
      nextStatus,
      orders,
      setOrders,
      showToast,
      actorName: userMeta.name,
    })
  }

  const handleUploadAnglePhoto = (
    orderId: string,
    angle: ShoeAngleKey,
    side: 'before' | 'after',
    dataUrl: string
  ) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              docs: {
                ...o.docs,
                [angle]: {
                  ...o.docs[angle],
                  [side]: dataUrl,
                },
              },
            }
          : o
      )
    )
    void uploadAssessmentPhotoToStorage({
      branchId: 1,
      orderId: Number(orderId.replace(/\D/g, '')) || 46,
      assessmentId: Number(orderId.replace(/\D/g, '')) || 46,
      side,
      angle,
      fileOrDataUrl: dataUrl,
    }).catch(() => null)
    const angleNames: Record<ShoeAngleKey, string> = {
      left: 'Left side',
      right: 'Right side',
      toe: 'Toe box',
      sole: 'Outsole / Sole',
    }
    showToast(`Uploaded ${angleNames[angle]} (${side.toUpperCase()}) photo for ${orderId}.`)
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
        id="staff-sidebar-nav"
        aria-label="Staff portal navigation"
        role={mobileNavOpen ? 'dialog' : undefined}
        aria-modal={mobileNavOpen ? true : undefined}
        className={`sidebar dark-sidebar ${mobileNavOpen ? 'mobile-open' : ''}`}
      >
        <div className="sidebar-top-row">
          <Brand />
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <span className="portal-label">STAFF PORTAL</span>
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
            aria-controls="staff-sidebar-nav"
          >
            <Menu size={20} aria-hidden="true" />
          </button>
          <div className="dash-search">
            <Search size={15} aria-hidden="true" />
            <input
              aria-label="Search orders and customers"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search orders and customers..."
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
              {staffUnreadCount > 0 && <span className="badge-dot">{staffUnreadCount}</span>}
            </button>
            <div className="dash-avatar" aria-hidden="true">
              {staffInitials}
            </div>
            <div className="dash-user-info">
              <b>{userMeta.name}</b>
              <small>Staff · {formatBranchShortName(staffBranchLabel)}</small>
            </div>
          </div>
        </header>

        <nav className="dash-mobile-tabs" aria-label="Staff portal tabs">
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
                <b>Dashboard</b> &gt; Welcome, {userMeta.name.split(' ')[0]}.
              </div>
              <h1 style={{ marginTop: 4 }}>Welcome, {userMeta.name.split(' ')[0]}.</h1>
              <p>
                {formatBranchShortName(staffBranchLabel)} branch · {staffTodayStr}
              </p>

              <div className="wmk-inv-kpi-grid">
                <button type="button" className="wmk-kpi-btn" onClick={() => setTab('Job Orders')}>
                  <div className="wmk-inv-kpi-icon dark">
                    <Package size={18} aria-hidden="true" />
                  </div>
                  <div className="wmk-inv-kpi-body">
                    <span>Assigned Orders</span>
                    <b>{orders.length} orders</b>
                    <small>{orders.length === 0 ? 'No active orders yet' : 'Live branch queue'}</small>
                  </div>
                </button>

                <button type="button" className="wmk-kpi-btn" onClick={() => setTab('Assigned Services')}>
                  <div className="wmk-inv-kpi-icon red">
                    <Clock3 size={18} aria-hidden="true" />
                  </div>
                  <div className="wmk-inv-kpi-body">
                    <span>Orders In Progress</span>
                    <b>{staffInProgressCount} pairs</b>
                    <small>{staffInProgressCount === 0 ? 'No pairs in progress' : 'Active service stage'}</small>
                  </div>
                </button>

                <button type="button" className="wmk-kpi-btn" onClick={() => setTab('Job Orders')}>
                  <div className="wmk-inv-kpi-icon green">
                    <Check size={18} aria-hidden="true" />
                  </div>
                  <div className="wmk-inv-kpi-body">
                    <span>Orders Completed</span>
                    <b>{staffCompletedCount} pairs</b>
                    <small>{staffCompletedCount === 0 ? 'No completed pairs yet' : 'Quality checked'}</small>
                  </div>
                </button>

                <button type="button" className="wmk-kpi-btn" onClick={() => setTab('Shoe Assessment')}>
                  <div className="wmk-inv-kpi-icon dark">
                    <Sparkles size={18} aria-hidden="true" />
                  </div>
                  <div className="wmk-inv-kpi-body">
                    <span>Pending Assessments</span>
                    <b>{staffPendingCount} pairs</b>
                    <small>{staffPendingCount === 0 ? 'All assessed' : 'Needs attention'}</small>
                  </div>
                </button>
              </div>

              <div className="wmk-action-banner">
                <div>
                  <h3>Quick Actions</h3>
                </div>
                <div className="wmk-action-banner-btns">
                  <button type="button" className="primary" onClick={() => setTab('Shoe Assessment')}>
                    <Sparkles size={15} aria-hidden="true" /> Create Assessment
                  </button>
                  <button type="button" className="outline" onClick={() => setTab('Before & After Documentation')}>
                    <Camera size={15} aria-hidden="true" /> Upload Photos
                  </button>
                  <button type="button" className="outline" onClick={() => setTab('Assigned Services')}>
                    <SettingsIcon size={15} aria-hidden="true" /> Update Status
                  </button>
                </div>
              </div>

              <div className="wmk-dash-split">
                <div className="wmk-queue-card">
                  <div className="wmk-queue-head">
                    <div>
                      <h3>Today&apos;s priority queue</h3>
                    </div>
                    <button type="button" className="wmk-link-btn" onClick={() => setTab('Job Orders')}>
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
                                'No orders yet.'
                              )}
                            </td>
                          </tr>
                        ) : (
                          filteredOrders.slice(0, 5).map((row, idx) => (
                            <tr key={row.id}>
                              <td>
                                <b>{row.id}</b>
                              </td>
                              <td>{row.customer}</td>
                              <td>{row.shoe}</td>
                              <td>{row.service}</td>
                              <td>{formatBranchShortName(row.branch)}</td>
                              <td>
                                <span className={`wmk-priority-tag ${idx === 0 ? 'high' : 'normal'}`}>
                                  {idx === 0 ? 'High' : 'Normal'}
                                </span>
                              </td>
                              <td>
                                <StatusBadge status={row.status} />
                              </td>
                              <td>
                                <button
                                  type="button"
                                  className="wmk-dots-btn"
                                  aria-label={`Open actions for ${row.id}`}
                                  title="Open order actions"
                                  onClick={() => {
                                    setSelectedOrderId(row.id)
                                    setTab('Shoe Assessment')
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
                    <h3>Branch updates</h3>
                    <button type="button" className="wmk-link-btn" onClick={() => setTab('Notifications')}>
                      View all
                    </button>
                  </div>

                  <div className="wmk-update-list">
                    {orders.length === 0 && staffLowStockItems.length === 0 ? (
                      <div className="wmk-empty-state">
                        No branch updates yet. Updates appear when customers book or stock changes.
                      </div>
                    ) : (
                      orders.slice(0, 3).map((ord) => {
                        const targetTab: StaffDashboardTab =
                          ord.status === 'Pending Assessment' ? 'Shoe Assessment' : 'Before & After Documentation'
                        return (
                          <button
                            key={ord.id}
                            type="button"
                            className="wmk-update-item"
                            onClick={() => {
                              setSelectedOrderId(ord.id)
                              setTab(targetTab)
                            }}
                          >
                            <div className="wmk-update-icon">
                              {ord.status === 'Completed' ? (
                                <Check size={15} aria-hidden="true" />
                              ) : ord.status === 'Pending Assessment' ? (
                                <Sparkles size={15} aria-hidden="true" />
                              ) : (
                                <Camera size={15} aria-hidden="true" />
                              )}
                            </div>
                            <div className="wmk-update-body">
                              <b>{ord.status === 'Pending Assessment' ? 'Assessment requested' : ord.status}</b>
                              <span>
                                {ord.id} · {ord.date}
                              </span>
                            </div>
                            <ChevronRight size={15} className="wmk-update-arrow" aria-hidden="true" />
                          </button>
                        )
                      })
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'Job Orders' && (
            <>
              <div className="wmk-card-header-row" style={{ marginBottom: 14 }}>
                <div>
                  <h1>Job Orders</h1>
                  <p>Select a job order to update progress or complete assessment and documentation.</p>
                </div>
                <button
                  type="button"
                  className="outline"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  onClick={() => {
                    const fileName = `WashMyKicks_Staff_JobOrders_${exportDateStamp()}.xlsx`
                    downloadExcel(fileName, [
                      {
                        name: 'Job Orders',
                        headers: ['Job Order ID', 'Customer', 'Email', 'Shoe Pair', 'Service', 'Branch', 'Date', 'Time', 'Price (PHP)', 'Assessed', 'Status'],
                        rows: orders.map((o) => [
                          o.id,
                          o.customer,
                          o.email,
                          o.shoe,
                          o.service,
                          o.branch,
                          o.date,
                          o.time,
                          pesoToNumber(o.price),
                          o.assessed ? 'Yes' : 'Pending',
                          o.status,
                        ]),
                      },
                    ])
                    showToast(`Exported ${orders.length} job orders to ${fileName}.`)
                  }}
                >
                  <Download size={15} aria-hidden="true" /> Export Job Orders (.xlsx)
                </button>
              </div>

              <div className="dash-panel">
                <div className="wmk-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Job Order</th>
                        <th>Customer</th>
                        <th>Shoe Pair</th>
                        <th>Service</th>
                        <th>Assessed</th>
                        <th>Status</th>
                        <th>Update Status</th>
                        <th>Workflow</th>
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
                              'No job orders assigned yet.'
                            )}
                          </td>
                        </tr>
                      ) : (
                        filteredOrders.map((o) => (
                          <tr key={o.id}>
                            <td>
                              <b>{o.id}</b>
                            </td>
                            <td>{o.customer}</td>
                            <td>{o.shoe}</td>
                            <td>{o.service}</td>
                            <td>
                              {o.assessed ? (
                                <span className="wmk-status-allowed">
                                  <Check size={14} aria-hidden="true" /> Yes
                                </span>
                              ) : (
                                'Pending'
                              )}
                            </td>
                            <td>
                              <StatusBadge status={o.status} />
                            </td>
                            <td>
                              <StatusSelect
                                value={o.status}
                                onChange={(next) => updateOrderStatus(o.id, next)}
                              />
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                <button
                                  type="button"
                                  className="outline wmk-btn-xs"
                                  onClick={() => {
                                    setSelectedOrderId(o.id)
                                    setTab('Shoe Assessment')
                                  }}
                                >
                                  Assess
                                </button>
                                <button
                                  type="button"
                                  className="primary wmk-btn-xs"
                                  onClick={() => {
                                    setSelectedOrderId(o.id)
                                    setTab('Before & After Documentation')
                                  }}
                                >
                                  4-Angle Docs <ArrowRight size={12} aria-hidden="true" />
                                </button>
                              </div>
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

          {tab === 'Shoe Assessment' && (
            <StaffShoeAssessmentModule
              orders={orders}
              selectedOrderId={selectedOrderId}
              onSelectOrder={setSelectedOrderId}
              onSaveDraft={(msg, draftUpdate) => {
                if (draftUpdate) {
                  setOrders((prev) =>
                    prev.map((o) =>
                      o.id === draftUpdate.orderId
                        ? {
                            ...o,
                            shoe: draftUpdate.shoeLabel || o.shoe,
                            shoeBrand: draftUpdate.shoeBrand || o.shoeBrand,
                            shoeModel: draftUpdate.shoeModel || o.shoeModel,
                            specialist: userMeta.name,
                            assessmentNotes: draftUpdate.notes,
                            conditionTags: draftUpdate.conditions,
                          }
                        : o
                    )
                  )
                }
                showToast(msg)
              }}
              onUploadIntakePhoto={(orderId, angle, url) =>
                handleUploadAnglePhoto(orderId, angle, 'before', url)
              }
              onCompleteAssessment={(orderId, notes, conditions, shoeLabel, shoeBrand, shoeModel) => {
                void upsertShoeAssessmentRecord({
                  orderId: Number(orderId.replace(/\D/g, '')) || 46,
                  shoeCondition: conditions.join(', '),
                  damageFindings: notes,
                  recommendations: 'Restoration + Deep Clean',
                  serviceNotes: notes,
                  assessmentStatus: 'Completed',
                }).catch(() => null)
                setOrders((prev) =>
                  prev.map((o) =>
                    o.id === orderId
                      ? {
                          ...o,
                          shoe: shoeLabel || o.shoe,
                          shoeBrand: shoeBrand ?? o.shoeBrand,
                          shoeModel: shoeModel ?? o.shoeModel,
                          specialist: userMeta.name,
                          assessed: true,
                          status: 'In Progress',
                          stageIndex: 3,
                          assessmentNotes: notes,
                          conditionTags: conditions,
                        }
                      : o
                  )
                )
                showToast(`Assessment completed for ${orderId} by ${userMeta.name}. Order moved to "In Progress".`)
              }}
            />
          )}

          {tab === 'Before & After Documentation' && (
            <BeforeAfterDocumentationModule
              orders={orders}
              selectedOrderId={selectedOrderId}
              onSelectOrder={setSelectedOrderId}
              onUploadAnglePhoto={handleUploadAnglePhoto}
              onUpdateOrderStatus={updateOrderStatus}
              onBackToDashboard={() => setTab('Dashboard')}
            />
          )}

          {tab === 'Assigned Services' && (
            <StaffAssignedServicesModule
              orders={orders}
              selectedOrderId={selectedOrderId}
              onSelectOrder={setSelectedOrderId}
              onSaveStatus={updateOrderStatus}
              onOpenDocumentation={(id) => {
                setSelectedOrderId(id)
                setTab('Before & After Documentation')
              }}
              onBackToDashboard={() => setTab('Dashboard')}
            />
          )}

          {tab === 'Inventory' && (
            <InventoryManagementModule
              roleLabel="STAFF"
              branches={staffBranches}
              defaultBranch={userMeta.branch || staffBranches[0]}
              inventory={inventory}
              setInventory={setInventory}
              onBackToDashboard={() => setTab('Dashboard')}
              onNotify={showToast}
            />
          )}

          {tab === 'Customers' && (
            <>
              <div className="wmk-card-header-row" style={{ marginBottom: 14 }}>
                <div>
                  <h1>Customers</h1>
                  <p>Customers with active or recent shoe orders at your branch.</p>
                </div>
                <button
                  type="button"
                  className="outline"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  onClick={() => {
                    const fileName = `WashMyKicks_Branch_Customers_${exportDateStamp()}.xlsx`
                    downloadExcel(fileName, [
                      {
                        name: 'Branch Customers',
                        headers: ['Customer Name', 'Email', 'Active Pair', 'Service', 'Branch', 'Order Status'],
                        rows: orders.map((o) => [o.customer, o.email, o.shoe, o.service, o.branch, o.status]),
                      },
                    ])
                    showToast(`Exported ${orders.length} customer records to ${fileName}.`)
                  }}
                >
                  <Download size={15} aria-hidden="true" /> Export Customers (.xlsx)
                </button>
              </div>

              <div className="dash-panel">
                <div className="wmk-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Customer Name</th>
                        <th>Email</th>
                        <th>Active Pair</th>
                        <th>Service</th>
                        <th>Order Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOrders.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="wmk-empty-state">
                            {normalizedSearch ? (
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                                <span>No customers match &ldquo;{searchQuery.trim()}&rdquo;.</span>
                                <button type="button" className="outline wmk-btn-xs" onClick={() => setSearchQuery('')}>
                                  Clear search
                                </button>
                              </div>
                            ) : (
                              'No customer orders recorded at your branch yet.'
                            )}
                          </td>
                        </tr>
                      ) : (
                        filteredOrders.map((o) => (
                          <tr key={o.id}>
                            <td>
                              <b>{o.customer}</b>
                            </td>
                            <td>{o.email}</td>
                            <td>{o.shoe}</td>
                            <td>{o.service}</td>
                            <td>
                              <StatusBadge status={o.status} />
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

          {tab === 'Notifications' && (
            <>
              <h1>Notifications</h1>
              <p>Branch drop-off alerts, documentation checks, and low-stock notifications.</p>

              <div className="dash-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {staffAlerts.length === 0 ? (
                  <div className="wmk-empty-state">
                    No branch notifications or alerts yet. Alerts appear when customers book drop-offs or stock runs low.
                  </div>
                ) : filteredStaffAlerts.length === 0 ? (
                  <div className="wmk-empty-state" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                    <span>No alerts match &ldquo;{searchQuery.trim()}&rdquo;.</span>
                    <button type="button" className="outline wmk-btn-xs" onClick={() => setSearchQuery('')}>
                      Clear search
                    </button>
                  </div>
                ) : (
                  filteredStaffAlerts.map((alert) => (
                    <button
                      key={alert.id}
                      type="button"
                      className="wmk-notif-card is-unread"
                      style={{ width: '100%', textAlign: 'left', cursor: 'pointer', marginBottom: 0 }}
                      onClick={() => {
                        if (alert.orderId) setSelectedOrderId(alert.orderId)
                        setTab(alert.targetTab)
                      }}
                    >
                      <div>
                        <b style={{ display: 'block', marginBottom: 4 }}>{alert.title}</b>
                        <p style={{ fontSize: 12.5, margin: 0 }}>{alert.body}</p>
                      </div>
                      <ChevronRight size={16} aria-hidden="true" />
                    </button>
                  ))
                )}
              </div>
            </>
          )}
        </main>
      </div>
    </section>
  )
}
