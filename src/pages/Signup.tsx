import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import './Auth.css'

export default function Signup() {
  const auth = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  return (
    <div className="authWrap">
      <div className="authCard">
        <div className="authHead">
          <h2>Create account</h2>
          <p>Sign up to use the simulator.</p>
        </div>

        <form
          className="authForm"
          onSubmit={(e) => {
            e.preventDefault()
            setBusy(true)
            setError(null)
            const res = auth.signup(email, password)
            setBusy(false)
            if (!res.ok) {
              setError(res.error)
              return
            }
            navigate('/', { replace: true })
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
              autoComplete="new-password"
            />
          </div>

          <button className="authBtn" type="submit" disabled={busy}>
            Sign up
          </button>
        </form>

        <div className="authFooter">
          <span>
            Already have an account?{' '}
            <Link className="authLink" to="/login">
              Log in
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

