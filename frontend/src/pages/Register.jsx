import { apiUrl } from '../api'


import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './Auth.css'

function Register() {
  const navigate = useNavigate()

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    date_of_birth: '',
    invite_code: '',
    password: '',
    confirm_password: ''
  })

  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function handleChange(event) {
    setForm({
      ...form,
      [event.target.name]: event.target.value
    })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (form.password !== form.confirm_password) {
      setError('Your passwords do not match.')
      return
    }

    setLoading(true)

    try {
      const response = await fetch(apiUrl('/register'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          full_name: form.full_name,
          email: form.email,
          phone: form.phone,
          date_of_birth: form.date_of_birth,
          invite_code: form.invite_code,
          password: form.password
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Registration failed.')
      }

      navigate('/verify-email', {
        state: { email: form.email.trim().toLowerCase() }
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

        <h1>Join International Meet</h1>

        <p className="auth-subtitle">
          Start building meaningful connections across borders.
        </p>

        <form onSubmit={handleSubmit}>
          <label>Full name</label>
          <input
            name="full_name"
            type="text"
            placeholder="Enter your full name"
            value={form.full_name}
            onChange={handleChange}
            required
          />

          <label>Email address</label>
          <input
            name="email"
            type="email"
            placeholder="Enter your email"
            value={form.email}
            onChange={handleChange}
            required
          />

          <label>Phone number</label>
          <input
            name="phone"
            type="tel"
            placeholder="Enter phone number"
            value={form.phone}
            onChange={handleChange}
            required
          />

          <label>Date of birth</label>
          <input
            name="date_of_birth"
            type="date"
            value={form.date_of_birth}
            onChange={handleChange}
            required
          />
            <div className="form-group">
              <label htmlFor="invite_code">Private beta invitation code</label>
              <input
                id="invite_code"
                name="invite_code"
                type="text"
                value={form.invite_code}
                onChange={e => setForm(prev => ({ ...prev, invite_code: e.target.value }))}
                placeholder="Enter your invitation code"
                required
              />
            </div>

          <label>Password</label>
          <input
            name="password"
            type="password"
            placeholder="Create a password"
            minLength="8"
            value={form.password}
            onChange={handleChange}
            required
          />

          <label>Confirm password</label>
          <input
            name="confirm_password"
            type="password"
            placeholder="Confirm your password"
            minLength="8"
            value={form.confirm_password}
            onChange={handleChange}
            required
          />

          {error && (
            <p role="alert" style={{ color: '#dc2626' }}>
              {error}
            </p>
          )}

          <button
            type="submit"
            className="auth-button"
            disabled={loading}
          >
            {loading ? 'Creating account...' : 'Create my account'}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Log in</Link>
        </p>

        <p className="auth-legal">
          International Meet is restricted to adults aged 18 and above.
        </p>
      </div>
    </div>
  )
}

export default Register
