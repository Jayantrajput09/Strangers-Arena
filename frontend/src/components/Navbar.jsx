import { useCallback, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";

import Avatar from "./Avatar";
import { useTheme } from "../context/ThemeContext";
import { useUser, useAuth } from "../context/AuthContext";
import { useChat } from "../context/ChatContext";
import { useToast } from "../context/ToastContext";

const NAV_LINKS = [
  { to: "/arena", label: "Home" },
  { to: "/find-match", label: "Find Match" },
  { to: "/roulette", label: "Roulette", badgeIcon: "🎲" },
  { to: "/vibe-match", label: "Vibe", badgeIcon: "💫" },
  { to: "/explore", label: "Explore" },
  { to: "/challenges", label: "Challenges" },
  { to: "/messages", label: "Messages", badge: true },
  { to: "/leaderboard", label: "Leaderboard" },
  { to: "/dashboard", label: "Dashboard" },
];

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const { theme, toggleTheme } = useTheme();
  const { user } = useUser();
  const { logout } = useAuth();
  const { totalUnread } = useChat();
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const userMenuRef = useRef(null);

  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const closeUserMenu = useCallback(() => setUserMenuOpen(false), []);

  useEffect(() => {
    closeMenu();
    closeUserMenu();
  }, [location.pathname, closeMenu, closeUserMenu]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const original = document.body.style.overflow;
    document.body.style.overflow = menuOpen ? "hidden" : original || "";
    return () => {
      document.body.style.overflow = original || "";
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") closeMenu();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen, closeMenu]);

  /* Close user dropdown when clicking outside */
  useEffect(() => {
    if (!userMenuOpen) return;
    const onClick = (e) => {
      if (!userMenuRef.current?.contains(e.target)) closeUserMenu();
    };
    window.addEventListener("mousedown", onClick);
    return () => window.removeEventListener("mousedown", onClick);
  }, [userMenuOpen, closeUserMenu]);

  const handleLogout = () => {
    logout();
    toast.success("Logged out. See you soon!");
    navigate("/", { replace: true });
  };

  return (
    <header className={`navbar ${scrolled ? "navbar-scrolled" : ""}`}>
      <div className="nav-inner">
        <Link
          to="/arena"
          className="brand"
          onClick={closeMenu}
          aria-label="StrangerArena home"
        >
          <span className="brand-mark" aria-hidden="true">SA</span>
          <span className="brand-text">
            Stranger<span>Arena</span>
          </span>
        </Link>

        <nav
          id="primary-navigation"
          className={`nav-links ${menuOpen ? "open" : ""}`}
          aria-label="Primary navigation"
        >
          
          {NAV_LINKS.map((link) => (
  <NavLink
    key={link.to}
    to={link.to}
    end={link.end}
    onClick={closeMenu}
    className={({ isActive }) =>
      isActive ? "nav-link active" : "nav-link"
    }
  >
    {link.badgeIcon && (
      <span className="nav-link-icon" aria-hidden="true">
        {link.badgeIcon}
      </span>
    )}
    <span className="nav-link-label">{link.label}</span>
    {link.badge && totalUnread > 0 ? (
      <span className="nav-badge">
        {totalUnread > 9 ? "9+" : totalUnread}
      </span>
    ) : null}
  </NavLink>
))}
        </nav>

        <div className="nav-actions">
          <button
            type="button"
            className="theme-button"
            onClick={toggleTheme}
            aria-label={`Switch to ${
              theme === "dark" ? "light" : "dark"
            } theme`}
            title="Toggle theme"
          >
            {theme === "dark" ? "☀️" : "🌙"}
          </button>

          <div className="nav-user" ref={userMenuRef}>
            <button
              type="button"
              className="nav-profile"
              onClick={() => setUserMenuOpen((v) => !v)}
              aria-haspopup="menu"
              aria-expanded={userMenuOpen}
              aria-label="Account menu"
              title={user.name}
            >
              <Avatar
                src={user.avatar}
                initials={user.initials}
                alt={user.name}
                size="xs"
                shape="square"
              />
            </button>

            {userMenuOpen && (
              <div className="user-menu" role="menu">
                <div className="user-menu-head">
                  <strong>{user.name}</strong>
                  <span>@{user.username}</span>
                  <span className="user-menu-level">
                    Lv. {user.level} · {user.xp.toLocaleString()} XP
                  </span>
                </div>
                <Link
                  to="/profile"
                  className="user-menu-item"
                  role="menuitem"
                  onClick={closeUserMenu}
                >
                  👤 View profile
                </Link>
                <Link
                  to="/dashboard"
                  className="user-menu-item"
                  role="menuitem"
                  onClick={closeUserMenu}
                >
                  📊 Dashboard
                </Link>
                <Link
                  to="/messages"
                  className="user-menu-item"
                  role="menuitem"
                  onClick={closeUserMenu}
                >
                  💬 Messages
                  {totalUnread > 0 ? (
                    <span className="user-menu-badge">{totalUnread}</span>
                  ) : null}
                </Link>
                <button
                  type="button"
                  className="user-menu-item user-menu-logout"
                  role="menuitem"
                  onClick={handleLogout}
                >
                  ↪ Log out
                </button>
              </div>
            )}
          </div>

          <Link to="/create" className="nav-cta" onClick={closeMenu}>
            Create Challenge
          </Link>

          <button
            type="button"
            className="menu-button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
          >
            {menuOpen ? "✕" : "☰"}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <button
          type="button"
          className="nav-backdrop"
          aria-label="Close menu"
          onClick={closeMenu}
        />
      ) : null}
    </header>
  );
}

export default Navbar;