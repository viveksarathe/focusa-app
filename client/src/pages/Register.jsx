import { useState } from "react"




const Register = () => {
    const [username, setUsername] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')


    const handleRegister = async (e) => {
        e.preventDefault()

        const response = await fetch('http://localhost:3001/user/register',{
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                username,
                email,
                password
            })
        })

        const data = await response.json()

        console.log(data)



    }


    return (
        <div>
            <h1>Focusa Register</h1>

            <form onSubmit={handleRegister}>

                <input
                type="text"
                value={username}
                onChange={(e)=> setUsername(e.target.value)}
                />

                <input 
                type="email"
                value={email}
                onChange={(e)=>setEmail(e.target.value)}
                />

                <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                />

                <button type="submit">
                    Register
                </button>


            </form>
        </div>
    )
}

export default Register