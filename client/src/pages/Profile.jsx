import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import "./Placeholder.css"
import "./Profile.css"

const API_BASE = "http://localhost:3001"

const Profile = () => {

    const navigate = useNavigate()
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const loadProfile = async () => {
            const token = localStorage.getItem("token")

            const response = await fetch(`${API_BASE}/user/profile`, {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            })

            if (response.ok) {
                setUser(await response.json())
            }

            setLoading(false)
        }

        loadProfile()
    }, [])

    const handleLogout = () => {
        localStorage.removeItem("token")
        navigate("/login")
    }

    return (
        <div className="placeholder-page">
            <h1>Profile</h1>
            <p className="placeholder-subtitle">Your account details.</p>

            {!loading && user && (
                <div className="profile-card">
                    <div className="profile-avatar">
                        {user.username?.[0]?.toUpperCase() || "?"}
                    </div>

                    <div className="profile-info">
                        <div className="profile-field">
                            <span className="profile-label">Username</span>
                            <span className="profile-value">{user.username}</span>
                        </div>
                        <div className="profile-field">
                            <span className="profile-label">Email</span>
                            <span className="profile-value">{user.email}</span>
                        </div>
                    </div>

                    <button className="profile-logout" onClick={handleLogout}>
                        Log out
                    </button>
                </div>
            )}

            {!loading && !user && (
                <div className="placeholder-empty">
                    <h3>Could not load profile.</h3>
                    <p>Please try logging in again.</p>
                </div>
            )}
        </div>
    )
}

export default Profile
