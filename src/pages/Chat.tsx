import { useState, useRef, useEffect } from 'react'
import Logo from '../components/Logo.tsx'
import SiteHeader from '../components/SiteHeader.tsx'
import './Chat.css'

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  detectedCourse?: string
  sources?: ChatSourceReference[]
  // AI가 학기·분반을 되물을 때의 선택지. 누르면 그 값이 다음 질문으로 전송된다.
  options?: string[]
  // 답변 대신 실패 안내를 담은 메시지. 화면에서 안내 상자로 구분해 보여 준다.
  error?: boolean
}

type ChatSourceReference = {
  content?: string
  source?: string
  category?: string | null
  title?: string | null
}

const CATEGORY_LABEL: Record<string, string> = { notice: '공지', syllabus: '강의계획서' }

// 처음 화면의 추천 질문. 누르면 입력한 것처럼 바로 전송된다.
// 한국 시간(Asia/Seoul) 기준 올해 연도. 사용자 기기의 시간대와 관계없이 같은 값을 낸다.
function getKstYear(): number {
  const year = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', year: 'numeric' }).format(new Date())
  return Number(year)
}

// 화면에 보이는 문장이 그대로 전송된다(question 하나만 사용).
function buildSuggestions(year: number) {
  return [
    { topic: '졸업요건', question: `${year}학번 심컴 졸업학점은 몇 학점이야?` },
    { topic: '학사일정', question: `${year}년 수강신청 일정 알려줘` },
    { topic: '과목', question: '컴퓨터구조 시험 범위 알려줘' },
    { topic: '장학', question: `${year}년 장학금 신청 방법 알려줘` },
  ]
}

const INPUT_MAX = 2000 // 서버(백엔드·AI)가 받는 최대 길이와 같다.

function DocIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
    </svg>
  )
}

function ExternalIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 17 17 7" />
      <path d="M8 7h9v9" />
    </svg>
  )
}

function SendIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 19V5" />
      <path d="m5 12 7-7 7 7" />
    </svg>
  )
}

function AlertIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v5" />
      <path d="M12 16h.01" />
    </svg>
  )
}

