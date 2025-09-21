import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getToken, clearToken } from '../lib/auth'

export default function Navbar(){
  const nav = useNavigate()
  const token = getToken()

  function logout(){
    clearToken()
    nav('/login')
  }

  return (
    <header className="bg-white shadow-soft">
      <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link to="/" className="text-xl font-semibold tracking-tight">
          <span className="bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">Notes</span> Micro
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          {token ? (
            <>
              <Link to="/notes" className="hover:underline">My Notes</Link>
              <button onClick={logout} className="px-3 py-1 rounded-lg border hover:bg-gray-50">Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" className="px-3 py-1 rounded-lg border hover:bg-gray-50">Login</Link>
              <Link to="/register" className="px-3 py-1 rounded-lg bg-indigo-600 text-white">Register</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}
