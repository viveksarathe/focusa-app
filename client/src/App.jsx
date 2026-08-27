import React from 'react'
import { useState } from 'react'



const App = () => {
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
            
            //-------------------------------------------------------------------------------//
            
            const handleLogin = async (e) => {
                e.preventDefault()
                console.log("Login clicked")
                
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
                localStorage.setItem('token', data.token)
                await getProfile()
            }
                
                // ----------------------------------------------------------------------//



  return (
    <div>
        <h1>focusa</h1>
      <form onSubmit={handleLogin}>

        <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
        />

        <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
        />

        <button type="submit" >
            Login
        </button>

      </form >

    </div>
  )
}

export default App
