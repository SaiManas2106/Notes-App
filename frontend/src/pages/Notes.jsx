import React, { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { getToken, clearToken } from '../lib/auth'
import { useNavigate } from 'react-router-dom'

export default function Notes(){
  const [notes, setNotes] = useState([])
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState('')
  const nav = useNavigate()
  const token = getToken()

  useEffect(() => {
    if(!token) return nav('/login')
    load()
    // eslint-disable-next-line
  }, [])

  async function load(){
    try {
      const data = await api('/api/notes', { token })
      setNotes(data)
    } catch (err) {
      if (String(err.message || '').includes('401')) {
        clearToken()
        nav('/login')
      } else {
        setError(err.message)
      }
    }
  }

  async function createNote(e){
    e.preventDefault()
    setError('')
    try{
      await api('/api/notes', { method: 'POST', body: { title, content }, token })
      setTitle(''); setContent('')
      await load()
    }catch(err){
      setError(err.message)
    }
  }

  async function updateNote(e){
    e.preventDefault()
    setError('')
    try{
      await api(`/api/notes/${selected.id}`, { method: 'PUT', body: { title, content }, token })
      setSelected(null); setTitle(''); setContent('')
      await load()
    }catch(err){
      setError(err.message)
    }
  }

  async function editNote(n){
    setSelected(n); setTitle(n.title); setContent(n.content)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function deleteNote(n){
    if(!confirm('Delete this note?')) return
    try{
      await api(`/api/notes/${n.id}`, { method: 'DELETE', token })
      await load()
    }catch(err){
      setError(err.message)
    }
  }

  return (
    <div>
      <div className="bg-white rounded-2xl shadow-soft p-6 mb-6">
        <h2 className="text-xl font-semibold mb-3">{selected ? 'Edit note' : 'Create a new note'}</h2>
        <form onSubmit={selected ? updateNote : createNote} className="grid gap-3">
          <input className="border rounded-lg px-3 py-2" placeholder="Title" value={title} onChange={e=>setTitle(e.target.value)} />
          <textarea rows={5} className="border rounded-lg px-3 py-2" placeholder="Write your note..." value={content} onChange={e=>setContent(e.target.value)} />
          {error && <div className="text-red-600 text-sm">{error}</div>}
          <div className="flex items-center gap-3">
            <button className="bg-indigo-600 text-white rounded-lg px-4 py-2">{selected ? 'Update' : 'Create'}</button>
            {selected && <button type="button" onClick={()=>{setSelected(null); setTitle(''); setContent('')}} className="px-3 py-2 rounded-lg border">Cancel</button>}
          </div>
        </form>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {notes.map(n => (
          <article key={n.id} className="bg-white rounded-2xl shadow-soft p-5">
            <h3 className="font-semibold text-lg">{n.title}</h3>
            <p className="text-sm text-gray-600 mt-1">{new Date(n.updated_at || n.created_at).toLocaleString()}</p>
            <p className="mt-3 whitespace-pre-wrap">{n.content}</p>
            <div className="mt-4 flex gap-3">
              <button onClick={()=>editNote(n)} className="px-3 py-1 rounded-lg border">Edit</button>
              <button onClick={()=>deleteNote(n)} className="px-3 py-1 rounded-lg border text-red-600">Delete</button>
            </div>
          </article>
        ))}
        {notes.length === 0 && (
          <div className="text-gray-600">No notes yet. Create your first one above.</div>
        )}
      </div>
    </div>
  )
}
