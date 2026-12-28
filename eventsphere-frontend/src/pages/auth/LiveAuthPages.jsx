import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2, Eye, EyeOff, KeyRound, Mail } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '../../components/ui'
import { authService } from '../../services/authService'
import { useAppStore } from '../../stores/useAppStore'

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.').max(128, 'Use no more than 128 characters.'),
})
const registrationPassword = z
  .string()
  .min(8, 'Use at least 8 characters.')
  .max(128, 'Use no more than 128 characters.')
  .regex(/[a-z]/, 'Include a lowercase letter.')
  .regex(/[A-Z]/, 'Include an uppercase letter.')
  .regex(/\d/, 'Include a number.')
const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(3, 'Enter at least 3 characters.')
      .max(30, 'Use no more than 30 characters.'),
    email: z.string().trim().email('Enter a valid email address.').max(254),
    role: z.enum(['exhibitor', 'attendee']),
    password: registrationPassword,
    confirmPassword: z.string(),
    consent: z.literal(true, { error: 'You must agree to continue.' }),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  })

function Field({ label, error, type, visible, ...props }) {
  const [showPassword, setShowPassword] = useState(false)
  const isPassword = type === 'password'
  return (
    <label className={isPassword ? 'password-field' : undefined}>
      <span>{label}</span>
      {isPassword && visible !== undefined ? (
        <input {...props} type={visible ? 'text' : 'password'} />
      ) : isPassword ? (
        <div>
          <input {...props} type={showPassword ? 'text' : 'password'} />
          <button
            type="button"
            aria-label={`${showPassword ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
            aria-pressed={showPassword}
            onClick={() => setShowPassword((visible) => !visible)}
          >
            {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
          </button>
        </div>
      ) : <input {...props} type={type} />}
      {error && <small className="field-error">{error.message}</small>}
    </label>
  )
}

export function LoginPage() {
  const login = useAppStore((state) => state.login),
    navigate = useNavigate(),
    location = useLocation()
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(loginSchema) })
  const submit = async (values) => {
    setLoading(true)
    try {
      const user = await login(values)
      const requested = location.state?.from
      navigate(requested?.startsWith(`/${user.role}/`) ? requested : `/${user.role}/dashboard`, {
        replace: true,
      })
    } catch (error) {
      setError('root', { message: error.message })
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
        <p>Use your EventSphere account credentials.</p>
      </div>
      <form onSubmit={handleSubmit(submit)}>
        <Field
          label="Email address"
          type="email"
          autoComplete="email"
          error={errors.email}
          {...register('email')}
        />
        <Field
          label="Password"
          type="password"
          autoComplete="current-password"
          visible={showPassword}
          error={errors.password}
          {...register('password')}
        />
        <label className="checkbox-label">
          <input type="checkbox" checked={showPassword} onChange={(event) => setShowPassword(event.target.checked)} />
          <span>Show password</span>
        </label>
        {errors.root && (
          <small className="field-error" role="alert">
            {errors.root.message}
          </small>
        )}
        <div className="form-between">
          <span />
          <Link to="/forgot-password">Forgot password?</Link>
        </div>
        <Button type="submit" size="lg" loading={loading}>
          Sign in
        </Button>
      </form>
      <p className="auth-card__switch">
        New to EventSphere? <Link to="/register">Create an account</Link>
      </p>
    </section>
  )
}

export function RegisterPage() {
  const registerAccount = useAppStore((state) => state.registerAccount),
    navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: 'attendee', consent: false },
  })
  const submit = async ({ confirmPassword: _confirm, ...values }) => {
    setLoading(true)
    try {
      const user = await registerAccount(values)
      navigate(`/${user.role}/dashboard`, { replace: true })
    } catch (error) {
      const allowed = ['fullName', 'email', 'password', 'role', 'consent']
      const details =
        error.errors?.filter((item) => allowed.includes(item.field?.replace(/^body\./, ''))) || []
      if (details.length)
        details.forEach((item) =>
          setError(item.field.replace(/^body\./, ''), { type: 'server', message: item.message }),
        )
      else setError('root', { message: error.message })
    } finally {
      setLoading(false)
    }
  }
  return (
    <section className="auth-card">
      <div className="auth-card__heading">
        <span className="eyebrow">Create your account</span>
        <h1>Choose how you’ll take part</h1>
        <p>Organizer accounts are provisioned securely by the backend.</p>
      </div>
      <form onSubmit={handleSubmit(submit)}>
        <Field label="Full name" autoComplete="name" error={errors.fullName} {...register('fullName')} />
        <Field label="Email address" type="email" error={errors.email} {...register('email')} />
        <fieldset className="role-selector role-selector--cards">
          <legend>I want to join as</legend>
          {['attendee', 'exhibitor'].map((role) => (
            <label key={role}>
              <input type="radio" value={role} {...register('role')} />
              <span>
                <strong>{role}</strong>
              </span>
            </label>
          ))}
        </fieldset>
        <Field
          label="Password"
          type="password"
          autoComplete="new-password"
          visible={showPassword}
          error={errors.password}
          {...register('password')}
        />
        {errors.password && <small className="field-error">Use 8–128 characters, including an uppercase letter, a lowercase letter and a number.</small>}
        <Field
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          visible={showPassword}
          error={errors.confirmPassword}
          {...register('confirmPassword')}
        />
        <label className="checkbox-label">
          <input type="checkbox" checked={showPassword} onChange={(event) => setShowPassword(event.target.checked)} />
          <span>Show passwords</span>
        </label>
        <label className="checkbox-label">
          <input type="checkbox" {...register('consent')} />
          <span>
            I agree to the <Link to="/terms">terms</Link> and privacy notice.
          </span>
        </label>
        {errors.consent && <small className="field-error">{errors.consent.message}</small>}
        {errors.root && <small className="field-error">{errors.root.message}</small>}
        <Button type="submit" size="lg" loading={loading}>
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
  const [sent, setSent] = useState(false),
    [loading, setLoading] = useState(false)
  const submit = async (event) => {
    event.preventDefault()
    setLoading(true)
    try {
      await authService.forgotPassword(new FormData(event.currentTarget).get('email'))
      setSent(true)
    } catch (error) {
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }
  return (
    <section className="auth-card">
      {sent ? (
        <div className="auth-success">
          <Mail />
          <h1>Check your email</h1>
          <p>If that account exists, reset instructions have been prepared.</p>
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
            <h1>Reset your password</h1>
            <p>Enter your registered account email.</p>
          </div>
          <form onSubmit={submit}>
            <Field name="email" label="Email address" type="email" required />
            <Button type="submit" size="lg" loading={loading}>
              Send reset instructions
            </Button>
          </form>
        </>
      )}
    </section>
  )
}

export function ResetPasswordPage() {
  const [params] = useSearchParams(),
    [success, setSuccess] = useState(false),
    [loading, setLoading] = useState(false)
  const submit = async (event) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget),
      password = data.get('password')
    if (password !== data.get('confirmPassword')) return toast.error('Passwords do not match')
    const validation = registrationPassword.safeParse(password)
    if (!validation.success) return toast.error(validation.error.issues[0].message)
    setLoading(true)
    try {
      await authService.resetPassword(params.get('token'), password)
      setSuccess(true)
    } catch (error) {
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }
  return (
    <section className="auth-card">
      {success ? (
        <div className="auth-success">
          <CheckCircle2 />
          <h1>Password updated</h1>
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
            <h1>Choose a new password</h1>
          </div>
          <form onSubmit={submit}>
            <Field name="password" label="New password" type="password" minLength="8" maxLength="128" required />
            <Field
              name="confirmPassword"
              label="Confirm password"
              type="password"
              minLength="8"
              maxLength="128"
              required
            />
            <small>Use 8–128 characters, including an uppercase letter, a lowercase letter and a number.</small>
            <Button type="submit" size="lg" loading={loading} disabled={!params.get('token')}>
              Update password
            </Button>
            {!params.get('token') && <small className="field-error">Reset token is missing.</small>}
          </form>
        </>
      )}
    </section>
  )
}
