import { useState, useRef, useEffect } from "react";
import MpaLink from "@/components/MpaLink";
import { User, LogOut, Bookmark, Settings, ChevronDown } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

const UserMenu = () => {
  const { user, signOut, openAuthModal } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  if (!user) {
    return (
      <button
        type="button"
        onClick={openAuthModal}
        className="top-nav-util-btn top-nav-signin"
        title="Sign in"
        aria-label="Sign in"
      >
        <User size={17} />
      </button>
    );
  }

  const initials = user.name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="top-nav-util-btn top-nav-profile"
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="Account menu"
      >
        <span className="top-nav-avatar" aria-hidden>
          {initials}
        </span>
        <ChevronDown size={12} className={`top-nav-chevron ${open ? "top-nav-chevron--open" : ""}`} aria-hidden />
      </button>

      {open && (
        <div className="top-nav-user-menu" role="menu">
          <div className="top-nav-user-header">
            <p className="top-nav-user-name">{user.name}</p>
            <p className="top-nav-user-email">{user.email}</p>
          </div>

          <div className="top-nav-user-items">
            <MpaLink
              to="/saved"
              onClick={() => setOpen(false)}
              className="top-nav-user-item"
              role="menuitem"
            >
              <Bookmark size={14} aria-hidden />
              Saved Articles
            </MpaLink>
            <button type="button" className="top-nav-user-item" role="menuitem" onClick={() => setOpen(false)}>
              <Settings size={14} aria-hidden />
              Preferences
            </button>
          </div>

          <div className="top-nav-user-footer">
            <button
              type="button"
              className="top-nav-user-item top-nav-user-item--danger"
              role="menuitem"
              onClick={() => {
                signOut();
                setOpen(false);
              }}
            >
              <LogOut size={14} aria-hidden />
              Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserMenu;
