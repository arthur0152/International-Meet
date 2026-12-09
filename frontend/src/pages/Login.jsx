import { apiUrl } from '../api'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import './Auth.css'

function Login() {
  const location = useLocation()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')
    setLoading(true)

    try {
      const response = await fetch(apiUrl('/login'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Login failed.')
      }

      sessionStorage.setItem('international-meet-token', data.access_token)
      sessionStorage.setItem('international-meet-user', JSON.stringify(data.user))

      navigate('/dashboard')

    } catch (error) {
      setMessage(error.message || 'Unable to connect to the server.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">IM</div>
        <h1>Welcome Back</h1>
        <p className="auth-subtitle">
          Sign in to continue your International Meet journey.
        </p>

        {location.state?.message && (
          <p>{location.state.message}</p>
        )}

        <form onSubmit={handleSubmit}>
          <label>Email address</label>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Enter your email"
            required
          />

          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password"
            required
          />

          <p className="auth-footer">
            <Link to="/forgot-password">Forgot Password?</Link>
          </p>

          {message && <p role="alert">{message}</p>}

          <button type="submit" className="auth-button" disabled={loading}>
            {loading ? 'Signing in...' : 'Log in'}
          </button>
        </form>

        <p className="auth-footer">
          Don't have an account? <Link to="/register">Create one</Link>
        </p>

        <p className="auth-legal">
          International Meet is for adults aged 18 and above.
        </p>
      </div>
    </div>
  )
}

export default Login
