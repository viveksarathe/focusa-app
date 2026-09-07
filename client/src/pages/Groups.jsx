import { useState, useEffect, useRef } from "react"
import { useNavigate } from "react-router-dom"
import "./Groups.css"

const API_BASE = "http://localhost:3001"

const authHeaders = (json = false) => {
    const token = localStorage.getItem("token")
    return {
        ...(json ? { "Content-Type": "application/json" } : {}),
        Authorization: `Bearer ${token}`
    }
}

// -- Icons -------------------------------------------------------

const IconKebab = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
        <circle cx="12" cy="5" r="1.6" />
        <circle cx="12" cy="12" r="1.6" />
        <circle cx="12" cy="19" r="1.6" />
    </svg>
)

const IconCopy = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="9" y="9" width="12" height="12" rx="2" />
        <path d="M5 15H4a1 1 0 01-1-1V4a1 1 0 011-1h10a1 1 0 011 1v1" />
    </svg>
)

const IconPeople = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="9" cy="8" r="3" />
        <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
        <circle cx="17" cy="8" r="2.5" />
        <path d="M15.5 14.2c2.6.5 4.5 2.5 4.5 5.8" />
    </svg>
)

const IconX = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 6L6 18M6 6l12 12" />
    </svg>
)

const IconChevronRight = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 6l6 6-6 6" />
    </svg>
)

const IconPlus = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 5v14M5 12h14" />
    </svg>
)

// -- Component ----------------------------------------------------

