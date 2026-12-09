import { apiUrl } from '../api'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './Suggestions.css'

export default function Suggestions() {
  const navigate = useNavigate()
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    const token = sessionStorage.getItem('token')

    if (!token) {
      navigate('/login')
      return
    }

    fetch(apiUrl('/suggestions'), {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(async response => {
        if (!response.ok) {
          const data = await response.json()
          throw new Error(data.detail || 'Could not load suggestions.')
        }
        return response.json()
      })
      .then(data => setMembers(data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [navigate])

  async function sendRequest(memberId) {
    const token = sessionStorage.getItem('token')
    setSending(memberId)
    setMessage('')

    try {
      const response = await fetch(
        apiUrl(`/friend-requests/${memberId}`),
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        }
      )

      const data = await response.json()
      if (!response.ok) throw new Error(data.detail || 'Request failed.')

      setMembers(current => current.filter(member => member.id !== memberId))
      setMessage('Friend request sent successfully.')
    } catch (err) {
      setMessage(err.message)
    } finally {
      setSending(null)
    }
  }

  return (
    <main className="suggestions-page">
      <header className="suggestions-header">
        <button onClick={() => navigate('/dashboard')}>? Dashboard</button>
        <p className="suggestions-eyebrow">INTERNATIONAL MEET</p>
        <h1>Suggested connections</h1>
        <p>Discover people who share your interests and passions.</p>
      </header>

      {loading && <p>Finding your matches...</p>}
      {error && <p className="suggestions-error">{error}</p>}
      {message && <p className="suggestions-message">{message}</p>}

      {!loading && !error && members.length === 0 && (
        <section className="suggestions-empty">
          <h2>No suggestions available yet</h2>
          <p>New eligible members will appear here as they join.</p>
        </section>
      )}

      <section className="suggestions-grid">
        {members.map(member => (
          <article className="suggestion-card" key={member.id}>
            <div className="suggestion-photo">
              {member.profile_picture
                ? <img src={member.profile_picture} alt="" />
                : <span>{(member.username || '?')[0].toUpperCase()}</span>}
            </div>

            <div className="suggestion-details">
              <h2>@{member.username}, {member.age}</h2>
              <p className="suggestion-location">
                {[member.location, member.country].filter(Boolean).join(', ')}
              </p>
              <p>{member.bio || 'No biography added yet.'}</p>

              <div className="shared-interests">
                <strong>
                  {member.shared_interest_count} shared interests
                </strong>
                <div className="suggestion-tags">
                  {(member.shared_interests || []).map(interest => (
                    <span key={interest}>{interest}</span>
                  ))}
                </div>
              </div>

              <button
                className="suggestion-request-button"
                disabled={sending === member.id}
                onClick={() => sendRequest(member.id)}
              >
                {sending === member.id ? 'Sending...' : 'Send Friend Request'}
              </button>
            </div>
          </article>
        ))}
      </section>
    </main>
  )
}
