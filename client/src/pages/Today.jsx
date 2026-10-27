import { useState, useEffect, useRef } from "react"
import { Link, useNavigate } from "react-router-dom"
import { getSocket } from "../lib/socket"
import Heatmap from "../components/Heatmap"
import "./Today.css"

const formatHMS = (totalSeconds = 0) => {
    const s = Math.max(0, Math.floor(totalSeconds))
    const hours = Math.floor(s / 3600)
    const minutes = Math.floor((s % 3600) / 60)
    const seconds = s % 60
    return [hours, minutes, seconds].map((v) => String(v).padStart(2, "0")).join(":")
}

const formatMS = (totalSeconds = 0) => {
    const s = Math.max(0, Math.floor(totalSeconds))
    const minutes = Math.floor(s / 60)
    const seconds = s % 60
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
}

const getGreeting = () => {
    const hour = new Date().getHours()
    if (hour < 12) return "Good morning"
    if (hour < 17) return "Good afternoon"
    return "Good evening"
}

const SUBJECT_COLORS = ["#105334", "#2563EB", "#D97706", "#7C3AED", "#DB2777", "#059669"]
const BREAK_REASONS = ["Water", "Bathroom", "Phone", "Food", "Rest", "Other"]

const Today = () => {
    const navigate = useNavigate()

    // User profile state
    const [user, setUser] = useState(null)

    // Top-level session state
    const [activeSession, setActiveSession] = useState(null)
    const [timerViewIndex, setTimerViewIndex] = useState(0) // 0: CURRENT TASK, 1: SUBJECT TODAY, 2: STUDIED TODAY
    const [secondsElapsed, setSecondsElapsed] = useState(0)
    const [graceSecondsLeft, setGraceSecondsLeft] = useState(300)
    const [showBreakModal, setShowBreakModal] = useState(false)
    const [selectedBreakReason, setSelectedBreakReason] = useState("Rest")
    const [customBreakReason, setCustomBreakReason] = useState("")

    // Real data lists
    const [tasks, setTasks] = useState([])
    const [subjects, setSubjects] = useState([])
    const [groups, setGroups] = useState([])
    const [summary, setSummary] = useState(null)

    // Heatmap & Highlights state
    const [activityYear, setActivityYear] = useState(new Date().getFullYear())
    const [activityData, setActivityData] = useState({})
    const [availableYears, setAvailableYears] = useState([new Date().getFullYear()])
    const [highlights, setHighlights] = useState(null)

    // Focusing state group navigation
    const [selectedGroupId, setSelectedGroupId] = useState("default")
    const [groupMembers, setGroupMembers] = useState([])
    const [groupMeta, setGroupMeta] = useState({ name: "Global Focus", memberCount: 0, studyingNow: 0 })

    // Modals
    const [showAddTask, setShowAddTask] = useState(false)
    const [showAddSubject, setShowAddSubject] = useState(false)
    const [newTaskTitle, setNewTaskTitle] = useState("")
    const [newTaskSubject, setNewTaskSubject] = useState("")
    const [newTaskPriority, setNewTaskPriority] = useState("MEDIUM")
    const [newSubjectName, setNewSubjectName] = useState("")

    const token = localStorage.getItem("token")
    const groupScrollRef = useRef(null)

    // --------------------------------------------------
    // API CALLS (REAL DATA ONLY)
    // --------------------------------------------------

    const fetchUserProfile = async () => {
        try {
            const res = await fetch("http://localhost:3001/user/profile", {
                headers: { Authorization: `Bearer ${token}` }
            })
            if (res.ok) {
                const data = await res.json()
                setUser(data)
            }
        } catch (err) {
            console.error("Error fetching user profile:", err)
        }
    }

    const fetchActiveSession = async () => {
        try {
            const res = await fetch("http://localhost:3001/session/active", {
                headers: { Authorization: `Bearer ${token}` }
            })
            const data = await res.json()
            if (data.session) {
                setActiveSession(data.session)
                setSecondsElapsed(data.session.currentSessionSeconds || data.session.elapsedSeconds || 0)
                if (data.session.isGracePeriod) {
                    setGraceSecondsLeft(data.session.graceSecondsLeft || 300)
                    setShowBreakModal(true)
                }
            } else {
                setActiveSession(null)
                setShowBreakModal(false)
            }
            return data.session
        } catch (err) {
            console.error("Error fetching active session:", err)
            return null
        }
    }

    const fetchTasks = async () => {
        try {
            const res = await fetch("http://localhost:3001/task", {
                headers: { Authorization: `Bearer ${token}` }
            })
            const data = await res.json()
            setTasks(data.tasks || [])
        } catch (err) {
            console.error("Error fetching tasks:", err)
        }
    }

    const fetchSubjects = async () => {
        try {
            const res = await fetch("http://localhost:3001/subject", {
                headers: { Authorization: `Bearer ${token}` }
            })
            const data = await res.json()
            setSubjects(data.subjects || [])
        } catch (err) {
            console.error("Error fetching subjects:", err)
        }
    }

    const fetchSummary = async () => {
        try {
            const res = await fetch("http://localhost:3001/analysis/summary?range=week", {
                headers: { Authorization: `Bearer ${token}` }
            })
            const data = await res.json()
            setSummary(data)
        } catch (err) {
            console.error("Error fetching summary:", err)
        }
    }

    const fetchGroups = async () => {
        try {
            const res = await fetch("http://localhost:3001/group", {
                headers: { Authorization: `Bearer ${token}` }
            })
            const data = await res.json()
            const myGroups = data.groups || []
            setGroups(myGroups)

            if (myGroups.length > 0 && selectedGroupId === "default") {
                setSelectedGroupId(myGroups[0]._id)
            } else if (myGroups.length === 0 && selectedGroupId === "default") {
                setSelectedGroupId("global")
            }
        } catch (err) {
            console.error("Error fetching groups:", err)
        }
    }

    const fetchGroupMembers = async (targetGroupId) => {
        try {
            let endpoint = ""
            if (targetGroupId === "global" || !targetGroupId || targetGroupId === "default") {
                endpoint = "http://localhost:3001/group/global/members"
            } else {
                endpoint = `http://localhost:3001/group/${targetGroupId}/members`
            }

            const res = await fetch(endpoint, {
                headers: { Authorization: `Bearer ${token}` }
            })
            const data = await res.json()

            if (data.members) {
                setGroupMembers(data.members)
                if (data.group) {
                    setGroupMeta({
                        name: data.group.name,
                        memberCount: data.group.memberCount,
                        studyingNow: data.group.studyingNow
                    })
                }
            } else {
                setGroupMembers([])
            }
        } catch (err) {
            console.error("Error fetching group members:", err)
            setGroupMembers([])
        }
    }

    // --------------------------------------------------
    // INITIAL LOAD & SOCKET SYNC
    // --------------------------------------------------

    const fetchActivity = async (year) => {
        try {
            const res = await fetch(`http://localhost:3001/analysis/activity?year=${year}`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            const data = await res.json()
            if (data.activity) {
                setActivityData(data.activity)
                if (data.availableYears) setAvailableYears(data.availableYears)
            }
        } catch (err) {
            console.error("Error fetching activity:", err)
        }
    }

    const fetchHighlights = async () => {
        try {
            const res = await fetch("http://localhost:3001/analysis/highlights", {
                headers: { Authorization: `Bearer ${token}` }
            })
            const data = await res.json()
            if (data.highlights) {
                setHighlights(data.highlights)
            }
        } catch (err) {
            console.error("Error fetching highlights:", err)
        }
    }

    useEffect(() => {
        fetchUserProfile()
        fetchActiveSession()
        fetchTasks()
        fetchSubjects()
        fetchSummary()
        fetchGroups()
        fetchHighlights()
    }, [])

    useEffect(() => {
        fetchActivity(activityYear)
    }, [activityYear])

    useEffect(() => {
        const handleFocusChanged = () => {
            fetchActiveSession()
            fetchGroupMembers(selectedGroupId)
        }

        const socket = getSocket()
        if (socket) {
            socket.connect()
            socket.on("focus-changed", handleFocusChanged)
            socket.on("focusChanged", handleFocusChanged)
        }

        return () => {
            if (socket) {
                socket.off("focus-changed", handleFocusChanged)
                socket.off("focusChanged", handleFocusChanged)
            }
        }
    }, [selectedGroupId])

    useEffect(() => {
        if (selectedGroupId && selectedGroupId !== "default") {
            fetchGroupMembers(selectedGroupId)
        } else if (selectedGroupId === "default") {
            fetchGroupMembers("global")
        }
    }, [selectedGroupId])

    // Realtime 1-second ticker for active studying group members
    useEffect(() => {
        const memberTicker = setInterval(() => {
            setGroupMembers((prevMembers) => {
                if (!prevMembers || prevMembers.length === 0) return prevMembers
                let updated = false
                const nextMembers = prevMembers.map((member) => {
                    const isStudying = member.isStudying || member.status === "active"
                    if (isStudying && member.status !== "paused") {
                        updated = true
                        return {
                            ...member,
                            todayDuration: (member.todayDuration || 0) + 1,
                            elapsedSeconds: (member.elapsedSeconds || 0) + 1
                        }
                    }
                    return member
                })
                return updated ? nextMembers : prevMembers
            })
        }, 1000)

        return () => clearInterval(memberTicker)
    }, [])

    // Background auto-refresh every 10s to ensure total accuracy
    useEffect(() => {
        if (!selectedGroupId) return
        const pollInterval = setInterval(() => {
            fetchGroupMembers(selectedGroupId)
        }, 10000)
        return () => clearInterval(pollInterval)
    }, [selectedGroupId])

    // --------------------------------------------------
    // LIVE TICKERS
    // --------------------------------------------------

    useEffect(() => {
        if (!activeSession) return

        if (activeSession.status === "active") {
            const interval = setInterval(() => {
                setSecondsElapsed((prev) => prev + 1)
            }, 1000)
            return () => clearInterval(interval)
        }

        if (activeSession.status === "stopped" || activeSession.isGracePeriod) {
            const graceInterval = setInterval(() => {
                setGraceSecondsLeft((prev) => {
                    if (prev <= 1) {
                        clearInterval(graceInterval)
                        handleEndSessionPermanently()
                        return 0
                    }
                    return prev - 1
                })
            }, 1000)
            return () => clearInterval(graceInterval)
        }
    }, [activeSession?.status, activeSession?._id])

    // --------------------------------------------------
    // TIMER ACTIONS
    // --------------------------------------------------

    const handleStartTask = async (taskId) => {
        try {
            const res = await fetch("http://localhost:3001/session/start", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ taskId })
            })
            const data = await res.json()
            if (data.session) {
                await fetchActiveSession()
                setTimerViewIndex(0)
            }
        } catch (err) {
            console.error("Failed to start session:", err)
        }
    }

    const handleTogglePause = async () => {
        if (!activeSession) return
        const nextAction = activeSession.status === "active" ? "pause" : "resume"
        try {
            const res = await fetch(`http://localhost:3001/session/${activeSession._id}/${nextAction}`, {
                method: "POST",
                headers: { Authorization: `Bearer ${token}` }
            })
            const data = await res.json()
            if (data.session) {
                setActiveSession((prev) => ({
                    ...prev,
                    status: data.session.status
                }))
            }
        } catch (err) {
            console.error("Failed to toggle pause:", err)
        }
    }

    const handleStopClick = async () => {
        if (!activeSession) return
        try {
            const res = await fetch(`http://localhost:3001/session/${activeSession._id}/stop`, {
                method: "POST",
                headers: { Authorization: `Bearer ${token}` }
            })
            const data = await res.json()
            if (data.session) {
                setActiveSession((prev) => ({
                    ...prev,
                    status: "stopped",
                    isGracePeriod: true
                }))
                setGraceSecondsLeft(300)
                setShowBreakModal(true)
            }
        } catch (err) {
            console.error("Failed to stop session:", err)
        }
    }

    const handleResumeBreak = async () => {
        if (!activeSession) return
        const reason = customBreakReason.trim() || selectedBreakReason || "Break"
        try {
            const res = await fetch(`http://localhost:3001/session/${activeSession._id}/resume-break`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ breakReason: reason })
            })
            const data = await res.json()
            if (data.session) {
                setShowBreakModal(false)
                setCustomBreakReason("")
                await fetchActiveSession()
            }
        } catch (err) {
            console.error("Failed to resume break:", err)
        }
    }

    const handleEndSessionPermanently = async () => {
        if (!activeSession) return
        try {
            await fetch(`http://localhost:3001/session/${activeSession._id}/end`, {
                method: "POST",
                headers: { Authorization: `Bearer ${token}` }
            })
            setShowBreakModal(false)
            setActiveSession(null)
            await fetchTasks()
            await fetchSummary()
        } catch (err) {
            console.error("Failed to permanently end session:", err)
        }
    }

    const handleToggleTaskComplete = async (task) => {
        try {
            await fetch(`http://localhost:3001/task/${task._id}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ completed: !task.completed })
            })
            await fetchTasks()
            await fetchSummary()
        } catch (err) {
            console.error("Failed to toggle task:", err)
        }
    }

    const handleCreateTask = async (e) => {
        e.preventDefault()
        if (!newTaskTitle.trim() || !newTaskSubject.trim()) return

        try {
            await fetch("http://localhost:3001/task/create", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    title: newTaskTitle.trim(),
                    subjectName: newTaskSubject.trim(),
                    priority: newTaskPriority
                })
            })
            setNewTaskTitle("")
            setNewTaskSubject("")
            setShowAddTask(false)
            await fetchTasks()
            await fetchSubjects()
        } catch (err) {
            console.error("Failed to create task:", err)
        }
    }

    const handleCreateSubject = async (e) => {
        e.preventDefault()
        if (!newSubjectName.trim()) return

        try {
            await fetch("http://localhost:3001/subject/create", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ name: newSubjectName.trim() })
            })
            setNewSubjectName("")
            setShowAddSubject(false)
            await fetchSubjects()
        } catch (err) {
            console.error("Failed to create subject:", err)
        }
    }

    // --------------------------------------------------
    // TIMER DISPLAY STATE CALCULATION
    // --------------------------------------------------

    const isFocusing = Boolean(activeSession)

    // Current Session live time
    const currentSessionTime = secondsElapsed

    // Subject today time
    const subjectTodayTime = (activeSession?.subjectTodaySeconds || 0) +
        (activeSession?.status === "active" ? Math.max(0, secondsElapsed - (activeSession?.currentSessionSeconds || 0)) : 0)

    // Studied today total time across all subjects (REAL DATA ONLY)
    const totalTodayTime = isFocusing
        ? (activeSession?.totalTodaySeconds || 0) + (activeSession?.status === "active" ? Math.max(0, secondsElapsed - (activeSession?.currentSessionSeconds || 0)) : 0)
        : (summary?.totals?.today || 0)

    const cycleTimerView = () => {
        setTimerViewIndex((prev) => (prev + 1) % 3)
    }

    let timerLabel = "CURRENT TASK"
    let timerNumber = formatHMS(currentSessionTime)
    let timerSubText = activeSession?.task?.title || "Focusing"
    let timerSubjectBadge = activeSession?.task?.subject || "Subject"

    if (timerViewIndex === 1) {
        timerLabel = `${(activeSession?.task?.subject || "SUBJECT").toUpperCase()} TODAY`
        timerNumber = formatHMS(subjectTodayTime)
        timerSubText = `Current session · ${formatHMS(currentSessionTime)}`
    } else if (timerViewIndex === 2) {
        timerLabel = "STUDIED TODAY"
        timerNumber = formatHMS(totalTodayTime)
        timerSubText = `Current session · ${formatHMS(currentSessionTime)}`
    }

    // Pending tasks count
    const pendingTasks = tasks.filter((t) => !t.completed)
    const activeTaskIndex = pendingTasks.findIndex((t) => t._id === activeSession?.task?._id)
    const taskOrderString = activeTaskIndex >= 0 ? `${activeTaskIndex + 1}/${pendingTasks.length}` : `${pendingTasks.length} pending`

    // Horizontal group scrolling
    const scrollGroupsRight = () => {
        if (groupScrollRef.current) {
            groupScrollRef.current.scrollBy({ left: 160, behavior: "smooth" })
        }
    }

    const currentUserName = user?.username || "there"
    const primarySubject = subjects.length > 0 ? subjects[0].name : null

    return (
        <div className="today-page">
            {/* ----------------- TOP HEADER ----------------- */}
            <header className="today-header">
                <div className="header-greeting-block">
                    <h1 className="header-greeting">
                        {getGreeting()}, {currentUserName} <span className="waving-hand">👋</span>
                    </h1>
                    <p className="header-subtitle">
                        {isFocusing ? "Stay focused. Small steps create big progress." : "Small steps today. A better tomorrow."}
                    </p>
                </div>

                <div className="header-right-controls">
                    {isFocusing ? (
                        <div className="status-pill in-focus">
                            <span className="live-status-dot pulse" />
                            <span className="status-text">In Focus</span>
                            <span className="live-ticker">{formatHMS(currentSessionTime)}</span>
                        </div>
                    ) : (
                        <div className="status-pill in-flow">
                            <span className="live-status-dot" />
                            <span className="status-text">In Flow</span>
                        </div>
                    )}

                    <button className="header-icon-btn bell-btn" title="Notifications" aria-label="Notifications">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                        </svg>
                    </button>

                    <div className="header-avatar" onClick={() => navigate("/profile")}>
                        {user?.avatar ? (
                            <img src={user.avatar} alt={currentUserName} />
                        ) : (
                            <span>{currentUserName.charAt(0).toUpperCase()}</span>
                        )}
                    </div>
                </div>
            </header>

            {/* ----------------- HERO FOCUS CARD ----------------- */}
            <section className="hero-focus-card">
                {isFocusing ? (
                    // FOCUSING STATE HERO CARD
                    <div className="hero-card-grid focusing-mode">
                        {/* LEFT: 3-State Interactive Timer */}
                        <div className="hero-timer-left">
                            <div className="timer-meta-row" onClick={cycleTimerView} role="button" tabIndex={0}>
                                <div className="timer-target-badge">
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <circle cx="12" cy="12" r="10" />
                                        <circle cx="12" cy="12" r="6" />
                                        <circle cx="12" cy="12" r="2" />
                                    </svg>
                                </div>
                                <span className="timer-section-label">{timerLabel}</span>
                                {timerViewIndex === 0 && <span className="timer-task-count">{taskOrderString}</span>}
                                <span className="timer-switch-hint">
                                    Click to switch
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l6.23-6.23" />
                                    </svg>
                                </span>
                            </div>

                            {/* Clickable Dominant Display */}
                            <div className="dominant-timer-box" onClick={cycleTimerView} title="Click to cycle timer view">
                                <span className="giant-timer-digits">{timerNumber}</span>
                            </div>

                            {/* Subtitle & Metadata */}
                            <div className="timer-submeta-area">
                                {timerViewIndex === 0 ? (
                                    <>
                                        <h2 className="current-task-name">{timerSubText}</h2>
                                        <div className="subject-pill-badge">
                                            <span className="dot-indicator" />
                                            <span>{timerSubjectBadge}</span>
                                        </div>
                                    </>
                                ) : (
                                    <div className="secondary-session-info">
                                        <span>{timerSubText}</span>
                                    </div>
                                )}
                            </div>

                            {/* Action Buttons */}
                            <div className="hero-action-buttons">
                                <button
                                    className={`btn-pause-resume ${activeSession.status === "paused" ? "is-resume" : ""}`}
                                    onClick={handleTogglePause}
                                >
                                    {activeSession.status === "paused" ? (
                                        <>
                                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                                <polygon points="5 3 19 12 5 21 5 3" />
                                            </svg>
                                            Resume
                                        </>
                                    ) : (
                                        <>
                                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                                <rect x="6" y="4" width="4" height="16" rx="1" />
                                                <rect x="14" y="4" width="4" height="16" rx="1" />
                                            </svg>
                                            Pause
                                        </>
                                    )}
                                </button>

                                <button className="btn-stop-session" onClick={handleStopClick}>
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                                        <rect x="5" y="5" width="14" height="14" rx="2" />
                                    </svg>
                                    Stop
                                </button>
                            </div>
                        </div>

                        {/* RIGHT: Motivation Panel with responsive text quotes */}
                        <div className="hero-motivation-right">
                            <div className="quote-display-card">
                                <span className="quote-mark-symbol">“</span>
                                <p className="quote-main-text">Progress over perfection.</p>
                            </div>

                            <div className="character-illustration-container">
                                <div className="character-speech-bubble">
                                    <span>You've got this!</span>
                                    <div className="speech-sparks">
                                        <span className="spark-line" />
                                        <span className="spark-line" />
                                        <span className="spark-line" />
                                    </div>
                                </div>
                                <img
                                    src="/images/character_studying.png"
                                    alt="Focus Character"
                                    className="hero-character-image"
                                />
                            </div>
                        </div>
                    </div>
                ) : (
                    // IDLE STATE HERO CARD (REAL DATA ONLY)
                    <div className="hero-card-grid idle-mode">
                        <div className="hero-timer-left">
                            <span className="idle-hero-tag">STUDIED TODAY</span>
                            <div className="dominant-timer-box">
                                <span className="giant-timer-digits">{formatHMS(totalTodayTime)}</span>
                            </div>

                            {primarySubject && (
                                <div className="idle-subject-pill" onClick={() => navigate("/tasks")}>
                                    <span className="dot-indicator" />
                                    <span>{primarySubject}</span>
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M9 18l6-6-6-6" />
                                    </svg>
                                </div>
                            )}

                            <div className="hero-action-buttons">
                                <button
                                    className="btn-start-focusing"
                                    onClick={() => {
                                        const pending = tasks.find((t) => !t.completed)
                                        if (pending) {
                                            handleStartTask(pending._id)
                                        } else {
                                            setShowAddTask(true)
                                        }
                                    }}
                                >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                        <polygon points="5 3 19 12 5 21 5 3" />
                                    </svg>
                                    Start Focusing
                                </button>
                            </div>
                        </div>

                        <div className="hero-motivation-right idle-layout">
                            <div className="idle-character-wrapper">
                                <div className="character-speech-bubble top-left">
                                    <span>Progress over perfection.</span>
                                </div>
                                <img
                                    src="/images/character_studying.png"
                                    alt="Focus Character"
                                    className="hero-character-image idle-scale"
                                />
                            </div>

                            <div className="idle-quote-card">
                                <span className="quote-mark-symbol">“</span>
                                <p className="idle-quote-quote">Discipline today, freedom tomorrow.</p>
                                <span className="idle-quote-author">— Focusa</span>
                            </div>
                        </div>
                    </div>
                )}
            </section>

            {/* ----------------- LOWER DASHBOARD AREA ----------------- */}
            {isFocusing ? (
                // ---------------- FOCUSING STATE: SOCIAL STUDY GROUP INTERFACE ----------------
                <section className="focusing-social-section">
                    {/* Group Navigation Bar */}
                    <div className="group-navigation-bar">
                        <div className="group-left-dropdown">
                            <span className="group-icon">👥</span>
                            <span className="group-current-name">{groupMeta.name}</span>
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M6 9l6 6 6-6" />
                            </svg>
                        </div>

                        <div className="group-pills-scrollable" ref={groupScrollRef}>
                            {groups.map((g) => (
                                <button
                                    key={g._id}
                                    className={`group-nav-pill ${selectedGroupId === g._id ? "active-pill" : ""}`}
                                    onClick={() => setSelectedGroupId(g._id)}
                                >
                                    {g.name}
                                </button>
                            ))}
                            <button
                                className={`group-nav-pill ${selectedGroupId === "global" ? "active-pill" : ""}`}
                                onClick={() => setSelectedGroupId("global")}
                            >
                                Global Focus
                            </button>
                        </div>

                        <button className="pill-scroll-btn" onClick={scrollGroupsRight} title="Scroll groups">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M9 18l6-6-6-6" />
                            </svg>
                        </button>

                        <div className="group-meta-stats">
                            <span className="meta-members-count">
                                👥 {groupMeta.memberCount} members
                            </span>
                            <span className="meta-online-count">
                                <span className="green-dot" /> {groupMembers.filter((m) => m.isStudying).length} online
                            </span>
                        </div>
                    </div>

                    {/* Uniform Member Cards Grid (REAL DATA ONLY) */}
                    {groupMembers.length > 0 ? (
                        <div className="member-cards-grid">
                            {groupMembers.map((member, idx) => {
                                const isCurrentUser = member.userId === user?._id || member.username === user?.username
                                const isStudying = member.isStudying || member.status === "active"
                                const studyDuration = member.todayDuration || 0

                                return (
                                    <div
                                        key={member.userId || idx}
                                        className={`member-card ${isStudying ? "is-studying" : "is-offline"} ${isCurrentUser ? "current-user-card" : ""}`}
                                    >
                                        <div className="member-status-dot-wrapper">
                                            <span className={`status-indicator-dot ${isStudying ? "dot-studying" : "dot-offline"}`} />
                                        </div>

                                        <div className="member-photo-container">
                                            {member.avatar ? (
                                                <img src={member.avatar} alt={member.username} className="member-avatar-img" />
                                            ) : (
                                                <div className="member-avatar-initials">
                                                    {(member.username || "?").charAt(0).toUpperCase()}
                                                </div>
                                            )}
                                        </div>

                                        <h4 className="member-name">
                                            {isCurrentUser ? "You" : member.username}
                                        </h4>

                                        <div className="member-subject-status">
                                            {isStudying ? (
                                                <span className="subject-studying-text">{member.subject || "Studying"}</span>
                                            ) : (
                                                <div className="offline-subinfo">
                                                    <span className="offline-badge">Offline</span>
                                                    {member.subject && <span className="offline-subject-text">{member.subject}</span>}
                                                </div>
                                            )}
                                        </div>

                                        <div className="member-duration-time">
                                            {formatHMS(studyDuration)}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    ) : (
                        <div className="empty-column-msg large">
                            <p>No other members studying right now.</p>
                        </div>
                    )}
                </section>
            ) : (
                // ---------------- IDLE STATE: 3-COLUMN LOWER SECTION (REAL DATA ONLY) ----------------
                <section className="idle-lower-grid">
                    {/* COLUMN 1: SUBJECTS */}
                    <div className="idle-column-card">
                        <div className="column-header">
                            <h3>Subjects</h3>
                            <button className="add-mini-btn" onClick={() => setShowAddSubject(true)} title="Add Subject">
                                +
                            </button>
                        </div>

                        <div className="subjects-list">
                            {subjects.length > 0 ? (
                                subjects.map((sub, idx) => {
                                    const subjectTasks = tasks.filter((t) => t.subject === sub.name || t.subjectId === sub._id)
                                    const subjectTotalTime = subjectTasks.reduce((acc, t) => acc + (t.totalTime || 0), 0)

                                    return (
                                        <div className="subject-list-item" key={sub._id}>
                                            <div className="subject-item-left">
                                                <span className="subject-color-bullet" style={{ backgroundColor: SUBJECT_COLORS[idx % SUBJECT_COLORS.length] }} />
                                                <div className="subject-title-block">
                                                    <span className="subject-name">{sub.name}</span>
                                                    <span className="subject-studied-time">{formatHMS(subjectTotalTime)}</span>
                                                </div>
                                            </div>
                                            <button
                                                className="play-subject-btn"
                                                title={`Start focusing on ${sub.name}`}
                                                onClick={() => {
                                                    const subTask = subjectTasks.find((t) => !t.completed)
                                                    if (subTask) {
                                                        handleStartTask(subTask._id)
                                                    } else {
                                                        setNewTaskSubject(sub.name)
                                                        setShowAddTask(true)
                                                    }
                                                }}
                                            >
                                                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                                                    <polygon points="5 3 19 12 5 21 5 3" />
                                                </svg>
                                            </button>
                                        </div>
                                    )
                                })
                            ) : (
                                <div className="empty-column-msg">
                                    <p>No subjects added yet.</p>
                                    <button className="empty-action-link" onClick={() => setShowAddSubject(true)}>
                                        + Add a subject
                                    </button>
                                </div>
                            )}
                        </div>

                        <Link to="/tasks" className="column-footer-link">
                            View All Subjects →
                        </Link>
                    </div>

                    {/* COLUMN 2: TASKS */}
                    <div className="idle-column-card">
                        <div className="column-header">
                            <div className="tasks-header-left">
                                <h3>Tasks</h3>
                                <button className="filter-mini-btn" title="Filter tasks">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
                                    </svg>
                                </button>
                            </div>
                            <button className="add-task-pill-btn" onClick={() => setShowAddTask(true)}>
                                + Add Task
                            </button>
                        </div>

                        <div className="tasks-list">
                            {tasks.length > 0 ? (
                                tasks.map((t) => (
                                    <div className="task-row-item" key={t._id}>
                                        <input
                                            type="checkbox"
                                            checked={Boolean(t.completed)}
                                            onChange={() => handleToggleTaskComplete(t)}
                                            className="task-checkbox"
                                        />
                                        <div className="task-row-middle" onClick={() => handleStartTask(t._id)}>
                                            <div className="task-tag-row">
                                                <span className={`priority-badge priority-${(t.priority || "MEDIUM").toLowerCase()}`}>
                                                    {t.priority || "MEDIUM"}
                                                </span>
                                            </div>
                                            <span className={`task-row-title ${t.completed ? "completed-task" : ""}`}>{t.title}</span>
                                            <span className="task-row-subject">{t.subject || "General"}</span>
                                        </div>
                                        <div className="task-row-time">
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                <circle cx="12" cy="12" r="10" />
                                                <polyline points="12 6 12 12 16 14" />
                                            </svg>
                                            <span>{t.totalTime ? formatHMS(t.totalTime) : "--:--:--"}</span>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="empty-column-msg">
                                    <p>No tasks created yet.</p>
                                    <button className="empty-action-link" onClick={() => setShowAddTask(true)}>
                                        + Add your first task
                                    </button>
                                </div>
                            )}
                        </div>

                        <Link to="/tasks" className="column-footer-link">
                            View All Tasks →
                        </Link>
                    </div>

                    {/* COLUMN 3: GROUPS & MOTIVATION BANNER */}
                    <div className="idle-column-card groups-column">
                        <div className="column-header">
                            <h3>Groups</h3>
                            <Link to="/groups" className="see-all-link">
                                See All →
                            </Link>
                        </div>

                        <div className="groups-list">
                            {groups.length > 0 ? (
                                groups.map((grp) => (
                                    <div className="group-item-card" key={grp._id} onClick={() => navigate(`/groups`)}>
                                        <div className="group-avatar-icon">
                                            {grp.name?.slice(0, 2).toUpperCase() || "GP"}
                                        </div>
                                        <div className="group-item-info">
                                            <span className="group-item-title">{grp.name}</span>
                                            <span className="group-item-members">
                                                {grp.memberCount || 1} members · {grp.studyingNow || 0} online
                                            </span>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="empty-column-msg">
                                    <p>You haven't joined any groups yet.</p>
                                    <Link to="/groups" className="empty-action-link">
                                        Explore Groups →
                                    </Link>
                                </div>
                            )}
                        </div>

                        <Link to="/groups" className="btn-join-group-outline">
                            Join a Group +
                        </Link>

                        {/* Motivational Bottom Card */}
                        <div className="idle-motivational-banner">
                            <img
                                src="/images/character_studying.png"
                                alt="Focus Character"
                                className="banner-character-crop"
                            />
                            <div className="banner-text-content">
                                <h4 className="banner-heading">You've got this!</h4>
                                <p className="banner-desc">A focused 2 hours today can make a big difference.</p>
                            </div>
                            <span className="banner-trend-icon">📈</span>
                        </div>
                    </div>
                </section>
            )}

            {/* ----------------- STUDY ACTIVITY HEATMAP & HIGHLIGHTS ----------------- */}
            <section className="today-activity-section">
                <Heatmap
                    year={activityYear}
                    availableYears={availableYears}
                    onYearChange={(y) => setActivityYear(y)}
                    activity={activityData}
                    onDateClick={(cell) => cell?.date && navigate(`/analysis?date=${cell.date}`)}
                    isCompact={true}
                />

                {/* YOUR HIGHLIGHTS CARDS */}
                <div className="today-highlights-card">
                    <h3 className="highlights-title">Your Highlights</h3>
                    <div className="highlights-grid">
                        <div className="highlight-stat-card">
                            <span className="highlight-label">Study this month</span>
                            <strong className="highlight-value">
                                {highlights?.studyThisMonth ? formatHMS(highlights.studyThisMonth) : "00:00:00"}
                            </strong>
                        </div>

                        <div className="highlight-stat-card">
                            <span className="highlight-label">Current streak</span>
                            <strong className="highlight-value">
                                {highlights?.currentStreak || 0} <span className="highlight-unit">{highlights?.currentStreak === 1 ? "day" : "days"}</span>
                            </strong>
                        </div>

                        <div className="highlight-stat-card">
                            <span className="highlight-label">Average session</span>
                            <strong className="highlight-value">
                                {highlights?.averageSession ? formatHMS(highlights.averageSession) : "00:00:00"}
                            </strong>
                        </div>

                        <div className="highlight-stat-card">
                            <span className="highlight-label">Top subject</span>
                            <strong className="highlight-value highlight-subject">
                                <span className="subject-dot" />
                                {highlights?.topSubject?.name || "None yet"}
                            </strong>
                        </div>
                    </div>
                </div>
            </section>

            {/* ----------------- 5-MINUTE GRACE WINDOW & BREAK MODAL ----------------- */}
            {showBreakModal && (
                <div className="modal-backdrop">
                    <div className="break-grace-modal">
                        <div className="grace-timer-header">
                            <span className="grace-warning-badge">SESSION PAUSED</span>
                            <div className="grace-countdown-display">
                                <span className="grace-countdown-digits">{formatMS(graceSecondsLeft)}</span>
                                <span className="grace-countdown-label">minutes remaining in grace period</span>
                            </div>
                        </div>

                        <div className="grace-modal-body">
                            <h3 className="grace-modal-title">Continue your session?</h3>
                            <p className="grace-modal-subtitle">Why did you take a break? (Saved for your focus insights)</p>

                            <div className="break-reasons-grid">
                                {BREAK_REASONS.map((r) => (
                                    <button
                                        key={r}
                                        className={`break-reason-pill ${selectedBreakReason === r ? "selected" : ""}`}
                                        onClick={() => setSelectedBreakReason(r)}
                                    >
                                        <span className="radio-circle">{selectedBreakReason === r ? "●" : "○"}</span>
                                        <span>{r}</span>
                                    </button>
                                ))}
                            </div>

                            <div className="custom-reason-input-row">
                                <input
                                    type="text"
                                    placeholder="+ Add custom reason..."
                                    value={customBreakReason}
                                    onChange={(e) => setCustomBreakReason(e.target.value)}
                                    className="custom-break-input"
                                />
                            </div>

                            <div className="grace-modal-actions">
                                <button className="btn-resume-grace" onClick={handleResumeBreak}>
                                    Resume Session
                                </button>
                                <button className="btn-end-grace" onClick={handleEndSessionPermanently}>
                                    End Session Permanently
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ----------------- ADD TASK MODAL ----------------- */}
            {showAddTask && (
                <div className="modal-backdrop" onClick={() => setShowAddTask(false)}>
                    <div className="action-modal" onClick={(e) => e.stopPropagation()}>
                        <h3>Create New Task</h3>
                        <form onSubmit={handleCreateTask} className="modal-form">
                            <label>Task Title</label>
                            <input
                                type="text"
                                placeholder="e.g. Solve Binary Search Edge Cases"
                                value={newTaskTitle}
                                onChange={(e) => setNewTaskTitle(e.target.value)}
                                required
                            />

                            <div className="modal-label-row">
                                <label>Subject</label>
                                <button
                                    type="button"
                                    className="btn-create-subject-link"
                                    onClick={() => {
                                        setShowAddTask(false)
                                        setShowAddSubject(true)
                                    }}
                                >
                                    + Add New Subject
                                </button>
                            </div>
                            <select
                                value={newTaskSubject}
                                onChange={(e) => setNewTaskSubject(e.target.value)}
                                required
                            >
                                <option value="" disabled>
                                    {subjects.length > 0 ? "-- Select a Subject --" : "No subjects available. Create one first!"}
                                </option>
                                {subjects.map((sub) => (
                                    <option key={sub._id || sub.name} value={sub.name}>
                                        {sub.name}
                                    </option>
                                ))}
                            </select>

                            <label>Priority</label>
                            <select value={newTaskPriority} onChange={(e) => setNewTaskPriority(e.target.value)}>
                                <option value="HIGH">High</option>
                                <option value="MEDIUM">Medium</option>
                                <option value="LOW">Low</option>
                            </select>

                            <div className="modal-actions-row">
                                <button type="button" className="btn-cancel" onClick={() => setShowAddTask(false)}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn-submit-primary">
                                    Create Task
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ----------------- ADD SUBJECT MODAL ----------------- */}
            {showAddSubject && (
                <div className="modal-backdrop" onClick={() => setShowAddSubject(false)}>
                    <div className="action-modal" onClick={(e) => e.stopPropagation()}>
                        <h3>Add New Subject</h3>
                        <form onSubmit={handleCreateSubject} className="modal-form">
                            <label>Subject Name</label>
                            <input
                                type="text"
                                placeholder="e.g. Operating Systems"
                                value={newSubjectName}
                                onChange={(e) => setNewSubjectName(e.target.value)}
                                required
                            />

                            <div className="modal-actions-row">
                                <button type="button" className="btn-cancel" onClick={() => setShowAddSubject(false)}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn-submit-primary">
                                    Add Subject
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

        </div>
    )
}

export default Today