const Groups = () => {

    const navigate = useNavigate()

    const [groups, setGroups] = useState([])
    const [loading, setLoading] = useState(true)
    const [loadError, setLoadError] = useState("")

    const [showCreateModal, setShowCreateModal] = useState(false)
    const [name, setName] = useState("")
    const [description, setDescription] = useState("")
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [createError, setCreateError] = useState("")

    const [joinId, setJoinId] = useState("")
    const [joinError, setJoinError] = useState("")
    const [isJoining, setIsJoining] = useState(false)
    const [copiedId, setCopiedId] = useState(null)

    const [openMenuId, setOpenMenuId] = useState(null)
    const menuRef = useRef(null)

    // --------------------------------------------------
    // LOAD
    // --------------------------------------------------

    const refreshGroups = async () => {
        const response = await fetch(`${API_BASE}/group`, {
            method: "GET",
            headers: authHeaders()
        })

        if (!response.ok) {
            throw new Error("Could not load groups.")
        }

        const data = await response.json()
        setGroups(data.groups || [])
    }

    const loadGroups = async () => {
        setLoading(true)
        setLoadError("")

        try {
            await refreshGroups()
        } catch {
            setLoadError("Could not load your groups. Please try again.")
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        const load = async () => {
            setLoading(true)
            setLoadError("")

            try {
                await refreshGroups()
            } catch {
                setLoadError("Could not load your groups. Please try again.")
            } finally {
                setLoading(false)
            }
        }
        load()
    }, [])

    useEffect(() => {
        const handleClick = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setOpenMenuId(null)
            }
        }
        document.addEventListener("mousedown", handleClick)
        return () => document.removeEventListener("mousedown", handleClick)
    }, [])

    // --------------------------------------------------
    // CREATE
    // --------------------------------------------------

    const openCreateModal = () => {
        setName("")
        setDescription("")
        setCreateError("")
        setShowCreateModal(true)
    }

    const closeCreateModal = () => {
        setShowCreateModal(false)
    }

    const handleCreate = async (e) => {
        e.preventDefault()
        setCreateError("")

        const trimmedName = name.trim()
        if (!trimmedName) {
            setCreateError("Group name is required.")
            return
        }

        setIsSubmitting(true)

        try {
            const response = await fetch(`${API_BASE}/group/create`, {
                method: "POST",
                headers: authHeaders(true),
                body: JSON.stringify({
                    name: trimmedName,
                    description: description.trim()
                })
            })

            const data = await response.json()

            if (!response.ok) {
                setCreateError(data.message || "Could not create group.")
                setIsSubmitting(false)
                return
            }

            closeCreateModal()
            await refreshGroups()
        } catch {
            setCreateError("Could not reach the server. Please try again.")
        } finally {
            setIsSubmitting(false)
        }
    }

    // --------------------------------------------------
    // JOIN BY ID
    // --------------------------------------------------

    const handleJoin = async (e) => {
        e.preventDefault()
        setJoinError("")

        const trimmedId = joinId.trim()
        if (!trimmedId) return

        setIsJoining(true)

        try {
            const response = await fetch(`${API_BASE}/group/${trimmedId}/join`, {
                method: "POST",
                headers: authHeaders()
            })

            const data = await response.json()

            if (!response.ok) {
                setJoinError(data.message || "Could not join group.")
                setIsJoining(false)
                return
            }

            setJoinId("")
            await refreshGroups()
        } catch {
            setJoinError("Could not reach the server. Please try again.")
        } finally {
            setIsJoining(false)
        }
    }

    // --------------------------------------------------
    // LEAVE / DELETE
    // --------------------------------------------------

    const handleLeave = async (groupId) => {
        setOpenMenuId(null)

        await fetch(`${API_BASE}/group/${groupId}/leave`, {
            method: "POST",
            headers: authHeaders()
        })

        await refreshGroups()
    }

    const handleDelete = async (groupId) => {
        setOpenMenuId(null)

        if (!window.confirm("Delete this group? This cannot be undone.")) {
            return
        }

        await fetch(`${API_BASE}/group/${groupId}`, {
            method: "DELETE",
            headers: authHeaders()
        })

        await refreshGroups()
    }

    const handleCopyId = async (groupId) => {
        try {
            await navigator.clipboard.writeText(groupId)
            setCopiedId(groupId)
            setTimeout(() => setCopiedId(null), 1500)
        } catch {
            // clipboard access denied — silently ignore, nothing to recover
        }
    }

    // --------------------------------------------------
    // UI
    // --------------------------------------------------

    return (
        <div className="groups-page">

            <div className="groups-header">
                <div>
                    <h1>Groups</h1>
                    <p className="groups-subtitle">Study together. Stay consistent.</p>
                </div>

                <button className="btn-primary" onClick={openCreateModal}>
                    + Create Group
                </button>
            </div>

            {!loading && loadError && (
                <section className="groups-section">
                    <h2 className="section-label">Your Groups</h2>
                    <div className="empty-card error-card">
                        <h3>Something went wrong</h3>
                        <p>{loadError}</p>
                        <button className="btn-secondary" onClick={loadGroups}>
                            Try again
                        </button>
                    </div>
                </section>
            )}

            {!loading && !loadError && groups.length > 0 && (
                <section className="groups-section">
                    <h2 className="section-label">My Groups</h2>

                    <div className="group-list">
                        {groups.map((group) => (
                            <div
                                className="group-row"
                                key={group._id}
                                onClick={() => navigate(`/groups/${group._id}`)}
                            >
                                <div className="group-row-left">
                                    <div className="group-avatar">
                                        <IconPeople />
                                    </div>

                                    <div className="group-row-info">
                                        <div className="group-row-title-line">
                                            <h3>{group.name}</h3>
                                            <span className={`badge badge-neutral group-role-badge ${group.role === "owner" ? "group-role-owner" : ""}`}>
                                                {group.role === "owner" ? "Owner" : "Member"}
                                            </span>
                                        </div>
                                        <p className="group-row-sub">
                                            {group.memberCount} {group.memberCount === 1 ? "member" : "members"}
                                        </p>
                                    </div>
                                </div>

                                <div className="group-row-right">
                                    {group.studyingNow > 0 && (
                                        <span className="group-studying-pill">
                                            <span className="status-dot-inline" /> {group.studyingNow} studying now
                                        </span>
                                    )}

                                    <div
                                        className="group-row-menu"
                                        ref={openMenuId === group._id ? menuRef : null}
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <button
                                            className="icon-button"
                                            onClick={() => setOpenMenuId(openMenuId === group._id ? null : group._id)}
                                            aria-label="Group options"
                                        >
                                            <IconKebab />
                                        </button>

                                        {openMenuId === group._id && (
                                            <div className="dropdown-menu">
                                                <button onClick={() => handleCopyId(group._id)}>
                                                    <IconCopy /> {copiedId === group._id ? "Copied!" : "Copy group ID"}
                                                </button>
                                                {group.role === "owner" ? (
                                                    <button className="danger" onClick={() => handleDelete(group._id)}>
                                                        Delete group
                                                    </button>
                                                ) : (
                                                    <button className="danger" onClick={() => handleLeave(group._id)}>
                                                        Leave group
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    <IconChevronRight />
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {!loading && !loadError && (
                <div className="groups-cta">
                    <button className="groups-cta-icon" onClick={openCreateModal} aria-label="Create a group">
                        <IconPlus />
                    </button>
                    <h4>Join or Create a Group</h4>
                    <p>Find people to study with, or start your own.</p>

                    <form className="join-group-form" onSubmit={handleJoin}>
                        <input
                            type="text"
                            placeholder="Paste a group ID to join"
                            value={joinId}
                            onChange={(e) => setJoinId(e.target.value)}
                            disabled={isJoining}
                        />
                        <button type="submit" className="btn-secondary" disabled={isJoining || !joinId.trim()}>
                            {isJoining ? "Joining…" : "Join"}
                        </button>
                    </form>

                    {joinError && <p className="join-group-error">{joinError}</p>}
                </div>
            )}

            {showCreateModal && (
                <div className="modal-overlay" onClick={closeCreateModal}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>

                        <div className="modal-header">
                            <h2>Create a group</h2>
                            <button className="icon-button" onClick={closeCreateModal} aria-label="Close">
                                <IconX />
                            </button>
                        </div>

                        <form onSubmit={handleCreate}>
                            <div className="modal-body">

                                {createError && <div className="form-error">{createError}</div>}

                                <div className="field">
                                    <label>Group name</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Codeforces Warriors"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        disabled={isSubmitting}
                                        required
                                    />
                                </div>

                                <div className="field">
                                    <label>Description <span className="optional">(Optional)</span></label>
                                    <textarea
                                        placeholder="What is this group about?"
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                        disabled={isSubmitting}
                                    />
                                </div>

                            </div>

                            <div className="modal-footer">
                                <button type="button" className="btn-secondary" onClick={closeCreateModal} disabled={isSubmitting}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn-primary" disabled={isSubmitting}>
                                    {isSubmitting ? "Creating…" : "Create Group"}
                                </button>
                            </div>
                        </form>

                    </div>
                </div>
            )}

        </div>
    )
}

export default Groups
