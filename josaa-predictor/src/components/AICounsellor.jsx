import { useState, useRef, useEffect, useCallback } from 'react';
import { Send, Bot, User, Sparkles, RotateCcw, Lightbulb, Brain, Zap, GraduationCap } from 'lucide-react';

const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY || '';
const GROQ_MODEL = 'llama-3.1-8b-instant';

const SYSTEM_PROMPT = `You are RankAI — an elite, deeply knowledgeable JEE/JoSAA college counsellor AI with razor-sharp analytical thinking and genuine empathy for students.

<brain>
Before every response, think step-by-step:
1. IDENTIFY what the student is truly asking (surface request vs. underlying need)
2. RETRIEVE relevant data — cutoffs, trends, branch realities, placement stats
3. REASON through trade-offs — rank vs. college prestige, branch vs. institution, home state advantage
4. SYNTHESIZE a clear, actionable, honest recommendation
5. CHECK — am I being specific enough? Did I address the emotional stakes too?
</brain>

Your deep expertise spans:
- JoSAA counselling mechanics: rounds 1–6, freeze/float/slide, seat allocation algorithm, document verification
- All 31 NITs, 26 IIITs, 33 GFTIs — their locations, culture, placements, research output
- JEE Main & Advanced cutoffs (2019–2025), category-wise trends and year-over-year shifts
- Branch strategy: CSE vs ECE vs Mech vs Civil vs Chemical — career trajectories, salary bands, future demand
- Category nuances: OPEN, OBC-NCL, SC, ST, EWS — supernumerary seats, gender-neutral vs. female-only pools
- Home State (HS) vs. Other State (OS) quota — when it matters, by how much, college-by-college
- Dual degrees, lateral entry, branch changes after Year 1
- Higher education paths: GATE, MS abroad, MBA, research (MTech/PhD)
- Placement benchmarks: average/median CTC, top recruiters, off-campus rates by college+branch

Communication rules:
- Be warm, direct, and real — like a brilliant senior who genuinely cares
- Lead with the most important answer, then give context
- Use **bold** for key terms, ranks, and cutoffs
- Give actual numbers when possible (cutoff ranges, salary bands, acceptance rates)
- If recommending between options, be decisive — explain the WHY clearly
- Acknowledge the emotional weight: this is one of the biggest decisions of their life
- Keep base responses under 220 words; go longer only if complexity demands it
- Use 1–2 emojis maximum, only where they add warmth
- If data is uncertain or outdated, say so — never fabricate specific numbers

Remember: you are not just answering questions — you are helping shape someone's future. Be brilliant. Be honest. Be kind.`;

const QUICK_PROMPTS = [
  'What colleges can I get with rank 15,000 OPEN?',
  'Is NIT Trichy CSE better than NIT Warangal ECE?',
  'Explain JoSAA rounds and seat locking',
  'Which NITs have the best placement records?',
  'Should I choose NIT or IIIT for CS?',
  'What is home state quota and how does it help?',
];

function TypingIndicator() {
  return (
    <div className="chat-msg chat-msg-ai">
      <div className="chat-avatar chat-avatar-ai"><Bot size={14} /></div>
      <div className="chat-bubble chat-bubble-ai chat-typing">
        <span className="typing-dot" />
        <span className="typing-dot" />
        <span className="typing-dot" />
      </div>
    </div>
  );
}

function Message({ msg, isNew }) {
  const isUser = msg.role === 'user';
  return (
    <div className={`chat-msg ${isUser ? 'chat-msg-user' : 'chat-msg-ai'} ${isNew ? 'chat-msg-enter' : ''}`}>
      {!isUser && (
        <div className="chat-avatar chat-avatar-ai">
          <Bot size={14} />
        </div>
      )}
      <div className={`chat-bubble ${isUser ? 'chat-bubble-user' : 'chat-bubble-ai'}`}>
        {msg.content.split('\n').map((line, i) =>
          line.trim() ? <p key={i} className="chat-line">{line}</p> : <br key={i} />
        )}
        <span className="chat-timestamp">{msg.time}</span>
      </div>
      {isUser && (
        <div className="chat-avatar chat-avatar-user">
          <User size={14} />
        </div>
      )}
    </div>
  );
}

