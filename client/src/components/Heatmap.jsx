import { useState, useMemo } from "react"
import "./Heatmap.css"

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

const formatSeconds = (totalSeconds = 0) => {
    if (totalSeconds <= 0) return "0m"
    const h = Math.floor(totalSeconds / 3600)
    const m = Math.floor((totalSeconds % 3600) / 60)
    if (h === 0) return `${m}m`
    if (m === 0) return `${h}h`
    return `${h}h ${m}m`
}

const getIntensityLevel = (seconds = 0) => {
    if (!seconds || seconds <= 0) return 0
    const mins = seconds / 60
    if (mins < 30) return 1
    if (mins < 60) return 2
    if (mins < 180) return 3
    return 4
}

const formatDateString = (dateObj) => {
    const y = dateObj.getFullYear()
    const m = String(dateObj.getMonth() + 1).padStart(2, "0")
    const d = String(dateObj.getDate()).padStart(2, "0")
    return `${y}-${m}-${d}`
}

const formatDisplayDate = (dateStr) => {
    if (!dateStr) return ""
    const [y, m, d] = dateStr.split("-")
    const dateObj = new Date(Number(y), Number(m) - 1, Number(d))
    return dateObj.toLocaleDateString(undefined, {
        month: "long",
        day: "numeric",
        year: "numeric"
    })
}

