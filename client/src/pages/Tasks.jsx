import { useState, useEffect, useMemo, useRef } from "react"
import "./Tasks.css"

const API_BASE = "http://localhost:3001"

const PRIORITY_ORDER = { HIGH: 0, MEDIUM: 1, LOW: 2 }

const authHeaders = (json = false) => {
    const token = localStorage.getItem("token")
    return {
        ...(json ? { "Content-Type": "application/json" } : {}),
        Authorization: `Bearer ${token}`
    }
}

const formatDuration = (totalSeconds = 0) => {
    const h = Math.floor(totalSeconds / 3600)
    const m = Math.floor((totalSeconds % 3600) / 60)
    const s = Math.floor(totalSeconds % 60)
    return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":")
}

const isSameDay = (a, b) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()

// -- Icons -------------------------------------------------------

const IconPlay = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
        <path d="M8 5v14l11-7z" />
    </svg>
)

const IconPause = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
        <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
    </svg>
)

const IconCheck = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 6L9 17l-5-5" />
    </svg>
)

const IconCheckCircle = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1F9D49" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M8.5 12.5l2.2 2.2L15.5 9.5" />
    </svg>
)

const IconClock = () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 3" />
    </svg>
)

const IconKebab = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
        <circle cx="12" cy="5" r="1.6" />
        <circle cx="12" cy="12" r="1.6" />
        <circle cx="12" cy="19" r="1.6" />
    </svg>
)

const IconFilter = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 6h16M7 12h10M10 18h4" />
    </svg>
)

const IconX = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 6L6 18M6 6l12 12" />
    </svg>
)

const IconInbox = () => (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 12h4l2 3h6l2-3h4" />
        <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11Z" />
    </svg>
)

// -- Component ----------------------------------------------------

