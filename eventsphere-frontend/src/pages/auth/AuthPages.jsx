import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2, Eye, EyeOff, KeyRound, Mail, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { Button } from '../../components/ui'
import { useAppStore } from '../../stores/useAppStore'
import { env } from '../../config/env'

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(6, 'Use at least 6 characters.'),
  role: z.enum(['admin', 'exhibitor', 'attendee']),
})
const registerSchema = z
  .object({
    name: z.string().min(2, 'Enter your full name.'),
    email: z.string().email('Enter a valid email address.'),
    role: z.enum(['exhibitor', 'attendee']),
    password: z.string().min(8, 'Use at least 8 characters.'),
    confirmPassword: z.string(),
    consent: z.literal(true, { error: 'You must agree to continue.' }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  })

function PasswordField({ label, error, registration, visible, placeholder = 'Enter your password' }) {
  const [show, setShow] = useState(false)
  return (
    <label className="password-field">
      <span>{label}</span>
      <div>
        <input type={(visible ?? show) ? 'text' : 'password'} placeholder={placeholder} {...registration} />
        {visible === undefined && (
        <button
          type="button"
          onClick={() => setShow(!show)}
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          {show ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
        )}
      </div>
      {error && <small className="field-error">{error}</small>}
    </label>
  )
}

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const loginAs = useAppStore((state) => state.loginAs)
  const login = useAppStore((state) => state.login)
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: 'attendee@demo.eventsphere.test',
      password: 'demo1234',
      role: 'attendee',
    },
  })
  const submit = async (data) => {
    setLoading(true)
    try {
      const user = env.useMocks
        ? (loginAs(data.role), { role: data.role })
        : await login({ email: data.email, password: data.password })
      const requested = location.state?.from
      navigate(requested?.startsWith(`/${user.role}/`) ? requested : `/${user.role}/dashboard`, {
        replace: true,
      })
    } finally {
      setLoading(false)
    }
  }
  return (
    <section className="auth-card">
      <div className="auth-card__heading">
        <span className="auth-icon">
          <KeyRound />
        </span>
        <span className="eyebrow">Welcome back</span>
        <h1>Sign in to your workspace</h1>
        <p>Use the development role selector to explore each portal with simulated data.</p>
      </div>
      <form onSubmit={handleSubmit(submit)}>
        <label>
          <span>Email address</span>
          <input type="email" {...register('email')} />
          {errors.email && <small className="field-error">{errors.email.message}</small>}
        </label>
        <PasswordField
          label="Password"
          visible={showPassword}
          registration={register('password')}
          error={errors.password?.message}
        />
        <label className="checkbox-label"><input type="checkbox" checked={showPassword} onChange={(event) => setShowPassword(event.target.checked)} /><span>Show password</span></label>
        <div className="form-between">
          <label className="checkbox-label">
            <input type="checkbox" /> <span>Remember this device</span>
          </label>
          <Link to="/forgot-password">Forgot password?</Link>
        </div>
        <fieldset className="role-selector">
          <legend>Development role</legend>
          {['attendee', 'exhibitor', 'admin'].map((role) => (
            <label key={role}>
              <input type="radio" value={role} {...register('role')} />
              <span>{role === 'admin' ? 'Organizer' : role}</span>
            </label>
          ))}
        </fieldset>
        <Button type="submit" size="lg" loading={loading}>
          Sign in
        </Button>
      </form>
      <p className="auth-card__switch">
        New to EventSphere? <Link to="/register">Create an account</Link>
      </p>
      <div className="auth-disclaimer">
        <ShieldCheck />
        <p>
          Demo authentication is active only because{' '}
          <span className="mono">VITE_USE_MOCKS=true</span>. No production credentials are stored.
        </p>
      </div>
    </section>
  )
}

