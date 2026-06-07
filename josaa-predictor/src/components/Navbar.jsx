import { useState, useEffect } from 'react';
import { GraduationCap, BarChart3, GitCompare, MessageSquareHeart, Menu, X } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'predictor', label: 'Predictor', icon: BarChart3 },
  { id: 'compare', label: 'Compare', icon: GitCompare },
  { id: 'counsellor', label: 'AI Counsellor', icon: MessageSquareHeart },
];

export default function Navbar({ activeTab, setActiveTab }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNav = (id) => {
    setActiveTab(id);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className={`vercel-navbar ${scrolled ? 'navbar-scrolled' : ''}`} role="banner">
      <nav className="vercel-nav-inner" aria-label="Primary navigation">

        {/* Brand */}
        <button className="nav-brand-btn" onClick={() => handleNav('predictor')} aria-label="Go to home">
          <div className="nav-logo-icon" aria-hidden="true">
            <GraduationCap size={16} strokeWidth={2.5} />
          </div>
          <span className="nav-brand-text">JoSAA<span className="nav-brand-accent">.ai</span></span>
        </button>

        {/* Desktop Links — pill-style like reference image */}
        <div className="nav-pill-container" role="list">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`nav-pill-btn ${activeTab === id ? 'nav-pill-active' : ''}`}
              onClick={() => handleNav(id)}
              aria-current={activeTab === id ? 'page' : undefined}
            >
              <Icon size={13} strokeWidth={2} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        {/* Right actions */}
        <div className="nav-actions">
          <div className="nav-status-pill" aria-label="Service status: Live">
            <span className="nav-status-dot" aria-hidden="true" />
            Live 2026
          </div>

          {/* Mobile hamburger */}
          <button
            className="nav-hamburger"
            onClick={() => setMobileOpen(v => !v)}
            aria-expanded={mobileOpen}
            aria-label="Toggle mobile menu"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </nav>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="nav-mobile-menu" role="menu">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`nav-mobile-item ${activeTab === id ? 'nav-mobile-active' : ''}`}
              onClick={() => handleNav(id)}
              role="menuitem"
            >
              <Icon size={16} strokeWidth={2} aria-hidden="true" />
              {label}
            </button>
          ))}
          <div className="nav-mobile-footer">
            <div className="nav-mobile-status" aria-label="Service status: Live">
              <span className="nav-status-dot" aria-hidden="true" />
              Live 2026
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
