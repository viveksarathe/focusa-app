import { useState, useEffect } from "react"
import { Link } from "react-router-dom"
import "./Today.css"

const formatGroupTime = (totalSeconds = 0) => {
    const h = Math.floor(totalSeconds / 3600)
    const m = Math.floor((totalSeconds % 3600) / 60)
    const s = Math.floor(totalSeconds % 60)
    if (h > 0) {
        return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":")
    }
    return [m, s].map((v) => String(v).padStart(2, "0")).join(":")
}

const formatHoursMinutes = (totalSeconds = 0) => {
    const h = Math.floor(totalSeconds / 3600)
    const m = Math.floor((totalSeconds % 3600) / 60)
    return `${h}h ${String(m).padStart(2, "0")}m`
}

const isSameDay = (a, b) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()

const Today = () => {

    const [tasks, setTasks] = useState([])

    const [summary, setSummary] = useState(null)

    const [groups, setGroups] = useState([])
    const [featuredGroup, setFeaturedGroup] = useState(null)
    const [featuredMembers, setFeaturedMembers] = useState([])
    const [groupsLoading, setGroupsLoading] = useState(true)

    const [runningTaskId, setRunningTaskId] = useState(null)

    const [runningSessionId, setRunningSessionId] = useState(null)

    const [sessionStatus, setSessionStatus] = useState("active")

    const [seconds, setSeconds] = useState(0)

    const [showAddTask, setShowAddTask] = useState(false)

    const [title, setTitle] = useState("")
    const [description, setDescription] = useState("")
    const [subject, setSubject] = useState("")

    // --------------------------------------------------
    // GET TASKS
    // --------------------------------------------------

    const getTasks = async () => {

        const token = localStorage.getItem("token")

        const response = await fetch(
            "http://localhost:3001/task",
            {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        )

        const data = await response.json()

        return data
    }


    // --------------------------------------------------
    // RESTORE ACTIVE SESSION (survives page refresh / switching pages)
    // --------------------------------------------------

    const getActiveSession = async () => {

        const token = localStorage.getItem("token")

        const response = await fetch(
            "http://localhost:3001/session/active",
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        )

        const data = await response.json()

        return data.session
    }


    // --------------------------------------------------
    // TODAY'S SUMMARY (real totals — sessions, tasks done, streak)
    // --------------------------------------------------

    const getSummary = async () => {

        const token = localStorage.getItem("token")

        const response = await fetch(
            "http://localhost:3001/analysis/summary?range=week",
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        )

        return response.json()
    }


    // --------------------------------------------------
    // LOAD TASKS
    // --------------------------------------------------

    useEffect(() => {

        const fetchTasks = async () => {

            const data = await getTasks()

            setTasks(data.tasks)

            const activeSession = await getActiveSession()

            if (activeSession) {
                setRunningTaskId(activeSession.task._id)
                setRunningSessionId(activeSession._id)
                setSessionStatus(activeSession.status)
                setSeconds(activeSession.elapsedSeconds)
            }

            const summaryData = await getSummary()
            setSummary(summaryData)

        }

        fetchTasks()

    }, [])


    // --------------------------------------------------
    // LOAD GROUPS WIDGET (reuses existing Groups API — no new group logic here)
    // --------------------------------------------------

    useEffect(() => {

        const fetchGroups = async () => {

            const token = localStorage.getItem("token")

            const response = await fetch("http://localhost:3001/group", {
                headers: { Authorization: `Bearer ${token}` }
            })

            const data = await response.json()
            const myGroups = data.groups || []

            setGroups(myGroups)

            if (myGroups.length === 0) {
                setGroupsLoading(false)
                return
            }

            const featured = [...myGroups].sort((a, b) => (b.studyingNow || 0) - (a.studyingNow || 0))[0]
            setFeaturedGroup(featured)

            const membersResponse = await fetch(`http://localhost:3001/group/${featured._id}/members`, {
                headers: { Authorization: `Bearer ${token}` }
            })

            const membersData = await membersResponse.json()

            const topStudying = (membersData.members || [])
                .filter((m) => m.focus?.status === "active")
                .sort((a, b) => (b.focus.elapsedSeconds || 0) - (a.focus.elapsedSeconds || 0))
                .slice(0, 3)

            setFeaturedMembers(topStudying)
            setGroupsLoading(false)
        }

        fetchGroups()

    }, [])


    // --------------------------------------------------
    // TIMER
    // --------------------------------------------------

    useEffect(() => {

        if (!runningTaskId || sessionStatus !== "active") {
            return
        }

        const id = setInterval(() => {

            setSeconds(prev => prev + 1)

        }, 1000)

        return () => {
            clearInterval(id)
        }

    }, [runningTaskId, sessionStatus])


    // --------------------------------------------------
    // START TIMER
    // --------------------------------------------------

    const startTimer = async (taskId) => {

        const token = localStorage.getItem("token")

        const response = await fetch(
            "http://localhost:3001/session/start",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },

                body: JSON.stringify({ taskId })
            }
        )

        const data = await response.json()

        setRunningTaskId(taskId)

        setRunningSessionId(data.session?._id ?? null)

        setSessionStatus("active")

        setSeconds(0)

    }


    // --------------------------------------------------
    // PAUSE / RESUME TIMER
    // --------------------------------------------------

    const togglePause = async () => {

        const token = localStorage.getItem("token")

        const nextStatus = sessionStatus === "active" ? "paused" : "active"

        await fetch(
            `http://localhost:3001/session/${runningSessionId}/${nextStatus === "paused" ? "pause" : "resume"}`,
            {
                method: "POST",

                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        )

        setSessionStatus(nextStatus)

    }


    // --------------------------------------------------
    // STOP TIMER
    // --------------------------------------------------

    const stopTimer = async () => {

        const token = localStorage.getItem("token")

        const response = await fetch(
            `http://localhost:3001/session/${runningSessionId}/stop`,
            {
                method: "POST",

                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        )

        const data = await response.json()

        console.log(data)

        // Reset timer

        setRunningTaskId(null)

        setRunningSessionId(null)

        setSeconds(0)

        // Refresh tasks so updated totalTime appears

        const updatedTasks = await getTasks()

        setTasks(updatedTasks.tasks)

        // Refresh today's summary so the hero stat reflects the just-finished session

        const summaryData = await getSummary()

        setSummary(summaryData)
    }


    // --------------------------------------------------
    // ADD TASK
    // --------------------------------------------------

    const handleCreateTask = async (e) => {

        e.preventDefault()

        const token = localStorage.getItem("token")

        const response = await fetch(
            "http://localhost:3001/task/create",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },

                body: JSON.stringify({
                    title,
                    description,
                    subjectName: subject
                })
            }
        )

        const data = await response.json()

        console.log(data)

        // Clear form

        setTitle("")
        setDescription("")
        setSubject("")

        setShowAddTask(false)

        // Refresh tasks

        const updatedTasks = await getTasks()

        setTasks(updatedTasks.tasks)
    }


    // --------------------------------------------------
    // TIMER FORMAT
    // --------------------------------------------------

    const minutes = Math.floor(seconds / 60)

    const remainingSeconds = seconds % 60

    const isFocusRunning = runningTaskId !== null && sessionStatus === "active"

    const completedToday = tasks.filter((t) => {
        if (!t.completed || !t.completedAt) return false
        return isSameDay(new Date(t.completedAt), new Date())
    })


    // --------------------------------------------------
    // UI
    // --------------------------------------------------

    return (

        <div className="today-page">

            <main className="today-content">


                {/* HERO */}

                <section className="hero">

                    <div>

                        <p className="greeting">
                            Welcome back 👋
                        </p>

                        <h1>
                            Stay focused.
                        </h1>

                        <p className="subtitle">
                            Turn your time into progress.
                        </p>

                    </div>


                    <div className="focus-stat">

                        <span>
                            Today's focus
                        </span>

                        <strong>
                            {isFocusRunning
                                ? formatHoursMinutes((summary?.totals.today || 0) + seconds)
                                : formatHoursMinutes(summary?.totals.today || 0)}
                        </strong>

                    </div>

                </section>



                {/* TODAY'S SUMMARY */}

                {summary && (

                    <section className="summary-strip">

                        <div className="summary-strip-item">
                            <strong>{summary.sessionsToday}</strong>
                            <span>Sessions</span>
                        </div>

                        <div className="summary-strip-item">
                            <strong>{completedToday.length}</strong>
                            <span>Tasks Done</span>
                        </div>

                        <div className="summary-strip-item">
                            <strong>{summary.streak}</strong>
                            <span>Day Streak</span>
                        </div>

                    </section>

                )}



                {/* GROUPS WIDGET */}

                {!groupsLoading && groups.length > 0 && (

                    <section className="groups-widget">

                        <div className="section-header">

                            <div>
                                <h2>Groups</h2>
                                <p>{featuredGroup?.name}</p>
                            </div>

                            <Link to="/groups" className="view-all-groups-link">
                                View All Groups
                            </Link>

                        </div>

                        <div className="groups-widget-status">
                            {featuredGroup?.studyingNow > 0 ? (
                                <>
                                    <span className="live-dot" /> {featuredGroup.studyingNow} studying now
                                </>
                            ) : (
                                "No one studying right now"
                            )}
                        </div>

                        {featuredMembers.length > 0 && (
                            <div className="groups-widget-list">
                                {featuredMembers.map((member, index) => (
                                    <div className="groups-widget-row" key={member.userId}>
                                        <span className="groups-widget-rank">{index + 1}</span>
                                        <span className="groups-widget-name">{member.username}</span>
                                        <span className="groups-widget-time">
                                            {formatGroupTime(member.focus.elapsedSeconds)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}

                    </section>

                )}

                {!groupsLoading && groups.length === 0 && (

                    <section className="groups-widget">

                        <div className="section-header">
                            <div>
                                <h2>Groups</h2>
                                <p>Study together, stay consistent.</p>
                            </div>

                            <Link to="/groups" className="view-all-groups-link">
                                Join or Create
                            </Link>
                        </div>

                    </section>

                )}



                {/* TASK HEADER */}

                <section className="tasks-section">

                    <div className="section-header">

                        <div>

                            <h2>
                                My Tasks
                            </h2>

                            <p>
                                Your current focus areas
                            </p>

                        </div>


                        <button
                            className="add-task"
                            onClick={() => setShowAddTask(true)}
                        >
                            + Add Task
                        </button>

                    </div>



                    {/* TASK GRID */}

                    <div className="task-grid">

                        {tasks.map((task) => {

                            const isRunning =
                                runningTaskId === task._id


                            return (

                                <div
                                    className="task-card"
                                    key={task._id}
                                >

                                    <div className="task-top">

                                        <span className="subject">
                                            {task.subject}
                                        </span>

                                        <span className="task-time">

                                            {Math.floor(
                                                task.totalTime / 60
                                            )}m

                                        </span>

                                    </div>


                                    <h3>
                                        {task.title}
                                    </h3>


                                    <p className="description">

                                        {task.description ||
                                            "No description"}

                                    </p>


                                    {/* TIMER */}

                                    {isRunning && (

                                        <div className="timer">

                                            {String(minutes).padStart(
                                                2,
                                                "0"
                                            )}

                                            :

                                            {String(
                                                remainingSeconds
                                            ).padStart(
                                                2,
                                                "0"
                                            )}

                                        </div>

                                    )}


                                    <div className="task-bottom">

                                        <span className="time-label">

                                            {isRunning
                                                ? (sessionStatus === "paused"
                                                    ? "Paused"
                                                    : "Currently focusing")
                                                : "Focus time"}

                                        </span>


                                        {!isRunning ? (

                                            <button
                                                className="start-button"
                                                onClick={() =>
                                                    startTimer(task._id)
                                                }
                                            >
                                                Start
                                            </button>

                                        ) : (

                                            <div className="task-actions">

                                                <button
                                                    className="pause-button"
                                                    onClick={togglePause}
                                                >
                                                    {sessionStatus === "paused" ? "Resume" : "Pause"}
                                                </button>

                                                <button
                                                    className="start-button"
                                                    onClick={stopTimer}
                                                >
                                                    Stop
                                                </button>

                                            </div>

                                        )}

                                    </div>

                                </div>

                            )

                        })}

                    </div>



                    {/* EMPTY */}

                    {tasks.length === 0 && (

                        <div className="empty-state">

                            <h3>
                                No tasks yet
                            </h3>

                            <p>
                                Create your first task and start focusing.
                            </p>

                        </div>

                    )}

                </section>

            </main>



            {/* ADD TASK MODAL */}

            {showAddTask && (

                <div className="modal-overlay">

                    <div className="modal">

                        <h2>
                            Create a task
                        </h2>

                        <p>
                            What do you want to focus on?
                        </p>


                        <form
                            onSubmit={handleCreateTask}
                        >

                            <input
                                type="text"
                                placeholder="Task title"
                                value={title}
                                onChange={(e) =>
                                    setTitle(e.target.value)
                                }
                                required
                            />


                            <input
                                type="text"
                                placeholder="Subject"
                                value={subject}
                                onChange={(e) =>
                                    setSubject(e.target.value)
                                }
                                required
                            />


                            <textarea
                                placeholder="Description (optional)"
                                value={description}
                                onChange={(e) =>
                                    setDescription(e.target.value)
                                }
                            />


                            <div className="modal-actions">

                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowAddTask(false)
                                    }
                                >
                                    Cancel
                                </button>


                                <button
                                    type="submit"
                                >
                                    Create Task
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
