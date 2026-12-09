
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import './App.css'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Discover from './pages/Discover'
import Requests from './pages/Requests'
import Suggestions from './pages/Suggestions'
import Login from './pages/Login'
import VerifyEmail from './pages/VerifyEmail'
import ForgotPassword from './pages/ForgotPassword'

function Home() {
  return (
    <div className="app">
      <nav className="navbar">
        <div className="logo">
          <span className="logo-icon">IM</span>
          <span>International Meet</span>
        </div>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#about">About</a>
          <a href="#discover">Discover</a>
          <a href="#safety">Safety</a>
        </div>

        <Link to="/login" className="login-btn">Log in</Link>
      </nav>

      <main id="home" className="hero">
        <div className="hero-content">
          <span className="eyebrow">CONNECTIONS WITHOUT BORDERS</span>
          <h1>One World.<br /><span>Countless Connections.</span></h1>
          <p>
            Discover people from different cultures, share your interests
            and build meaningful connections across the world.
          </p>

          <div className="hero-actions">
            <Link to="/register" className="primary-btn">
              Create an account
            </Link>
            <a href="#about" className="secondary-btn">
              Explore International Meet
            </a>
          </div>

          <div className="hero-note">
            Designed for adults aged 18 and above.
          </div>
        </div>

        <div className="hero-visual">
          <div className="globe">🌍</div>
          <div className="orbit orbit-one"></div>
          <div className="orbit orbit-two"></div>
          <div className="floating-card card-one">✦ Shared interests</div>
          <div className="floating-card card-two">♡ Real connections</div>
          <div className="floating-card card-three">🌐 Global community</div>
        </div>
      </main>

      <section id="about" className="about">
        <span>OUR PURPOSE</span>
        <h2>More than just meeting people.</h2>
        <p>
          International Meet brings people together through shared interests,
          compatibility and mutual choice.
        </p>
      </section>

      <footer>
        <div>International Meet</div>
        <p>Founded 6 December 2026 · Founder: Nyagol Edwin</p>
        <p>© 2026 International Meet. All rights reserved.</p>
      </footer>
    </div>
  )
}

function LoginPlaceholder() {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Login page coming next</h1>
        <p className="auth-subtitle">
          We're building secure access to International Meet.
        </p>
        <Link to="/register">Create an account</Link>
        <p className="auth-footer">
          <Link to="/">Return home</Link>
        </p>
      </div>
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/login" element={<Login />} />        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/discover" element={<Discover />} />
        <Route path="/requests" element={<Requests />} />
        <Route path="/suggestions" element={<Suggestions />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
