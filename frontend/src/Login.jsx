
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import './Auth.css'

function Login() {
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    setMessage('Login service is not connected yet.')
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

          {message && <p role="alert">{message}</p>}

          <button type="submit" className="auth-button">
            Log in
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