const Heatmap = ({
    year = new Date().getFullYear(),
    availableYears = [new Date().getFullYear()],
    onYearChange,
    activity = {},
    onDateClick,
    isCompact = false
}) => {
    const [hoveredCell, setHoveredCell] = useState(null)
    const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 })

    const todayStr = useMemo(() => formatDateString(new Date()), [])
    const todayObj = useMemo(() => {
        const now = new Date()
        now.setHours(0, 0, 0, 0)
        return now
    }, [])

    const { weeks, monthLabels } = useMemo(() => {
        const start = new Date(year, 0, 1)
        const end = new Date(year, 11, 31)

        let dayOfWeek = start.getDay()
        let offset = dayOfWeek === 0 ? 6 : dayOfWeek - 1
        const gridStart = new Date(start)
        gridStart.setDate(gridStart.getDate() - offset)

        const generatedWeeks = []
        let currentWeek = []
        let cursor = new Date(gridStart)

        const monthMap = []
        let lastMonth = -1
        let weekIndex = 0

        while (cursor <= end || currentWeek.length > 0) {
            const dateStr = formatDateString(cursor)
            const isCurrentYear = cursor.getFullYear() === year
            const isFuture = cursor > todayObj

            const cellData = isCurrentYear && activity[dateStr] ? activity[dateStr] : null
            const studyTime = cellData ? cellData.studyTime || 0 : 0

            const cellObj = {
                date: dateStr,
                dateObj: new Date(cursor),
                isCurrentYear,
                isToday: dateStr === todayStr,
                isFuture,
                studyTime,
                sessionCount: cellData ? cellData.sessionCount || 0 : 0,
                breakTime: cellData ? cellData.breakTime || 0 : 0,
                tasksCompleted: cellData ? cellData.tasksCompleted || 0 : 0,
                subjectBreakdown: cellData ? cellData.subjectBreakdown || [] : [],
                topSubject: cellData ? cellData.topSubject || null : null,
                level: isCurrentYear && !isFuture ? getIntensityLevel(studyTime) : 0
            }

            currentWeek.push(cellObj)

            if (isCurrentYear && cursor.getMonth() !== lastMonth && cursor.getDate() <= 7) {
                monthMap.push({ weekIndex, month: cursor.getMonth() })
                lastMonth = cursor.getMonth()
            }

            if (currentWeek.length === 7) {
                generatedWeeks.push(currentWeek)
                currentWeek = []
                weekIndex++
            }

            cursor.setDate(cursor.getDate() + 1)
            if (cursor > end && currentWeek.length === 0) break
        }

        return { weeks: generatedWeeks, monthLabels: monthMap }
    }, [year, activity, todayStr, todayObj])

    const handleMouseEnter = (e, cell) => {
        if (!cell.isCurrentYear || cell.isFuture) {
            setHoveredCell(null)
            return
        }
        const rect = e.target.getBoundingClientRect()
        setTooltipPos({
            x: rect.left + rect.width / 2,
            y: rect.top - 8
        })
        setHoveredCell(cell)
    }

    const handleMouseLeave = () => {
        setHoveredCell(null)
    }

    return (
        <div className={`heatmap-container ${isCompact ? "compact-heatmap" : ""}`}>
            <div className="heatmap-header">
                <div className="heatmap-title-group">
                    <h3 className="heatmap-title">Study Activity</h3>
                </div>

                {availableYears && availableYears.length > 0 && (
                    <div className="heatmap-year-selector">
                        <select
                            value={year}
                            onChange={(e) => onYearChange && onYearChange(Number(e.target.value))}
                            className="heatmap-select"
                        >
                            {availableYears.map((y) => (
                                <option key={y} value={y}>
                                    {y}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
            </div>

            <div className="heatmap-grid-scroll">
                <div className="heatmap-month-row">
                    <div className="heatmap-day-spacer" />
                    <div className="heatmap-month-labels">
                        {monthLabels.map(({ weekIndex, month }) => (
                            <span
                                key={`${weekIndex}-${month}`}
                                className="heatmap-month-name"
                                style={{ gridColumnStart: weekIndex + 1 }}
                            >
                                {MONTH_NAMES[month]}
                            </span>
                        ))}
                    </div>
                </div>

                <div className="heatmap-body">
                    <div className="heatmap-weekday-labels">
                        {DAY_LABELS.map((day, idx) => (
                            <span key={day} className="heatmap-weekday-name">
                                {idx % 2 === 0 ? day : ""}
                            </span>
                        ))}
                    </div>

                    <div className="heatmap-columns">
                        {weeks.map((week, wIdx) => (
                            <div className="heatmap-week-column" key={wIdx}>
                                {week.map((cell, dIdx) => {
                                    if (!cell.isCurrentYear) {
                                        return <div key={dIdx} className="heatmap-cell cell-empty" />
                                    }

                                    return (
                                        <div
                                            key={cell.date}
                                            className={`heatmap-cell level-${cell.level} ${cell.isToday ? "cell-today" : ""} ${cell.isFuture ? "cell-future" : ""}`}
                                            onMouseEnter={(e) => handleMouseEnter(e, cell)}
                                            onMouseLeave={handleMouseLeave}
                                            onClick={() => onDateClick && !cell.isFuture && onDateClick(cell)}
                                            role="button"
                                            tabIndex={0}
                                        />
                                    )
                                })}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="heatmap-footer">
                <span className="heatmap-hint">
                    {isCompact ? "Click any day to investigate patterns" : "Click a day cell for details"}
                </span>

                <div className="heatmap-legend">
                    <span className="legend-text">Less</span>
                    <span className="heatmap-cell level-0 legend-cell" />
                    <span className="heatmap-cell level-1 legend-cell" />
                    <span className="heatmap-cell level-2 legend-cell" />
                    <span className="heatmap-cell level-3 legend-cell" />
                    <span className="heatmap-cell level-4 legend-cell" />
                    <span className="legend-text">More</span>
                </div>
            </div>

            {hoveredCell && (
                <div
                    className="heatmap-tooltip"
                    style={{
                        left: `${tooltipPos.x}px`,
                        top: `${tooltipPos.y}px`
                    }}
                >
                    <div className="tooltip-date">{formatDisplayDate(hoveredCell.date)}</div>
                    <div className="tooltip-main-metric">
                        <span className="tooltip-label">Study time</span>
                        <span className="tooltip-val">{formatSeconds(hoveredCell.studyTime)}</span>
                    </div>

                    {hoveredCell.sessionCount > 0 && (
                        <div className="tooltip-sub-metric">
                            {hoveredCell.sessionCount} {hoveredCell.sessionCount === 1 ? "session" : "sessions"}
                        </div>
                    )}

                    {!isCompact && hoveredCell.breakTime > 0 && (
                        <div className="tooltip-sub-metric">
                            Break time: {formatSeconds(hoveredCell.breakTime)}
                        </div>
                    )}

                    {!isCompact && hoveredCell.topSubject && (
                        <div className="tooltip-sub-metric top-sub">
                            Top: {hoveredCell.topSubject}
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}

export default Heatmap
