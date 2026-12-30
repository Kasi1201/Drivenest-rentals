'use client'

import { FormEvent, useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Navbar from '@/components/Navbar'
import PageTransition from '@/components/PageTransition'
import { supabase } from '@/lib/supabase'

interface Msg {
  id: string
  conversation_id: string
  sender_id: string
  body: string
  created_at: string
}

export default function ChatPage() {
  const { bookingId } = useParams<{ bookingId: string }>()
  const router = useRouter()
  const [role, setRole] = useState<'customer' | 'owner'>('customer')
  const [userId, setUserId] = useState('')
  const [conversationId, setConversationId] = useState('')
  const [messages, setMessages] = useState<Msg[]>([])
  const [text, setText] = useState('')
  const [bookingTitle, setBookingTitle] = useState('Booking Chat')
  const [status, setStatus] = useState('')
  const bottom = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    let channel: any
    ;(async () => {
      if (!supabase) return
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return router.push('/login')
      setUserId(user.id)
      const { data: p } = await supabase.from('profiles').select('role').eq('id', user.id).single()
      setRole(p?.role === 'owner' ? 'owner' : 'customer')

      const { data: b, error: be } = await supabase
        .from('bookings')
        .select('booking_status, vehicle:vehicles(brand,model)')
        .eq('id', bookingId)
        .single()
      if (be) return setStatus(be.message)
      setBookingTitle(`${(b as any).vehicle?.brand || ''} ${(b as any).vehicle?.model || ''} · ${b.booking_status.replace('_', ' ')}`)

      let { data: c } = await supabase.from('conversations').select('id').eq('booking_id', bookingId).maybeSingle()
      if (!c) {
        const { data: newC, error } = await supabase.from('conversations').insert({ booking_id: bookingId }).select('id').single()
        if (error) return setStatus(error.message)
        c = newC
      }
      setConversationId(c.id)

      const { data: m } = await supabase.from('messages').select('*').eq('conversation_id', c.id).order('created_at', { ascending: true })
      setMessages((m || []) as Msg[])

      channel = supabase
        .channel(`chat-${c.id}`)
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${c.id}` },
          (payload) =>
            setMessages((prev) => (prev.some((x) => x.id === (payload.new as Msg).id) ? prev : [...prev, payload.new as Msg]))
        )
        .subscribe()
    })()

    return () => {
      if (channel && supabase) supabase.removeChannel(channel)
    }
  }, [bookingId])

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function send(e: FormEvent) {
    e.preventDefault()
    if (!supabase || !text.trim() || !conversationId) return
    const body = text.trim()
    setText('')
    const { error } = await supabase.from('messages').insert({ conversation_id: conversationId, sender_id: userId, body })
    if (error) setStatus(error.message)
  }

  return (
    <PageTransition>
      <main className="page-transition">
        <Navbar role={role} />

        <section className="chat-shell">
          <div className="chat-head">
            <div>
              <p className="eyebrow">REALTIME DIRECT CHAT</p>
              <h2>{bookingTitle}</h2>
            </div>
            <span className="online-dot">● Realtime Sync</span>
          </div>

          {status && <div className="notice warn">{status}</div>}

          <div className="messages">
            {messages.length === 0 && (
              <div className="empty-chat">
                No messages yet. Start the conversation to discuss delivery location, pickup timing, or vehicle condition.
              </div>
            )}
            {messages.map((m) => {
              const isMine = m.sender_id === userId
              return (
                <div key={m.id} className={`message ${isMine ? 'mine' : 'theirs'}`}>
                  <p style={{ margin: 0 }}>{m.body}</p>
                  <span>{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              )
            })}
            <div ref={bottom} />
          </div>

          <form onSubmit={send} className="chat-compose">
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type your message here…" />
            <button className="primary-button">Send</button>
          </form>
        </section>
      </main>
    </PageTransition>
  )
}
