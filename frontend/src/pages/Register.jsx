import React, { useState } from 'react'
import { api } from '../lib/api'
import { setToken } from '../lib/auth'
import { useNavigate, Link } from 'react-router-dom'

export default function Register(){
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const nav = useNavigate()

  async function submit(e){
    e.preventDefault()
    setError('')
    try{
      const res = await api('/api/auth/register', {
        method: 'POST',
        body: { name, email, password }
      })
      setToken(res.token)
      nav('/notes')
    }catch(err){
      setError(err.message)
    }
  }

  return (
    <div className="max-w-md mx-auto mt-12 bg-white rounded-2xl shadow-soft p-6">
      <h1 className="text-2xl font-semibold mb-4">Create your account</h1>
      <form onSubmit={submit} className="grid gap-3">
        <input className="border rounded-lg px-3 py-2" placeholder="Name" value={name} onChange={e=>setName(e.target.value)} />
        <input className="border rounded-lg px-3 py-2" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} />
        <input type="password" className="border rounded-lg px-3 py-2" placeholder="Password" value={password} onChange={e=>setPassword(e.target.value)} />
        {error && <div className="text-red-600 text-sm">{error}</div>}
        <button className="mt-2 bg-indigo-600 text-white rounded-lg px-4 py-2">Register</button>
      </form>
      <p className="text-sm mt-4">Already have an account? <Link className="text-indigo-600 hover:underline" to="/login">Login</Link></p>
    </div>
  )
}
