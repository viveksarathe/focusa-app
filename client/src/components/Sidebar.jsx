import { useState, useEffect } from "react"
import { NavLink, useNavigate } from "react-router-dom"
import { API_BASE } from "../lib/config"
import "./Sidebar.css"

const IconCalendar = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M3 10h18M8 3v4M16 3v4" />
    </svg>
)

const IconChecklist = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 6h11M9 12h11M9 18h11" />
        <path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2" />
    </svg>
)

const IconPeople = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="9" cy="8" r="3" />
        <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
        <circle cx="17" cy="8" r="2.5" />
        <path d="M15.5 14.2c2.6.5 4.5 2.5 4.5 5.8" />
    </svg>
)

const IconBarChart = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 20V10M12 20V4M20 20v-7" />
        <path d="M2 20h20" />
    </svg>
)

const IconGear = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 13.5a7.6 7.6 0 000-3l1.9-1.5-2-3.4-2.2.9a7.5 7.5 0 00-2.6-1.5L14 2h-4l-.5 2.5a7.5 7.5 0 00-2.6 1.5l-2.2-.9-2 3.4L4.6 10.5a7.6 7.6 0 000 3L2.7 15l2 3.4 2.2-.9c.75.68 1.63 1.2 2.6 1.5L10 22h4l.5-2.5a7.5 7.5 0 002.6-1.5l2.2.9 2-3.4z" />
    </svg>
)

const IconHelp = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3M12 17h.01" />
    </svg>
)

const IconChevronRight = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 18l6-6-6-6" />
    </svg>
)

const NAV_ITEMS = [
    { to: "/today", label: "Today", icon: IconCalendar },
    { to: "/tasks", label: "Tasks", icon: IconChecklist },
    { to: "/groups", label: "Groups", icon: IconPeople },
    { to: "/analysis", label: "Analysis", icon: IconBarChart }
]

const BOTTOM_ITEMS = [
    { to: "/settings", label: "Settings", icon: IconGear },
    { to: "/help", label: "Help", icon: IconHelp }
]

const Sidebar = () => {
    const navigate = useNavigate()
    const [user, setUser] = useState(null)

    useEffect(() => {
        const loadProfile = async () => {
            const token = localStorage.getItem("token")
            if (!token) return
            try {
                const res = await fetch(`${API_BASE}/user/profile`, {
                    headers: { Authorization: `Bearer ${token}` }
                })
                if (res.ok) {
                    const data = await res.json()
                    setUser(data)
                }
            } catch (err) {
                console.error("Error loading sidebar profile:", err)
            }
        }
        loadProfile()
    }, [])

    const navLinkClass = ({ isActive }) =>
        `sidebar-link ${isActive ? "sidebar-link-active" : ""}`

    const displayName = user?.username || "You"
    const displayLevel = user?.level ? `Level ${user.level}` : "Level 1"

    return (
        <aside className="sidebar">
            <div className="sidebar-top">
                <div className="sidebar-brand">
                    <div className="sidebar-logo">Focusa</div>
                    <div className="sidebar-tagline">Deep Work Tool</div>
                </div>
            </div>

            <nav className="sidebar-nav">
                {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                    <NavLink
                        key={to}
                        to={to}
                        className={navLinkClass}
                    >
                        <span className="sidebar-link-icon"><Icon /></span>
                        <span className="sidebar-link-label">{label}</span>
                    </NavLink>
                ))}
            </nav>

            <div className="sidebar-bottom">
                {BOTTOM_ITEMS.map(({ to, label, icon: Icon }) => (
                    <NavLink
                        key={to}
                        to={to}
                        className={navLinkClass}
                    >
                        <span className="sidebar-link-icon"><Icon /></span>
                        <span className="sidebar-link-label">{label}</span>
                    </NavLink>
                ))}

                <div className="sidebar-profile-card" onClick={() => navigate("/profile")}>
                    {user?.avatar ? (
                        <img
                            src={user.avatar}
                            alt={displayName}
                            className="sidebar-avatar"
                        />
                    ) : (
                        <div className="sidebar-avatar">
                            {displayName.charAt(0).toUpperCase()}
                        </div>
                    )}
                    <div className="sidebar-profile-info">
                        <span className="sidebar-profile-name">{displayName}</span>
                        <span className="sidebar-profile-level">{displayLevel}</span>
                    </div>
                    <span className="sidebar-profile-arrow">
                        <IconChevronRight />
                    </span>
                </div>
            </div>
        </aside>
    )
}

export default Sidebar
