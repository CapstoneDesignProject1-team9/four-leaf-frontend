import { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import './Chat.css'

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  detectedCourse?: string
  sources?: ChatSourceReference[]
  // AI가 학기·분반을 되물을 때의 선택지. 누르면 그 값이 다음 질문으로 전송된다.
  options?: string[]
}

type ChatSourceReference = {
  content?: string
  source?: string
  category?: string | null
  title?: string | null
}

const CATEGORY_LABEL: Record<string, string> = { notice: '공지', syllabus: '강의계획서' }

// 제목이 있으면 제목을, 없으면 URL을 보여준다. 웹 주소면 새 탭으로 연다.
function SourceTag({ source }: { source: ChatSourceReference }) {
  const category = source.category ? `${CATEGORY_LABEL[source.category] ?? source.category} · ` : ''
  // AI 서버는 URL이 없는 자료를 'unknown'으로 보낸다.
  const url = source.source && source.source !== 'unknown' ? source.source : ''
  const label = `${category}${source.title || url || '참고 문서'}`
  if (!/^https?:\/\//.test(url)) {
    return (
      <span className="chat-source-tag" title={source.content}>
        {label}
      </span>
    )
  }
  return (
    <a className="chat-source-tag" href={url} target="_blank" rel="noopener noreferrer" title={source.content}>
      {label}
    </a>
  )
}

// 답변에 섞여 오는 **굵게** 표시를 별표 대신 굵은 글씨로 보여 준다.
// 닫히지 않은 별표(스트리밍 중간)는 그대로 둔다.
function renderInline(text: string) {
  return text.split(/(\*\*[^*\n]+\*\*)/g).map((part, i) =>
    part.length > 4 && part.startsWith('**') && part.endsWith('**') ? (
      <strong key={i}>{part.slice(2, -2)}</strong>
    ) : (
      part
    ),
  )
}

