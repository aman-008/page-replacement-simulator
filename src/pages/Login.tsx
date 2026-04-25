import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import './Auth.css'

export default function Login() {
  const auth = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const from = useMemo(() => {
    const state = location.state as { from?: { pathname?: string } } | null
    return state?.from?.pathname && state.from.pathname !== '/login' ? state.from.pathname : '/'
  }, [location.state])

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  return (
    <div className="authWrap">
      <div className="authCard">
        <div className="authHead">
          <h2>Log in</h2>
          <p>Access the page replacement simulator.</p>
        </div>

        <form
          className="authForm"
          onSubmit={(e) => {
            e.preventDefault()
            setBusy(true)
            setError(null)
            const res = auth.login(email, password)
            setBusy(false)
            if (!res.ok) {
              setError(res.error)
              return
            }
            navigate(from, { replace: true })
          }}
        >
          {error ? <div className="authError">{error}</div> : null}

          <div className="authField">
            <label htmlFor="email">Email</label>
            <input id="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </div>

          <div className="authField">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>

          <button className="authBtn" type="submit" disabled={busy}>
            Log in
          </button>
        </form>

        <div className="authFooter">
          <span>
            No account?{' '}
            <Link className="authLink" to="/signup">
              Sign up
            </Link>
          </span>
          <Link className="authLink" to="/">
            Go to app
          </Link>
        </div>
      </div>
    </div>
  )
}

