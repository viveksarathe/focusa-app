import { useState, useEffect } from "react"
import "./Dashboard.css"

const Dashboard = () => {

    const [tasks, setTasks] = useState([])

    const [runningTaskId, setRunningTaskId] = useState(null)

    const [seconds, setSeconds] = useState(0)

    const [startedAt, setStartedAt] = useState(null)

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
    // LOAD TASKS
    // --------------------------------------------------

    useEffect(() => {

        const fetchTasks = async () => {

            const data = await getTasks()

            setTasks(data.tasks)

        }

        fetchTasks()

    }, [])


    // --------------------------------------------------
    // TIMER
    // --------------------------------------------------

    useEffect(() => {

        if (!runningTaskId) {
            return
        }

        const id = setInterval(() => {

            setSeconds(prev => prev + 1)

        }, 1000)

        return () => {
            clearInterval(id)
        }

    }, [runningTaskId])


    // --------------------------------------------------
    // START TIMER
    // --------------------------------------------------

    const startTimer = (taskId) => {

        setRunningTaskId(taskId)

        setSeconds(0)

        setStartedAt(new Date())

    }


    // --------------------------------------------------
    // STOP TIMER
    // --------------------------------------------------

    const stopTimer = async () => {

        const endedAt = new Date()

        const duration = seconds

        const token = localStorage.getItem("token")

        const response = await fetch(
            "http://localhost:3001/session/create",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },

                body: JSON.stringify({
                    taskId: runningTaskId,
                    startedAt,
                    endedAt,
                    duration
                })
            }
        )

        const data = await response.json()

        console.log(data)

        // Reset timer

        setRunningTaskId(null)

        setSeconds(0)

        setStartedAt(null)

        // Refresh tasks so updated totalTime appears

        const updatedTasks = await getTasks()

        setTasks(updatedTasks.tasks)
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
                    subject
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


    // --------------------------------------------------
    // UI
    // --------------------------------------------------

    return (

        <div className="dashboard">

            <header className="navbar">

                <div className="logo">
                    Focusa
                </div>

                <div className="profile">

                    <div className="avatar">
                        V
                    </div>

                </div>

            </header>


            <main className="dashboard-content">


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
                            0h 00m
                        </strong>

                    </div>

                </section>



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
                                                ? "Currently focusing"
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

                                            <button
                                                className="start-button"
                                                onClick={stopTimer}
                                            >
                                                Stop
                                            </button>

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

export default Dashboard