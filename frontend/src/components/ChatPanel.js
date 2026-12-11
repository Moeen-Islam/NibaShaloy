'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { MessageSquare, Send, Building2, User as UserIcon } from 'lucide-react';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

export default function ChatPanel({ initialPropertyId = null, initialOtherUserId = null }) {
  const { user } = useAuth();
  const [threads, setThreads] = useState([]);
  const [activeThread, setActiveThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const messagesEndRef = useRef(null);

  const fetchThreads = useCallback(async () => {
    try {
      const { data } = await api.get('/messages/threads');
      setThreads(data);

      // If coming directly from "Chat with Owner" link, match or bootstrap the thread
      if (initialPropertyId && initialOtherUserId) {
        const matched = data.find(
          (t) =>
            t.property?._id === initialPropertyId &&
            t.otherUser?._id === initialOtherUserId
        );
        if (matched) {
          setActiveThread(matched);
        } else {
          // Fetch property info to display a fresh thread header before first message
          try {
            const propRes = await api.get(`/properties/${initialPropertyId}`);
            const prop = propRes.data;
            const owner = prop.landlordId;
            if (owner && owner._id === initialOtherUserId) {
              setActiveThread({
                threadKey: `${prop._id}_${owner._id}`,
                property: prop,
                otherUser: owner,
                lastMessage: null,
              });
            }
          } catch {
            // ignore
          }
        }
      } else if (data.length > 0) {
        setActiveThread((prev) => prev || data[0]);
      }
    } catch {
      setError('Could not load conversations.');
    } finally {
      setLoadingThreads(false);
    }
  }, [initialPropertyId, initialOtherUserId]);

  const fetchMessages = useCallback(async () => {
    if (!activeThread?.property?._id || !activeThread?.otherUser?._id) return;
    try {
      const { data } = await api.get(
        `/messages/${activeThread.property._id}/${activeThread.otherUser._id}`
      );
      setMessages(data);
    } catch {
      // ignore transient polling error
    }
  }, [activeThread]);

  useEffect(() => {
    fetchThreads();
  }, [fetchThreads]);

  // Poll active conversation every 4 seconds for near-real-time chat
  useEffect(() => {
    if (!activeThread) return;
    fetchMessages();
    const interval = setInterval(() => {
      fetchMessages();
    }, 4000);
    return () => clearInterval(interval);
  }, [activeThread, fetchMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || !activeThread) return;

    setSending(true);
    setError('');
    try {
      const { data } = await api.post('/messages', {
        propertyId: activeThread.property._id,
        receiverId: activeThread.otherUser._id,
        text: text.trim(),
      });
      setMessages((prev) => [...prev, data]);
      setText('');
      fetchThreads();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  if (loadingThreads) {
    return (
      <div className="flex h-96 items-center justify-center rounded-2xl border border-slate-200 bg-white">
        <p className="text-sm text-slate-500">Loading messages...</p>
      </div>
    );
  }

  return (
    <div className="grid h-[560px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:grid-cols-3">
      {/* Left Sidebar: Threads */}
      <div className="flex flex-col border-b border-slate-200 md:border-b-0 md:border-r">
        <div className="border-b border-slate-200 px-4 py-3.5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <MessageSquare className="h-4 w-4 text-emerald-600" />
            Conversations ({threads.length})
          </h3>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {threads.length === 0 && !activeThread ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No messages yet. Browse a property and click &ldquo;Chat with Owner&rdquo; to start a conversation.
            </div>
          ) : (
            <>
              {activeThread &&
                !threads.some((t) => t.threadKey === activeThread.threadKey) && (
                  <button
                    onClick={() => setActiveThread(activeThread)}
                    className="w-full bg-emerald-50/70 p-4 text-left transition"
                  >
                    <p className="text-sm font-semibold text-slate-900">
                      {activeThread.otherUser?.name}
                    </p>
                    <p className="mt-0.5 truncate text-xs font-medium text-emerald-700">
                      {activeThread.property?.title}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">New conversation</p>
                  </button>
                )}

              {threads.map((thread) => {
                const isActive = activeThread?.threadKey === thread.threadKey;
                return (
                  <button
                    key={thread.threadKey}
                    onClick={() => setActiveThread(thread)}
                    className={`w-full p-4 text-left transition hover:bg-slate-50 ${
                      isActive ? 'bg-emerald-50/70' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-slate-900">
                        {thread.otherUser?.name}
                      </span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                        {thread.otherUser?.role}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs font-medium text-emerald-700">
                      {thread.property?.title}
                    </p>
                    {thread.lastMessage && (
                      <p className="mt-1 truncate text-xs text-slate-500">
                        {thread.lastMessage.text}
                      </p>
                    )}
                  </button>
                );
              })}
            </>
          )}
        </div>
      </div>

      {/* Right Pane: Messages */}
      <div className="flex flex-col md:col-span-2">
        {activeThread ? (
          <>
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/60 px-5 py-3.5">
              <div>
                <div className="flex items-center gap-2">
                  <UserIcon className="h-4 w-4 text-emerald-600" />
                  <p className="text-sm font-bold text-slate-900">
                    {activeThread.otherUser?.name}
                  </p>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-700">
                    {activeThread.otherUser?.role}
                  </span>
                </div>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                  <Building2 className="h-3.5 w-3.5" />
                  {activeThread.property?.title} ({activeThread.property?.area}, {activeThread.property?.city})
                </p>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {messages.length === 0 ? (
                <div className="flex h-full items-center justify-center text-center text-xs text-slate-400">
                  Send a message below to start discussing this property.
                </div>
              ) : (
                messages.map((msg) => {
                  const senderId = typeof msg.senderId === 'object' ? msg.senderId._id : msg.senderId;
                  const isMine = senderId === user?.id;
                  return (
                    <div
                      key={msg._id}
                      className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                          isMine
                            ? 'rounded-br-sm bg-emerald-600 text-white'
                            : 'rounded-bl-sm border border-slate-200 bg-slate-50 text-slate-800'
                        }`}
                      >
                        <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                        <p
                          className={`mt-1 text-[10px] ${
                            isMine ? 'text-emerald-100' : 'text-slate-400'
                          }`}
                        >
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {error && (
              <p className="bg-red-50 px-4 py-1.5 text-xs text-red-600">{error}</p>
            )}

            <form
              onSubmit={handleSend}
              className="flex items-center gap-2 border-t border-slate-200 p-3.5"
            >
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Write a message..."
                className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
              <button
                type="submit"
                disabled={sending || !text.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                Send
              </button>
            </form>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-slate-400">
            Select a conversation to view messages.
          </div>
        )}
      </div>
    </div>
  );
}
