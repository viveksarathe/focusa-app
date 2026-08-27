import { useState } from 'react'

const Login = () => {

    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')

    const getProfile = async () => {

        const token = localStorage.getItem('token')

        const response = await fetch('http://localhost:3001/user/profile', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        })

        const data = await response.json()

        console.log(data)
    }

    const handleLogin = async (e) => {

        e.preventDefault()

        const response = await fetch('http://localhost:3001/user/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email,
                password
            })
        })

        const data = await response.json()

        console.log(data)

        if (data.token) {
            localStorage.setItem('token', data.token)
            await getProfile()
        }
    }

    return (
        <div>
            <h1>Focusa Login</h1>

            <form onSubmit={handleLogin}>

                <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email"
                />

                <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                />

                <button type="submit">
                    Login
                </button>

            </form>
        </div>
    )
}

export default Login