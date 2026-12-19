import { useEffect, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Mail } from 'lucide-react'
import { createDefaultDocumentation } from './OperationsModules'
import {
  formatBranchShortName,
  initialOrders,
  sameBranch,
  services,
  wizardBranches,
  type JobOrder,
  type Service,
} from '../data/catalog'
import { checkCustomerAccountByEmail, createBookingRecord } from '../lib/api'
import { supabase } from '../lib/supabase'

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const TIME_SLOTS = [
  '10:00 AM',
  '10:30 AM',
  '11:30 AM',
  '01:00 PM',
  '02:30 PM',
  '04:00 PM',
  '05:30 PM',
  '06:30 PM',
]

const MAX_SLOT_CAPACITY = 2

export function CustomerBookAppointmentWizard({
  initialBranchId = 1,
  preselectedFromMap = false,
  existingOrders = initialOrders,
  servicesCatalog = services,
  defaultEmail = '',
  accountEmail = '',
  accountName = '',
  onCompleteBooking,
  onCancel,
}: {
  initialBranchId?: number
  preselectedFromMap?: boolean
  existingOrders?: JobOrder[]
  servicesCatalog?: Service[]
  defaultEmail?: string
  accountEmail?: string
  accountName?: string
  onCompleteBooking: (newOrder: JobOrder) => void
  onCancel: () => void
}) {
  const today = new Date()
  const todayYear = today.getFullYear()
  const todayMonth = today.getMonth()
  const todayDate = today.getDate()

  const activeServices = servicesCatalog.filter((s) => !s.archived)
  const [selectedBranchId, setSelectedBranchId] = useState<number>(initialBranchId)
  const [selectedServiceId, setSelectedServiceId] = useState<string>('02')
  const [calendarYear, setCalendarYear] = useState<number>(todayYear)
  const [calendarMonth, setCalendarMonth] = useState<number>(todayMonth)
  const [selectedDay, setSelectedDay] = useState<number>(todayDate)
  const [selectedTime, setSelectedTime] = useState<string>('10:30 AM')
  const [shoeBrand, setShoeBrand] = useState<string>('')
  const [shoeModel, setShoeModel] = useState<string>('')

  const [customerEmail, setCustomerEmail] = useState<string>(defaultEmail)
  const [otpSent, setOtpSent] = useState<boolean>(false)
  const [otpSending, setOtpSending] = useState<boolean>(false)
  const [otpVerifying, setOtpVerifying] = useState<boolean>(false)
  const [otpMode, setOtpMode] = useState<'server-hmac' | 'supabase-auth'>('server-hmac')
  const [otpToken, setOtpToken] = useState<string>('')
  const [otpExpiresAt, setOtpExpiresAt] = useState<number>(0)
  const [enteredOtp, setEnteredOtp] = useState<string>('')
  const [otpVerified, setOtpVerified] = useState<boolean>(false)
  const [otpNotice, setOtpNotice] = useState<string>('')
  const [otpNoticeTone, setOtpNoticeTone] = useState<'info' | 'success' | 'error'>('info')
  const [detectedAccount, setDetectedAccount] = useState<{
    checking: boolean
    hasAccount: boolean
    customerName?: string
    preferredBranch?: string
  }>({ checking: false, hasAccount: false })
  const [remoteSlotCounts, setRemoteSlotCounts] = useState<Record<string, number>>({})

  useEffect(() => {
    if (defaultEmail && !customerEmail) {
      setCustomerEmail(defaultEmail)
    }
  }, [defaultEmail, customerEmail])

  useEffect(() => {
    const emailCandidate = customerEmail.trim().toLowerCase()
    if (!emailCandidate || !emailCandidate.includes('@') || !emailCandidate.includes('.')) {
      setDetectedAccount({ checking: false, hasAccount: false })
      return
    }

    let cancelled = false
    setDetectedAccount((prev) => ({ ...prev, checking: true }))
    const timer = window.setTimeout(() => {
      checkCustomerAccountByEmail(emailCandidate)
        .then((res) => {
          if (cancelled) return
          setDetectedAccount({
            checking: false,
            hasAccount: res.hasAccount,
            customerName: res.customerName,
            preferredBranch: res.preferredBranch,
          })
        })
        .catch(() => {
          if (cancelled) return
          setDetectedAccount({ checking: false, hasAccount: false })
        })
    }, 300)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [customerEmail])

  const currentMonthName = MONTH_NAMES[calendarMonth]
  const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate()
  const firstDayOfWeek = new Date(calendarYear, calendarMonth, 1).getDay()
  const daysInPrevMonth = new Date(calendarYear, calendarMonth, 0).getDate()
  const prevMonthTrailingDays = Array.from(
    { length: firstDayOfWeek },
    (_, idx) => daysInPrevMonth - firstDayOfWeek + idx + 1
  )
  const isCurrentMonth = calendarYear === todayYear && calendarMonth === todayMonth
  const canGoPrevMonth =
    calendarYear > todayYear || (calendarYear === todayYear && calendarMonth > todayMonth)
  const minAllowedDay = isCurrentMonth ? todayDate : 1
  const activeSelectedDay = Math.max(minAllowedDay, Math.min(selectedDay, daysInMonth))
  const formattedDate = `${currentMonthName} ${activeSelectedDay}, ${calendarYear}`

  const handlePrevMonth = () => {
    if (!canGoPrevMonth) return
    if (calendarMonth === 0) {
      setCalendarMonth(11)
      setCalendarYear((y) => y - 1)
    } else {
      setCalendarMonth((m) => m - 1)
    }
  }

  const handleNextMonth = () => {
    if (calendarMonth === 11) {
      setCalendarMonth(0)
      setCalendarYear((y) => y + 1)
    } else {
      setCalendarMonth((m) => m + 1)
    }
  }

  useEffect(() => {
    setSelectedBranchId(initialBranchId)
  }, [initialBranchId])

  const selectedBranch = wizardBranches.find((b) => b.id === selectedBranchId) || wizardBranches[0]
  const selectedService =
    activeServices.find((s) => s.id === selectedServiceId) || activeServices[0] || services[1]

  useEffect(() => {
    const q = new URLSearchParams({
      branch: selectedBranch.name,
      date: formattedDate,
    })
    fetch(`/api/available-slots?${q.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.slots && Array.isArray(data.slots)) {
          const map: Record<string, number> = {}
          for (const item of data.slots) {
            map[item.slot] = Number(item.booked) || 0
          }
          setRemoteSlotCounts(map)
        }
      })
      .catch(() => {})
  }, [selectedBranch.name, formattedDate])

  const getSlotAvailability = (slot: string) => {
    const localCount = existingOrders.filter(
      (o) => sameBranch(o.branch, selectedBranch.name) && o.date === formattedDate && o.time === slot
    ).length
    const remoteCount = remoteSlotCounts[slot] || 0
    const booked = Math.max(localCount, remoteCount)
    const remaining = Math.max(0, MAX_SLOT_CAPACITY - booked)
    return {
      booked,
      remaining,
      isFull: remaining === 0,
    }
  }

  const getCustomerNameFromEmail = (emailStr: string): string => {
    const local = (emailStr || '').split('@')[0] || ''
    const cleaned = local
      .replace(/[0-9]+/g, ' ')
      .replace(/[._-]+/g, ' ')
      .trim()
    if (cleaned) {
      return cleaned
        .split(/\s+/)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
        .join(' ')
    }
    return local || 'Customer'
  }

  const setNotice = (message: string, tone: 'info' | 'success' | 'error' = 'info') => {
    setOtpNotice(message)
    setOtpNoticeTone(tone)
  }

  const handleSendBookingOtp = async () => {
    const emailTarget = customerEmail.trim()
    if (!emailTarget || !emailTarget.includes('@')) {
      setNotice('Enter a valid email address first.', 'error')
      return
    }

    const derivedName = getCustomerNameFromEmail(emailTarget)
    setOtpSending(true)
    setEnteredOtp('')
    setOtpVerified(false)
    setNotice(`Sending 6-digit code to ${emailTarget}...`, 'info')

    try {
      const res = await fetch('/api/booking-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'send',
          email: emailTarget,
          customerName: derivedName,
          serviceName: selectedService.title,
          branchName: selectedBranch.name,
          scheduledAt: `${formattedDate} · ${selectedTime}`,
        }),
      })

      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        setOtpMode('server-hmac')
        setOtpToken(String(data.token || ''))
        setOtpExpiresAt(Number(data.expiresAt || 0))
        setOtpSent(true)
        setNotice(`Code sent to ${emailTarget}. Check your Inbox or Spam folder.`, 'info')
        setOtpSending(false)
        return
      }
      if (res.status === 429 || res.status === 400 || res.status === 403) {
        setOtpSending(false)
        setNotice(String(data?.error || 'Too many verification requests. Wait a few minutes and try again.'), 'error')
        return
      }
    } catch {}

    if (supabase) {
      const { error } = await supabase.auth.signInWithOtp({
        email: emailTarget,
        options: { shouldCreateUser: true },
      })
      if (!error) {
        setOtpMode('supabase-auth')
        setOtpSent(true)
        setNotice(`Verification code sent to ${emailTarget}. Check your Inbox or Spam folder.`, 'info')
        setOtpSending(false)
        return
      }
      setOtpSending(false)
      setNotice(`Could not send email (${error.message}).`, 'error')
      return
    }

    setOtpSending(false)
    setNotice('Email verification service unavailable. Try again in a moment.', 'error')
  }

  const handleVerifyOtp = async (): Promise<{
    ok: boolean
    hasAccount?: boolean
    customerName?: string
  }> => {
    const candidate = enteredOtp.trim()
    const emailTarget = customerEmail.trim()
    if (!candidate || candidate.length < 6) {
      setNotice('Enter the 6-digit code from your email.', 'error')
      return { ok: false }
    }

    setOtpVerifying(true)
    try {
      if (otpMode === 'server-hmac' && otpToken) {
        try {
          const res = await fetch('/api/booking-otp', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'verify',
              email: emailTarget,
              code: candidate,
              token: otpToken,
              expiresAt: otpExpiresAt,
            }),
          })
          const data = await res.json()
          if (res.ok && data?.verified) {
            setOtpVerified(true)
            if (data?.hasAccount) {
              const acctName = data.customerName ? String(data.customerName) : undefined
              setDetectedAccount({
                checking: false,
                hasAccount: true,
                customerName: acctName,
                preferredBranch: data.preferredBranch ? String(data.preferredBranch) : undefined,
              })
              setNotice('Email verified. We detected your WashMyKicks account and will add this booking to your dashboard.', 'success')
              return { ok: true, hasAccount: true, customerName: acctName }
            }
            setNotice('Email verified.', 'success')
            return { ok: true, hasAccount: detectedAccount.hasAccount, customerName: detectedAccount.customerName }
          }
          setNotice(data?.error || 'Wrong code. Check your email and try again.', 'error')
          return { ok: false }
        } catch {
          setNotice('Could not verify code. Try again.', 'error')
          return { ok: false }
        }
      }

      if (otpMode === 'supabase-auth' && supabase) {
        const firstTry = await supabase.auth.verifyOtp({
          email: emailTarget,
          token: candidate,
          type: 'email',
        })
        if (!firstTry.error) {
          setOtpVerified(true)
          setNotice(
            detectedAccount.hasAccount
              ? 'Email verified. We detected your WashMyKicks account and will add this booking to your dashboard.'
              : 'Email verified.',
            'success'
          )
          return { ok: true, hasAccount: detectedAccount.hasAccount, customerName: detectedAccount.customerName }
        }
        const secondTry = await supabase.auth.verifyOtp({
          email: emailTarget,
          token: candidate,
          type: 'signup',
        })
        if (!secondTry.error) {
          setOtpVerified(true)
          setNotice(
            detectedAccount.hasAccount
              ? 'Email verified. We detected your WashMyKicks account and will add this booking to your dashboard.'
              : 'Email verified.',
            'success'
          )
          return { ok: true, hasAccount: detectedAccount.hasAccount, customerName: detectedAccount.customerName }
        }
        setNotice(firstTry.error?.message || 'Wrong code. Check your email and try again.', 'error')
        return { ok: false }
      }

      setNotice('Click "Send Code" first.', 'error')
      return { ok: false }
    } finally {
      setOtpVerifying(false)
    }
  }

  const handleConfirm = async () => {
    const cleanBrand = shoeBrand.trim()
    const cleanModel = shoeModel.trim()
    if (!cleanBrand && !cleanModel) {
      setNotice('Enter your shoe brand and model before booking.', 'error')
      return
    }

    let verifiedHasAccount = detectedAccount.hasAccount
    let verifiedCustomerName = detectedAccount.customerName

    if (!otpVerified) {
      if (!otpSent) {
        await handleSendBookingOtp()
        return
      }
      const verifyResult = await handleVerifyOtp()
      if (!verifyResult.ok) return
      if (verifyResult.hasAccount) {
        verifiedHasAccount = true
        if (verifyResult.customerName) verifiedCustomerName = verifyResult.customerName
      }
    }

    const otpEmail = customerEmail.trim().toLowerCase()
    const accountPersonalEmail = (accountEmail || '').trim().toLowerCase()
    const notificationEmailFinal = accountPersonalEmail || otpEmail
    const resolvedCustomerName =
      (accountName || '').trim() || verifiedCustomerName || getCustomerNameFromEmail(notificationEmailFinal)
    const numericPrice = Number(selectedService.price.replace(/[^0-9.]/g, '')) || 650
    const scheduledIso = new Date(calendarYear, calendarMonth, activeSelectedDay, 10, 30).toISOString()

    const combinedShoe =
      cleanBrand && cleanModel && !cleanModel.toLowerCase().startsWith(cleanBrand.toLowerCase())
        ? `${cleanBrand} ${cleanModel}`
        : cleanModel || cleanBrand || 'Sneaker Pair'

    const generatedOrderId = `WMK-${calendarYear}-${Math.floor(1850 + Math.random() * 900)}`
    const isLinkedAccount = Boolean(accountPersonalEmail || verifiedHasAccount)

    void createBookingRecord({
      customerId: 1,
      branchServiceId: selectedBranch.id,
      branchId: selectedBranch.id,
      orderNumber: generatedOrderId,
      scheduledAt: scheduledIso,
      priceAtBooking: numericPrice,
      customerRequest: `${combinedShoe} - ${selectedService.title} (${formattedDate} · ${selectedTime}) [${
        isLinkedAccount ? 'Account Linked' : 'Email Verified'
      }]`,
      customerEmail: notificationEmailFinal,
      customerName: resolvedCustomerName,
      serviceName: selectedService.title,
      branchName: selectedBranch.name,
      otpCode: enteredOtp.trim(),
      otpToken,
      otpExpiresAt,
      loggedInSession: Boolean(accountPersonalEmail),
    }).catch(() => null)

    const newOrder: JobOrder = {
      id: generatedOrderId,
      customer: resolvedCustomerName,
      email: notificationEmailFinal,
      shoe: combinedShoe,
      shoeBrand: cleanBrand,
      shoeModel: cleanModel,
      service: selectedService.title,
      branch: selectedBranch.name,
      date: formattedDate,
      time: selectedTime,
      price: selectedService.price.replace('From ', ''),
      status: 'Pending Assessment',
      stageIndex: 1,
      specialist: 'Pending Specialist Assessment',
      assessed: false,
      linkedToAccount: isLinkedAccount,
      docs: createDefaultDocumentation(),
    }
    onCompleteBooking(newOrder)
  }

  const previewShoeLabel =
    [shoeBrand.trim(), shoeModel.trim()].filter(Boolean).join(' ') || 'Enter shoe brand and model above'

  return (
    <div style={{ maxWidth: 880, margin: '0 auto' }}>
      <div className="wmk-card-header-row" style={{ marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: '0 0 6px' }}>Book a Drop-Off</h1>
          <p style={{ margin: 0, fontSize: 14 }}>
            Pick a branch, service, and time slot below. Pay at the shop after our tech inspects your pair.
          </p>
        </div>
        <button type="button" className="outline wmk-btn-xs" onClick={onCancel}>
          Cancel
        </button>
      </div>

      {preselectedFromMap && (
        <div
          className="wmk-alert-success"
          role="status"
          style={{ marginBottom: 18, display: 'inline-flex', alignItems: 'center', gap: 6, width: '100%' }}
        >
          <Check size={15} aria-hidden="true" />
          <span>
            Selected from map: <b>{selectedBranch.name}</b>
          </span>
        </div>
      )}

      <div className="wizard-card wmk-booking-wizard-card">
        <div style={{ marginBottom: 28 }}>
          <h3 style={{ fontSize: 16, margin: '0 0 4px' }}>1. Choose Branch</h3>
          <p style={{ fontSize: 13, margin: '0 0 14px' }}>
            All 7 active branches are open daily, 10:00 AM - 8:00 PM.
          </p>
          <div className="wizard-grid-2">
            {wizardBranches.map((b) => {
              const isSelected = selectedBranchId === b.id
              return (
                <button
                  key={b.id}
                  type="button"
                  className={`choice-card ${isSelected ? 'selected' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedBranchId(b.id)}
                >
                  <span className="choice-num">{b.id}</span>
                  <span className="choice-body">
                    <b>{formatBranchShortName(b.name)}</b>
                    <small>{b.address}</small>
                  </span>
                  {isSelected && <Check size={13} className="choice-check" aria-hidden="true" />}
                </button>
              )
            })}
          </div>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid var(--wmk-border, #e4e1da)', margin: '0 0 28px' }} />

        <div style={{ marginBottom: 28 }}>
          <h3 style={{ fontSize: 16, margin: '0 0 4px' }}>2. Choose Service</h3>
          <p style={{ fontSize: 13, margin: '0 0 14px' }}>
            Our tech confirms the final price at the counter after checking the material and condition.
          </p>
          <div className="wizard-grid-2">
            {activeServices.map((s) => {
              const isSelected = selectedServiceId === s.id
              return (
                <button
                  key={s.id}
                  type="button"
                  className={`choice-card ${isSelected ? 'selected' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedServiceId(s.id)}
                >
                  <span className="choice-body">
                    <b>{s.title}</b>
                    <small>{s.copy}</small>
                    <span className="price-tag">
                      {s.price} · {s.duration}
                    </span>
                  </span>
                  {isSelected && <Check size={13} className="choice-check" aria-hidden="true" />}
                </button>
              )
            })}
          </div>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid var(--wmk-border, #e4e1da)', margin: '0 0 28px' }} />

        <div style={{ marginBottom: 28 }}>
          <h3 style={{ fontSize: 16, margin: '0 0 4px' }}>3. Shoe Pair &amp; Drop-Off Time</h3>
          <p style={{ fontSize: 13, margin: '0 0 14px' }}>
            Tell us what pair you are bringing and pick an available drop-off date and time.
          </p>

          <div className="wizard-grid-2" style={{ marginBottom: 20 }}>
            <div>
              <label htmlFor="wizard-shoe-brand" style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                Shoe Brand
              </label>
              <input
                id="wizard-shoe-brand"
                type="text"
                className="wmk-field-input"
                value={shoeBrand}
                onChange={(e) => setShoeBrand(e.target.value)}
                placeholder="e.g. Nike, Jordan, Adidas, New Balance"
              />
            </div>
            <div>
              <label htmlFor="wizard-shoe-model" style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                Shoe Model
              </label>
              <input
                id="wizard-shoe-model"
                type="text"
                className="wmk-field-input"
                value={shoeModel}
                onChange={(e) => setShoeModel(e.target.value)}
                placeholder="e.g. Air Jordan 1, Dunk Low, Samba OG"
              />
            </div>
          </div>

          <div className="wizard-grid-2" style={{ alignItems: 'start', gap: 20 }}>
            <div className="calendar-box" style={{ margin: 0, maxWidth: '100%' }}>
              <div className="calendar-nav">
                <button
                  type="button"
                  aria-label="Previous month"
                  disabled={!canGoPrevMonth}
                  style={!canGoPrevMonth ? { opacity: 0.35, cursor: 'not-allowed' } : undefined}
                  onClick={handlePrevMonth}
                >
                  <ChevronLeft size={14} aria-hidden="true" />
                </button>
                <b>
                  {currentMonthName} {calendarYear}
                </b>
                <button type="button" aria-label="Next month" onClick={handleNextMonth}>
                  <ChevronRight size={14} aria-hidden="true" />
                </button>
              </div>
              <div className="calendar-grid">
                {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((d) => (
                  <div key={d} className="calendar-dow">
                    {d}
                  </div>
                ))}
                {prevMonthTrailingDays.map((d) => (
                  <button key={`prev-${d}`} type="button" disabled className="calendar-day muted">
                    {d}
                  </button>
                ))}
                {Array.from({ length: daysInMonth }, (_, idx) => idx + 1).map((day) => {
                  const isPastDay =
                    calendarYear < todayYear ||
                    (calendarYear === todayYear && calendarMonth < todayMonth) ||
                    (isCurrentMonth && day < todayDate)
                  const isDaySelected = !isPastDay && activeSelectedDay === day
                  return (
                    <button
                      key={day}
                      type="button"
                      disabled={isPastDay}
                      aria-pressed={isDaySelected}
                      aria-label={`${currentMonthName} ${day}, ${calendarYear}`}
                      className={`calendar-day ${isPastDay ? 'muted' : ''} ${isDaySelected ? 'selected' : ''}`}
                      style={isPastDay ? { opacity: 0.35, cursor: 'not-allowed' } : undefined}
                      onClick={() => {
                        if (!isPastDay) setSelectedDay(day)
                      }}
                    >
                      {day}
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 10 }}>
                Available slots for {formattedDate}
              </div>
              <div className="wmk-timeslot-grid">
                {TIME_SLOTS.map((slot) => {
                  const { remaining, isFull } = getSlotAvailability(slot)
                  const isSelected = selectedTime === slot && !isFull
                  return (
                    <button
                      key={slot}
                      type="button"
                      disabled={isFull}
                      aria-pressed={isSelected}
                      className={`choice-card ${isSelected ? 'selected' : ''}`}
                      style={{
                        padding: '10px 12px',
                        ...(isFull ? { opacity: 0.55, cursor: 'not-allowed' } : {}),
                      }}
                      onClick={() => {
                        if (!isFull) setSelectedTime(slot)
                      }}
                    >
                      <span className="choice-body">
                        <b style={{ fontSize: 13 }}>{slot}</b>
                        <small style={{ fontSize: 11.5, color: isFull ? 'var(--wmk-accent, #c81e1e)' : undefined }}>
                          {isFull ? 'Full' : `${remaining} of ${MAX_SLOT_CAPACITY} left`}
                        </small>
                      </span>
                      {isSelected && <Check size={14} className="choice-check" aria-hidden="true" />}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid var(--wmk-border, #e4e1da)', margin: '0 0 28px' }} />

        <div>
          <h3 style={{ fontSize: 16, margin: '0 0 12px' }}>4. Verify Email &amp; Confirm</h3>

          <div className="wmk-booking-summary">
            <div>
              <span>BRANCH</span>
              <b>{formatBranchShortName(selectedBranch.name)}</b>
            </div>
            <div>
              <span>SERVICE</span>
              <b>{selectedService.title}</b>
            </div>
            <div>
              <span>DROP-OFF</span>
              <b>
                {formattedDate} · {selectedTime}
              </b>
            </div>
            <div>
              <span>PAIR</span>
              <b>{previewShoeLabel}</b>
            </div>
          </div>

          <div className="confirm-total-bar" style={{ marginBottom: 16 }}>
            <div>
              <span>ESTIMATED TOTAL</span>
              <small>Pay at the branch after inspection</small>
            </div>
            <b>{selectedService.price.replace('From ', '')}</b>
          </div>

          <div className={`wmk-otp-card ${otpVerified ? 'is-verified' : ''}`}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Mail
                  size={16}
                  aria-hidden="true"
                  color={otpVerified ? 'var(--wmk-success-text, #065f46)' : 'var(--wmk-accent, #c81e1e)'}
                />
                <label htmlFor="wizard-email-input" style={{ fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
                  Email Verification Code
                </label>
              </div>
              <span className={`wmk-otp-badge ${otpVerified ? 'is-verified' : ''}`}>
                {otpVerified ? (
                  <>
                    <Check size={12} aria-hidden="true" /> Verified
                  </>
                ) : (
                  'Required'
                )}
              </span>
            </div>

            <div className="wmk-otp-row">
              <input
                id="wizard-email-input"
                type="email"
                autoComplete="email"
                className="wmk-field-input"
                value={customerEmail}
                onChange={(e) => {
                  const val = e.target.value
                  setCustomerEmail(val)
                  if (otpVerified || otpSent) {
                    setOtpVerified(false)
                    setOtpSent(false)
                    setEnteredOtp('')
                    setOtpNotice('')
                    setOtpNoticeTone('info')
                  }
                }}
                placeholder="Enter your email address"
              />
              <button
                type="button"
                className="outline"
                disabled={otpSending || otpVerifying}
                onClick={() => void handleSendBookingOtp()}
              >
                {otpSending ? 'Sending...' : otpSent ? 'Resend Code' : 'Send Code'}
              </button>
            </div>

            {accountEmail ? (
              <p style={{ fontSize: 12, margin: '8px 0 0' }}>
                We send status and ready-for-pickup emails to your account email: <b>{accountEmail}</b>
              </p>
            ) : (
              customerEmail.trim().includes('@') &&
              customerEmail.trim().includes('.') && (
                <div
                  className={detectedAccount.hasAccount ? 'wmk-alert-success' : 'wmk-alert-info'}
                  style={{ fontSize: 12, marginTop: 10 }}
                >
                  {detectedAccount.hasAccount ? (
                    <>
                      <b>WashMyKicks Customer Account detected.</b> This booking appears in your Customer Dashboard for{' '}
                      <b>{customerEmail.trim().toLowerCase()}</b>.
                    </>
                  ) : (
                    'Verify your email with the 6-digit code. If this email matches a WashMyKicks account, we sync the booking to your dashboard.'
                  )}
                </div>
              )
            )}

            {otpSent && (
              <div className="wmk-otp-row">
                <label htmlFor="wizard-otp-input" className="sr-only">
                  6-digit verification code
                </label>
                <input
                  id="wizard-otp-input"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  className="wmk-field-input wmk-otp-input"
                  value={enteredOtp}
                  onChange={(e) => setEnteredOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="6-digit code"
                />
                <button
                  type="button"
                  className="primary"
                  disabled={otpVerifying || otpVerified}
                  onClick={() => void handleVerifyOtp()}
                >
                  {otpVerifying ? 'Verifying...' : otpVerified ? 'Verified' : 'Verify Code'}
                </button>
              </div>
            )}

            {otpNotice && (
              <div
                className={
                  otpNoticeTone === 'success'
                    ? 'wmk-alert-success'
                    : otpNoticeTone === 'error'
                    ? 'wmk-alert-error'
                    : 'wmk-alert-info'
                }
                role={otpNoticeTone === 'error' ? 'alert' : 'status'}
                aria-live="polite"
                style={{ marginTop: 10 }}
              >
                {otpNotice}
              </div>
            )}
          </div>

          <div className="wmk-wizard-confirm-row">
            <button
              type="button"
              className="primary wmk-wizard-confirm-btn"
              disabled={otpSending || otpVerifying}
              onClick={() => void handleConfirm()}
            >
              {otpVerified ? 'Confirm Drop-Off' : 'Send Code & Confirm Drop-Off'} <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
