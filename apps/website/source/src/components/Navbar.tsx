import React, { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';

interface NavbarProps {
  currentPath: '/' | '/problem';
  activeSection: string;
  onNavigate: (to: string) => void;
}

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', to: '/#overview' },
  { id: 'problem', label: 'Problem', to: '/#problem' },
  { id: 'features', label: 'Features', to: '/#features' },
  { id: 'inside-ekan', label: 'Inside EKAN', to: '/#inside-ekan' },
  { id: 'ekan-today', label: 'EKAN Today', to: '/#ekan-today' },
  { id: 'team', label: 'Team', to: '/#team' },
];

export const Navbar: React.FC<NavbarProps> = ({
  currentPath,
  activeSection,
  onNavigate,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const handleLink = (e: React.MouseEvent, to: string) => {
    e.preventDefault();
    setDrawerOpen(false);
    onNavigate(to);
  };

  return (
    <>
      <header className="ekan-nav">
        <a
          href="/"
          className="ekan-brand"
          onClick={(e) => handleLink(e, '/#overview')}
          aria-label="EKAN Home"
        >
          <span className="ekan-brand__dot" aria-hidden="true" />
          <span>EKAN</span>
        </a>

        <nav className="ekan-nav__pillbar" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const isActive =
              currentPath === '/problem'
                ? item.id === 'problem'
                : activeSection === item.id;

            return (
              <a
                key={item.id}
                href={item.to}
                className={`ekan-nav__link ${
                  isActive ? 'ekan-nav__link--active' : ''
                }`}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => handleLink(e, item.to)}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <button
          type="button"
          className="ekan-nav__mobile-btn"
          onClick={() => setDrawerOpen((prev) => !prev)}
          aria-expanded={drawerOpen}
          aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
        >
          {drawerOpen ? <X size={16} /> : <Menu size={16} />}
          <span>{drawerOpen ? 'Close' : 'Menu'}</span>
        </button>
      </header>

      <div
        className={`ekan-mobile-drawer ${
          drawerOpen ? 'ekan-mobile-drawer--open' : ''
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation"
        aria-hidden={!drawerOpen}
      >
        {NAV_ITEMS.map((item) => {
          const isActive =
            currentPath === '/problem'
              ? item.id === 'problem'
              : activeSection === item.id;
          return (
            <a
              key={item.id}
              href={item.to}
              className={`ekan-mobile-link ${
                isActive ? 'ekan-mobile-link--active' : ''
              }`}
              onClick={(e) => handleLink(e, item.to)}
            >
              {item.label}
            </a>
          );
        })}
        <a
          href="/problem"
          className="ekan-mobile-link"
          style={{ fontSize: '1.1rem', color: 'var(--offwhite-soft)', borderBottom: 'none', marginTop: '0.5rem' }}
          onClick={(e) => handleLink(e, '/problem')}
        >
          Direct Story: /problem →
        </a>
      </div>
    </>
  );
};
