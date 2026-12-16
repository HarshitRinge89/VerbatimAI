import { Link } from "react-router-dom";

export default function Navbar({ toggleSideBar, username = "Guest"}) {
  const initial = username?.trim()?.charAt(0).toUpperCase() || "G";

  return (
    <header className="navbar">
      <div className="navbar__left">
        <button
          className="icon-button navbar__menu"
          type="button"
          onClick={toggleSideBar}
          aria-label="Toggle sidebar"
        >
          ☰
        </button>

        <a
          className="navbar__brand"
          href="#home"
          aria-label="VerbatimAI home"
        >
          <span className="navbar__brand-icon" aria-hidden="true">
            <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 16 16">
              <path d="M3.5 6.5A.5.5 0 0 1 4 7v1a4 4 0 0 0 8 0V7a.5.5 0 0 1 1 0v1a5 5 0 0 1-4.5 4.975V15h3a.5.5 0 0 1 0 1h-7a.5.5 0 0 1 0-1h3v-2.025A5 5 0 0 1 3 8V7a.5.5 0 0 1 .5-.5"/>
              <path d="M10 8a2 2 0 1 1-4 0V3a2 2 0 1 1 4 0zM8 0a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V3a3 3 0 0 0-3-3"/>
            </svg>
          </span>

          <span className="navbar__brand-name">
            Verbatim<span>AI</span>
          </span>
        </a>
      </div>

      <div className="navbar__actions">
        <div className="profile-dropdown">
          <div className="profile-trigger">
            <div className="profile-avatar">
              {initial}
            </div>

            <span>{username}</span>
          </div>

          <div className="dropdown-menu">
            <Link to="/login">
              <button type="button">Login</button>
            </Link>

            <Link to="/signup">
              <button type="button">Signup</button>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
