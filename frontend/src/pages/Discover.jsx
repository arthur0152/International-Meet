import { apiUrl } from '../api'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './Discover.css'

export default function Discover() {
  const [profiles, setProfiles] = useState([])
  const [index, setIndex] = useState(0)
  const [previewIndex, setPreviewIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const touchStart = useRef(null)
  const wheelLock = useRef(false)
  const navigate = useNavigate()

  useEffect(() => {
    async function loadProfiles() {
      const token = sessionStorage.getItem('international-meet-token')

      if (!token) {
        navigate('/login')
        return
      }

      try {
        const response = await fetch(apiUrl('/discover'), {
          headers: {
            Authorization: `Bearer ${token}`
          }
        })

        if (response.status === 401) {
          alert('Server rejected your login session. Your saved token has been preserved.')
          return
        }

        if (!response.ok) {
          throw new Error('Unable to load member profiles.')
        }

        const data = await response.json()
        setProfiles(data)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    loadProfiles()
  }, [navigate])

  const profile = profiles[index]

  function nextProfile() {
    setIndex(current => Math.min(current + 1, profiles.length - 1))
  }

  function handleTouchEnd(event) {
    if (touchStart.current === null) return
    const distance = touchStart.current - event.changedTouches[0].clientY
    touchStart.current = null

    if (distance > 50 && index < profiles.length - 1) {
      const card = event.currentTarget
      card.classList.add("swipe-exit")
      window.setTimeout(() => {
        setIndex(current => Math.min(current + 1, profiles.length - 1))
      }, 280)
    }
  }

  if (loading) {
    return <main className="discover-page"><h2>Finding members...</h2></main>
  }

  if (error) {
    return <main className="discover-page"><h2>{error}</h2></main>
  }

  const previewProfiles = [
    {
      name: "Alex", age: 24, location: "London, United Kingdom",
      bio: "{previewProfile.bio}",
      interests: ["Travel", "Music", "Culture"],
      photo: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=1000"
    },
    {
      name: "Jordan", age: 27, location: "Toronto, Canada",
      bio: "Interested in technology, outdoor adventures and meeting people from different cultures.",
      interests: ["Technology", "Nature", "Adventure"],
      photo: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=1000"
    },
    {
      name: "Taylor", age: 29, location: "Nairobi, Kenya",
      bio: "Loves photography, exploring new places and learning languages.",
      interests: ["Photography", "Travel", "Languages"],
      photo: "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=1000"
    }
  ]
  const previewProfile = previewProfiles[previewIndex]

  if (!profiles.length) {
    return (
      <div className="discover-page">
        <div className="discover-content">
          <div
            key={previewIndex}
            className="member-card"
            onTouchStart={event => { touchStart.current = event.touches[0].clientY }}
            onTouchEnd={event => {
              if (touchStart.current === null) return
              const distance = touchStart.current - event.changedTouches[0].clientY
              touchStart.current = null
              if (distance > 50 && previewIndex < previewProfiles.length - 1) {
                const card = event.currentTarget
                card.classList.add("swipe-exit")
                window.setTimeout(() => {
                  setPreviewIndex(current => Math.min(current + 1, previewProfiles.length - 1))
                }, 280)
              }
            }}
            onMouseDown={event => {
              if (event.button === 0) touchStart.current = event.clientY
            }}
            onMouseUp={event => {
              if (touchStart.current === null) return
              const distance = touchStart.current - event.clientY
              touchStart.current = null
              if (distance > 50 && previewIndex < previewProfiles.length - 1) {
                event.currentTarget.classList.add("swipe-exit")
                window.setTimeout(() => {
                  setPreviewIndex(current => Math.min(current + 1, previewProfiles.length - 1))
                }, 280)
              }
            }}
            onMouseLeave={() => { touchStart.current = null }}
            onWheel={event => {
              event.preventDefault()
              if (wheelLock.current) return
              wheelLock.current = true
              const direction = event.deltaY < 0 ? 1 : -1
              if (direction > 0) {
                if (previewIndex < previewProfiles.length - 1) {
                  event.currentTarget.classList.add("swipe-exit")
                  window.setTimeout(() => {
                    setPreviewIndex(current => Math.min(current + 1, previewProfiles.length - 1))
                  }, 280)
                }
              } else {
                setPreviewIndex(current => Math.max(0, current - 1))
              }
              window.setTimeout(() => { wheelLock.current = false }, 350)
            }}
          >
            <div className="member-photo">
              <img
                src={previewProfile.photo}
                alt="Fictional preview profile"
              />
            </div>
            <div className="member-details">
              <span className="discover-note">FICTIONAL PREVIEW PROFILE</span>
              <h2>{previewProfile.name}, {previewProfile.age}</h2>
              <div className="member-location">{previewProfile.location}</div>
              <p className="member-bio">
                Enjoys travelling, music, photography and discovering new cultures.
              </p>
              <div className="member-interests">
                {previewProfile.interests.map(interest => <span key={interest}>{interest}</span>)}
              </div>
              <button className="request-button" disabled>
                Friend Request ? Coming Soon
              </button>
              
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <main className="discover-page">
      <header className="discover-header">
        <div>
          <span className="discover-brand">IM</span>
          <span className="discover-title">International Meet</span>
        </div>
        <span className="discover-count">Discover members</span>
      </header>

      <section className="discover-content">
        <div className="discover-heading">
          <p>ONE WORLD. COUNTLESS CONNECTIONS.</p>
          <h1>Discover your world.</h1>
          <span>Meet people and build meaningful connections.</span>
        </div>

        <article
          key={profile.id}
          className="member-card"
          onTouchStart={event => {
            touchStart.current = event.touches[0].clientY
          }}
          onTouchEnd={handleTouchEnd}
          onMouseDown={event => {
            if (event.button === 0) touchStart.current = event.clientY
          }}
          onMouseUp={event => {
            if (touchStart.current === null) return
            const distance = touchStart.current - event.clientY
            touchStart.current = null
            if (distance > 50 && index < profiles.length - 1) {
              event.currentTarget.classList.add("swipe-exit")
              window.setTimeout(() => {
                setIndex(current => Math.min(current + 1, profiles.length - 1))
              }, 280)
            }
          }}
          onMouseLeave={() => { touchStart.current = null }}
          onWheel={event => {
            event.preventDefault()
            if (wheelLock.current) return
            wheelLock.current = true
            const direction = event.deltaY < 0 ? 1 : -1
            if (direction > 0) {
              if (index < profiles.length - 1) {
                event.currentTarget.classList.add("swipe-exit")
                window.setTimeout(() => {
                  setIndex(current => Math.min(current + 1, profiles.length - 1))
                }, 280)
              }
            } else {
              setIndex(current => Math.max(0, current - 1))
            }
            window.setTimeout(() => { wheelLock.current = false }, 350)
          }}
        >
          <div className="member-photo">
            {profile.profile_picture ? (
              <img src={profile.profile_picture} alt="Member profile" />
            ) : (
              <div className="member-photo-placeholder">
                {profile.username?.charAt(0)?.toUpperCase() || 'M'}
              </div>
            )}
            <span className="member-location">
              {[profile.location, profile.country].filter(Boolean).join(', ')}
            </span>
          </div>

          <div className="member-details">
            <h2>{profile.username}, {profile.age}</h2>
            <p className="member-bio">
              {profile.bio || 'This member has not added a biography yet.'}
            </p>

            <div className="member-interests">
              {interests.map(interest => (
                <span key={interest}>{interest}</span>
              ))}
            </div>

            <button
              className="request-button"
              onClick={async () => {
                try {
                  const token = sessionStorage.getItem('international-meet-token')
                  const response = await fetch(
                    apiUrl(`/friend-requests/${profile.id}`),
                    {
                      method: 'POST',
                      headers: {
                        Authorization: `Bearer ${token}`
                      }
                    }
                  )
                  const data = await response.json()
                  if (!response.ok) throw new Error(data.detail || 'Request failed.')
                  alert('Friend request sent successfully!')
                } catch (error) {
                  alert(error.message)
                }
              }}
            >
              Send Friend Request
            </button>

            <button className="next-button" onClick={nextProfile}>
              ? Next profile
            </button>
          </div>
        </article>

        <p className="discover-note">
          Profile information is displayed according to member privacy settings.
          Swipe upward to see the next profile.
        </p>
      </section>
    </main>
  )
}
