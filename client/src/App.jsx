import { Routes, Route } from "react-router-dom"

import Login from "./pages/Login"
import Register from "./pages/Register"
import Today from "./pages/Today"
import Tasks from "./pages/Tasks"
import Groups from "./pages/Groups"
import GroupDetails from "./pages/GroupDetails"
import Analysis from "./pages/Analysis"
import Settings from "./pages/Settings"
import Profile from "./pages/Profile"
import ProtectedRoute from "./components/ProtectedRoute"
import AppLayout from "./components/AppLayout"

const App = () => {
    return (
        <Routes>

            <Route path="/" element={<Login />} />

            <Route path="/login" element={<Login />} />

            <Route path="/register" element={<Register />} />

            <Route
                element={
                    <ProtectedRoute>
                        <AppLayout />
                    </ProtectedRoute>
                }
            >
                <Route path="/today" element={<Today />} />
                <Route path="/tasks" element={<Tasks />} />
                <Route path="/groups" element={<Groups />} />
                <Route path="/groups/:id" element={<GroupDetails />} />
                <Route path="/analysis" element={<Analysis />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/profile" element={<Profile />} />
            </Route>

        </Routes>
    )
}

export default App