export function RegisterPage() {
  const registerAccount = useAppStore((state) => state.registerAccount)
  const [success, setSuccess] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [passwordLength, setPasswordLength] = useState(0)
  const {
    register,
    handleSubmit: rawHandleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: 'attendee', consent: false },
  })
  const submit = async (data) => {
    if (!env.useMocks)
      await registerAccount({
        fullName: data.name,
        email: data.email,
        role: data.role,
        password: data.password,
      })
    setSuccess(true)
  }
  const handleSubmit = (demoHandler) => rawHandleSubmit(env.useMocks ? demoHandler : submit)
  if (success)
    return (
      <section className="auth-card auth-success">
        <CheckCircle2 />
        <span className="eyebrow">Registration recorded</span>
        <h1>Check your inbox to continue.</h1>
        <p>
          This is a neutral development confirmation. The production backend must create the account
          and send any email.
        </p>
        <Link className="button button--primary button--lg" to="/login">
          Continue to sign in
        </Link>
      </section>
    )
  return (
    <section className="auth-card">
      <div className="auth-card__heading">
        <span className="eyebrow">Create your account</span>
        <h1>Choose how you’ll take part</h1>
        <p>Organizer accounts are provisioned through an authorized backend workflow.</p>
      </div>
      <form onSubmit={handleSubmit(() => setSuccess(true))}>
        <label>
          <span>Full name</span>
          <input {...register('name')} placeholder="Your full name" />
          {errors.name && <small className="field-error">{errors.name.message}</small>}
        </label>
        <label>
          <span>Email address</span>
          <input type="email" {...register('email')} placeholder="name@company.com" />
          {errors.email && <small className="field-error">{errors.email.message}</small>}
        </label>
        <fieldset className="role-selector role-selector--cards">
          <legend>I want to join as</legend>
          {['attendee', 'exhibitor'].map((role) => (
            <label key={role}>
              <input type="radio" value={role} {...register('role')} />
              <span>
                <strong>{role}</strong>
                <small>
                  {role === 'attendee'
                    ? 'Discover events and build your agenda'
                    : 'Apply, reserve booths, and manage your presence'}
                </small>
              </span>
            </label>
          ))}
        </fieldset>
        <PasswordField
          label="Password"
          visible={showPassword}
          registration={register('password', {
            onChange: (event) => setPasswordLength(event.target.value.length),
          })}
          error={errors.password?.message}
          placeholder="At least 8 characters"
        />
        <div className="password-strength">
          <i style={{ width: `${Math.min(100, passwordLength * 10)}%` }} />
          <span>
            {passwordLength < 8
              ? 'Use 8+ characters'
              : passwordLength < 11
                ? 'Good password'
                : 'Strong password'}
          </span>
        </div>
        <PasswordField
          label="Confirm password"
          visible={showPassword}
          registration={register('confirmPassword')}
          error={errors.confirmPassword?.message}
        />
        <label className="checkbox-label"><input type="checkbox" checked={showPassword} onChange={(event) => setShowPassword(event.target.checked)} /><span>Show passwords</span></label>
        <label className="checkbox-label">
          <input type="checkbox" {...register('consent')} />
          <span>
            I agree to the <Link to="/terms">terms</Link> and acknowledge the{' '}
            <Link to="/privacy-policy">privacy notice</Link>.
          </span>
        </label>
        {errors.consent && <small className="field-error">{errors.consent.message}</small>}
        <Button type="submit" size="lg">
          Create account
        </Button>
      </form>
      <p className="auth-card__switch">
        Already registered? <Link to="/login">Sign in</Link>
      </p>
    </section>
  )
}

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false)
  return (
    <section className="auth-card">
      {sent ? (
        <div className="auth-success">
          <Mail />
          <span className="eyebrow">Request received</span>
          <h1>Check your email</h1>
          <p>
            If an account exists for that address, the backend will send reset instructions. This
            neutral message protects account privacy.
          </p>
          <Link className="button button--primary button--lg" to="/login">
            Back to sign in
          </Link>
        </div>
      ) : (
        <>
          <div className="auth-card__heading">
            <span className="auth-icon">
              <Mail />
            </span>
            <span className="eyebrow">Password help</span>
            <h1>Reset your password</h1>
            <p>Enter your account email. We’ll prepare a secure reset request for the backend.</p>
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              setSent(true)
            }}
          >
            <label>
              <span>Email address</span>
              <input type="email" required placeholder="name@company.com" />
            </label>
            <Button type="submit" size="lg">
              Send reset instructions
            </Button>
          </form>
          <p className="auth-card__switch">
            <Link to="/login">Back to sign in</Link>
          </p>
        </>
      )}
    </section>
  )
}

export function ResetPasswordPage() {
  const [success, setSuccess] = useState(false)
  return (
    <section className="auth-card">
      {success ? (
        <div className="auth-success">
          <CheckCircle2 />
          <span className="eyebrow">Password updated</span>
          <h1>You can sign in now</h1>
          <p>
            The production version will show this state only after the backend verifies the reset
            token.
          </p>
          <Link className="button button--primary button--lg" to="/login">
            Continue to sign in
          </Link>
        </div>
      ) : (
        <>
          <div className="auth-card__heading">
            <span className="auth-icon">
              <KeyRound />
            </span>
            <span className="eyebrow">Choose a new password</span>
            <h1>Secure your account</h1>
            <p>This development screen is prepared for a backend-managed reset token.</p>
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              setSuccess(true)
            }}
          >
            <PasswordField
              label="New password"
              registration={{ name: 'password' }}
              placeholder="At least 8 characters"
            />
            <PasswordField
              label="Confirm new password"
              registration={{ name: 'confirmPassword' }}
            />
            <Button type="submit" size="lg">
              Update password
            </Button>
          </form>
        </>
      )}
    </section>
  )
}
