import { apiUrl } from '../api'
import { useState } from 'react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import './Auth.css'

function VerifyEmail() {
  const location = useLocation()
  const navigate = useNavigate()

  const [email, setEmail] = useState(location.state?.email || '')
  const [code, setCode] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSendCode() {
    if (loading || !email.trim()) return

    setLoading(true)
    setError('')
    setMessage('')

    try {
      const response = await fetch(apiUrl('/resend-verification'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Unable to send verification code.')
      }

      setCodeSent(true)
      setCode('')
      setMessage(data.message + ' In this local development version, check the backend terminal for the code.')
    } catch (err) {
      setError(err.message || 'Unable to connect to the server.')
    } finally {
      setLoading(false)
    }
  }

  async function handleVerify(event) {
    event.preventDefault()

    if (loading || code.length !== 6) return

    setLoading(true)
    setError('')
    setMessage('')

    try {
      const response = await fetch(apiUrl('/verify-email'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          code
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Verification failed.')
      }

      navigate('/login', {
        state: { message: 'Email verified successfully. You can now log in.' }
      })
    } catch (err) {
      setError(err.message || 'Unable to connect to the server.')
      setCode('')
    } finally {
      setLoading(false)
    }
  }

  function handleCodeChange(event) {
    setCode(event.target.value.replace(/\D/g, '').slice(0, 6))
    setError('')
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">IM</div>
        <h1>Verify Your Email</h1>

        <p className="auth-subtitle">
          Enter your registered email address to receive a six-digit verification code.
        </p>

        <form onSubmit={handleVerify}>
          <label>Email address</label>
          <input
            type="email"
            value={email}
            onChange={event => setEmail(event.target.value)}
            placeholder="Enter your registered email"
            required
            disabled={loading || codeSent}
          />

          {!codeSent && (
            <button
              type="button"
              className="auth-button"
              onClick={handleSendCode}
              disabled={loading || !email.trim()}
            >
              {loading ? 'Sending...' : 'Send Verification Code'}
            </button>
          )}

          {codeSent && (
            <>
              <label>Verification code</label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength="6"
                value={code}
                onChange={handleCodeChange}
                placeholder="Enter six-digit code"
                required
                disabled={loading}
              />

              <button
                type="submit"
                className="auth-button"
                disabled={loading || code.length !== 6}
              >
                {loading ? 'Verifying...' : 'Verify Email'}
              </button>

              <button
                type="button"
                className="auth-button"
                onClick={handleSendCode}
                disabled={loading}
              >
                Resend Verification Code
              </button>
            </>
          )}
        </form>

        {error && <p role="alert" style={{ color: '#dc2626' }}>{error}</p>}
        {message && <p role="status">{message}</p>}

        <p className="auth-footer">
          <Link to="/login">Return to login</Link>
        </p>

        <p className="auth-legal">
          Verification codes expire after five minutes.
          Email delivery is not yet connected in this development version.
        </p>
      </div>
    </div>
  )
}

export default VerifyEmail
