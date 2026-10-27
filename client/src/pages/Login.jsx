import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { API_BASE } from '../lib/config'
import './auth.css'

const Login = () => {

    const navigate = useNavigate()
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)

    const handleLogin = async (e) => {

        e.preventDefault()
        setError('')

        const trimmedEmail = email.trim()

        // --- frontend validation (UX only — backend is authoritative) ---
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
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
        // ----------------------------------------------------------------

        setIsSubmitting(true)

        try {
            const response = await fetch(`${API_BASE}/user/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    email: trimmedEmail,
                    password
                })
            })

            const data = await response.json()

            if (response.ok && data.token) {
                localStorage.setItem('token', data.token)
                navigate('/today')
                return
            }

            setError(data.message || 'Login failed. Please try again.')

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

                    <h1 className="nudge-login-welcome">Welcome back to</h1>

                    <div className="nudge-login-brand">
                        <span className="nudge-login-brand-name">Focusa</span>
                        <svg className="nudge-login-sparkle" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 2L13.09 9.26L20 10.35L13.09 11.44L12 18.7L10.91 11.44L4 10.35L10.91 9.26L12 2Z" />
                            <path d="M19.5 3.5L20 6L22.5 6.5L20 7L19.5 9.5L19 7L16.5 6.5L19 6L19.5 3.5Z" />
                        </svg>
                    </div>

                    <p className="nudge-login-tagline">
                        Stay consistent. Track your progress.<br />
                        Achieve your goals.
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

            {/* RIGHT — Login Form */}
            <section className="nudge-login-right">
                <div className="nudge-login-card">

                    <div className="nudge-login-card-header">
                        <h2>Login to your account</h2>
                        <p>Continue your learning journey</p>
                    </div>

                    <form className="nudge-login-form" onSubmit={handleLogin}>

                        {error && (
                            <div className="auth-error">{error}</div>
                        )}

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
                                    placeholder="Enter your password"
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

                            <div className="nudge-forgot">
                                <a href="#">Forgot password?</a>
                            </div>
                        </div>

                        <button type="submit" className="nudge-submit" disabled={isSubmitting}>
                            {isSubmitting ? 'Logging in…' : 'Login'}
                        </button>

                    </form>

                    <div className="nudge-divider">
                        <span>or continue with</span>
                    </div>

                    <button type="button" className="nudge-google-btn">
                        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                        </svg>
                        Continue with Google
                    </button>

                    <p className="nudge-signup-text">
                        Don't have an account? <Link to="/register">Sign up</Link>
                    </p>

                </div>
            </section>

            {/* FOOTER */}
            <footer className="nudge-login-footer">
                <div className="nudge-login-footer-item">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" xmlns="http://www.w3.org/2000/svg">
                        <path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                    </svg>
                    <span>Your data is secure and encrypted</span>
                </div>
                <span className="nudge-login-footer-dot" />
                <div>
                    By continuing, you agree to our <a href="#">Terms of Service</a> and <a href="#">Privacy Policy</a>
                </div>
            </footer>

        </main>
    )
}

export default Login