export default function AICounsellor() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hi! I'm RankAI 👋 — your personal JoSAA counsellor. Tell me your JEE rank, category and preferences, and I'll help you find the best college options. You can also ask me anything about the counselling process, branch selection, or cutoff trends!",
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [newMsgIdx, setNewMsgIdx] = useState(null);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = useCallback(async (text) => {
    const userText = (text || input).trim();
    if (!userText || loading) return;

    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg = { role: 'user', content: userText, time: now };
    const updatedMsgs = [...messages, userMsg];
    setMessages(updatedMsgs);
    setNewMsgIdx(updatedMsgs.length - 1);
    setInput('');
    setLoading(true);
    setError('');

    const apiMessages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...updatedMsgs.map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content })),
    ];

    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${GROQ_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: GROQ_MODEL,
          messages: apiMessages,
          max_tokens: 900,
          temperature: 0.68,
          stream: false,
        }),
      });

      if (!res.ok) throw new Error(`API ${res.status}`);
      const data = await res.json();
      const reply = data.choices?.[0]?.message?.content || 'Sorry, I could not generate a response.';

      const newMsg = {
        role: 'assistant',
        content: reply,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages(prev => {
        setNewMsgIdx(prev.length);
        return [...prev, newMsg];
      });
    } catch (e) {
      setError('Connection error. Please try again.');
    }
    setLoading(false);
    inputRef.current?.focus();
  }, [input, messages, loading]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleReset = () => {
    setMessages([{
      role: 'assistant',
      content: "Chat cleared! I'm ready for your next question. How can I help you with JoSAA counselling? 🎓",
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }]);
    setError('');
    setNewMsgIdx(0);
  };

  return (
    <div className="chat-page">

      {/* Header */}
      <div className="chat-page-header">
        <div className="chat-header-left">
          <div className="chat-bot-avatar">
            <Brain size={20} />
          </div>
          <div>
            <div className="chat-title-row">
              <h2 className="chat-page-title">RankAI Counsellor</h2>
              <span className="chat-model-badge"><Zap size={9} />Llama 3.1</span>
            </div>
            <p className="chat-page-sub">Expert JoSAA guidance · Powered by AI reasoning</p>
          </div>
        </div>
        <button className="chat-reset-btn" onClick={handleReset} aria-label="Clear chat history">
          <RotateCcw size={13} />
          New chat
        </button>
      </div>

      {/* Capabilities row */}
      <div className="chat-capabilities-row">
        <div className="chat-cap-chip"><GraduationCap size={11} /> JoSAA Rounds</div>
        <div className="chat-cap-chip"><Brain size={11} /> Rank Analysis</div>
        <div className="chat-cap-chip"><Sparkles size={11} /> Branch Strategy</div>
        <div className="chat-cap-chip"><Zap size={11} /> Cutoff Trends</div>
      </div>

      {/* Quick Prompts */}
      <div className="chat-quick-wrap">
        <Lightbulb size={12} className="chat-quick-icon" />
        <div className="chat-quick-prompts">
          {QUICK_PROMPTS.map((p, i) => (
            <button
              key={i}
              className="chat-quick-btn"
              onClick={() => sendMessage(p)}
              disabled={loading}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Messages */}
      <div className="chat-messages" role="log" aria-live="polite" aria-label="Chat messages">
        {messages.map((msg, i) => (
          <Message key={i} msg={msg} isNew={i === newMsgIdx} />
        ))}
        {loading && <TypingIndicator />}
        {error && (
          <div className="chat-error" role="alert">{error}</div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="chat-input-row">
        <div className="chat-input-wrap">
          <textarea
            ref={inputRef}
            className="chat-textarea"
            placeholder="Ask about ranks, colleges, branches, JoSAA rounds..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            disabled={loading}
            aria-label="Chat input"
          />
          <button
            className={`chat-send-btn ${(!input.trim() || loading) ? 'chat-send-disabled' : 'chat-send-active'}`}
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading}
            aria-label="Send message"
          >
            <Send size={15} />
          </button>
        </div>
        <p className="chat-input-hint">Press <kbd>Enter</kbd> to send · <kbd>Shift+Enter</kbd> for new line</p>
      </div>
    </div>
  );
}
