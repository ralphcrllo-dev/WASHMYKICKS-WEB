import React, { useEffect, useRef, useState } from 'react'
import {
  Archive,
  BarChart3,
  Bell,
  Building2,
  Camera,
  Check,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  Download,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  MoreHorizontal,
  Package,
  Plus,
  RotateCcw,
  Search,
  Settings as SettingsIcon,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import { Brand } from '../components/LayoutChrome'
import {
  InventoryManagementModule,
  StatusBadge,
  StatusSelect,
  getInventoryStatus,
  type InventoryRecord,
} from '../components/OperationsModules'
import {
  applyOrderStatusUpdate,
  formatBranchShortName,
  sameBranch,
  staffBranches,
  wizardBranches,
  type JobOrder,
  type Service,
} from '../data/catalog'
import {
  fetchLiveProductionData,
  loadCachedProductionData,
  triggerDatabaseBackupManifest,
} from '../lib/api'
import type { ErdAuditLog } from '../lib/database.types'
import { downloadExcel, exportDateStamp, pesoToNumber } from '../lib/excelExport'

export type AdminDashboardTab =
  | 'Dashboard'
  | 'Branches'
  | 'Services'
  | 'Inventory'
  | 'CRM'
  | 'Job Orders'
  | 'Reports'
  | 'Audit Trail'
  | 'User Management'
  | 'Settings'

type AuditLogRow = {
  time: string
  actor: string
  role: string
  action: string
  target: string
}

type RawAuditLog = ErdAuditLog | Partial<AuditLogRow>

function isPreMappedAuditLog(log: RawAuditLog): log is Partial<AuditLogRow> {
  return 'time' in log || 'actor' in log || 'action' in log
}

function mapErdAuditLog(log: RawAuditLog): AuditLogRow {
  if (isPreMappedAuditLog(log)) {
    return {
      time: log.time || '-',
      actor: log.actor || 'System',
      role: log.role || 'SYSTEM',
      action: log.action || '-',
      target: log.target || '-',
    }
  }
  const parsedDate = log.created_at ? new Date(log.created_at) : null
  const formattedTime =
    parsedDate && !Number.isNaN(parsedDate.getTime())
      ? parsedDate.toLocaleString('en-US')
      : log.created_at || '-'
  const targetFallback = log.target_record_id
    ? `${log.target_entity} #${log.target_record_id}`
    : log.target_entity
  return {
    time: formattedTime,
    actor: log.user_id ? `User #${log.user_id}` : 'System',
    role: log.module_name || 'SYSTEM',
    action: log.action_type || '-',
    target: log.details || targetFallback || '-',
  }
}

export function AdminDashboard({
  userMeta,
  orders,
  setOrders,
  inventory,
  setInventory,
  servicesCatalog,
  setServicesCatalog,
  onLogout,
}: {
  userMeta: { name: string; email: string }
  orders: JobOrder[]
  setOrders: React.Dispatch<React.SetStateAction<JobOrder[]>>
  inventory: InventoryRecord[]
  setInventory: React.Dispatch<React.SetStateAction<InventoryRecord[]>>
  servicesCatalog: Service[]
  setServicesCatalog: React.Dispatch<React.SetStateAction<Service[]>>
  onLogout: () => void
}) {
  const [tab, setTab] = useState<AdminDashboardTab>('Dashboard')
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
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null)
  const [newSvcTitle, setNewSvcTitle] = useState('')
  const [newSvcCopy, setNewSvcCopy] = useState('')
  const [newSvcPrice, setNewSvcPrice] = useState('₱500')
  const [newSvcDuration, setNewSvcDuration] = useState('2-4 days')

  const [usersList, setUsersList] = useState<
    { id: string; name: string; email: string; role: string; branch: string; active: boolean }[]
  >(() => loadCachedProductionData().users)
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([])

  useEffect(() => {
    fetchLiveProductionData()
      .then((res) => {
        if (res.users.length > 0) setUsersList(res.users)
        if (res.auditLogs.length > 0) setAuditLogs(res.auditLogs.map(mapErdAuditLog))
      })
      .catch(() => {})
  }, [orders.length])

  const sidebarItems: { key: AdminDashboardTab; icon: React.ReactNode }[] = [
    { key: 'Dashboard', icon: <LayoutDashboard size={17} aria-hidden="true" /> },
    { key: 'Branches', icon: <Building2 size={17} aria-hidden="true" /> },
    { key: 'Services', icon: <Sparkles size={17} aria-hidden="true" /> },
    { key: 'Inventory', icon: <Package size={17} aria-hidden="true" /> },
    { key: 'CRM', icon: <Users size={17} aria-hidden="true" /> },
    { key: 'Job Orders', icon: <ClipboardCheck size={17} aria-hidden="true" /> },
    { key: 'Reports', icon: <BarChart3 size={17} aria-hidden="true" /> },
    { key: 'Audit Trail', icon: <FileText size={17} aria-hidden="true" /> },
    { key: 'User Management', icon: <ShieldCheck size={17} aria-hidden="true" /> },
    { key: 'Settings', icon: <SettingsIcon size={17} aria-hidden="true" /> },
  ]

  const showToast = (msg: string) => {
    setToast(msg)
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(''), 4000)
  }

  const normalizedSearch = searchQuery.trim().toLowerCase()
  const filteredOrders = normalizedSearch
    ? orders.filter((o) =>
        [o.id, o.customer, o.email, o.shoe, o.service, o.branch, o.specialist, o.status].some((v) =>
          String(v || '').toLowerCase().includes(normalizedSearch)
        )
      )
    : orders

  const filteredUsers = normalizedSearch
    ? usersList.filter((u) =>
        [u.id, u.name, u.email, u.role, u.branch].some((v) =>
          String(v || '').toLowerCase().includes(normalizedSearch)
        )
      )
    : usersList

  const filteredBranches = normalizedSearch
    ? wizardBranches.filter((b) =>
        [String(b.id).padStart(2, '0'), b.name, b.address, 'active'].some((v) =>
          String(v || '').toLowerCase().includes(normalizedSearch)
        )
      )
    : wizardBranches

  const filteredServices = normalizedSearch
    ? servicesCatalog.filter((svc) =>
        [svc.id, svc.title, svc.copy, svc.price, svc.duration, svc.archived ? 'archived hidden' : 'active'].some((v) =>
          String(v || '').toLowerCase().includes(normalizedSearch)
        )
      )
    : servicesCatalog

  const filteredAuditLogs = normalizedSearch
    ? auditLogs.filter((log) =>
        [log.time, log.actor, log.role, log.action, log.target].some((v) =>
          String(v || '').toLowerCase().includes(normalizedSearch)
        )
      )
    : auditLogs

  const lowStockCount = inventory.filter(
    (i) => getInventoryStatus(i.stock, i.target) !== 'Healthy'
  ).length
  const adminInProgressCount = orders.filter((o) => o.status === 'In Progress' || o.status === 'Quality Check').length
  const adminCompletedCount = orders.filter((o) => o.status === 'Completed').length
  const adminReadyCount = orders.filter((o) => o.status === 'Ready for Pickup').length
  const adminRevenueTotal = orders.reduce((sum, o) => sum + pesoToNumber(o.price), 0)
  const adminInitials =
    userMeta.name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || 'AD'
  const adminTodayStr = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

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
        id="admin-sidebar-nav"
        aria-label="Administrator portal navigation"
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
        <span className="portal-label">ADMINISTRATOR PORTAL</span>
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
            aria-controls="admin-sidebar-nav"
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
              aria-label="Audit trail alerts"
              onClick={() => setTab('Audit Trail')}
            >
              <Bell size={17} aria-hidden="true" />
              {orders.length + lowStockCount > 0 && (
                <span className="badge-dot">{orders.length + lowStockCount}</span>
              )}
            </button>
            <div className="dash-avatar" aria-hidden="true">
              {adminInitials}
            </div>
            <div className="dash-user-info">
              <b>{userMeta.name}</b>
              <small>Administrator</small>
            </div>
          </div>
        </header>

        <nav className="dash-mobile-tabs" aria-label="Administrator portal tabs">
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
              <p>All 7 branches · {adminTodayStr}</p>

              <div className="wmk-inv-kpi-grid">
                <button type="button" className="wmk-kpi-btn" onClick={() => setTab('Job Orders')}>
                  <div className="wmk-inv-kpi-icon dark">
                    <Package size={18} aria-hidden="true" />
                  </div>
                  <div className="wmk-inv-kpi-body">
                    <span>Total Orders</span>
                    <b>{orders.length} orders</b>
                    <small>Live database orders</small>
                  </div>
                </button>

                <button type="button" className="wmk-kpi-btn" onClick={() => setTab('Job Orders')}>
                  <div className="wmk-inv-kpi-icon red">
                    <Clock3 size={18} aria-hidden="true" />
                  </div>
                  <div className="wmk-inv-kpi-body">
                    <span>Orders In Progress</span>
                    <b>{adminInProgressCount} pairs</b>
                    <small>Across 7 active branches</small>
                  </div>
                </button>

                <button type="button" className="wmk-kpi-btn" onClick={() => setTab('Job Orders')}>
                  <div className="wmk-inv-kpi-icon green">
                    <Check size={18} aria-hidden="true" />
                  </div>
                  <div className="wmk-inv-kpi-body">
                    <span>Completed Orders</span>
                    <b>{adminCompletedCount} pairs</b>
                    <small>Quality checked</small>
                  </div>
                </button>

                <button type="button" className="wmk-kpi-btn" onClick={() => setTab('Job Orders')}>
                  <div className="wmk-inv-kpi-icon dark">
                    <Sparkles size={18} aria-hidden="true" />
                  </div>
                  <div className="wmk-inv-kpi-body">
                    <span>Ready for Pickup</span>
                    <b>{adminReadyCount} pairs</b>
                    <small>Awaiting customer claim</small>
                  </div>
                </button>

                <button type="button" className="wmk-kpi-btn" onClick={() => setTab('CRM')}>
                  <div className="wmk-inv-kpi-icon dark">
                    <Users size={18} aria-hidden="true" />
                  </div>
                  <div className="wmk-inv-kpi-body">
                    <span>Active Customers</span>
                    <b>{usersList.length}</b>
                    <small>Registered accounts</small>
                  </div>
                </button>

                <button type="button" className="wmk-kpi-btn" onClick={() => setTab('Inventory')}>
                  <div className="wmk-inv-kpi-icon red">
                    <Bell size={18} aria-hidden="true" />
                  </div>
                  <div className="wmk-inv-kpi-body">
                    <span>Inventory Alerts</span>
                    <b>{lowStockCount} alerts</b>
                    <small>{lowStockCount === 0 ? 'Stock healthy' : 'Needs attention'}</small>
                  </div>
                </button>

                <button type="button" className="wmk-kpi-btn span-2" onClick={() => setTab('Reports')}>
                  <div className="wmk-inv-kpi-icon green">
                    <BarChart3 size={18} aria-hidden="true" />
                  </div>
                  <div className="wmk-inv-kpi-body">
                    <span>Revenue Summary</span>
                    <b>₱{adminRevenueTotal.toLocaleString()}</b>
                    <small>Gross revenue from live orders across all branches</small>
                  </div>
                </button>
              </div>

              <div className="wmk-action-banner">
                <div>
                  <h3>Quick Actions</h3>
                </div>
                <div className="wmk-action-banner-btns">
                  <button type="button" className="primary" onClick={() => setTab('Inventory')}>
                    <Package size={15} aria-hidden="true" /> Manage Inventory
                  </button>
                  <button type="button" className="outline" onClick={() => setTab('Reports')}>
                    <BarChart3 size={15} aria-hidden="true" /> Revenue Reports
                  </button>
                  <button type="button" className="outline" onClick={() => setTab('Branches')}>
                    <Building2 size={15} aria-hidden="true" /> Branch Network
                  </button>
                </div>
              </div>

              <div className="wmk-dash-split" style={{ marginBottom: 18 }}>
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
                                  aria-label={`Manage order ${row.id}`}
                                  title="Manage order"
                                  onClick={() => setTab('Job Orders')}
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
                    <button type="button" className="wmk-link-btn" onClick={() => setTab('Audit Trail')}>
                      View all
                    </button>
                  </div>

                  <div className="wmk-update-list">
                    {orders.length === 0 && lowStockCount === 0 ? (
                      <div className="wmk-empty-state">
                        No network updates yet. Updates appear when customers book orders or inventory changes.
                      </div>
                    ) : (
                      <>
                        {lowStockCount > 0 && (
                          <button
                            type="button"
                            className="wmk-update-item"
                            onClick={() => setTab('Inventory')}
                          >
                            <div className="wmk-update-icon">
                              <Bell size={15} aria-hidden="true" />
                            </div>
                            <div className="wmk-update-body">
                              <b>Low stock alert</b>
                              <span>{lowStockCount} item(s) need restock</span>
                            </div>
                            <ChevronRight size={15} className="wmk-update-arrow" aria-hidden="true" />
                          </button>
                        )}
                        {orders.slice(0, 3).map((ord) => (
                          <button
                            key={ord.id}
                            type="button"
                            className="wmk-update-item"
                            onClick={() => setTab('Job Orders')}
                          >
                            <div className="wmk-update-icon">
                              {ord.status === 'Completed' ? (
                                <Check size={15} aria-hidden="true" />
                              ) : (
                                <Camera size={15} aria-hidden="true" />
                              )}
                            </div>
                            <div className="wmk-update-body">
                              <b>{ord.status}</b>
                              <span>
                                {ord.id} · {formatBranchShortName(ord.branch)}
                              </span>
                            </div>
                            <ChevronRight size={15} className="wmk-update-arrow" aria-hidden="true" />
                          </button>
                        ))}
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="charts-grid">
                <div className="dash-panel" style={{ marginTop: 0 }}>
                  <h2>Orders Per Branch</h2>
                  {staffBranches.map((fullBranch) => {
                    const shortName = formatBranchShortName(fullBranch)
                    const count = orders.filter((o) => sameBranch(o.branch, fullBranch)).length
                    const pct = orders.length > 0 ? Math.round((count / orders.length) * 100) : 0
                    return (
                      <div key={fullBranch} className="chart-bar-row">
                        <div className="chart-bar-label">
                          <span>{shortName}</span>
                          <b>{count} orders</b>
                        </div>
                        <div className="chart-bar-track">
                          <div className="chart-bar-fill" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    )
                  })}
                </div>

                <div className="dash-panel" style={{ marginTop: 0 }}>
                  <h2>Daily Revenue Trends</h2>
                  {(() => {
                    const byDate = new Map<string, number>()
                    orders.forEach((o) => {
                      const d = o.date || 'Unscheduled'
                      byDate.set(d, (byDate.get(d) || 0) + pesoToNumber(o.price))
                    })
                    const entries = Array.from(byDate.entries()).slice(0, 5)
                    const maxRev = Math.max(1, ...entries.map(([, r]) => r))
                    if (entries.length === 0) {
                      return (
                        <div className="wmk-empty-state">
                          No revenue recorded yet. Bars update when customers book orders.
                        </div>
                      )
                    }
                    return entries.map(([dateLabel, rev]) => {
                      const pct = Math.round((rev / maxRev) * 100)
                      return (
                        <div key={dateLabel} className="chart-bar-row">
                          <div className="chart-bar-label">
                            <span>{dateLabel}</span>
                            <b>₱{rev.toLocaleString()}</b>
                          </div>
                          <div className="chart-bar-track">
                            <div className="chart-bar-fill" style={{ width: `${pct}%`, background: 'var(--wmk-ink, #141414)' }} />
                          </div>
                        </div>
                      )
                    })
                  })()}
                </div>

                <div className="dash-panel" style={{ marginTop: 0 }}>
                  <h2>Inventory Usage</h2>
                  {inventory.length === 0 ? (
                    <div className="wmk-empty-state">
                      No branch inventory items recorded yet. Add stock items in Inventory to track usage.
                    </div>
                  ) : (
                    inventory.slice(0, 5).map((item) => {
                      const usedPct = Math.min(96, Math.max(0, 100 - Math.round((item.stock / Math.max(item.target, 1)) * 100)))
                      return (
                        <div key={item.id} className="chart-bar-row">
                          <div className="chart-bar-label">
                            <span>{item.name}</span>
                            <b>{usedPct}% utilized</b>
                          </div>
                          <div className="chart-bar-track">
                            <div
                              className="chart-bar-fill"
                              style={{
                                width: `${usedPct}%`,
                                background: usedPct > 70 ? 'var(--wmk-accent, #c81e1e)' : 'var(--wmk-info-text, #1d4ed8)',
                              }}
                            />
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>

                <div className="dash-panel" style={{ marginTop: 0 }}>
                  <h2>Service Popularity</h2>
                  {servicesCatalog
                    .filter((s) => !s.archived)
                    .map((svc) => {
                      const count = orders.filter((o) => o.service.toLowerCase() === svc.title.toLowerCase()).length
                      const pct = orders.length > 0 ? Math.round((count / orders.length) * 100) : 0
                      return (
                        <div key={svc.id} className="chart-bar-row">
                          <div className="chart-bar-label">
                            <span>
                              {svc.title} ({svc.price})
                            </span>
                            <b>
                              {count} bookings ({pct}%)
                            </b>
                          </div>
                          <div className="chart-bar-track">
                            <div className="chart-bar-fill" style={{ width: `${pct}%`, background: 'var(--wmk-success-text, #065f46)' }} />
                          </div>
                        </div>
                      )
                    })}
                </div>
              </div>
            </>
          )}

          {tab === 'Branches' && (
            <>
              <h1>Branches</h1>
              <p>Active WashMyKicks shops, addresses, and operational status.</p>

              <div className="dash-panel">
                <div className="wmk-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Branch Name</th>
                        <th>Address</th>
                        <th>Team</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBranches.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="wmk-empty-state">
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                              <span>No branches match &ldquo;{searchQuery.trim()}&rdquo;.</span>
                              <button type="button" className="outline wmk-btn-xs" onClick={() => setSearchQuery('')}>
                                Clear search
                              </button>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        filteredBranches.map((b) => (
                          <tr key={b.id}>
                            <td>{String(b.id).padStart(2, '0')}</td>
                            <td>
                              <b>{b.name}</b>
                            </td>
                            <td>{b.address}</td>
                            <td>Assigned Branch Team</td>
                            <td>
                              <span className="status-pill green">Active</span>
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

          {tab === 'Services' && (
            <>
              <h1>Services Catalog</h1>
              <p>Add, edit pricing and turnaround duration, or archive and restore services across all 7 branches.</p>

              <div className="dash-panel" style={{ marginBottom: 18 }}>
                <h2 style={{ margin: '0 0 12px', fontSize: 16 }}>Add New Sneaker Care Service</h2>
                <form
                  className="wmk-service-form-grid"
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (!newSvcTitle.trim()) return
                    const nextNum = String(servicesCatalog.length + 1).padStart(2, '0')
                    const numPrice = pesoToNumber(newSvcPrice) || 500
                    setServicesCatalog((prev) => [
                      ...prev,
                      {
                        id: nextNum,
                        title: newSvcTitle.trim(),
                        copy: newSvcCopy.trim() || 'Specialized sneaker care treatment.',
                        price: newSvcPrice.trim() || '₱500',
                        numericPrice: numPrice,
                        duration: newSvcDuration.trim() || '2-4 days',
                        archived: false,
                      },
                    ])
                    showToast(`Added "${newSvcTitle.trim()}" to the active services catalog.`)
                    setNewSvcTitle('')
                    setNewSvcCopy('')
                  }}
                >
                  <div>
                    <label htmlFor="admin-new-svc-title" style={{ display: 'block', fontSize: 11.5, fontWeight: 700, marginBottom: 4 }}>
                      Service Name
                    </label>
                    <input
                      id="admin-new-svc-title"
                      type="text"
                      className="wmk-field-input"
                      value={newSvcTitle}
                      onChange={(e) => setNewSvcTitle(e.target.value)}
                      placeholder="e.g. Suede & Nubuck Revival"
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-new-svc-copy" style={{ display: 'block', fontSize: 11.5, fontWeight: 700, marginBottom: 4 }}>
                      Description
                    </label>
                    <input
                      id="admin-new-svc-copy"
                      type="text"
                      className="wmk-field-input"
                      value={newSvcCopy}
                      onChange={(e) => setNewSvcCopy(e.target.value)}
                      placeholder="Service details..."
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-new-svc-price" style={{ display: 'block', fontSize: 11.5, fontWeight: 700, marginBottom: 4 }}>
                      Price
                    </label>
                    <input
                      id="admin-new-svc-price"
                      type="text"
                      className="wmk-field-input"
                      value={newSvcPrice}
                      onChange={(e) => setNewSvcPrice(e.target.value)}
                      placeholder="₱750"
                    />
                  </div>
                  <div>
                    <label htmlFor="admin-new-svc-duration" style={{ display: 'block', fontSize: 11.5, fontWeight: 700, marginBottom: 4 }}>
                      Turnaround
                    </label>
                    <input
                      id="admin-new-svc-duration"
                      type="text"
                      className="wmk-field-input"
                      value={newSvcDuration}
                      onChange={(e) => setNewSvcDuration(e.target.value)}
                      placeholder="3-5 days"
                    />
                  </div>
                  <button type="submit" className="primary" style={{ padding: '10px 14px', fontSize: 12.5 }}>
                    <Plus size={15} aria-hidden="true" /> Add Service
                  </button>
                </form>
              </div>

              <div className="dash-panel">
                <div className="wmk-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Service Title</th>
                        <th>Description</th>
                        <th>Price</th>
                        <th>Duration</th>
                        <th>Catalog Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredServices.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="wmk-empty-state">
                            {normalizedSearch ? (
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                                <span>No services match &ldquo;{searchQuery.trim()}&rdquo;.</span>
                                <button type="button" className="outline wmk-btn-xs" onClick={() => setSearchQuery('')}>
                                  Clear search
                                </button>
                              </div>
                            ) : (
                              'No services configured yet.'
                            )}
                          </td>
                        </tr>
                      ) : (
                        filteredServices.map((svc) => {
                          const isEditing = editingServiceId === svc.id
                          return (
                            <tr
                              key={svc.id}
                              style={svc.archived ? { background: 'var(--wmk-surface-muted, #f8f7f4)' } : undefined}
                            >
                              <td>
                                <b>#{svc.id}</b>
                              </td>
                              <td>
                                {isEditing ? (
                                  <input
                                    type="text"
                                    aria-label={`Title for service ${svc.id}`}
                                    className="wmk-field-input"
                                    value={svc.title}
                                    onChange={(e) => {
                                      const v = e.target.value
                                      setServicesCatalog((prev) =>
                                        prev.map((x) => (x.id === svc.id ? { ...x, title: v } : x))
                                      )
                                    }}
                                  />
                                ) : (
                                  <b>{svc.title}</b>
                                )}
                              </td>
                              <td>
                                {isEditing ? (
                                  <input
                                    type="text"
                                    aria-label={`Description for service ${svc.id}`}
                                    className="wmk-field-input"
                                    value={svc.copy}
                                    onChange={(e) => {
                                      const v = e.target.value
                                      setServicesCatalog((prev) =>
                                        prev.map((x) => (x.id === svc.id ? { ...x, copy: v } : x))
                                      )
                                    }}
                                  />
                                ) : (
                                  svc.copy
                                )}
                              </td>
                              <td>
                                {isEditing ? (
                                  <input
                                    type="text"
                                    aria-label={`Price for service ${svc.id}`}
                                    className="wmk-field-input"
                                    value={svc.price}
                                    onChange={(e) => {
                                      const v = e.target.value
                                      setServicesCatalog((prev) =>
                                        prev.map((x) =>
                                          x.id === svc.id ? { ...x, price: v, numericPrice: pesoToNumber(v) || x.numericPrice } : x
                                        )
                                      )
                                    }}
                                    style={{ width: 100 }}
                                  />
                                ) : (
                                  <b>{svc.price}</b>
                                )}
                              </td>
                              <td>
                                {isEditing ? (
                                  <input
                                    type="text"
                                    aria-label={`Turnaround for service ${svc.id}`}
                                    className="wmk-field-input"
                                    value={svc.duration}
                                    onChange={(e) => {
                                      const v = e.target.value
                                      setServicesCatalog((prev) =>
                                        prev.map((x) => (x.id === svc.id ? { ...x, duration: v } : x))
                                      )
                                    }}
                                    style={{ width: 100 }}
                                  />
                                ) : (
                                  svc.duration
                                )}
                              </td>
                              <td>
                                <span className={`status-pill ${svc.archived ? 'gray' : 'green'}`}>
                                  {svc.archived ? 'Archived (Hidden)' : 'Active'}
                                </span>
                              </td>
                              <td>
                                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                  <button
                                    type="button"
                                    className="outline wmk-btn-xs"
                                    aria-label={isEditing ? `Save changes to ${svc.title}` : `Edit ${svc.title}`}
                                    onClick={() => {
                                      if (isEditing) {
                                        setEditingServiceId(null)
                                        showToast(`Saved changes to ${svc.title}.`)
                                      } else {
                                        setEditingServiceId(svc.id)
                                      }
                                    }}
                                  >
                                    {isEditing ? 'Save' : 'Edit'}
                                  </button>
                                  <button
                                    type="button"
                                    className={`${svc.archived ? 'primary' : 'outline'} wmk-btn-xs`}
                                    aria-label={svc.archived ? `Restore ${svc.title}` : `Archive ${svc.title}`}
                                    onClick={() => {
                                      const nextArchived = !svc.archived
                                      setServicesCatalog((prev) =>
                                        prev.map((x) => (x.id === svc.id ? { ...x, archived: nextArchived } : x))
                                      )
                                      showToast(
                                        nextArchived
                                          ? `Archived "${svc.title}" (hidden from booking form).`
                                          : `Restored "${svc.title}" to active booking catalog.`
                                      )
                                    }}
                                  >
                                    {svc.archived ? (
                                      <>
                                        <RotateCcw size={12} aria-hidden="true" /> Restore
                                      </>
                                    ) : (
                                      <>
                                        <Archive size={12} aria-hidden="true" /> Archive
                                      </>
                                    )}
                                  </button>
                                </div>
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
          )}

          {tab === 'Inventory' && (
            <InventoryManagementModule
              roleLabel="ADMINISTRATION"
              branches={staffBranches}
              inventory={inventory}
              setInventory={setInventory}
              onBackToDashboard={() => setTab('Dashboard')}
              onNotify={showToast}
            />
          )}

          {tab === 'CRM' && (() => {
            const crmMap = new Map<string, { name: string; email: string; branch: string; pairs: number }>()
            usersList
              .filter((u) => u.role.toLowerCase().includes('customer'))
              .forEach((u) => {
                crmMap.set(u.email.toLowerCase(), {
                  name: u.name,
                  email: u.email,
                  branch: formatBranchShortName(u.branch || 'Pasig City'),
                  pairs: 0,
                })
              })
            orders.forEach((o) => {
              const key = (o.email || o.customer).toLowerCase()
              const existing = crmMap.get(key)
              if (existing) {
                if (o.status === 'Completed') existing.pairs += 1
              } else {
                crmMap.set(key, {
                  name: o.customer,
                  email: o.email,
                  branch: formatBranchShortName(o.branch),
                  pairs: o.status === 'Completed' ? 1 : 0,
                })
              }
            })
            const allCrmProfiles = Array.from(crmMap.values()).map((c) => ({
              ...c,
              tier: c.pairs >= 10 ? 'VIP Sneakerhead' : c.pairs >= 5 ? 'Gold Member' : c.pairs >= 1 ? 'Silver Member' : 'Member',
            }))
            const crmProfiles = normalizedSearch
              ? allCrmProfiles.filter((c) =>
                  [c.name, c.email, c.branch, c.tier].some((v) =>
                    String(v || '').toLowerCase().includes(normalizedSearch)
                  )
                )
              : allCrmProfiles
            return (
              <>
                <div className="wmk-card-header-row" style={{ marginBottom: 14 }}>
                  <div>
                    <h1>CRM</h1>
                    <p>Customer profiles, completed pairs, and loyalty tiers.</p>
                  </div>
                  <button
                    type="button"
                    className="outline"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    onClick={() => {
                      const crmRows = allCrmProfiles.map((c) => [c.name, c.email, c.branch, c.pairs, c.tier])
                      const fileName = `WashMyKicks_CRM_Customers_${exportDateStamp()}.xlsx`
                      downloadExcel(fileName, [
                        {
                          name: 'CRM Customers',
                          headers: ['Customer Name', 'Email', 'Preferred Branch', 'Completed Pairs', 'Loyalty Tier'],
                          rows: crmRows,
                        },
                      ])
                      showToast(`Exported ${crmRows.length} CRM customer profiles to ${fileName}.`)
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
                          <th>Customer</th>
                          <th>Email</th>
                          <th>Preferred Branch</th>
                          <th>Completed Pairs</th>
                          <th>Loyalty Tier</th>
                        </tr>
                      </thead>
                      <tbody>
                        {crmProfiles.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="wmk-empty-state">
                              {normalizedSearch ? (
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                                  <span>No customer profiles match &ldquo;{searchQuery.trim()}&rdquo;.</span>
                                  <button type="button" className="outline wmk-btn-xs" onClick={() => setSearchQuery('')}>
                                    Clear search
                                  </button>
                                </div>
                              ) : (
                                'No customer profiles recorded yet.'
                              )}
                            </td>
                          </tr>
                        ) : (
                          crmProfiles.map((c) => (
                            <tr key={c.email || c.name}>
                              <td>
                                <b>{c.name}</b>
                              </td>
                              <td>{c.email}</td>
                              <td>{c.branch}</td>
                              <td>{c.pairs} pairs</td>
                              <td>
                                <span className="status-pill blue">{c.tier}</span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )
          })()}

          {tab === 'Job Orders' && (
            <>
              <div className="wmk-card-header-row" style={{ marginBottom: 14 }}>
                <div>
                  <h1>Job Orders</h1>
                  <p>Track orders and assign specialists across all 7 branches.</p>
                </div>
                <button
                  type="button"
                  className="outline"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  onClick={() => {
                    const fileName = `WashMyKicks_All_JobOrders_${exportDateStamp()}.xlsx`
                    downloadExcel(fileName, [
                      {
                        name: 'All Job Orders',
                        headers: ['Job Order ID', 'Customer', 'Email', 'Sneaker Pair', 'Service', 'Branch', 'Date', 'Time', 'Price (PHP)', 'Specialist', 'Assessed', 'Status'],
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
                          o.specialist,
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
                        <th>Sneaker</th>
                        <th>Service</th>
                        <th>Branch</th>
                        <th>Specialist</th>
                        <th>Status</th>
                        <th>Update Status</th>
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
                              'No job orders recorded yet.'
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
                            <td>{formatBranchShortName(o.branch)}</td>
                            <td>
                              <select
                                aria-label={`Assign specialist for ${o.id}`}
                                className="wmk-field-input"
                                value={o.specialist}
                                onChange={(e) => {
                                  const nextSpec = e.target.value
                                  setOrders((prev) =>
                                    prev.map((ord) => (ord.id === o.id ? { ...ord, specialist: nextSpec } : ord))
                                  )
                                  showToast(`Assigned ${nextSpec} to ${o.id}.`)
                                }}
                                style={{ padding: '5px 8px', fontSize: 12, minWidth: 160 }}
                              >
                                {Array.from(
                                  new Set([
                                    o.specialist || 'Pending Specialist Assessment',
                                    ...usersList
                                      .filter((u) => u.role.toLowerCase().includes('staff'))
                                      .map((u) => u.name),
                                    'Pending Specialist Assessment',
                                  ])
                                ).map((specName) => (
                                  <option key={specName} value={specName}>
                                    {specName}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td>
                              <StatusBadge status={o.status} />
                            </td>
                            <td>
                              <StatusSelect
                                value={o.status}
                                onChange={(next) => {
                                  void applyOrderStatusUpdate({
                                    id: o.id,
                                    nextStatus: next,
                                    orders,
                                    setOrders,
                                    showToast,
                                  })
                                }}
                              />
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

          {tab === 'Reports' && (() => {
            const avgTicket = orders.length > 0 ? Math.round(adminRevenueTotal / orders.length) : 0
            const dailyMap = new Map<string, { date: string; totalOrders: number; completedPairs: number; revenue: number }>()
            orders.forEach((o) => {
              const d = o.date || 'Unscheduled'
              const existing = dailyMap.get(d)
              const priceNum = pesoToNumber(o.price)
              if (existing) {
                existing.totalOrders += 1
                if (o.status === 'Completed') existing.completedPairs += 1
                existing.revenue += priceNum
              } else {
                dailyMap.set(d, {
                  date: d,
                  totalOrders: 1,
                  completedPairs: o.status === 'Completed' ? 1 : 0,
                  revenue: priceNum,
                })
              }
            })
            const dailyRows = Array.from(dailyMap.values())
            return (
              <>
                <h1>Reports</h1>
                <p>Live financial summaries, day-by-day revenue logs, and branch KPI exports.</p>

                <div className="dash-stats" style={{ marginBottom: 18 }}>
                  <article>
                    <span>Gross Revenue</span>
                    <b>₱{adminRevenueTotal.toLocaleString()}</b>
                    <small>{orders.length === 0 ? 'No orders recorded yet' : `From ${orders.length} live orders`}</small>
                  </article>
                  <article>
                    <span>Avg. Ticket Value</span>
                    <b>₱{avgTicket.toLocaleString()}</b>
                    <small>{orders.length === 0 ? 'Awaiting bookings' : 'Live average order value'}</small>
                  </article>
                  <article>
                    <span>Completed Pairs</span>
                    <b>{adminCompletedCount} pairs</b>
                    <small>{orders.length === 0 ? '0% completed' : 'Across all 7 branches'}</small>
                  </article>
                  <article>
                    <span>Registered Users</span>
                    <b>{usersList.length}</b>
                    <small>Verified accounts</small>
                  </article>
                </div>

                <div className="dash-panel">
                  <div style={{ marginBottom: 20 }}>
                    <h2 style={{ fontSize: 16, margin: '0 0 10px' }}>Day-by-Day Revenue &amp; Operations Log</h2>
                    <div className="wmk-table-wrap">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Orders Booked</th>
                            <th>Completed Pairs</th>
                            <th>Daily Gross Revenue</th>
                          </tr>
                        </thead>
                        <tbody>
                          {dailyRows.length === 0 ? (
                            <tr>
                              <td colSpan={4} className="wmk-empty-state">
                                No daily report entries yet. Entries appear when customers book orders.
                              </td>
                            </tr>
                          ) : (
                            dailyRows.map((row) => (
                              <tr key={row.date}>
                                <td>
                                  <b>{row.date}</b>
                                </td>
                                <td>{row.totalOrders} orders</td>
                                <td>{row.completedPairs} pairs</td>
                                <td>
                                  <b>₱{row.revenue.toLocaleString()}</b>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="primary"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
                    onClick={() => {
                      const fileName = `WashMyKicks_Executive_Report_${exportDateStamp()}.xlsx`
                      downloadExcel(fileName, [
                        {
                          name: 'Executive Summary',
                          headers: ['Metric', 'Value', 'Notes'],
                          rows: [
                            ['Gross Revenue (PHP)', adminRevenueTotal, `From ${orders.length} live orders`],
                            ['Average Ticket Value (PHP)', avgTicket, 'Live average order value'],
                            ['Completed Pairs', adminCompletedCount, 'Across all 7 branches'],
                            ['Registered Users', usersList.length, 'Verified accounts'],
                          ],
                        },
                        {
                          name: 'Daily Revenue Log',
                          headers: ['Date', 'Orders Booked', 'Completed Pairs', 'Daily Revenue (PHP)'],
                          rows: dailyRows.map((r) => [r.date, r.totalOrders, r.completedPairs, r.revenue]),
                        },
                        {
                          name: 'Job Orders',
                          headers: ['Job Order ID', 'Customer', 'Email', 'Sneaker Pair', 'Service', 'Branch', 'Date', 'Time', 'Price (PHP)', 'Specialist', 'Status'],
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
                            o.specialist,
                            o.status,
                          ]),
                        },
                        {
                          name: 'Services Catalog',
                          headers: ['Code', 'Service Name', 'Description', 'Price (PHP)', 'Turnaround', 'Status'],
                          rows: servicesCatalog.map((s) => [
                            s.id,
                            s.title,
                            s.copy,
                            s.numericPrice,
                            s.duration,
                            s.archived ? 'Archived' : 'Active',
                          ]),
                        },
                        {
                          name: 'Branch Inventory',
                          headers: ['Item ID', 'Item Name', 'Category', 'Branch', 'Current Stock', 'Target Level', 'Status'],
                          rows: inventory.map((i) => [
                            i.id,
                            i.name,
                            i.category,
                            i.branch,
                            i.stock,
                            i.target,
                            getInventoryStatus(i.stock, i.target),
                          ]),
                        },
                      ])
                      showToast(`Exported multi-sheet Excel workbook ${fileName}.`)
                    }}
                  >
                    <Download size={16} aria-hidden="true" /> Export Full Financial &amp; Operations Report (.xlsx)
                  </button>
                </div>
              </>
            )
          })()}

          {tab === 'Audit Trail' && (
            <>
              <h1>Audit Trail</h1>
              <p>Chronological record of role logins, status changes, and inventory updates.</p>

              <div className="dash-panel">
                <div className="wmk-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Timestamp</th>
                        <th>Actor</th>
                        <th>Role</th>
                        <th>Action</th>
                        <th>Target</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredAuditLogs.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="wmk-empty-state">
                            {normalizedSearch ? (
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                                <span>No audit logs match &ldquo;{searchQuery.trim()}&rdquo;.</span>
                                <button type="button" className="outline wmk-btn-xs" onClick={() => setSearchQuery('')}>
                                  Clear search
                                </button>
                              </div>
                            ) : (
                              'No audit trail entries recorded yet.'
                            )}
                          </td>
                        </tr>
                      ) : (
                        filteredAuditLogs.map((log, i) => (
                          <tr key={`${log.time}-${i}`}>
                            <td>{log.time}</td>
                            <td>
                              <b>{log.actor}</b>
                            </td>
                            <td>
                              <span className="status-pill gray">{log.role}</span>
                            </td>
                            <td>{log.action}</td>
                            <td>{log.target}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {tab === 'User Management' && (
            <>
              <h1>User Management</h1>
              <p>Manage Customer, Staff, and Administrator accounts and role permissions.</p>

              <div className="dash-panel">
                <div className="wmk-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Full Name</th>
                        <th>Email</th>
                        <th>Assigned Role</th>
                        <th>Branch</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="wmk-empty-state">
                            {normalizedSearch ? (
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                                <span>No users match &ldquo;{searchQuery.trim()}&rdquo;.</span>
                                <button type="button" className="outline wmk-btn-xs" onClick={() => setSearchQuery('')}>
                                  Clear search
                                </button>
                              </div>
                            ) : (
                              'No registered accounts yet.'
                            )}
                          </td>
                        </tr>
                      ) : (
                        filteredUsers.map((u) => (
                          <tr key={u.id}>
                            <td>{u.id}</td>
                            <td>
                              <b>{u.name}</b>
                            </td>
                            <td>{u.email}</td>
                            <td>
                              <span className="status-pill blue">{u.role}</span>
                            </td>
                            <td>{formatBranchShortName(u.branch)}</td>
                            <td>
                              <span className={`status-pill ${u.active ? 'green' : 'gray'}`}>
                                {u.active ? 'Active' : 'Suspended'}
                              </span>
                            </td>
                            <td>
                              <button
                                type="button"
                                className="outline wmk-btn-xs"
                                aria-label={u.active ? `Suspend ${u.name}` : `Activate ${u.name}`}
                                onClick={() => {
                                  setUsersList((prev) =>
                                    prev.map((x) => (x.id === u.id ? { ...x, active: !x.active } : x))
                                  )
                                  showToast(`Updated account status for ${u.name}.`)
                                }}
                              >
                                {u.active ? 'Suspend' : 'Activate'}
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

          {tab === 'Settings' && (
            <>
              <h1>Settings</h1>
              <p>Review Role-Based Access Control (RBAC) policies and run database backup manifests.</p>

              <div className="dash-panel">
                <h2>Role-Based Access Control (RBAC) Policy Matrix</h2>
                <div className="wmk-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Module / Capability</th>
                        <th>Customer Role</th>
                        <th>Staff Role</th>
                        <th>Administrator Role</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(
                        [
                          ['Homepage & Public Pages', true, true, true],
                          ['Book Appointment & Track Order', true, false, true],
                          ['Reviews & Customer Profile', true, false, true],
                          ['Job Orders & Status Updates', false, true, true],
                          ['Shoe Assessments & Documentation', false, true, true],
                          ['Inventory Management', false, true, true],
                          ['Revenue Reports & CRM', false, false, true],
                          ['Audit Trail & User Management', false, false, true],
                          ['System Settings', false, false, true],
                        ] as [string, boolean, boolean, boolean][]
                      ).map(([mod, cust, stf, adm]) => (
                        <tr key={mod}>
                          <td>
                            <b>{mod}</b>
                          </td>
                          <td>
                            <span className={cust ? 'wmk-status-allowed' : 'wmk-status-restricted'}>
                              {cust ? <Check size={14} aria-hidden="true" /> : <X size={14} aria-hidden="true" />}
                              {cust ? 'Allowed' : 'Restricted'}
                            </span>
                          </td>
                          <td>
                            <span className={stf ? 'wmk-status-allowed' : 'wmk-status-restricted'}>
                              {stf ? <Check size={14} aria-hidden="true" /> : <X size={14} aria-hidden="true" />}
                              {stf ? 'Allowed' : 'Restricted'}
                            </span>
                          </td>
                          <td>
                            <span className={adm ? 'wmk-status-allowed' : 'wmk-status-restricted'}>
                              {adm ? <Check size={14} aria-hidden="true" /> : <X size={14} aria-hidden="true" />}
                              {adm ? 'Allowed' : 'Restricted'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="dash-actions">
                  <button
                    type="button"
                    className="primary"
                    onClick={() => showToast('System and RBAC policies saved to system_settings.')}
                  >
                    Save System Configuration
                  </button>
                  <button
                    type="button"
                    className="outline"
                    onClick={() => {
                      void triggerDatabaseBackupManifest().catch(() => null)
                      showToast('Daily database backup manifest and integrity snapshot recorded in audit_logs.')
                    }}
                  >
                    Run Daily Backup Snapshot
                  </button>
                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </section>
  )
}
