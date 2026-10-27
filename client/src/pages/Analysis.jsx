import { useState, useEffect, useCallback, useMemo } from "react"
import { useSearchParams } from "react-router-dom"
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip
} from "recharts"
import Heatmap from "../components/Heatmap"
import "./Analysis.css"

const API_BASE = "http://localhost:3001"

const authHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("token")}`
})

const DAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"]
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

const formatDuration = (totalSeconds = 0) => {
    const h = Math.floor(totalSeconds / 3600)
    const m = Math.floor((totalSeconds % 3600) / 60)

    if (h === 0 && m === 0) return "0m"
    if (h === 0) return `${m}m`
    return `${h}h ${m}m`
}

const formatHour = (hour) => {
    if (hour === null || hour === undefined) return null
    const period = hour >= 12 ? "PM" : "AM"
    const displayHour = hour % 12 === 0 ? 12 : hour % 12
    return `${displayHour} ${period}`
}

const formatChartDate = (dateStr, range) => {
    const [, month, day] = dateStr.split("-")
    return range === "week"
        ? new Date(dateStr).toLocaleDateString(undefined, { weekday: "short" })
        : `${MONTH_NAMES[Number(month) - 1]} ${Number(day)}`
}

// -- Custom chart tooltip -----------------------------------------------

const ChartTooltip = ({ active, payload, range }) => {
    if (!active || !payload?.length) return null

    const point = payload[0].payload

    return (
        <div className="analysis-tooltip">
            <div className="analysis-tooltip-date">{formatChartDate(point.date, range)}</div>
            <div className="analysis-tooltip-value">{formatDuration(point.seconds)}</div>
        </div>
    )
}

// -- Component ------------------------------------------------------------

const Analysis = () => {
    const [searchParams] = useSearchParams()

    const [range, setRange] = useState("week")
    const [data, setData] = useState(null)
    const [loading, setLoading] = useState(true)
    const [loadError, setLoadError] = useState("")

    // Yearly Heatmap Activity state
    const [activityYear, setActivityYear] = useState(new Date().getFullYear())
    const [activityData, setActivityData] = useState({})
    const [availableYears, setAvailableYears] = useState([new Date().getFullYear()])
    const [selectedDay, setSelectedDay] = useState(null)

    const load = useCallback(async (selectedRange) => {
        setLoading(true)
        setLoadError("")

        try {
            const response = await fetch(`${API_BASE}/analysis/summary?range=${selectedRange}`, {
                headers: authHeaders()
            })

            if (!response.ok) {
                throw new Error("Could not load your analysis.")
            }

            const result = await response.json()
            setData(result)
        } catch (err) {
            setLoadError(err.message || "Something went wrong.")
        } finally {
            setLoading(false)
        }
    }, [])

    const fetchActivity = useCallback(async (year) => {
        try {
            const res = await fetch(`${API_BASE}/analysis/activity?year=${year}`, {
                headers: authHeaders()
            })
            const result = await res.json()
            if (result.activity) {
                setActivityData(result.activity)
                if (result.availableYears) setAvailableYears(result.availableYears)
            }
        } catch (err) {
            console.error("Error fetching activity:", err)
        }
    }, [])

    useEffect(() => {
        const run = async () => {
            await load(range)
        }
        run()
    }, [range, load])

    useEffect(() => {
        fetchActivity(activityYear)
    }, [activityYear, fetchActivity])

    useEffect(() => {
        const dateParam = searchParams.get("date")
        if (dateParam) {
            const [y] = dateParam.split("-")
            if (y) setActivityYear(Number(y))

            if (activityData[dateParam]) {
                setSelectedDay(activityData[dateParam])
            } else {
                setSelectedDay({
                    date: dateParam,
                    studyTime: 0,
                    sessionCount: 0,
                    breakTime: 0,
                    tasksCompleted: 0,
                    subjectBreakdown: []
                })
            }
        }
    }, [searchParams, activityData])

    const chartData = useMemo(() => {
        if (!data) return []
        return data.chart.map((d) => ({ ...d, minutes: Math.round(d.seconds / 60) }))
    }, [data])

    const heatmapWeeks = useMemo(() => {
        if (!data) return []

        const days = data.heatmap
        const firstDay = new Date(days[0].date).getDay()
        const padded = [...Array(firstDay).fill(null), ...days]

        const weeks = []
        for (let i = 0; i < padded.length; i += 7) {
            weeks.push(padded.slice(i, i + 7))
        }
        return weeks
    }, [data])

    const monthLabels = useMemo(() => {
        if (!heatmapWeeks.length) return []

        const labels = []
        let lastMonth = null

        heatmapWeeks.forEach((week, weekIndex) => {
            const firstRealDay = week.find((d) => d)
            if (!firstRealDay) return

            const month = new Date(firstRealDay.date).getMonth()
            if (month !== lastMonth) {
                labels.push({ weekIndex, label: MONTH_NAMES[month] })
                lastMonth = month
            }
        })

        return labels
    }, [heatmapWeeks])

    if (loading && !data) {
        return (
            <div className="analysis-page">
                <div className="analysis-header">
                    <h1>Analysis</h1>
                    <p className="analysis-subtitle">How have you been studying?</p>
                </div>
                <p className="analysis-loading">Loading your insights…</p>
            </div>
        )
    }

    if (loadError) {
        return (
            <div className="analysis-page">
                <div className="analysis-header">
                    <h1>Analysis</h1>
                    <p className="analysis-subtitle">How have you been studying?</p>
                </div>
                <div className="empty-card error-card">
                    <h3>Something went wrong</h3>
                    <p>{loadError}</p>
                    <button className="btn-secondary" onClick={() => load(range)}>
                        Try again
                    </button>
                </div>
            </div>
        )
    }

    if (data.productivity.numSessions === 0) {
        return (
            <div className="analysis-page">
                <div className="analysis-header">
                    <h1>Analysis</h1>
                    <p className="analysis-subtitle">How have you been studying?</p>
                </div>
                <div className="empty-card">
                    <h3>Your story starts here.</h3>
                    <p>Complete your first study session to unlock insights.</p>
                </div>
            </div>
        )
    }

    const { totals, dailyAverage, tasks, streak, subjectDistribution, productivity } = data
    const hasEnoughForInsights = productivity.numSessions >= 5

    return (
        <div className="analysis-page">

            <div className="analysis-header">
                <h1>Analysis</h1>
                <p className="analysis-subtitle">How have you been studying?</p>
            </div>

            {/* STAT TILES */}
            <div className="stat-grid">
                <div className="stat-tile">
                    <span className="stat-label">Today</span>
                    <strong className="stat-value">{formatDuration(totals.today)}</strong>
                </div>
                <div className="stat-tile">
                    <span className="stat-label">This Week</span>
                    <strong className="stat-value">{formatDuration(totals.week)}</strong>
                </div>
                <div className="stat-tile">
                    <span className="stat-label">This Month</span>
                    <strong className="stat-value">{formatDuration(totals.month)}</strong>
                </div>
                <div className="stat-tile">
                    <span className="stat-label">All Time</span>
                    <strong className="stat-value">{formatDuration(totals.allTime)}</strong>
                </div>
                <div className="stat-tile">
                    <span className="stat-label">Daily Average ({range === "week" ? "7d" : "30d"})</span>
                    <strong className="stat-value">{formatDuration(dailyAverage)}</strong>
                </div>
                <div className="stat-tile stat-tile-streak">
                    <span className="stat-label">Current Streak</span>
                    <strong className="stat-value">
                        {streak} <span className="stat-unit">{streak === 1 ? "day" : "days"}</span>
                    </strong>
                </div>
            </div>

            {/* STUDY TIME CHART */}
            <section className="analysis-section">
                <div className="section-label-row">
                    <h2 className="section-label">Study Time</h2>
                    <div className="range-toggle">
                        <button
                            className={range === "week" ? "range-toggle-active" : ""}
                            onClick={() => setRange("week")}
                        >
                            Week
                        </button>
                        <button
                            className={range === "month" ? "range-toggle-active" : ""}
                            onClick={() => setRange("month")}
                        >
                            Month
                        </button>
                    </div>
                </div>

                <div className="chart-card">
                    <ResponsiveContainer width="100%" height={240}>
                        <BarChart data={chartData} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                            <CartesianGrid vertical={false} stroke="var(--border)" />
                            <XAxis
                                dataKey="date"
                                tickFormatter={(d) => formatChartDate(d, range)}
                                tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                                axisLine={{ stroke: "var(--border)" }}
                                tickLine={false}
                                interval={range === "month" ? 3 : 0}
                            />
                            <YAxis
                                tickFormatter={(m) => (m === 0 ? "0" : `${m}m`)}
                                tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                                axisLine={false}
                                tickLine={false}
                                width={40}
                            />
                            <Tooltip
                                content={<ChartTooltip range={range} />}
                                cursor={{ fill: "var(--surface-muted)" }}
                            />
                            <Bar dataKey="minutes" fill="var(--primary)" radius={[4, 4, 0, 0]} maxBarSize={range === "week" ? 36 : 14} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </section>

            {/* SUBJECT DISTRIBUTION */}
            {subjectDistribution.length > 0 && (
                <section className="analysis-section">
                    <h2 className="section-label">Subject Distribution</h2>

                    <div className="chart-card subject-distribution">
                        {subjectDistribution.map((s) => (
                            <div className="subject-row" key={s.subject}>
                                <div className="subject-row-top">
                                    <span className="subject-row-name">{s.subject}</span>
                                    <span className="subject-row-value">
                                        {s.percent}% · {formatDuration(s.seconds)}
                                    </span>
                                </div>
                                <div className="subject-bar-track">
                                    <div className="subject-bar-fill" style={{ width: `${s.percent}%` }} />
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {/* TASKS */}
            <section className="analysis-section">
                <h2 className="section-label">Tasks</h2>

                <div className="chart-card tasks-summary">
                    <div className="tasks-summary-item">
                        <strong>{tasks.completed}</strong>
                        <span>Completed</span>
                    </div>
                    <div className="tasks-summary-item">
                        <strong>{tasks.created}</strong>
                        <span>Created</span>
                    </div>
                    <div className="tasks-summary-item">
                        <strong>{tasks.completionRate}%</strong>
                        <span>Completion Rate</span>
                    </div>
                </div>
            </section>

            {/* PRODUCTIVITY INSIGHTS */}
            <section className="analysis-section">
                <h2 className="section-label">Productivity Patterns</h2>

                {hasEnoughForInsights ? (
                    <div className="insight-grid">
                        {productivity.mostProductiveHour !== null && (
                            <div className="insight-card">
                                <p>
                                    Your strongest study period is consistently around{" "}
                                    <strong>{formatHour(productivity.mostProductiveHour)}</strong>.
                                </p>
                            </div>
                        )}

                        {productivity.mostProductiveDay && (
                            <div className="insight-card">
                                <p>
                                    You tend to study the most on <strong>{productivity.mostProductiveDay}s</strong>.
                                </p>
                            </div>
                        )}

                        <div className="insight-card">
                            <p>
                                Average session length is <strong>{formatDuration(productivity.avgSessionSeconds)}</strong>,
                                across <strong>{productivity.numSessions}</strong> sessions.
                            </p>
                        </div>

                        <div className="insight-card">
                            <p>
                                Longest single session so far: <strong>{formatDuration(productivity.longestSessionSeconds)}</strong>.
                            </p>
                        </div>

                        <div className="insight-card">
                            <p>
                                You studied on <strong>{productivity.consistencyPercent}%</strong> of days
                                in the last {range === "week" ? "7" : "30"} days.
                            </p>
                        </div>
                    </div>
                ) : (
                    <div className="empty-card">
                        <h3>Not enough data yet</h3>
                        <p>Complete at least 5 study sessions to unlock productivity insights.</p>
                    </div>
                )}
            </section>

            {/* ACTIVITY HEATMAP */}
            <section className="analysis-section">
                <Heatmap
                    year={activityYear}
                    availableYears={availableYears}
                    onYearChange={(y) => setActivityYear(y)}
                    activity={activityData}
                    onDateClick={(cell) => setSelectedDay(cell)}
                />
            </section>

            {/* DAY DETAILS MODAL */}
            {selectedDay && (
                <div className="modal-backdrop" onClick={() => setSelectedDay(null)}>
                    <div className="day-details-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="day-details-header">
                            <div>
                                <h2>
                                    {new Date(selectedDay.date + "T00:00:00").toLocaleDateString(undefined, {
                                        month: "long",
                                        day: "numeric",
                                        year: "numeric"
                                    })}
                                </h2>
                                <p className="day-details-subtitle">Daily Study Breakdown</p>
                            </div>
                            <button className="icon-close-btn" onClick={() => setSelectedDay(null)} aria-label="Close">
                                ✕
                            </button>
                        </div>

                        <div className="day-details-metrics-grid">
                            <div className="day-metric-card">
                                <span className="day-metric-label">Total focus</span>
                                <strong className="day-metric-val">{formatDuration(selectedDay.studyTime)}</strong>
                            </div>
                            <div className="day-metric-card">
                                <span className="day-metric-label">Sessions</span>
                                <strong className="day-metric-val">{selectedDay.sessionCount || 0}</strong>
                            </div>
                            <div className="day-metric-card">
                                <span className="day-metric-label">Break time</span>
                                <strong className="day-metric-val">{formatDuration(selectedDay.breakTime)}</strong>
                            </div>
                            <div className="day-metric-card">
                                <span className="day-metric-label">Tasks completed</span>
                                <strong className="day-metric-val">{selectedDay.tasksCompleted || 0}</strong>
                            </div>
                        </div>

                        <div className="day-subject-breakdown-section">
                            <h4>Subject breakdown</h4>
                            {selectedDay.subjectBreakdown && selectedDay.subjectBreakdown.length > 0 ? (
                                <div className="day-subject-list">
                                    {selectedDay.subjectBreakdown.map((sb) => (
                                        <div key={sb.subject} className="day-subject-item">
                                            <div className="day-subject-name">
                                                <span className="subject-dot" />
                                                {sb.subject}
                                            </div>
                                            <div className="day-subject-time">{formatDuration(sb.seconds)}</div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="no-subject-text">No subject sessions recorded for this day.</p>
                            )}
                        </div>

                        <div className="modal-footer">
                            <button className="btn-secondary full-width" onClick={() => setSelectedDay(null)}>
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    )
}

export default Analysis
