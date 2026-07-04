import React, { useState, useRef, useEffect } from 'react';

/**
 * Slide-up chat panel for a single blood request "room".
 * Wired to the socket events already emitted/handled server-side
 * (server/socket/index.js: 'send_message' -> broadcasts 'receive_message').
 *
 * Props:
 *  - open, onClose
 *  - messages: [{ senderId, senderName, message, time }]
 *  - currentUserId
 *  - otherPartyName
 *  - onSend(text)
 */
const ChatPanel = ({ open, onClose, messages, currentUserId, otherPartyName, onSend }) => {
  const [text, setText] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  if (!open) return null;

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setText('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm px-0 sm:px-4">
      <div className="w-full sm:max-w-md bg-dark-600 border border-white/10 rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col h-[70vh] sm:h-[560px]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 flex-shrink-0">
          <div>
            <p className="font-display font-bold text-dark-50 text-sm">💬 {otherPartyName || 'Chat'}</p>
            <p className="text-xs text-dark-200">Messages are live via BloodLink</p>
          </div>
          <button onClick={onClose} className="text-dark-200 hover:text-dark-50 text-xl leading-none px-2">×</button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
          {messages.length === 0 && (
            <div className="empty-state py-10">
              <div className="empty-icon">💬</div>
              <p>No messages yet. Say hello!</p>
            </div>
          )}
          {messages.map((m, i) => {
            const mine = m.senderId === currentUserId;
            return (
              <div key={i} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[75%] rounded-xl px-3 py-2 text-sm ${
                  mine ? 'bg-blood-600 text-white' : 'bg-dark-500 text-dark-50 border border-white/10'
                }`}>
                  {!mine && <p className="text-[10px] font-semibold opacity-70 mb-0.5">{m.senderName}</p>}
                  <p className="leading-snug break-words">{m.message}</p>
                  <p className={`text-[10px] mt-1 ${mine ? 'text-white/70' : 'text-dark-200'}`}>
                    {new Date(m.time).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="flex items-center gap-2 px-3 py-3 border-t border-white/10 flex-shrink-0">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            className="flex-1 bg-dark-500 border border-white/10 rounded-xl px-3 py-2 text-sm text-dark-50 placeholder-dark-200 focus:outline-none focus:border-blood-500"
          />
          <button onClick={handleSend} className="btn-primary px-4 py-2 text-sm flex-shrink-0">Send</button>
        </div>
      </div>
    </div>
  );
};

export default ChatPanel;
