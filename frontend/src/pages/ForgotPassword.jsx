import { apiUrl } from '../api'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './Auth.css'

function ForgotPassword() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function hasStrongPassword(password) {
    const specialCount = [...password].filter(
      character => !/[a-zA-Z0-9\\s]/.test(character)
    ).length

    return password.length >= 8 && specialCount >= 2
  }

  async function handleSendCode() {
    if (loading || !email.trim()) return

    setLoading(true)
    setError('')
    setMessage('')

    try {
      const response = await fetch(apiUrl('/forgot-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Unable to request reset code.')
      }

      setCodeSent(true)
      setMessage(
        'If the account exists, a reset code has been generated. In this local development version, check the backend terminal.'
      )
    } catch (err) {
      setError(err.message || 'Unable to connect to the server.')
    } finally {
      setLoading(false)
    }
  }

  async function handleReset(event) {
    event.preventDefault()

    if (loading) return

    setError('')
    setMessage('')

    if (code.length !== 6) {
      setError('Enter the six-digit reset code.')
      return
    }

    if (!hasStrongPassword(newPassword)) {
      setError('Password must have at least 8 characters and 2 special characters.')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('The two passwords do not match.')
      return
    }

    setLoading(true)

    try {
      const response = await fetch(apiUrl('/reset-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          code,
          new_password: newPassword
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Password reset failed.')
      }

      navigate('/login', {
        state: { message: 'Password changed successfully. Please log in with your new password.' }
      })
    } catch (err) {
      setError(err.message || 'Unable to connect to the server.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">IM</div>
        <h1>Reset Your Password</h1>

        <p className="auth-subtitle">
          Recover access to your International Meet account.
        </p>

        <form onSubmit={handleReset}>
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
              {loading ? 'Sending...' : 'Send Reset Code'}
            </button>
          )}

          {codeSent && (
            <>
              <label>Six-digit reset code</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength="6"
                value={code}
                onChange={event => {
                  setCode(event.target.value.replace(/\\D/g, '').slice(0, 6))
                  setError('')
                }}
                placeholder="Enter reset code"
                required
              />

              <label>New password</label>
              <input
                type="password"
                value={newPassword}
                onChange={event => setNewPassword(event.target.value)}
                placeholder="Create a new password"
                required
              />

              <label>Confirm new password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={event => setConfirmPassword(event.target.value)}
                placeholder="Enter new password again"
                required
              />

              <p className="auth-legal">
                Minimum 8 characters and at least 2 special characters.
              </p>

              <button
                type="submit"
                className="auth-button"
                disabled={loading}
              >
                {loading ? 'Resetting...' : 'Reset Password'}
              </button>
            </>
          )}
        </form>

        {error && <p role="alert" style={{ color: '#dc2626' }}>{error}</p>}
        {message && <p role="status">{message}</p>}

        <p className="auth-footer">
          <Link to="/login">Return to Login</Link>
        </p>
      </div>
    </div>
  )
}

export default ForgotPassword
