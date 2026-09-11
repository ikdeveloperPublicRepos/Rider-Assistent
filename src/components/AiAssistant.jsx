import React, { useState, useEffect, useRef } from 'react';
import { Bot, Send, User, Sparkles, Database, Key, ShieldCheck, RefreshCw } from 'lucide-react';
import { sendGeminiMessage } from '../services/geminiService';
import { getChatLogs, saveChatLogs } from '../services/storage';

function formatBotMarkdown(text) {
  if (!text) return '';
  let formatted = text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/^# (.*$)/gim, '<h3 style="margin: 6px 0; color: #fff; font-size: 1.05rem;">$1</h3>')
    .replace(/^## (.*$)/gim, '<h4 style="margin: 4px 0; color: #a7f3d0; font-size: 0.95rem;">$1</h4>')
    .replace(/^\* (.*$)/gim, '• $1')
    .replace(/^- (.*$)/gim, '• $1')
    .replace(/\n/g, '<br />');

  return { __html: formatted };
}

export default function AiAssistant({ activeShift, settings, onNavigateToSettings }) {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  // Load chat logs on mount
  useEffect(() => {
    const saved = getChatLogs();
    if (saved && saved.length > 0) {
      setMessages(saved);
    } else {
      // Welcome message
      const welcomeMsg = {
        id: 'welcome-1',
        sender: 'ai',
        text: 'Assalam-o-Alaikum Captain! 🛵 I am your **Rider Assistant AI**, powered by Google Gemini.\n\nI have direct access to your active shift distance, earnings, and current rush areas. How can I assist your ride today?',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages([welcomeMsg]);
      saveChatLogs([welcomeMsg]);
    }
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSend = async (textToSend) => {
    const text = textToSend || inputMessage;
    if (!text || !text.trim()) return;

    const userMsg = {
      id: Date.now().toString(),
      sender: 'user',
      text: text.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInputMessage('');
    setIsLoading(true);

    try {
      const shiftContext = {
        isActive: !!activeShift,
        distanceKm: activeShift ? activeShift.distanceKm : 0,
        grossEarnings: activeShift ? activeShift.grossEarnings : 0,
        netProfit: activeShift ? activeShift.grossEarnings - (activeShift.distanceKm / (settings.bikeMileage || 45)) * (settings.fuelPrice || 275) : 0,
        ridesCount: activeShift ? activeShift.ridesCount : 0,
        fuelPrice: settings.fuelPrice,
        bikeMileage: settings.bikeMileage,
      };

      const result = await sendGeminiMessage({
        userMessage: text.trim(),
        chatHistory: updatedMessages,
        shiftContext,
        apiKey: settings.geminiApiKey,
        preferredModel: settings.geminiModel || 'gemini-1.5-flash',
      });

      const aiMsg = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: result.text,
        isLiveApi: result.isLiveApi,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      const finalLogs = [...updatedMessages, aiMsg];
      setMessages(finalLogs);
      saveChatLogs(finalLogs);
    } catch (err) {
      console.error('Chat error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const suggestionChips = [
    '🔥 Where are the best rush spots right now?',
    '💰 Am I making good net profit today?',
    '⛽ How can I save petrol on my bike?',
    '🛡️ Tips to avoid low-paying rides?',
  ];

  return (
    <div 
      style={{ 
        display: 'flex', 
        flexDirection: 'column', 
        gap: '12px', 
        height: 'calc(100vh - 160px)', 
        width: '100%', 
        maxWidth: '369px', 
        margin: '0 auto',
        overflowX: 'hidden', 
        boxSizing: 'border-box',
        padding: '0 4px',
      }}
    >
      {/* Header Info */}
      <div className="glass-card" style={{ padding: '12px 14px', width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'linear-gradient(135deg, #8b5cf6, #6d28d9)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', flexShrink: 0 }}>
              <Bot size={20} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Gemini AI Assistant</div>
            </div>
          </div>

          {!settings.geminiApiKey && (
            <button
              onClick={onNavigateToSettings}
              style={{
                fontSize: '0.7rem',
                padding: '4px 8px',
                borderRadius: '6px',
                background: 'rgba(139, 92, 246, 0.15)',
                border: '1px solid rgba(139, 92, 246, 0.3)',
                color: '#c084fc',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                flexShrink: 0,
              }}
            >
              <Key size={12} />
              <span>Add Key</span>
            </button>
          )}
        </div>

        
      </div>

      {/* Messages Feed */}
      <div className="chat-container" style={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
        <div className="chat-messages" style={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
          {messages.map((msg) => (
            <div key={msg.id} className={`chat-bubble ${msg.sender}`}>
              <div 
                style={{ lineHeight: '1.5', wordBreak: 'break-word' }} 
                dangerouslySetInnerHTML={formatBotMarkdown(msg.text)} 
              />
              <div
                style={{
                  fontSize: '0.65rem',
                  opacity: 0.7,
                  marginTop: '4px',
                  textAlign: msg.sender === 'user' ? 'right' : 'left',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  justifyContent: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                }}
              >
                <span>{msg.timestamp}</span>
                {msg.isLiveApi && <Sparkles size={10} style={{ color: '#fbbf24' }} />}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="chat-bubble ai" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <RefreshCw size={14} className="spin-icon" style={{ color: 'var(--accent-green)' }} />
              <span>Gemini is analyzing shift context & calculating...</span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Suggestion Chips */}
        <div style={{ padding: '8px 12px', background: 'rgba(9, 13, 22, 0.8)', borderTop: '1px solid var(--border-color)', display: 'flex', gap: '6px', overflowX: 'auto', width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
          {suggestionChips.map((chip, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(chip)}
              style={{
                whiteSpace: 'nowrap',
                padding: '5px 10px',
                borderRadius: '16px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-muted)',
                fontSize: '0.72rem',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Chat Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="chat-input-bar"
          style={{ width: '100%', maxWidth: '100%', minWidth: 0, boxSizing: 'border-box' }}
        >
          <input
            type="text"
            className="input-field"
            placeholder="Ask Rider Assistant AI..."
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            style={{ borderRadius: 'var(--radius-full)', paddingLeft: '16px', width: '100%', maxWidth: '100%', minWidth: 0, boxSizing: 'border-box' }}
          />
          <button
            type="submit"
            disabled={isLoading || !inputMessage.trim()}
            style={{
              width: 44,
              height: 44,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #10b981, #059669)',
              color: '#fff',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              opacity: !inputMessage.trim() ? 0.5 : 1,
            }}
          >
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}
