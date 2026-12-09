import { apiUrl } from '../api'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './Requests.css'

export default function Requests() {
  const navigate = useNavigate()
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const token = sessionStorage.getItem('token')

  async function loadRequests() {
    if (!token) {
      navigate('/login')
      return
    }

    try {
      const response = await fetch(apiUrl('/friend-requests/received'), {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (!response.ok) throw new Error('Could not load friend requests.')
      setRequests(await response.json())
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRequests()
  }, [])

  async function respond(requestId, status) {
    setMessage('')
    try {
      const response = await fetch(
        apiUrl(`/friend-requests/${requestId}/respond`),
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ status })
        }
      )

      const data = await response.json()
      if (!response.ok) throw new Error(data.detail || 'Request failed.')

      setMessage(`Friend request ${status}.`)
      await loadRequests()
    } catch (err) {
      setMessage(err.message)
    }
  }

  return (
    <main className="requests-page">
      <header className="requests-header">
        <button onClick={() => navigate('/dashboard')}>? Dashboard</button>
        <h1>Friend requests</h1>
        <p>People who would like to connect with you.</p>
      </header>

      {loading && <p>Loading requests...</p>}
      {error && <p className="requests-error">{error}</p>}
      {message && <p className="requests-message">{message}</p>}

      {!loading && !error && requests.length === 0 && (
        <section className="requests-empty">
          <h2>No requests yet</h2>
          <p>When someone sends you a friend request, it will appear here.</p>
        </section>
      )}

      <section className="requests-list">
        {requests.map(request => (
          <article className="request-card" key={request.request_id}>
            <div className="request-avatar">
              {request.profile_picture
                ? <img src={request.profile_picture} alt="" />
                : <span>{(request.username || '?')[0].toUpperCase()}</span>}
            </div>

            <div className="request-info">
              <h2>@{request.username}</h2>
              <p>{request.bio || 'No biography added yet.'}</p>
              <small>{[request.location, request.country].filter(Boolean).join(', ')}</small>
              <div className="request-actions">
                <button onClick={() => respond(request.request_id, 'accepted')}>
                  Accept
                </button>
                <button onClick={() => respond(request.request_id, 'declined')}>
                  Decline
                </button>
              </div>
            </div>
          </article>
        ))}
      </section>
    </main>
  )
}
