import React, { useState } from 'react'
import { ArrowRight, Check, Star, X } from 'lucide-react'
import { BranchLocatorMap } from '../components/BranchLocatorMap'
import { CustomerBookAppointmentWizard } from '../components/BookingWizard'
import { ServiceCard } from '../components/LayoutChrome'
import { ServiceStatusTimeline, StatusBadge } from '../components/OperationsModules'
import {
  formatBranchShortName,
  initialOrders,
  services,
  wizardBranches,
  type JobOrder,
  type ReviewItem,
  type Service,
} from '../data/catalog'

export function Home({
  setPage,
  onBookBranch,
  servicesCatalog = services,
}: {
  setPage: (page: string) => void
  onBookBranch: (branchName: string, branchId: number) => void
  servicesCatalog?: Service[]
}) {
  const activeServices = servicesCatalog.filter((s) => !s.archived)
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1>
            WE BRING YOUR
            <br />
            KICKS <em>BACK.</em>
          </h1>
          <p>
            Sneaker techs clean, reglue, and restore pairs by hand across 7 branches in Metro Manila, Rizal, and Cavite. Book a drop-off and pay at the counter after inspection.
          </p>
          <div className="actions">
            <button type="button" className="primary" onClick={() => setPage('book')}>
              Book a drop-off <ArrowRight size={16} aria-hidden="true" />
            </button>
            <button type="button" className="text-button" onClick={() => setPage('track')}>
              Track my shoes
            </button>
          </div>
          <div className="social-proof">
            <span className="avatars" aria-hidden="true">
              A M J
            </span>
            <span>
              <b>4.9/5</b> from 2,800+ Metro Manila pairs cleaned
            </span>
          </div>
        </div>
        <div className="hero-image" role="img" aria-label="Clean red sneaker photographed on a light studio backdrop">
          <div className="quality-card">
            <Check size={16} aria-hidden="true" />
            <span>
              <b>Pay at the branch</b>
              <small>After we inspect your pair</small>
            </span>
          </div>
        </div>
      </section>
      <div className="ticker">
        DEEP CLEAN <i aria-hidden="true" /> RESTORATION <i aria-hidden="true" /> SOLE REGLUE <i aria-hidden="true" /> WATER REPELLENT <i aria-hidden="true" /> DE-YELLOWING <i aria-hidden="true" /> 7 ACTIVE BRANCHES
      </div>
      <section className="section">
        <div className="section-heading">
          <div>
            <h2>Services &amp; Rates</h2>
          </div>
          <button type="button" className="text-button" onClick={() => setPage('services')}>
            See all services <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="services-grid">
          {activeServices.slice(0, 4).map((s) => (
            <ServiceCard key={s.id} service={s} onClick={() => setPage('book')} />
          ))}
        </div>
      </section>
      <section className="standard">
        <div className="standard-image" role="img" aria-label="Restored pair of classic high-top sneakers">
          <span>RESTORED</span>
        </div>
        <div className="standard-copy">
          <h2>
            See the work
            <br />
            before pickup.
          </h2>
          <p>
            We check your pair at the counter, shoot four before-and-after angles, and email you when it is ready for pickup.
          </p>
          <ul>
            <li>4-angle before &amp; after photos (left, right, toe box, sole)</li>
            <li>Dedicated shoe tech per pair</li>
            <li>Live status tracking by Job Order ID</li>
            <li>Pay at the branch after final check</li>
          </ul>
          <button type="button" className="primary" onClick={() => setPage('reviews')}>
            Read customer reviews <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </section>
      <section className="stats">
        {[
          ['12K+', 'PAIRS CLEANED'],
          ['4.9', 'SHOP RATING'],
          ['7', 'ACTIVE BRANCHES'],
          ['96%', 'REPEAT CUSTOMERS'],
        ].map(([number, label]) => (
          <div key={label}>
            <b>{number}</b>
            <span>{label}</span>
          </div>
        ))}
      </section>
      <section className="section branch-section">
        <div className="section-heading">
          <div>
            <h2>7 Branches Near You</h2>
            <p>Drop off at Pasig Kapitolyo (Flagship), San Juan, Quezon City, Pateros, Montalban, Morong, or Bacoor.</p>
          </div>
          <button type="button" className="text-button" onClick={() => setPage('branches')}>
            View all branches <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
        <BranchLocatorMap onBookBranch={onBookBranch} />
      </section>
      <section className="cta">
        <h2>Got a pair sitting in the box?</h2>
        <p>Book a drop-off slot in under a minute. Pay at the branch after we inspect your shoes.</p>
        <button type="button" className="primary light" onClick={() => setPage('book')}>
          Book a drop-off <ArrowRight size={16} aria-hidden="true" />
        </button>
      </section>
    </>
  )
}

