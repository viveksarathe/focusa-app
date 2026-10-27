import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { API_BASE } from '../lib/config'
import './auth.css'

const Register = () => {

    const navigate = useNavigate()

    const [username, setUsername] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [error, setError] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)

    const handleRegister = async (e) => {

        e.preventDefault()
        setError('')

        const trimmedUsername = username.trim()
        const trimmedEmail = email.trim()

        // --- frontend validation (UX only — backend is authoritative) ---
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

        if (!trimmedUsername) {
            setError('Username is required.')
            return
        }
        if (!trimmedEmail) {
            setError('Email is required.')
            return
        }
        if (!emailRegex.test(trimmedEmail)) {
            setError('Please enter a valid email address.')
            return
        }
        if (!password) {
            setError('Password is required.')
            return
        }
        if (password.length < 6) {
            setError('Password must be at least 6 characters.')
            return
        }
        if (password !== confirmPassword) {
            setError('Passwords do not match.')
            return
        }
        // ----------------------------------------------------------------

        setIsSubmitting(true)

        try {
            const response = await fetch(`${API_BASE}/user/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    username: trimmedUsername,
                    email: trimmedEmail,
                    password
                })
            })

            const data = await response.json()

            if (!response.ok) {
                setError(data.message || 'Registration failed. Please try again.')
                setIsSubmitting(false)
                return
            }

            // Auto-login right after registering so the user lands signed in.
            const loginResponse = await fetch(`${API_BASE}/user/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    email: trimmedEmail,
                    password
                })
            })

            const loginData = await loginResponse.json()

            if (loginResponse.ok && loginData.token) {
                localStorage.setItem('token', loginData.token)
                navigate('/today')
                return
            }

            // Registration worked but auto-login didn't — send them to log in manually.
            navigate('/login')

        } catch {
            setError('Could not reach the server. Please try again.')
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <main className="nudge-login-page">

            {/* LEFT — Branding & Illustration */}
            <section className="nudge-login-left">
                <div className="nudge-login-left-inner">

                    <h1 className="nudge-login-welcome">Start your journey with</h1>

                    <div className="nudge-login-brand">
                        <span className="nudge-login-brand-name">Focusa</span>
                        <svg className="nudge-login-sparkle" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 2L13.09 9.26L20 10.35L13.09 11.44L12 18.7L10.91 11.44L4 10.35L10.91 9.26L12 2Z" />
                            <path d="M19.5 3.5L20 6L22.5 6.5L20 7L19.5 9.5L19 7L16.5 6.5L19 6L19.5 3.5Z" />
                        </svg>
                    </div>

                    <p className="nudge-login-tagline">
                        Track real focus time.<br />
                        Build consistency. See progress.
                    </p>

                    <div
                        className="nudge-login-illustration"
                        style={{
                            backgroundImage:
                                'url("https://lh3.googleusercontent.com/aida-public/AB6AXuCeltuqzPd7x8q4Znc3446ofwhWhVZd82is2lLN0TLhoSUAP1NNsCGhaZxNzzMI1ovIIK4L4ZnOxdMjNceWN3b331Ig-05I6BwPthGCkoAVsuz4Vkp1CHHRQFjxjkZS8NmSKgQcSzX_bWObr6Bqt6u3ndlvJCHblqaTsiAj3JkHfW23lwWnvUKd2NDe1tPT0_97V9g8odjb2JqzQkC5fC4a9PaFXpPeh3x2MChXhnoDFNLsT4AtKLuoKlzLuk31llpRJcwPOR8fr1ncrQ")'
                        }}
                    />

                </div>
            </section>

            {/* RIGHT — Register Form */}
            <section className="nudge-login-right">
                <div className="nudge-login-card">

                    <div className="nudge-login-card-header">
                        <h2>Create your account</h2>
                        <p>Start tracking your focus today</p>
                    </div>

                    <form className="nudge-login-form" onSubmit={handleRegister}>

                        {error && (
                            <div className="auth-error">{error}</div>
                        )}

                        {/* Username */}
                        <div className="nudge-field">
                            <label className="nudge-field-label" htmlFor="username">Username</label>
                            <div className="nudge-input-wrap">
                                <svg className="nudge-input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                    <path d="M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 1116 0" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                                </svg>
                                <input
                                    id="username"
                                    className="nudge-input"
                                    type="text"
                                    placeholder="Choose a username"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    disabled={isSubmitting}
                                />
                            </div>
                        </div>

                        {/* Email */}
                        <div className="nudge-field">
                            <label className="nudge-field-label" htmlFor="email">Email</label>
                            <div className="nudge-input-wrap">
                                <svg className="nudge-input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                    <path d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                                </svg>
                                <input
                                    id="email"
                                    className="nudge-input"
                                    type="email"
                                    placeholder="Enter your email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    disabled={isSubmitting}
                                />
                            </div>
                        </div>

                        {/* Password */}
                        <div className="nudge-field">
                            <label className="nudge-field-label" htmlFor="password">Password</label>
                            <div className="nudge-input-wrap">
                                <svg className="nudge-input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                    <path d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                                </svg>
                                <input
                                    id="password"
                                    className="nudge-input"
                                    type={showPassword ? 'text' : 'password'}
                                    placeholder="Create a password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    disabled={isSubmitting}
                                />
                                <button
                                    type="button"
                                    className="nudge-input-eye"
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                >
                                    {showPassword ? (
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                            <path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                                            <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                                        </svg>
                                    ) : (
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                            <path d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                                        </svg>
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* Confirm Password */}
                        <div className="nudge-field">
                            <label className="nudge-field-label" htmlFor="confirmPassword">Confirm password</label>
                            <div className="nudge-input-wrap">
                                <svg className="nudge-input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                    <path d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                                </svg>
                                <input
                                    id="confirmPassword"
                                    className="nudge-input"
                                    type={showPassword ? 'text' : 'password'}
                                    placeholder="Re-enter your password"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    disabled={isSubmitting}
                                />
                            </div>
                        </div>

                        <button type="submit" className="nudge-submit" disabled={isSubmitting}>
                            {isSubmitting ? 'Creating account…' : 'Create account'}
                        </button>

                    </form>

                    <p className="nudge-signup-text">
                        Already have an account? <Link to="/login">Log in</Link>
                    </p>

                </div>
            </section>

        </main>
    )
}

export default Register
