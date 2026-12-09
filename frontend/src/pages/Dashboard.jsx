import { apiUrl } from '../api'
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useTheme } from '../ThemeContext'
import './Dashboard.css'

function Dashboard() {
  const { theme, toggleTheme } = useTheme()
  const [menuOpen, setMenuOpen] = useState(false)
  const [pendingRequests, setPendingRequests] = useState(0)

  useEffect(() => {
    const checkRequests = async () => {
      const token = sessionStorage.getItem('token')
      if (!token) return

      try {
        const response = await fetch(
          apiUrl('/friend-requests/received'),
          { headers: { Authorization: `Bearer ${token}` } }
        )

        if (response.ok) {
          const requests = await response.json()
          setPendingRequests(requests.length)
        }
      } catch (error) {
        console.error('Could not check friend requests:', error)
      }
    }

    checkRequests()
    const timer = setInterval(checkRequests, 15000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="dashboard">
      <header className="modern-header">
        <Link to="/dashboard" className="brand">
          <span className="dashboard-logo">IM</span>
          <span>International Meet</span>
        </Link>

        <div className="header-actions">
          <button className="icon-button" aria-label="Notifications">
            ?
          </button>

          <button
            className="icon-button"
            aria-label="Toggle settings menu"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            ?
          </button>

          {menuOpen && (
            <div className="settings-menu">
              <button onClick={toggleTheme}>
                {theme === 'dark' ? 'Light mode' : 'Dark mode'}
              </button>
              <Link to="/profile">My Profile</Link>
          <Link to="/suggestions">Match Suggestions</Link>
          <Link to="/requests">
            Friend Requests
            {pendingRequests > 0 && (
              <span className="requests-badge">{pendingRequests}</span>
            )}
          </Link>
              <Link to="/settings">Settings</Link>
              <Link to="/">Log out</Link>
            </div>
          )}
        </div>
      </header>

      <main className="modern-main">
        <section className="discovery-heading">
          <span className="eyebrow">ONE WORLD. COUNTLESS CONNECTIONS.</span>
          <h1>Discover your world.</h1>
          <p>Meet people, share interests and build meaningful connections.</p>
        </section>

        <section className="discovery-layout">
          <div className="profile-card">
            <div className="profile-placeholder">
              <span>??</span>
              <p>Profile discovery</p>
            </div>

            <div className="profile-details">
              <span className="online-label">? Discovering globally</span>
              <h2>Meet someone new</h2>
              <p>
                Discover profiles and explore shared interests,
                cultures and ambitions.
              </p>

              <div className="profile-tags">
                <span>Travel</span>
                <span>Culture</span>
                <span>Music</span>
              </div>

              <button className="request-button" disabled>
                Friend requests coming soon
              </button>
            </div>
          </div>

          <aside className="discovery-side">
            <div className="side-card">
              <span className="side-icon">?</span>
              <h3>Global connections</h3>
              <p>
                Explore people from different countries
                and backgrounds.
              </p>
            </div>

            <div className="side-card">
              <span className="side-icon">?</span>
              <h3>Meaningful connections</h3>
              <p>
                Communication unlocks after a friend request
                is accepted.
              </p>
            </div>
          </aside>
        </section>

        <section className="international-features">
          <div className="international-welcome">
            <span className="international-eyebrow">ONE WORLD. COUNTLESS CONNECTIONS.</span>
            <h1>Welcome to <span>International Meet</span></h1>
            <p>Discover people, build friendships and connect through shared interests across the world.</p>
          </div>

          <div className="international-feature-grid">
            <Link to="/discover" className="international-feature-card">
              <span className="feature-symbol">??</span>
              <div className="feature-image" style={{ backgroundImage: "url(https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=900&auto=format&fit=crop)" }}></div>
              <h2>Discover Members</h2>
              <p>Explore member profiles, cultures and interests.</p>
              <span className="feature-action">Explore members ?</span>
            </Link>

            <Link to="/requests" className="international-feature-card">
              <span className="feature-symbol">??</span>
              <div className="feature-image" style={{ backgroundImage: "url(https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=900&auto=format&fit=crop)" }}></div>
              <h2>Friend Requests</h2>
              <p>Review incoming requests and manage your connections.</p>
              <span className="feature-action">View requests ?</span>
            </Link>

            <Link to="/suggestions" className="international-feature-card">
              <span className="feature-symbol">?</span>
              <div className="feature-image" style={{ backgroundImage: "url(https://images.unsplash.com/photo-1528605248644-14dd04022da1?w=900&auto=format&fit=crop)" }}></div>
              <h2>Match Suggestions</h2>
              <p>Explore profiles with interests in common.</p>
              <span className="feature-action">See suggestions ?</span>
            </Link>

            <div className="international-feature-card feature-coming-soon">
              <span className="feature-symbol">??</span>
              <div className="feature-image" style={{ backgroundImage: "url(https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=900&auto=format&fit=crop)" }}></div>
              <h2>My Connections</h2>
              <p>Your accepted connections will be gathered here.</p>
              <span className="feature-action">Page coming soon</span>
            </div>

            <Link to="/profile" className="international-feature-card">
              <span className="feature-symbol">??</span>
              <div className="feature-image" style={{ backgroundImage: "url(https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=900&auto=format&fit=crop)" }}></div>
              <h2>My Profile</h2>
              <p>Manage your profile and the information members can see.</p>
              <span className="feature-action">View profile ?</span>
            </Link>

            <div className="international-feature-card feature-coming-soon">
              <span className="feature-symbol">??</span>
              <div className="feature-image" style={{ backgroundImage: "url(https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=900&auto=format&fit=crop)" }}></div>
              <h2>Private Chat</h2>
              <p>Private conversations for accepted connections.</p>
              <span className="feature-action">Coming soon</span>
            </div>
          </div>
        </section>

      </main>
    </div>
  )
}

export default Dashboard