export function Listing({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="listing">
      <h1>{title}</h1>
      {children}
    </section>
  )
}

export function Services({
  setPage,
  servicesCatalog = services,
}: {
  setPage: (p: string) => void
  servicesCatalog?: Service[]
}) {
  const activeServices = servicesCatalog.filter((s) => !s.archived)
  return (
    <Listing title="Services & Rates">
      <p className="lead">Clear pricing and turnaround times. Pay at the shop after our tech checks your pair.</p>
      <div className="services-grid full">
        {activeServices.map((s) => (
          <ServiceCard service={s} key={s.id} onClick={() => setPage('book')} />
        ))}
      </div>
    </Listing>
  )
}

export function Track({ orders, setPage }: { orders: JobOrder[]; setPage: (p: string) => void }) {
  const [query, setQuery] = useState('')
  const trimmed = query.trim()
  const matched =
    (trimmed && orders.find((o) => o.id.toLowerCase() === trimmed.toLowerCase())) ||
    (!trimmed ? orders[0] : undefined)
  return (
    <Listing title="Track Your Shoes">
      <p className="lead">Enter your job order number to check the current stage of your pair.</p>
      <div className="tracking-box">
        <label htmlFor="public-track-order-input">Job order number</label>
        <div style={{ position: 'relative', margin: '8px 0 20px' }}>
          <input
            id="public-track-order-input"
            value={query}
            autoComplete="off"
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. WMK-2026-2553"
            style={{ margin: 0, paddingRight: query ? 42 : 14 }}
          />
          {query && (
            <button
              type="button"
              className="wmk-search-clear-btn"
              aria-label="Clear job order search"
              onClick={() => setQuery('')}
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </div>
        {matched ? (
          <div className="wmk-inset-surface" style={{ marginBottom: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <b>
                {matched.id} · {matched.shoe}
              </b>
              <StatusBadge status={matched.status} />
            </div>
            <p style={{ margin: '6px 0 12px', fontSize: 12.5 }}>
              {matched.service} · {formatBranchShortName(matched.branch)} · Tech: {matched.specialist}
            </p>
            <ServiceStatusTimeline currentStatus={matched.status} />
          </div>
        ) : (
          <div className="wmk-inset-surface wmk-empty-state" role="status" style={{ marginBottom: 18 }}>
            {orders.length === 0 ? (
              'No orders yet. Book a drop-off to get your job order number.'
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                <span>
                  No order matches &ldquo;{trimmed}&rdquo;. Check the WMK number from your confirmation email, or clear the search to see the latest order.
                </span>
                <button type="button" className="outline wmk-btn-xs" onClick={() => setQuery('')}>
                  Clear search
                </button>
              </div>
            )}
          </div>
        )}
        <button type="button" className="primary" onClick={() => setPage('login-customer')}>
          Log in to view full order history <ArrowRight size={16} aria-hidden="true" />
        </button>
        <p>
          Need a clean?{' '}
          <button type="button" onClick={() => setPage('book')}>
            Book a drop-off
          </button>
        </p>
      </div>
    </Listing>
  )
}

export function Branches({
  onBookBranch,
}: {
  onBookBranch: (branchName: string, branchId: number) => void
}) {
  return (
    <Listing title="Our Branches">
      <p className="lead">
        Find the closest WashMyKicks shop, check opening hours, and book a drop-off.
      </p>
      <div style={{ marginBottom: 40 }}>
        <BranchLocatorMap onBookBranch={onBookBranch} />
      </div>
      <div className="branch-cards">
        {wizardBranches.map((branch, i) => (
          <article key={branch.id}>
            <span>{String(i + 1).padStart(2, '0')}</span>
            <h3>{branch.name}</h3>
            <p>{branch.address}</p>
            <p>Open daily · 10:00 AM - 8:00 PM</p>
            <button type="button" onClick={() => onBookBranch(branch.name, branch.id)}>
              Book Here <ArrowRight size={15} aria-hidden="true" />
            </button>
          </article>
        ))}
      </div>
    </Listing>
  )
}

export function Reviews({ reviews }: { reviews: ReviewItem[] }) {
  return (
    <Listing title="Customer Reviews">
      {reviews.length === 0 ? (
        <div className="wmk-inset-surface wmk-empty-state">
          No customer reviews posted yet.
        </div>
      ) : (
        <div className="review-grid">
          {reviews.map((r) => (
            <article key={r.id}>
              <div aria-label={`${r.rating} out of 5 stars`}>
                {Array.from({ length: r.rating }).map((_, x) => (
                  <Star fill="currentColor" key={x} size={15} aria-hidden="true" />
                ))}
              </div>
              <blockquote>&ldquo;{r.quote}&rdquo;</blockquote>
              <p>
                {r.author} · {r.service} ({formatBranchShortName(r.branch)})
              </p>
            </article>
          ))}
        </div>
      )}
    </Listing>
  )
}

export function About() {
  return (
    <Listing title="About WashMyKicks">
      <p className="lead">
        Sneaker wearers and collectors opened WashMyKicks in Metro Manila to handle daily beaters, suede runners, and deadstock Jordans. We clean and repair each pair by hand, then shoot four before-and-after photos before pickup.
      </p>
      <div className="about-strip">
        <div>
          <b>12K+</b>
          <span>pairs cleaned</span>
        </div>
        <div>
          <b>7</b>
          <span>active branches</span>
        </div>
        <div>
          <b>4.9/5</b>
          <span>shop rating</span>
        </div>
      </div>
    </Listing>
  )
}

export function PublicShoeBookingModule({
  initialBranchId,
  preselectedFromMap,
  existingOrders = initialOrders,
  servicesCatalog = services,
  activeCustomerEmail = '',
  activeCustomerName = '',
  onCompleteBooking,
  setPage,
}: {
  initialBranchId: number
  preselectedFromMap: boolean
  existingOrders?: JobOrder[]
  servicesCatalog?: Service[]
  activeCustomerEmail?: string
  activeCustomerName?: string
  onCompleteBooking: (newOrder: JobOrder) => void
  setPage: (p: string) => void
}) {
  const [bookedOrder, setBookedOrder] = useState<JobOrder | null>(null)

  if (bookedOrder) {
    const signedInSameEmail =
      Boolean(activeCustomerEmail) &&
      activeCustomerEmail.trim().toLowerCase() === bookedOrder.email.trim().toLowerCase()

    return (
      <section className="listing">
        <div className="wizard-card" style={{ textAlign: 'center', maxWidth: 620, margin: '0 auto' }}>
          <h2 style={{ fontSize: 28, margin: '0 0 8px' }}>Your kicks are scheduled.</h2>
          <p style={{ fontSize: 14, marginBottom: 16 }}>
            Job Order <b>{bookedOrder.id}</b> is confirmed at <b>{bookedOrder.branch}</b> on{' '}
            <b>
              {bookedOrder.date} · {bookedOrder.time}
            </b>
            .
          </p>
          {bookedOrder.linkedToAccount && (
            <div className="wmk-alert-success" role="status" style={{ marginBottom: 18, textAlign: 'left' }}>
              <b>Synced to Customer Account:</b> We matched your existing account for <b>{bookedOrder.email}</b> and
              added this booking to your Customer Dashboard.
            </div>
          )}
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button type="button" className="primary" onClick={() => setPage('track')}>
              Track My Order ({bookedOrder.id}) <ArrowRight size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="outline"
              onClick={() => setPage(signedInSameEmail ? 'dashboard-customer' : 'login-customer')}
            >
              Open in Customer Portal
            </button>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="listing" style={{ paddingTop: 48 }}>
      <CustomerBookAppointmentWizard
        initialBranchId={initialBranchId}
        preselectedFromMap={preselectedFromMap}
        existingOrders={existingOrders}
        servicesCatalog={servicesCatalog}
        defaultEmail={activeCustomerEmail}
        accountEmail={activeCustomerEmail}
        accountName={activeCustomerName}
        onCancel={() => setPage('home')}
        onCompleteBooking={(order) => {
          onCompleteBooking(order)
          setBookedOrder(order)
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
      />
    </section>
  )
}