function Chat() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: '안녕하세요! 네잎 🍀 AI 튜터입니다. 학사 규정, 수강신청 및 과목 질문 등 무엇이든 편하게 물어보세요.',
    },
  ])
  const [inputValue, setInputValue] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  // 서버는 이 ID로 직전 질문(되묻기)을 찾으므로 추측하기 어려운 난수를 쓴다.
  // randomUUID는 HTTPS에서만 되므로 HTTP에서도 되는 getRandomValues를 쓴다.
  const [sessionId] = useState(
    () => 'sess_' + Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join(''),
  )
  const chatEndRef = useRef<HTMLDivElement>(null)
  const isComposingRef = useRef(false)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  // LLM 서버(Modal)가 켜져 있는지. null = 아직 모름
  const [llmReady, setLlmReady] = useState<boolean | null>(null)

  // 화면을 열자마자 LLM 서버를 깨워, 질문을 입력하는 동안 켜지게 한다.
  // 켜지면 확인을 멈추므로 페이지를 열어 둬도 서버가 계속 켜져 있지는 않는다.
  useEffect(() => {
    let stopped = false
    let timer: number | undefined
    const check = async (triesLeft: number) => {
      try {
        const response = await fetch('/ai/api/v1/tutor/warmup')
        const data = await response.json()
        if (stopped) return
        setLlmReady(Boolean(data.ready))
        if (!data.ready && triesLeft > 1) {
          timer = window.setTimeout(() => check(triesLeft - 1), 10_000)
        }
      } catch {
        // 확인이 실패해도 질문은 할 수 있다. 서버가 꺼져 있으면 답변 대신 준비 중 안내가 나온다.
      }
    }
    check(60) // 10초 간격, 최대 10분
    return () => {
      stopped = true
      window.clearTimeout(timer)
    }
  }, [])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // 입력창을 글 길이에 맞춰 늘린다(CSS max-height 200px까지). 전송해서 비우면 한 줄로 돌아온다.
  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [inputValue])

  const handleSend = async (text?: string) => {
    const userText = (text ?? inputValue).trim()
    if (!userText || isTyping) return

    const userMsg: ChatMessage = { role: 'user', content: userText }
    
    setMessages((prev) => [...prev, userMsg])
    setInputValue('')
    setIsTyping(true)

    // 스트림 이벤트(NDJSON): delta = 답변 조각, done = 최종 응답, error = 실패 안내
    let started = false
    let finished = false
    const appendPiece = (text: string) => {
      if (!started) {
        started = true
        setLlmReady(true)
        setMessages((prev) => [...prev, { role: 'assistant', content: text }])
      } else {
        setMessages((prev) => {
          const last = prev[prev.length - 1]
          return [...prev.slice(0, -1), { ...last, content: last.content + text }]
        })
      }
    }
    // 조각을 보여주던 말풍선이 있으면 그 자리를 최종 메시지로 바꾼다.
    const finish = (msg: ChatMessage) => {
      finished = true
      const replace = started
      setMessages((prev) => (replace ? [...prev.slice(0, -1), msg] : [...prev, msg]))
    }
    const handleEvent = (event: Record<string, any>) => {
      if (event.type === 'delta') {
        appendPiece(event.text ?? '')
      } else if (event.type === 'done') {
        const detectedCourse =
          event.course_name && event.course_name !== '일반' && event.course_name !== '미지정'
            ? event.course_name
            : undefined
        finish({
          role: 'assistant',
          content: event.answer || '답변을 가져오지 못했습니다.',
          detectedCourse,
          sources: Array.isArray(event.sources) ? event.sources : undefined,
          options: Array.isArray(event.options) && event.options.length > 0 ? event.options : undefined,
        })
      } else if (event.type === 'error') {
        const detail = event.detail || '답변을 생성하지 못했습니다.'
        if (started) {
          // 답변 도중 실패하면 받은 부분은 남기고 끝에 안내만 붙인다.
          finished = true
          appendPiece(`\n\n(${detail})`)
        } else {
          finish({ role: 'assistant', content: detail })
        }
      }
    }

    try {
      // Route through Spring Boot; it relays the AI service's answer stream.
      const response = await fetch('/api/v1/chat/stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: userText,
          session_id: sessionId,
        }),
      })

      // 오류 상태여도 백엔드는 안내 문구를 error 이벤트로 보내므로 본문을 읽는다.
      // nginx 오류 페이지(HTML)처럼 이벤트가 아니면 JSON 해석이 실패해 아래 catch로 간다.
      if (!response.body) {
        throw new Error('서버와 연결할 수 없습니다.')
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      for (;;) {
        const { done, value } = await reader.read()
        buffer += decoder.decode(value, { stream: !done })
        const lines = buffer.split('\n')
        buffer = done ? '' : lines.pop() ?? ''
        for (const line of lines) {
          if (line.trim()) handleEvent(JSON.parse(line))
        }
        if (done) break
      }
      if (!finished) {
        throw new Error('답변 스트림이 중간에 끊겼습니다.')
      }
    } catch (error) {
      console.error('Chat error:', error)
      // 받던 답변이 있으면 남겨 두고 끝에 안내만 붙인다.
      if (started) {
        appendPiece('\n\n(연결이 끊겨 답변이 중간에 멈췄습니다.)')
      } else {
        const errorMsg: ChatMessage = {
          role: 'assistant',
          content: '죄송합니다. 오류가 발생하여 답변을 생성하지 못했습니다. (서버 연결을 확인해주세요)',
        }
        setMessages((prev) => [...prev, errorMsg])
      }
    } finally {
      setIsTyping(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      // Enter may finish an in-progress Korean IME syllable on macOS.
      if (e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229 || isComposingRef.current) {
        return
      }
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="chat-container">
      {/* ─── Header ─── */}
      <header className="chat-header">
        <Link to="/" className="chat-logo">
          <span className="chat-logo-icon">🍀</span>
          Four-Leaf
        </Link>
        <div className="chat-header-title">
          Chat with 네잎
        </div>
        <div className="chat-header-model">
          Llama 3.1 8B
        </div>
      </header>

      {/* ─── Chat Body ─── */}
      <main className="chat-main">
        <div className="chat-messages">
          {llmReady === false && (
            <div className="chat-warmup" role="status">
              AI 모델을 깨우는 중이에요. 준비되기 전에 질문하면 첫 답변이 1~2분 늦을 수 있어요.
            </div>
          )}
          {messages.map((msg, idx) => (
            <div key={idx} className={`chat-msg chat-msg--${msg.role}`}>
              {msg.role === 'assistant' && (
                <div className="chat-avatar">🍀</div>
              )}
              <div className="chat-bubble-wrapper">
                <div className="chat-bubble">
                  <div className="chat-content">{renderInline(msg.content)}</div>

                  {/* AI가 자동으로 과목 질문을 감지했을 때 표시되는 스마트 뱃지 */}
                  {msg.detectedCourse && (
                    <div className="chat-detected-badge">
                      <span className="chat-detected-label">📚 관련 과목:</span>
                      <span className="chat-detected-name">{msg.detectedCourse}</span>
                    </div>
                  )}

                  {/* 마지막 답변의 선택지만 누를 수 있다. */}
                  {msg.options && idx === messages.length - 1 && (
                    <div className="chat-options">
                      {msg.options.map((option) => (
                        <button
                          key={option}
                          type="button"
                          className="chat-option-btn"
                          onClick={() => handleSend(option)}
                          disabled={isTyping}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  )}

                  {msg.sources && msg.sources.length > 0 && (
                    <div className="chat-sources">
                      <span className="chat-sources-label">📎 참고 문서:</span>
                      {msg.sources.map((s, j) => (
                        <SourceTag key={j} source={s} />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}

          {/* 첫 조각이 오면 말풍선이 생기므로 그 전까지만 점 세 개를 보여준다. */}
          {isTyping && messages[messages.length - 1]?.role === 'user' && (
            <div className="chat-msg chat-msg--assistant">
              <div className="chat-avatar">🍀</div>
              <div className="chat-bubble-wrapper">
                <div className="chat-bubble chat-bubble--typing">
                  <span className="chat-typing-dot" />
                  <span className="chat-typing-dot" />
                  <span className="chat-typing-dot" />
                </div>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>
      </main>

      {/* ─── Input Area ─── */}
      <footer className="chat-footer">
        <div className="chat-input-wrapper">
          <textarea
            ref={inputRef}
            aria-label="AI 튜터에게 보낼 질문"
            className="chat-input"
            placeholder="AI 튜터 네잎에게 질문하세요... (예: 수강신청 일정, 컴구 시험 범위 등)"
            // 서버(백엔드·AI)가 받는 최대 길이와 같다.
            maxLength={2000}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onCompositionStart={() => { isComposingRef.current = true }}
            onCompositionEnd={() => { isComposingRef.current = false }}
            rows={1}
          />
          <button
            className="chat-send-btn"
            onClick={() => handleSend()}
            disabled={!inputValue.trim() || isTyping}
            aria-label="메시지 전송"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13"></line>
              <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
            </svg>
          </button>
        </div>
        <p className="chat-disclaimer">
          네잎은 학과 공지를 바탕으로 답하지만 틀릴 수 있어요. 중요한 내용은 원문 공지나 학과 사무실에서 꼭 확인하세요.
        </p>
      </footer>
    </div>
  )
}

export default Chat