// 제목이 있으면 제목을, 없으면 URL을 보여준다. 웹 주소면 새 탭으로 연다.
function SourceTag({ source }: { source: ChatSourceReference }) {
  const category = source.category ? (CATEGORY_LABEL[source.category] ?? source.category) : ''
  // AI 서버는 URL이 없는 자료를 'unknown'으로 보낸다.
  const url = source.source && source.source !== 'unknown' ? source.source : ''
  const title = source.title || url || '참고 문서'
  const isLink = /^https?:\/\//.test(url)
  const body = (
    <>
      <DocIcon />
      {category && <span className="chat-source__category">{category}</span>}
      <span className="chat-source__title">{title}</span>
      {isLink && (
        <>
          <ExternalIcon />
          <span className="sr-only">(새 탭에서 열림)</span>
        </>
      )}
    </>
  )
  if (!isLink) {
    return (
      <span className="chat-source" title={source.content}>
        {body}
      </span>
    )
  }
  return (
    <a className="chat-source chat-source--link" href={url} target="_blank" rel="noopener noreferrer" title={source.content}>
      {body}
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

// 빈 줄로 나뉜 덩어리를 문단으로 보여 준다. 문단 안의 한 줄 바꿈(목록 등)은 그대로 둔다.
function renderParagraphs(text: string) {
  return text.split(/\n{2,}/).map((paragraph, i) => <p key={i}>{renderInline(paragraph)}</p>)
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
          finish({ role: 'assistant', content: detail, error: true })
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
          error: true,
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

  // 학생이 아직 아무것도 묻지 않았으면 인사말 대신 처음 화면(추천 질문)을 보여 준다.
  const hasConversation = messages.some((msg) => msg.role === 'user')
  const lastIndex = messages.length - 1
  // 질문을 보냈지만 답변 첫 조각이 아직 오지 않은 동안
  const waitingFirstPiece = isTyping && messages[lastIndex]?.role === 'user'
  const nearLimit = inputValue.length >= INPUT_MAX * 0.9

  return (
    <div className="chat-container">
      {/* ─── Header ─── */}
      <SiteHeader actions={<span className="ui-badge">Llama 3.1 8B</span>} />

      {/* ─── Chat Body ─── */}
      <main className="chat-main">
        <div className={`chat-thread${hasConversation ? '' : ' chat-thread--welcome'}`}>
          {llmReady === false && (
            <p className="chat-notice" role="status">
              <span className="chat-notice__dot" aria-hidden="true" />
              AI 모델을 깨우는 중이에요. 준비되기 전에 질문하면 첫 답변이 1~2분 늦을 수 있어요.
            </p>
          )}

          {!hasConversation ? (
            <section className="chat-welcome" aria-labelledby="chat-welcome-title">
              <span className="chat-welcome__mark" aria-hidden="true">
                <Logo size={26} />
              </span>
              <h1 id="chat-welcome-title" className="chat-welcome__title">
                네잎 AI 튜터
              </h1>
              <p className="chat-welcome__text">{messages[0]?.content}</p>

              <ul className="chat-suggestions" aria-label="추천 질문">
                {buildSuggestions(getKstYear()).map((item) => (
                  <li key={item.question}>
                    <button
                      type="button"
                      className="chat-suggestion"
                      onClick={() => handleSend(item.question)}
                      disabled={isTyping}
                    >
                      <span className="chat-suggestion__topic">{item.topic}</span>
                      <span className="chat-suggestion__question">{item.question}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : (
            messages.map((msg, idx) =>
              msg.role === 'user' ? (
                <div key={idx} className="chat-msg chat-msg--user">
                  <p className="chat-user-text">{renderInline(msg.content)}</p>
                </div>
              ) : (
                <div key={idx} className="chat-msg chat-msg--assistant">
                  <span className="chat-avatar" aria-hidden="true">
                    <Logo size={14} />
                  </span>
                  <div className="chat-answer">
                    {msg.error ? (
                      <div className="chat-error" role="alert">
                        <AlertIcon />
                        <p>{msg.content}</p>
                      </div>
                    ) : (
                      <div className={`chat-answer__body${isTyping && idx === lastIndex ? ' is-streaming' : ''}`}>
                        {renderParagraphs(msg.content)}
                      </div>
                    )}

                    {/* AI가 질문에서 과목을 알아챘을 때 */}
                    {msg.detectedCourse && (
                      <span className="ui-badge ui-badge--accent chat-course">관련 과목 · {msg.detectedCourse}</span>
                    )}

                    {/* 마지막 답변의 선택지만 누를 수 있다. */}
                    {msg.options && idx === lastIndex && (
                      <div className="chat-options" role="group" aria-label="답변 선택지">
                        {msg.options.map((option) => (
                          <button
                            key={option}
                            type="button"
                            className="ui-chip"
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
                        <p className="chat-sources__label">참고 문서 {msg.sources.length}</p>
                        <ul className="chat-sources__list">
                          {msg.sources.map((s, j) => (
                            <li key={j}>
                              <SourceTag source={s} />
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              ),
            )
          )}

          {/* 첫 조각이 오면 답변이 생기므로 그 전까지만 준비 중 표시를 보여 준다. */}
          {waitingFirstPiece && (
            <div className="chat-msg chat-msg--assistant" role="status">
              <span className="chat-avatar" aria-hidden="true">
                <Logo size={14} />
              </span>
              <p className="chat-thinking">
                <span className="chat-thinking__dots" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
                관련 공지를 찾고 답변을 준비하고 있어요
              </p>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>
      </main>

      {/* ─── Input Area ─── */}
      <footer className="chat-footer">
        <div className="chat-composer">
          <textarea
            ref={inputRef}
            aria-label="AI 튜터에게 보낼 질문"
            className="chat-input"
            placeholder="궁금한 학사 내용을 물어보세요"
            maxLength={INPUT_MAX}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onCompositionStart={() => { isComposingRef.current = true }}
            onCompositionEnd={() => { isComposingRef.current = false }}
            rows={1}
          />
          <button
            type="button"
            className="ui-btn ui-btn--primary ui-btn--icon chat-send"
            onClick={() => handleSend()}
            disabled={!inputValue.trim() || isTyping}
            aria-busy={isTyping}
            aria-label={isTyping ? '답변을 생성하는 중' : '메시지 전송'}
          >
            {isTyping ? <span className="chat-send__spinner" aria-hidden="true" /> : <SendIcon />}
          </button>
        </div>
        <div className="chat-footer__meta">
          <p>네잎은 학과 공지를 바탕으로 답하지만 틀릴 수 있어요. 중요한 내용은 원문 공지나 학과 사무실에서 꼭 확인하세요.</p>
          {nearLimit && (
            <span className="chat-count" aria-live="polite">
              {inputValue.length}/{INPUT_MAX}
            </span>
          )}
        </div>
      </footer>
    </div>
  )
}

export default Chat