const Tasks = () => {

    const [tasks, setTasks] = useState([])
    const [loading, setLoading] = useState(true)
    const [subjects, setSubjects] = useState([])

    const [runningTaskId, setRunningTaskId] = useState(null)
    const [runningSessionId, setRunningSessionId] = useState(null)
    const [seconds, setSeconds] = useState(0)
    const [isPaused, setIsPaused] = useState(false)

    const [sortDesc, setSortDesc] = useState(true)
    const [openMenuId, setOpenMenuId] = useState(null)
    const menuRef = useRef(null)

    const [showModal, setShowModal] = useState(false)
    const [editingTask, setEditingTask] = useState(null)

    const [title, setTitle] = useState("")
    const [subject, setSubject] = useState("")
    const [customSubject, setCustomSubject] = useState("")
    const [priority, setPriority] = useState("MEDIUM")
    const [description, setDescription] = useState("")

    // --------------------------------------------------
    // LOAD
    // --------------------------------------------------

    const getTasks = async () => {
        const response = await fetch(`${API_BASE}/task`, {
            method: "GET",
            headers: authHeaders()
        })
        const data = await response.json()
        return data.tasks || []
    }

    const refreshTasks = async () => {
        const data = await getTasks()
        setTasks(data)
    }

    const refreshSubjects = async () => {
        const response = await fetch(`${API_BASE}/subject`, {
            headers: authHeaders()
        })
        const data = await response.json()
        setSubjects(data.subjects || [])
    }

    const getActiveSession = async () => {
        const response = await fetch(`${API_BASE}/session/active`, {
            headers: authHeaders()
        })
        const data = await response.json()
        return data.session
    }

    useEffect(() => {
        const load = async () => {
            setLoading(true)
            await refreshTasks()
            await refreshSubjects()

            const activeSession = await getActiveSession()
            if (activeSession) {
                setRunningTaskId(activeSession.task._id)
                setRunningSessionId(activeSession._id)
                setIsPaused(activeSession.status === "paused")
                setSeconds(activeSession.elapsedSeconds)
            }

            setLoading(false)
        }
        load()
    }, [])

    // close kebab menu on outside click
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
    // TIMER
    // --------------------------------------------------

    useEffect(() => {
        if (!runningTaskId || isPaused) return

        const id = setInterval(() => setSeconds((prev) => prev + 1), 1000)
        return () => clearInterval(id)
    }, [runningTaskId, isPaused])

    const startTimer = async (taskId) => {
        const response = await fetch(`${API_BASE}/session/start`, {
            method: "POST",
            headers: authHeaders(true),
            body: JSON.stringify({ taskId })
        })
        const data = await response.json()

        setRunningTaskId(taskId)
        setRunningSessionId(data.session?._id ?? null)
        setSeconds(0)
        setIsPaused(false)
    }

    const togglePause = async () => {
        if (!runningSessionId) return

        const nextPaused = !isPaused
        await fetch(`${API_BASE}/session/${runningSessionId}/${nextPaused ? "pause" : "resume"}`, {
            method: "POST",
            headers: authHeaders()
        })

        setIsPaused(nextPaused)
    }

    const stopRunningSession = async () => {
        if (!runningSessionId) return

        await fetch(`${API_BASE}/session/${runningSessionId}/stop`, {
            method: "POST",
            headers: authHeaders()
        })
    }

    const completeRunningTask = async () => {
        await stopRunningSession()

        await fetch(`${API_BASE}/task/${runningTaskId}`, {
            method: "PATCH",
            headers: authHeaders(true),
            body: JSON.stringify({ completed: true })
        })

        setRunningTaskId(null)
        setRunningSessionId(null)
        setSeconds(0)
        setIsPaused(false)

        await refreshTasks()
    }

    // --------------------------------------------------
    // QUICK ACTIONS
    // --------------------------------------------------

    const completeTask = async (taskId) => {
        if (taskId === runningTaskId) {
            await completeRunningTask()
            return
        }

        await fetch(`${API_BASE}/task/${taskId}`, {
            method: "PATCH",
            headers: authHeaders(true),
            body: JSON.stringify({ completed: true })
        })

        await refreshTasks()
    }

    const deleteTask = async (taskId) => {
        setOpenMenuId(null)

        if (taskId === runningTaskId) {
            await stopRunningSession()
            setRunningTaskId(null)
            setRunningSessionId(null)
            setSeconds(0)
            setIsPaused(false)
        }

        await fetch(`${API_BASE}/task/${taskId}`, {
            method: "DELETE",
            headers: authHeaders()
        })

        await refreshTasks()
    }

    // --------------------------------------------------
    // MODAL (ADD / EDIT)
    // --------------------------------------------------

    const resetForm = () => {
        setTitle("")
        setSubject("")
        setCustomSubject("")
        setPriority("MEDIUM")
        setDescription("")
        setEditingTask(null)
    }

    const openAddModal = () => {
        resetForm()
        setShowModal(true)
    }

    const openEditModal = (task) => {
        setOpenMenuId(null)
        setEditingTask(task)
        setTitle(task.title)
        setSubject(task.subject)
        setCustomSubject("")
        setPriority(task.priority || "MEDIUM")
        setDescription(task.description || "")
        setShowModal(true)
    }

    const closeModal = () => {
        setShowModal(false)
        resetForm()
    }

    const handleSubmit = async (e) => {
        e.preventDefault()

        const finalSubject = subject === "__new__" ? customSubject.trim() : subject

        if (!title.trim() || !finalSubject) return

        const payload = {
            title: title.trim(),
            subjectName: finalSubject,
            priority,
            description: description.trim()
        }

        if (editingTask) {
            await fetch(`${API_BASE}/task/${editingTask._id}`, {
                method: "PATCH",
                headers: authHeaders(true),
                body: JSON.stringify(payload)
            })
        } else {
            await fetch(`${API_BASE}/task/create`, {
                method: "POST",
                headers: authHeaders(true),
                body: JSON.stringify(payload)
            })
        }

        closeModal()
        await refreshTasks()
        await refreshSubjects()
    }

    // --------------------------------------------------
    // DERIVED DATA
    // --------------------------------------------------

    const incompleteTasks = useMemo(
        () => tasks.filter((t) => !t.completed),
        [tasks]
    )

    const completedToday = useMemo(() => {
        const today = new Date()
        return tasks.filter(
            (t) => t.completed && t.completedAt && isSameDay(new Date(t.completedAt), today)
        )
    }, [tasks])

    const focusTask = useMemo(() => {
        if (runningTaskId) {
            return tasks.find((t) => t._id === runningTaskId) || null
        }

        if (incompleteTasks.length === 0) return null

        return [...incompleteTasks].sort(
            (a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
        )[0]
    }, [runningTaskId, incompleteTasks, tasks])

    const priorityList = useMemo(() => {
        const rest = incompleteTasks.filter((t) => t._id !== focusTask?._id)
        const sorted = [...rest].sort(
            (a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
        )
        return sortDesc ? sorted : sorted.reverse()
    }, [incompleteTasks, focusTask, sortDesc])

    const isFocusRunning = focusTask && focusTask._id === runningTaskId

    // --------------------------------------------------
    // UI
    // --------------------------------------------------

    return (
        <div className="tasks-page">

            <div className="tasks-header">
                <div>
                    <h1>Tasks</h1>
                    <p className="tasks-subtitle">Stay focused on what matters next.</p>
                </div>

                <button className="btn-primary" onClick={openAddModal}>
                    + Add Task
                </button>
            </div>

            {!loading && (
                <>
                    {/* FOCUS QUEUE */}
                    <section className="tasks-section">
                        {!isFocusRunning && <h2 className="section-label">Your Focus Queue</h2>}

                        {focusTask ? (
                            isFocusRunning ? (
                                <div className="focus-hero">
                                    <div className="focus-hero-tag">
                                        <span className="status-dot status-dot-active" />
                                        NOW FOCUSING
                                    </div>

                                    <div className="focus-hero-badges">
                                        <span className="badge badge-neutral">{focusTask.subject}</span>
                                        <span className={`badge badge-priority-${focusTask.priority?.toLowerCase()}`}>
                                            {focusTask.priority}
                                        </span>
                                    </div>

                                    <h3 className="focus-hero-title">{focusTask.title}</h3>

                                    <div className="focus-hero-timer">{formatDuration(seconds)}</div>

                                    <div className="focus-hero-actions">
                                        <button className="btn-secondary" onClick={togglePause}>
                                            <IconPause /> {isPaused ? "Resume" : "Pause"}
                                        </button>
                                        <button className="btn-primary" onClick={completeRunningTask}>
                                            <IconCheck /> Complete
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="focus-card">
                                    <div className="focus-card-main">
                                        <div className="focus-card-tag">
                                            <span className="status-dot" />
                                            NEXT UP
                                        </div>

                                        <h3 className="focus-card-title">{focusTask.title}</h3>

                                        <div className="focus-card-meta">
                                            <span className="badge badge-neutral">{focusTask.subject}</span>
                                            <span className={`badge badge-priority-${focusTask.priority?.toLowerCase()}`}>
                                                {focusTask.priority}
                                            </span>

                                            <span className="meta-time">
                                                <IconClock /> {formatDuration(focusTask.totalTime)}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="focus-card-actions">
                                        <button className="btn-primary" onClick={() => startTimer(focusTask._id)}>
                                            <IconPlay /> Start Task
                                        </button>
                                    </div>
                                </div>
                            )
                        ) : (
                            <div className="empty-card empty-card-icon">
                                <div className="empty-card-icon-circle">
                                    <IconInbox />
                                </div>
                                <h3>Nothing on your plate</h3>
                                <p>Add a task when you know what you want to accomplish.</p>
                            </div>
                        )}
                    </section>

                    {/* PRIORITY TASK LIST */}
                    {priorityList.length > 0 && (
                        <section className="tasks-section">
                            <div className="section-label-row">
                                <h2 className="section-label">Priority Task List</h2>
                                <button
                                    className="icon-button"
                                    title="Toggle sort order"
                                    onClick={() => setSortDesc((prev) => !prev)}
                                >
                                    <IconFilter />
                                </button>
                            </div>

                            <div className="task-list-card">
                                {priorityList.map((task) => (
                                    <div className="task-row" key={task._id}>

                                        <button
                                            className="checkbox"
                                            onClick={() => completeTask(task._id)}
                                            aria-label="Complete task"
                                        />

                                        <div
                                            className="task-row-main"
                                            onClick={() => openEditModal(task)}
                                        >
                                            <div className="task-row-title">{task.title}</div>
                                            <div className="task-row-meta">
                                                <span className="task-row-subject">{task.subject}</span>
                                                <span className="dot-sep">·</span>
                                                <span className={`priority-text priority-text-${task.priority?.toLowerCase()}`}>
                                                    {task.priority}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="task-row-time">
                                            <IconClock /> {formatDuration(task.totalTime)}
                                        </div>

                                        <div className="task-row-hover-actions">
                                            <button
                                                className="task-row-start-button"
                                                onClick={() => startTimer(task._id)}
                                            >
                                                Start
                                            </button>

                                            <div className="task-row-menu" ref={openMenuId === task._id ? menuRef : null}>
                                                <button
                                                    className="icon-button"
                                                    onClick={() => setOpenMenuId(openMenuId === task._id ? null : task._id)}
                                                    aria-label="Task options"
                                                >
                                                    <IconKebab />
                                                </button>

                                                {openMenuId === task._id && (
                                                    <div className="dropdown-menu">
                                                        <button onClick={() => openEditModal(task)}>Edit task</button>
                                                        <button className="danger" onClick={() => deleteTask(task._id)}>Delete</button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    {/* COMPLETED TODAY */}
                    {completedToday.length > 0 && (
                        <section className="tasks-section">
                            <h2 className="section-label">Completed Today</h2>

                            <div className="task-list-card">
                                {completedToday.map((task) => (
                                    <div className="task-row task-row-completed" key={task._id}>
                                        <IconCheckCircle />

                                        <div className="task-row-main">
                                            <div className="task-row-title task-row-title-done">{task.title}</div>
                                            <div className="task-row-meta">
                                                <span className="task-row-subject">{task.subject}</span>
                                            </div>
                                        </div>

                                        <div className="task-row-time">
                                            <IconClock /> {formatDuration(task.totalTime)}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                </>
            )}

            {/* ADD / EDIT MODAL */}
            {showModal && (
                <div className="modal-overlay" onClick={closeModal}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>

                        <div className="modal-header">
                            <h2>{editingTask ? "Edit Task" : "Add Task"}</h2>
                            <button className="icon-button" onClick={closeModal} aria-label="Close">
                                <IconX />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className="modal-body">

                                <div className="field">
                                    <label>Task Title</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Implement Neural Network backpropagation"
                                        value={title}
                                        onChange={(e) => setTitle(e.target.value)}
                                        required
                                    />
                                </div>

                                <div className="field-row">
                                    <div className="field">
                                        <label>Subject</label>
                                        <select
                                            value={subject}
                                            onChange={(e) => setSubject(e.target.value)}
                                            required
                                        >
                                            <option value="" disabled>Select subject</option>
                                            {subjects.map((s) => (
                                                <option key={s._id} value={s.name}>{s.name}</option>
                                            ))}
                                            <option value="__new__">+ New subject</option>
                                        </select>
                                    </div>

                                    <div className="field">
                                        <label>Priority</label>
                                        <select value={priority} onChange={(e) => setPriority(e.target.value)}>
                                            <option value="HIGH">HIGH</option>
                                            <option value="MEDIUM">MEDIUM</option>
                                            <option value="LOW">LOW</option>
                                        </select>
                                    </div>
                                </div>

                                {subject === "__new__" && (
                                    <div className="field">
                                        <label>New subject name</label>
                                        <input
                                            type="text"
                                            placeholder="e.g. Machine Learning"
                                            value={customSubject}
                                            onChange={(e) => setCustomSubject(e.target.value)}
                                            required
                                        />
                                    </div>
                                )}

                                <div className="field">
                                    <label>Description <span className="optional">(Optional)</span></label>
                                    <textarea
                                        placeholder="Add additional details, links, or references..."
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                    />
                                </div>

                            </div>

                            <div className="modal-footer">
                                <button type="button" className="btn-secondary" onClick={closeModal}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn-primary">
                                    {editingTask ? "Save Changes" : "Add Task"}
                                </button>
                            </div>
                        </form>

                    </div>
                </div>
            )}

        </div>
    )
}

export default Tasks
