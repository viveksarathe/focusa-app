import { useState } from "react"
import { NavLink, useNavigate } from "react-router-dom"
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

const IconUser = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
    </svg>
)

const IconMenu = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
)

const IconLogout = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
        <path d="M16 17l5-5-5-5" />
        <path d="M21 12H9" />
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
    { to: "/profile", label: "Profile", icon: IconUser }
]

const Sidebar = () => {

    const navigate = useNavigate()

    const [collapsed, setCollapsed] = useState(() => {
        return localStorage.getItem("sidebarCollapsed") === "true"
    })

    const toggleCollapsed = () => {
        setCollapsed((prev) => {
            const next = !prev
            localStorage.setItem("sidebarCollapsed", String(next))
            return next
        })
    }

    const handleLogout = () => {
        localStorage.removeItem("token")
        navigate("/login")
    }

    const navLinkClass = ({ isActive }) =>
        `sidebar-link ${isActive ? "sidebar-link-active" : ""}`

    return (
        <aside className={`sidebar ${collapsed ? "sidebar-collapsed" : ""}`}>

            <div className="sidebar-top">
                <div className="sidebar-brand">
                    {collapsed ? (
                        <span className="sidebar-mark">F</span>
                    ) : (
                        <div>
                            <div className="sidebar-logo">Focusa</div>
                            <div className="sidebar-tagline">Deep Work Tool</div>
                        </div>
                    )}
                </div>

                <button
                    className="sidebar-toggle"
                    onClick={toggleCollapsed}
                    title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                    aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                >
                    <IconMenu />
                </button>
            </div>

            <nav className="sidebar-nav">
                {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                    <NavLink
                        key={to}
                        to={to}
                        className={navLinkClass}
                        title={collapsed ? label : undefined}
                    >
                        <span className="sidebar-link-icon"><Icon /></span>
                        {!collapsed && <span className="sidebar-link-label">{label}</span>}
                    </NavLink>
                ))}
            </nav>

            <div className="sidebar-bottom">
                <div className="sidebar-divider" />

                {BOTTOM_ITEMS.map(({ to, label, icon: Icon }) => (
                    <NavLink
                        key={to}
                        to={to}
                        className={navLinkClass}
                        title={collapsed ? label : undefined}
                    >
                        <span className="sidebar-link-icon"><Icon /></span>
                        {!collapsed && <span className="sidebar-link-label">{label}</span>}
                    </NavLink>
                ))}

                <button
                    className="sidebar-logout"
                    onClick={handleLogout}
                    title="Log out"
                    aria-label="Log out"
                >
                    <span className="sidebar-link-icon"><IconLogout /></span>
                    {!collapsed && <span className="sidebar-link-label">Log out</span>}
                </button>
            </div>

        </aside>
    )
}

export default Sidebar
