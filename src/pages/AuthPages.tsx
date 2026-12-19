import React, { useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Brand } from '../components/LayoutChrome'
import { staffBranches, type Role } from '../data/catalog'
import { registerCustomerAccount, requestPasswordResetEmail, signInWithRole } from '../lib/api'

export function RoleLogin({
  role,
  setPage,
  onLoginSuccess,
}: {
  role: Role
  setPage: (page: string) => void
  onLoginSuccess: (role: Role, meta: { email: string; employeeId?: string; branch?: string; name?: string }) => void
}) {
  const isCustomer = role === 'customer'
  const isStaff = role === 'staff'
  const isAdmin = role === 'admin'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [employeeId, setEmployeeId] = useState('')
  const [branch, setBranch] = useState(staffBranches[0])
  const [isCreatingAccount, setIsCreatingAccount] = useState(false)
  const [fullName, setFullName] = useState('')
  const [forgotMessage, setForgotMessage] = useState('')
  const [isErrorMsg, setIsErrorMsg] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const roleLabel = isAdmin ? 'Administrator' : isStaff ? 'Staff' : 'Customer'

  const deriveDisplayName = (emailStr: string, providedName?: string) => {
    if (providedName && providedName.trim()) return providedName.trim()
    const local = (emailStr || '').split('@')[0] || ''
    const cleaned = local.replace(/[0-9]+/g, ' ').replace(/[._-]+/g, ' ').trim()
    if (!cleaned) return local || roleLabel
    return cleaned
      .split(/\s+/)
      .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
      .join(' ')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return
    setForgotMessage('')
    setIsErrorMsg(false)
    setIsSubmitting(true)
    try {
      const roleEnum = isAdmin ? 'ADMINISTRATOR' : isStaff ? 'STAFF' : 'CUSTOMER'
      const branchIdx = Math.max(1, staffBranches.indexOf(branch) + 1)

      if (isCreatingAccount) {
        if (!isCustomer) {
          throw new Error('An administrator provisions staff and admin accounts.')
        }
        const parts = (fullName.trim() || deriveDisplayName(email)).split(' ')
        const regRes = await registerCustomerAccount({
          email,
          password,
          firstName: parts[0] || roleLabel,
          lastName: parts.slice(1).join(' ') || 'Account',
          role: 'CUSTOMER',
        })
        const metaName = deriveDisplayName(
          email,
          fullName ||
            [regRes.user?.user_metadata?.first_name, regRes.user?.user_metadata?.last_name]
              .filter(Boolean)
              .join(' ')
        )
        onLoginSuccess(role, {
          email: email.trim(),
          employeeId: isStaff ? employeeId.trim() : undefined,
          branch: isStaff ? branch : undefined,
          name: metaName,
        })
        return
      }

      const authRes = await signInWithRole({
        email,
        password,
        expectedRole: roleEnum,
        branchId: isStaff ? branchIdx : undefined,
        branchName: isStaff ? branch : undefined,
        employeeId: isStaff ? employeeId : undefined,
      })

      const meta = authRes.user?.user_metadata || {}
      const resolvedName = deriveDisplayName(
        email,
        [meta.first_name, meta.last_name].filter(Boolean).join(' ')
      )
      const resolvedBranch = isStaff ? String(meta.branch_name || branch) : undefined
      const resolvedEmpId = isStaff ? String(meta.employee_id || employeeId) : undefined

      onLoginSuccess(role, {
        email: email.trim(),
        employeeId: resolvedEmpId,
        branch: resolvedBranch,
        name: resolvedName,
      })
    } catch (err: unknown) {
      setIsErrorMsg(true)
      const message = err instanceof Error ? err.message : ''
      setForgotMessage(
        message || 'Sign-in failed. Check your email and password, or confirm your account is registered.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="auth-screen">
      <div className="auth-story">
        <Brand onClick={() => setPage('home')} />
        <div>
          <h1>
            Track your pair
            <br />
            to pickup.
          </h1>
          <p>
            Drop off your sneakers at any of our 7 branches, get 4-angle before-and-after photos, and pay at the counter after we check your pair.
          </p>
        </div>
        <div className="auth-rbac-preview">
          <h4>Shop Hours &amp; Locations</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12.5 }}>
            <div>
              <b>Flagship Store:</b> West Capitol Dr., Brgy. Kapitolyo, Pasig City
            </div>
            <div>
              <b>Store Hours:</b> Open Daily, 10:00 AM - 8:00 PM
            </div>
            <div>
              <b>Branches:</b> Pasig · San Juan · Quezon City · Pateros · Montalban · Morong · Bacoor
            </div>
          </div>
        </div>
      </div>

      <div className="auth-form-wrap">
        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="auth-mobile-brand">
            <Brand onClick={() => setPage('home')} />
          </div>
          <button type="button" className="back-link" onClick={() => setPage('home')}>
            <ArrowLeft size={14} aria-hidden="true" /> Back to Home
          </button>

          <h1>{isCreatingAccount ? `Create ${roleLabel} Account` : `${roleLabel} Sign In`}</h1>
          <p>
            {isCustomer
              ? isCreatingAccount
                ? 'Create an account to book drop-offs and track your pairs.'
                : 'Sign in to book a drop-off or check on your shoes.'
              : isStaff
              ? 'Sign in with your branch staff account.'
              : 'Sign in to manage branches, orders, and inventory.'}
          </p>

          {forgotMessage && (
            <div
              className={isErrorMsg ? 'wmk-alert-error' : 'wmk-alert-success'}
              role={isErrorMsg ? 'alert' : 'status'}
              aria-live={isErrorMsg ? 'assertive' : 'polite'}
              style={{ marginBottom: 14 }}
            >
              {forgotMessage}
            </div>
          )}

          {isCreatingAccount && (
            <label htmlFor="auth-full-name">
              Full Name
              <input
                id="auth-full-name"
                type="text"
                required
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
              />
            </label>
          )}

          {isStaff && (
            <>
              <label htmlFor="auth-employee-id">
                Employee ID
                <input
                  id="auth-employee-id"
                  type="text"
                  required
                  autoComplete="off"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  placeholder="Enter your Employee ID (e.g. WMK-EMP-0104)"
                />
              </label>

              <label htmlFor="auth-branch-select">
                Assigned Branch
                <select
                  id="auth-branch-select"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  required
                >
                  {staffBranches.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}

          <label htmlFor="auth-email-input">
            {isAdmin ? 'Administrator Email' : 'Email Address'}
            <input
              id="auth-email-input"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={isAdmin ? 'Enter administrator email' : 'Enter your email address'}
            />
          </label>

          <label htmlFor="auth-password-input">
            Password
            <input
              id="auth-password-input"
              type="password"
              required
              autoComplete={isCreatingAccount ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
            />
          </label>

          <button type="submit" className="primary auth-submit" disabled={isSubmitting}>
            {isSubmitting
              ? isCreatingAccount
                ? 'Creating account...'
                : 'Signing in...'
              : isCreatingAccount
              ? `Register ${roleLabel} Account`
              : 'Sign In'}{' '}
            <ArrowRight size={16} aria-hidden="true" />
          </button>

          <div className="auth-links-row">
            <button
              type="button"
              onClick={() => {
                if (!email.trim()) {
                  setIsErrorMsg(true)
                  setForgotMessage('Enter your email address first to request a password reset.')
                  return
                }
                void requestPasswordResetEmail(email.trim()).catch(() => null)
                setIsErrorMsg(false)
                setForgotMessage(`If an account matches ${email.trim()}, we sent password reset instructions to your inbox.`)
              }}
            >
              Forgot Password?
            </button>
            {isCustomer ? (
              <button
                type="button"
                onClick={() => {
                  setIsCreatingAccount(!isCreatingAccount)
                  setForgotMessage('')
                  setIsErrorMsg(false)
                }}
              >
                {isCreatingAccount ? 'Already registered? Sign In' : 'Create Account'}
              </button>
            ) : (
              <span className="wmk-role-link-note">Provisioned by WashMyKicks HQ</span>
            )}
          </div>
        </form>
      </div>
    </section>
  )
}
