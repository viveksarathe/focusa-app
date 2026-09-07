import { useState, useEffect, useCallback } from "react"
import { useParams, useNavigate, Link } from "react-router-dom"
import { getSocket } from "../lib/socket"
import "./GroupDetails.css"

const API_BASE = "http://localhost:3001"

const authHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("token")}`
})

const MEMBERS_FALLBACK_POLL_MS = 60000

const STATUS_LABEL = {
    active: "Studying",
    paused: "Paused",
    offline: "Offline"
}

const getMyUserId = () => {
    const token = localStorage.getItem("token")
    if (!token) return null

    try {
        const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")
        const payload = JSON.parse(atob(base64))
        return payload.userId || null
    } catch {
        return null
    }
}

const formatElapsed = (totalSeconds = 0) => {
    const h = Math.floor(totalSeconds / 3600)
    const m = Math.floor((totalSeconds % 3600) / 60)
    const s = Math.floor(totalSeconds % 60)
    if (h > 0) {
        return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":")
    }
    return [m, s].map((v) => String(v).padStart(2, "0")).join(":")
}

const IconArrowLeft = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 12H5M12 19l-7-7 7-7" />
    </svg>
)

const GroupDetails = () => {

    const { id } = useParams()
    const navigate = useNavigate()

    const [group, setGroup] = useState(null)
    const [members, setMembers] = useState([])
    const [loading, setLoading] = useState(true)
    const [loadError, setLoadError] = useState("")
    const [actionError, setActionError] = useState("")
    const [isLeaving, setIsLeaving] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)

    const load = useCallback(async () => {
        setLoading(true)
        setLoadError("")

        try {
            const [groupRes, membersRes] = await Promise.all([
                fetch(`${API_BASE}/group/${id}`, { headers: authHeaders() }),
                fetch(`${API_BASE}/group/${id}/members`, { headers: authHeaders() })
            ])

            if (!groupRes.ok) {
                const data = await groupRes.json().catch(() => ({}))
                throw new Error(data.message || "Could not load this group.")
            }

            if (!membersRes.ok) {
                const data = await membersRes.json().catch(() => ({}))
                throw new Error(data.message || "Could not load group members.")
            }

            const groupData = await groupRes.json()
            const membersData = await membersRes.json()

            setGroup(groupData.group)
            setMembers(membersData.members || [])
        } catch (err) {
            setLoadError(err.message || "Something went wrong.")
        } finally {
            setLoading(false)
        }
    }, [id])

    useEffect(() => {
        const run = async () => {
            await load()
        }
        run()
    }, [load])

    const refreshMembers = useCallback(async () => {
        try {
            const response = await fetch(`${API_BASE}/group/${id}/members`, { headers: authHeaders() })
            if (!response.ok) return
            const data = await response.json()
            setMembers(data.members || [])
        } catch {
            // silent — a failed background refresh shouldn't disrupt the page
        }
    }, [id])

    // Live updates via WebSocket, with a slow poll as a fallback in case
    // the socket connection drops or an event is missed.
    useEffect(() => {
        if (loading || loadError) return

        const socket = getSocket()
        socket.connect()
        socket.emit("join-group", id)
        socket.on("focus-changed", refreshMembers)

        const intervalId = setInterval(() => {
            refreshMembers()
        }, MEMBERS_FALLBACK_POLL_MS)

        return () => {
            socket.off("focus-changed", refreshMembers)
            socket.emit("leave-group", id)
            socket.disconnect()
            clearInterval(intervalId)
        }
    }, [id, loading, loadError, refreshMembers])

    const handleLeave = async () => {
        setActionError("")
        setIsLeaving(true)

        try {
            const response = await fetch(`${API_BASE}/group/${id}/leave`, {
                method: "POST",
                headers: authHeaders()
            })
            const data = await response.json()

            if (!response.ok) {
                setActionError(data.message || "Could not leave the group.")
                return
            }

            navigate("/groups")
        } catch {
            setActionError("Could not reach the server. Please try again.")
        } finally {
            setIsLeaving(false)
        }
    }

    const handleDelete = async () => {
        if (!window.confirm("Delete this group? This cannot be undone.")) {
            return
        }

        setActionError("")
        setIsDeleting(true)

        try {
            const response = await fetch(`${API_BASE}/group/${id}`, {
                method: "DELETE",
                headers: authHeaders()
            })
            const data = await response.json()

            if (!response.ok) {
                setActionError(data.message || "Could not delete the group.")
                return
            }

            navigate("/groups")
        } catch {
            setActionError("Could not reach the server. Please try again.")
        } finally {
            setIsDeleting(false)
        }
    }

    if (loading) {
        return (
            <div className="group-details-page">
                <Link to="/groups" className="back-link">
                    <IconArrowLeft /> Groups
                </Link>
                <p className="group-details-loading">Loading group…</p>
            </div>
        )
    }

    if (loadError) {
        return (
            <div className="group-details-page">
                <Link to="/groups" className="back-link">
                    <IconArrowLeft /> Groups
                </Link>
                <div className="empty-card error-card">
                    <h3>Something went wrong</h3>
                    <p>{loadError}</p>
                    <button className="btn-secondary" onClick={load}>
                        Try again
                    </button>
                </div>
            </div>
        )
    }

    const isOwner = group.role === "owner"
    const myUserId = getMyUserId()

    const studyingMembers = members.filter((m) => m.focus?.status === "active")
    const pausedMembers = members.filter((m) => m.focus?.status === "paused")
    const offlineMembers = members.filter((m) => !m.focus || m.focus.status === "offline")
    const studyingNow = studyingMembers.length

    return (
        <div className="group-details-page">

            <Link to="/groups" className="back-link">
                <IconArrowLeft /> Groups
            </Link>

            <div className="group-details-header">
                <div>
                    <div className="group-details-title-row">
                        <h1>{group.name}</h1>
                        <span className={`badge badge-neutral group-role-badge ${isOwner ? "group-role-owner" : ""}`}>
                            {isOwner ? "Owner" : "Member"}
                        </span>
                    </div>
                    <p className="group-details-description">
                        {group.description || "No description"}
                    </p>
                    <p className="group-details-meta">
                        {group.memberCount} {group.memberCount === 1 ? "member" : "members"}
                        {studyingNow > 0 && (
                            <>
                                {" "}· <span className="studying-now"><span className="status-dot status-active" /> {studyingNow} studying now</span>
                            </>
                        )}
                    </p>
                </div>

                <div className="group-details-actions">
                    {isOwner ? (
                        <button className="btn-secondary danger" onClick={handleDelete} disabled={isDeleting}>
                            {isDeleting ? "Deleting…" : "Delete group"}
                        </button>
                    ) : (
                        <button className="btn-secondary danger" onClick={handleLeave} disabled={isLeaving}>
                            {isLeaving ? "Leaving…" : "Leave group"}
                        </button>
                    )}
                </div>
            </div>

            {actionError && <p className="group-details-action-error">{actionError}</p>}

            {studyingMembers.length > 0 && (
                <section className="group-details-section">
                    <div className="member-section-header">
                        <span className="member-section-dot status-dot status-active" />
                        <h3 className="member-section-title">Studying now ({studyingMembers.length})</h3>
                    </div>

                    <div className="member-grid">
                        {studyingMembers.map((member) => (
                            <MemberCard key={member.userId} member={member} isYou={member.userId === myUserId} />
                        ))}
                    </div>
                </section>
            )}

            {pausedMembers.length > 0 && (
                <section className="group-details-section">
                    <div className="member-section-header">
                        <span className="member-section-dot status-dot status-paused" />
                        <h3 className="member-section-title">Paused ({pausedMembers.length})</h3>
                    </div>

                    <div className="member-grid">
                        {pausedMembers.map((member) => (
                            <MemberCard key={member.userId} member={member} isYou={member.userId === myUserId} />
                        ))}
                    </div>
                </section>
            )}

            {offlineMembers.length > 0 && (
                <section className="group-details-section">
                    <div className="member-section-header">
                        <span className="member-section-dot status-dot status-offline" />
                        <h3 className="member-section-title">Offline ({offlineMembers.length})</h3>
                    </div>

                    <div className="member-grid">
                        {offlineMembers.map((member) => (
                            <MemberCard key={member.userId} member={member} isYou={member.userId === myUserId} />
                        ))}
                    </div>
                </section>
            )}

        </div>
    )
}

const MemberCard = ({ member, isYou }) => {
    const status = member.focus?.status || "offline"
    const task = member.focus?.task

    return (
        <div className={`member-card member-card-${status}`}>
            {isYou && <span className="member-card-you-badge">YOU</span>}

            <div className="member-card-avatar-wrap">
                <span className="member-card-avatar">
                    {member.username.charAt(0).toUpperCase()}
                </span>
                <span className={`member-card-status-dot status-dot status-${status}`} />
            </div>

            <h4 className="member-card-name">{isYou ? "You" : member.username}</h4>
            <p className="member-card-subject">{task ? task.subject : STATUS_LABEL[status]}</p>

            {task && (
                <>
                    <div className="member-card-timer">{formatElapsed(member.focus.elapsedSeconds)}</div>
                    <p className="member-card-today">Today</p>
                </>
            )}
        </div>
    )
}

export default GroupDetails
