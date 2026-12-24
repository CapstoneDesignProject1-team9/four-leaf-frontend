import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import SiteHeader from '../components/SiteHeader.tsx'
import './Advisor.css'

interface QuestionGroup {
  label: string
  count: number
  examples: string[]
}

type AdvisorTask = 'summary' | 'report' | 'difficulty' | 'quiz' | 'exam'

interface AdvisorAnswer {
  answer: string
  task?: AdvisorTask | null
  item_count?: number | null
  topic: string | null
  matched_count: number
  total_count: number
  period_days: number | null
  groups: QuestionGroup[]
}

const EXAMPLE_QUESTIONS = [
  '컴퓨터구조 관련 학생들 질문은 뭐가 많았어?',
  '컴퓨터구조에서 학생들이 어려워하는 부분 알려줘',
  '학생들 리포트 써줘',
  '컴퓨터구조 퀴즈 5문제 만들어줘',
  '운영체제 시험문제 3개 만들어줘',
]

// 예시 질문 칩 앞에 붙이는 기능 이름(EXAMPLE_QUESTIONS와 같은 순서)
const EXAMPLE_TAGS = ['질문 빈도', '어려운 부분', '리포트', '퀴즈', '시험문제']

const TASK_TITLE: Record<AdvisorTask, string> = {
  summary: '질문 빈도 분석',
  report: '학생 질문 리포트',
  difficulty: '학생들이 어려워하는 부분',
  quiz: '생성된 퀴즈',
  exam: '생성된 시험문제',
}

const PERIOD_OPTIONS: { label: string; days: number | null }[] = [
  { label: '전체(4개월)', days: null },
  { label: '최근 30일', days: 30 },
  { label: '최근 7일', days: 7 },
]

// 백엔드·AI 서버에 연결할 수 없을 때 화면 구성을 미리 볼 수 있는 예시 응답
const DEMO_ANSWER: AdvisorAnswer = {
  answer:
    '최근 4개월 동안 컴퓨터구조 관련 학생 질문은 14건이었습니다.\n\n' +
    '- 캐시 메모리(5건): 직접 매핑과 세트 연관 매핑의 차이, 주소를 태그·인덱스·오프셋으로 나누는 방법에 대한 질문이 가장 많았습니다.\n' +
    '- 파이프라인 해저드(4건): 포워딩으로 해결되지 않는 load-use 해저드와 stall 발생 시점을 헷갈려 했습니다.\n' +
    '- MIPS 명령어와 데이터패스(3건): lw/sw 형식과 제어 신호 결정 과정에 대한 질문이 있었습니다.\n\n' +
    '캐시 주소 분할 예제와 load-use 해저드 타이밍 다이어그램을 보충 자료로 제공하는 것을 권장합니다.',
  task: 'summary',
  item_count: null,
  topic: '컴퓨터구조',
  matched_count: 14,
  total_count: 27,
  period_days: null,
  groups: [
    {
      label: '캐시 메모리',
      count: 5,
      examples: [
        '2-way 세트 연관 캐시에서 주소를 태그, 인덱스, 오프셋으로 나누는 법 알려줘',
        '캐시 직접 매핑이랑 세트 연관 매핑 차이가 뭐야?',
      ],
    },
    {
      label: '파이프라인 해저드',
      count: 4,
      examples: ['load-use 해저드는 포워딩으로도 왜 해결이 안 돼?', '파이프라인에서 stall이 언제 생기는지 모르겠어'],
    },
    {
      label: 'MIPS 명령어와 데이터패스',
      count: 3,
      examples: ['MIPS 명령어 lw sw 형식이 헷갈려요'],
    },
    { label: '성능 계산', count: 1, examples: ['CPI랑 클럭 속도로 성능 계산하는 문제 어떻게 풀어?'] },
    { label: '가상 메모리(TLB)', count: 1, examples: ['TLB가 가상주소를 물리주소로 바꾸는 과정 알려줘'] },
  ],
}

function periodText(days: number | null) {
  return days ? `최근 ${days}일` : '최근 4개월'
}

/* ─── 답변 글 렌더링 ───
   AI는 마크다운 없이 짧은 문단, 번호, '-' 목록만 쓴다(four-leaf-AI advisor.py 규칙).
   글자는 하나도 바꾸거나 버리지 않고, 줄의 모양(목록·번호·소제목)에 맞는 태그로만 감싼다. */

const BULLET_RE = /^[-•·*]\s+/
const NUMBER_RE = /^(\d+)[.)]\s+/
// 리포트 작업의 고정 소제목(AI 프롬프트에서 이 순서로 쓰도록 정해 둠)
const SECTION_RE = /^(?:\d+[.)]\s*)?(요약|주요 질문 유형|학생들이 어려워하는 부분|강의 제안)\s*:?$/

const indentOf = (line: string) => line.length - line.trimStart().length

function renderLines(lines: string[], keyPrefix = 'l'): ReactNode[] {
  const rows = lines.filter((line) => line.trim() !== '')
  if (rows.length === 0) return []
  const base = Math.min(...rows.map(indentOf))
  const nodes: ReactNode[] = []
  let i = 0

  while (i < rows.length) {
    const text = rows[i].trim()
    const key = `${keyPrefix}-${i}`

    if (SECTION_RE.test(text)) {
      nodes.push(
        <h4 key={key} className="adv-doc__heading">
          {text}
        </h4>,
      )
      i++
      continue
    }

    const ordered = NUMBER_RE.test(text)
    if (ordered || BULLET_RE.test(text)) {
      // 같은 깊이의 같은 종류 줄을 한 목록으로 묶고, 더 들여 쓴 줄은 바로 위 항목의 하위 내용으로 둔다.
      const items: { marker: string; body: string; children: string[] }[] = []
      while (i < rows.length) {
        const row = rows[i]
        const t = row.trim()
        if (indentOf(row) > base && items.length > 0) {
          items[items.length - 1].children.push(row)
          i++
          continue
        }
        const m = ordered ? t.match(NUMBER_RE) : t.match(BULLET_RE)
        if (!m || SECTION_RE.test(t)) break
        items.push({ marker: ordered ? `${m[1]}.` : '', body: t.slice(m[0].length), children: [] })
        i++
      }
      const ListTag = ordered ? 'ol' : 'ul'
      nodes.push(
        <ListTag key={key} className={`adv-doc__list${ordered ? ' adv-doc__list--ordered' : ''}`}>
          {items.map((item, j) => (
            <li key={j}>
              {ordered && <span className="adv-doc__marker">{item.marker}</span>}
              <div className="adv-doc__item">
                <span>{item.body}</span>
                {item.children.length > 0 && renderLines(item.children, `${key}-${j}`)}
              </div>
            </li>
          ))}
        </ListTag>,
      )
      continue
    }

    // 일반 문장: 다음 목록·소제목 전까지 한 문단(줄바꿈은 그대로 유지)
    const para: string[] = []
    while (i < rows.length) {
      const t = rows[i].trim()
      if (para.length > 0 && (BULLET_RE.test(t) || NUMBER_RE.test(t) || SECTION_RE.test(t))) break
      para.push(t)
      i++
    }
    nodes.push(
      <p key={key} className={para[0].startsWith('※') ? 'adv-doc__note' : undefined}>
        {para.join('\n')}
      </p>,
    )
  }
  return nodes
}

function ReportBody({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/).filter((block) => block.trim() !== '')
  return <div className="adv-doc">{blocks.map((block, i) => renderLines(block.split('\n'), `b${i}`))}</div>
}

/* ─── 퀴즈·시험문제 ───
   형식(AI 프롬프트):
     1. (근거 유형: 유형, 배점: N점) 문제
        ① 보기 ② 보기 ③ 보기 ④ 보기
        정답: 번호 / 해설: ...            (퀴즈)
        모범답안: ... / 채점 기준: - ...  (시험)
   형식이 맞지 않으면 null을 돌려 일반 글로 보여 준다. */

interface QuizSection {
  label: string
  lines: string[]
}

interface QuizItem {
  number: string
  basis: string | null
  points: string | null
  stem: string[]
  choices: { mark: string; text: string }[]
  sections: QuizSection[]
}

const CHOICE_MARKS = '①②③④⑤⑥⑦⑧⑨⑩'
const CHOICE_SPLIT_RE = /(?=[①②③④⑤⑥⑦⑧⑨⑩])/
const SECTION_LABEL_RE = /^(정답|해설|모범\s?답안|채점\s?기준)\s*[:：]\s*(.*)$/
const META_RE = /^\(\s*근거\s*유형\s*[:：]\s*([^)]*?)\s*\)\s*/

function parseQuiz(text: string): { intro: string; items: QuizItem[]; notes: string[] } | null {
  const lines = text.split('\n')
  const starts = lines.flatMap((line, idx) => (indentOf(line) <= 1 && NUMBER_RE.test(line.trim()) ? [idx] : []))
  if (starts.length === 0) return null
  // 문항 번호가 1부터 차례대로가 아니면(풀이 속 번호 목록 등) 문항으로 나누지 않는다.
  if (starts.some((idx, n) => Number(lines[idx].trim().match(NUMBER_RE)![1]) !== n + 1)) return null

  const notes: string[] = []
  const items: QuizItem[] = starts.map((start, n) => {
    const end = n + 1 < starts.length ? starts[n + 1] : lines.length
    const head = lines[start].trim()
    const number = head.match(NUMBER_RE)![1]
    let stemFirst = head.replace(NUMBER_RE, '')

    let basis: string | null = null
    let points: string | null = null
    const meta = stemFirst.match(META_RE)
    if (meta) {
      const [b, p] = meta[1].split(/\s*,\s*배점\s*[:：]\s*/)
      basis = b || null
      points = p ?? null
      stemFirst = stemFirst.slice(meta[0].length)
    }

    const item: QuizItem = { number, basis, points, stem: [stemFirst], choices: [], sections: [] }
    for (const raw of lines.slice(start + 1, end)) {
      const t = raw.trim()
      if (!t) continue
      if (t.startsWith('※')) {
        notes.push(t)
        continue
      }
      if (CHOICE_MARKS.includes(t[0]) && item.sections.length === 0) {
        for (const part of t.split(CHOICE_SPLIT_RE)) {
          const p = part.trim()
          if (p) item.choices.push({ mark: p[0], text: p.slice(1).trim() })
        }
        continue
      }
      // "정답: 3 / 해설: ..."처럼 한 줄에 두 항목이 오면 나눈다.
      const parts = t.split(/\s+\/\s+(?=(?:해설|채점\s?기준)\s*[:：])/)
      let handled = false
      for (const part of parts) {
        const label = part.match(SECTION_LABEL_RE)
        if (label) {
          const name = label[1].replace(/\s/g, '')
          item.sections.push({ label: name === '채점기준' ? '채점 기준' : name, lines: label[2] ? [label[2]] : [] })
          handled = true
        } else if (handled || item.sections.length > 0) {
          item.sections[item.sections.length - 1].lines.push(raw)
          handled = true
        }
      }
      if (!handled) {
        if (item.choices.length > 0) {
          // 보기 다음에 오는 설명 줄은 마지막 보기에 붙인다.
          const last = item.choices[item.choices.length - 1]
          last.text = `${last.text}\n${t}`
        } else {
          item.stem.push(t)
        }
      }
    }
    return item
  })

  return { intro: lines.slice(0, starts[0]).join('\n').trim(), items, notes }
}

// 동그라미 숫자(①)는 본문 글꼴에서 작게 보여서, 같은 번호를 둥근 숫자 배지로 보여 준다.
function ChoiceNumber({ mark }: { mark: string }) {
  return (
    <span className="adv-quiz__mark" aria-hidden="true">
      {CHOICE_MARKS.indexOf(mark) + 1}
    </span>
  )
}

/* 정답 글에서 객관식 보기 번호를 하나만 확실하게 찾는다. 애매하면 null(강조하지 않고 원문 그대로 표시).
   인정하는 모양(글 맨 앞):  '②' · '② 8비트' · '2번' · '2번(8비트)' · '2' · '2. 8비트' · '2) 8비트' · '(2)'
   인정하지 않는 모양:        '8비트' · '2비트' · '2026년' · '32비트 주소에서 8비트'(단위가 붙은 수치)
   보기 번호가 두 개 이상이면 표기가 섞여도('①, ③', '1번, 3번', '1) 3)', '①, 3)', '2번, 3') null,
   실제 보기에 없는 번호('5번')여도 null. */
const LEAD_CIRCLED_RE = /^([①②③④⑤⑥⑦⑧⑨⑩])(?=$|[\s,.:;)/(\-–—])/
// 숫자 바로 뒤가 '번', ')', '.'+공백, 또는 글 끝일 때만 보기 번호로 본다. '2비트', '2026년', '2.5' 등은 제외된다.
const LEAD_NUMBER_RE = /^\(?(\d{1,2})\s*(?:번(?=$|[^가-힣])|\)|\.(?=\s|$)|(?=$))/
// 맨 앞 번호 뒤에 또 다른 보기 번호가 있는지: ③ · 3번 · 3) · (3) · 3. · 목록 구분자나 글 끝 앞의 맨숫자 3
// 단위가 붙은 수치('8비트', '16KB')나 다른 수에 붙은 숫자('log2', '2.5')는 보기 번호로 보지 않는다.
const OTHER_CHOICE_RE = new RegExp(
  [
    '[①②③④⑤⑥⑦⑧⑨⑩]',
    '(?<![\\d.])\\d{1,2}\\s*번(?![가-힣])',
    '(?<![\\w.])\\(?\\d{1,2}\\)',
    '(?<![\\w.])\\d{1,2}\\.(?=\\s|$)',
    '(?<![\\w.가-힣])\\d{1,2}(?=\\s*(?:$|[,，/·;、]|및|또는|와|과|그리고|or\\b|and\\b))',
  ].join('|'),
)

function parseAnswerChoice(answer: string, choices: QuizItem['choices']): { mark: string; rest: string } | null {
  const text = answer.trim()
  if (!text || choices.length === 0) return null

  let mark: string | null = null
  let rest = ''
  const circled = text.match(LEAD_CIRCLED_RE)
  const numbered = text.match(LEAD_NUMBER_RE)
  if (circled) {
    mark = circled[1]
    rest = text.slice(circled[0].length)
  } else if (numbered) {
    mark = CHOICE_MARKS[Number(numbered[1]) - 1] ?? null
    rest = text.slice(numbered[0].length)
  }
  if (!mark) return null

  // 뒤에 다른 보기 번호가 또 나오면(복수 정답, 비교 설명 등) 표기 방식과 관계없이 하나로 정하지 않는다.
  if (OTHER_CHOICE_RE.test(rest)) return null

  // 실제로 있는 보기 중에서만 고른다(보기 기호가 겹치면 판단하지 않음).
  if (choices.filter((c) => c.mark === mark).length !== 1) return null

  return { mark, rest: rest.replace(/^[\s,.:;/\-–—]+/, '').trim() }
}

function QuizBody({ text, kind }: { text: string; kind: 'quiz' | 'exam' }) {
  const parsed = parseQuiz(text)
  if (!parsed) return <ReportBody text={text} />
  const { intro, items, notes } = parsed

  return (
    <div className="adv-quiz">
      {intro && <ReportBody text={intro} />}
      <ol className="adv-quiz__list">
        {items.map((item) => {
          const answerSection = item.sections.find((s) => s.label === '정답')
          const parsedAnswer =
            kind === 'quiz' && answerSection ? parseAnswerChoice(answerSection.lines.join(' '), item.choices) : null
          const correct = parsedAnswer?.mark ?? null
          // 정답이 번호뿐이면 보기에 이미 강조되므로 아래 '정답' 줄을 숨긴다. 설명이 붙어 있으면 원문 그대로 둔다.
          const sections = item.sections.filter((s) => !(s === answerSection && parsedAnswer && !parsedAnswer.rest))
          return (
            <li key={item.number} className="adv-quiz__item">
              <div className="adv-quiz__head">
                <span className="adv-quiz__num">
                  {kind === 'quiz' ? '문항' : '문제'} {item.number}
                </span>
                {item.basis && <span className="ui-badge">근거 · {item.basis}</span>}
                {item.points && <span className="ui-badge">{item.points}</span>}
              </div>
              <p className="adv-quiz__stem">{item.stem.join('\n')}</p>

              {item.choices.length > 0 && (
                <ul className="adv-quiz__choices">
                  {item.choices.map((choice, j) => {
                    const isAnswer = choice.mark === correct
                    return (
                      <li key={j} className={`adv-quiz__choice${isAnswer ? ' is-answer' : ''}`}>
                        <ChoiceNumber mark={choice.mark} />
                        <span className="sr-only">{j + 1}번</span>
                        <span className="adv-quiz__choice-text">{choice.text}</span>
                        {isAnswer && <span className="adv-quiz__correct">정답</span>}
                      </li>
                    )
                  })}
                </ul>
              )}

              {sections.length > 0 && (
                <dl className="adv-quiz__key">
                  {sections.map((section, j) => (
                    <div key={j} className={`adv-quiz__key-row${section.label === '정답' ? ' is-answer' : ''}`}>
                      <dt>{section.label}</dt>
                      <dd>
                        {/* 정답은 '2. 8비트'처럼 써도 목록으로 바꾸지 않고 원문 그대로 둔다. */}
                        {section.label === '정답' ? (
                          <p>{section.lines.join('\n').trim()}</p>
                        ) : (
                          renderLines(section.lines, `${item.number}-${j}`)
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </li>
          )
        })}
      </ol>
      {notes.map((note, i) => (
        <p key={i} className="adv-doc__note">
          {note}
        </p>
      ))}
    </div>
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
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v5" />
      <path d="M12 16h.01" />
    </svg>
  )
}

function Advisor() {
  const [question, setQuestion] = useState(EXAMPLE_QUESTIONS[0])
  const [days, setDays] = useState<number | null>(null)
  const [result, setResult] = useState<AdvisorAnswer | null>(DEMO_ANSWER)
  const [askedQuestion, setAskedQuestion] = useState(EXAMPLE_QUESTIONS[0])
  const [isLoading, setIsLoading] = useState(false)
  const [isDemoMode, setIsDemoMode] = useState(true)
  // 아직 한 번도 질문하지 않았으면 '서버 미연결'이 아니라 '예시 화면'으로 안내한다.
  const [hasAsked, setHasAsked] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const isComposingRef = useRef(false)

  // 글 길이에 맞춰 입력창 높이를 늘이고 줄인다. 4줄을 넘으면 CSS max-height에서 멈추고 안에서 스크롤된다.
  useLayoutEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [question])

  const handleAsk = async (target: string = question) => {
    const trimmed = target.trim()
    if (!trimmed || isLoading) return

    setHasAsked(true)
    setIsLoading(true)
    setError(null)
    setAskedQuestion(trimmed)

    try {
      const response = await fetch('/api/v1/advisor/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: trimmed, days }),
      })
      const data: AdvisorAnswer = await response.json()
      if (response.ok) {
        setResult(data)
        setIsDemoMode(false)
      } else {
        // 서버가 안내 문구를 보낸 경우(입력 오류, 분석 실패)
        setError(data.answer || '학생 질문을 분석하지 못했습니다.')
      }
    } catch {
      // 서버에 연결할 수 없으면 예시 응답으로 화면을 보여준다.
      setResult(DEMO_ANSWER)
      setIsDemoMode(true)
    } finally {
      setIsLoading(false)
    }
  }

  const handleExampleClick = (example: string) => {
    setQuestion(example)
    handleAsk(example)
  }

  const maxCount = Math.max(1, ...(result?.groups.map((g) => g.count) ?? [1]))
  const task: AdvisorTask = result?.task && TASK_TITLE[result.task] ? result.task : 'summary'
  const isGeneration = task === 'quiz' || task === 'exam'
  const matchedShare =
    result && result.total_count > 0 ? Math.round((result.matched_count / result.total_count) * 100) : null

  // 상태 표시는 결과 머리글의 배지 하나로 모은다(실시간=초록, 서버 미연결=주황, 처음 예시=회색).
  const status = !isDemoMode
    ? { tone: ' ui-badge--accent', text: '실시간 DB 분석' }
    : hasAsked
      ? { tone: ' ui-badge--warning', text: '예시 응답 · 서버 미연결' }
      : { tone: '', text: '예시 화면' }

  return (
    <div className="advisor-container">
      <SiteHeader />

      <main className="adv-main">
        {/* ─── Page heading ─── */}
        <header className="adv-head">
          <p className="ui-eyebrow">교수자용 · 학생 질문 분석</p>
          <h1 className="adv-head__title">학생 질문 기록에 무엇이든 물어보세요</h1>
          <p className="adv-head__desc">
            AI 튜터에 들어온 학생 질문(최근 4개월 보관)을 Claude가 분석해 답합니다. 많이 나온 질문과 어려워하는
            부분을 묻거나, 리포트·퀴즈·시험문제를 요청할 수 있습니다.
          </p>
        </header>

        {/* ─── Query panel ─── */}
        <section className="adv-query" aria-label="분석 요청">
          <label htmlFor="advisor-question-input" className="adv-label">
            질문
          </label>
          <div className="adv-composer">
            <textarea
              ref={inputRef}
              id="advisor-question-input"
              className="adv-composer__input"
              placeholder="예: 자료구조에서 학생들이 많이 물어본 내용은?"
              value={question}
              maxLength={1000}
              rows={1}
              onChange={(e) => setQuestion(e.target.value)}
              onCompositionStart={() => {
                isComposingRef.current = true
              }}
              onCompositionEnd={() => {
                isComposingRef.current = false
              }}
              onKeyDown={(e) => {
                // Enter는 전송, Shift+Enter는 줄바꿈. 한글 입력 중 글자를 확정하는 Enter는 전송하지 않는다.
                if (e.key !== 'Enter' || e.shiftKey) return
                if (e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229 || isComposingRef.current) return
                e.preventDefault()
                handleAsk()
              }}
            />
            <button
              type="button"
              className="ui-btn ui-btn--primary ui-btn--icon adv-composer__send"
              onClick={() => handleAsk()}
              disabled={isLoading || !question.trim()}
              aria-busy={isLoading}
              aria-label={isLoading ? '분석 중' : '물어보기'}
            >
              {isLoading ? <span className="adv-spinner" aria-hidden="true" /> : <SendIcon />}
            </button>
          </div>

          <div className="adv-filters">
            <div className="adv-filter">
              <span className="adv-label" id="adv-period-label">
                분석 기간
              </span>
              <div className="adv-filter__options" role="group" aria-labelledby="adv-period-label">
                {PERIOD_OPTIONS.map((option) => (
                  <button
                    key={option.label}
                    type="button"
                    className="ui-chip"
                    aria-pressed={days === option.days}
                    onClick={() => setDays(option.days)}
                    disabled={isLoading}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="adv-filter">
              <span className="adv-label" id="adv-example-label">
                예시 질문
              </span>
              <ul className="adv-filter__options" aria-labelledby="adv-example-label">
                {EXAMPLE_QUESTIONS.map((example, i) => (
                  <li key={example}>
                    <button
                      type="button"
                      className={`ui-chip adv-example${askedQuestion === example ? ' is-active' : ''}`}
                      onClick={() => handleExampleClick(example)}
                      disabled={isLoading}
                    >
                      <span className="adv-example__tag">{EXAMPLE_TAGS[i]}</span>
                      {example}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ─── Result area ─── */}
        <section className="adv-result" aria-live="polite" aria-busy={isLoading}>
          {isLoading ? (
            <div className="adv-state">
              <div className="adv-state__row">
                <span className="adv-spinner adv-spinner--accent" aria-hidden="true" />
                <p>
                  <strong>학생 질문 기록을 분석하고 있습니다</strong>
                  <span>질문을 유형별로 묶고 답변을 작성하는 데 시간이 걸릴 수 있어요.</span>
                </p>
              </div>
              <div className="adv-skeleton" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
            </div>
          ) : error ? (
            <div className="adv-error" role="alert">
              <AlertIcon />
              <div>
                <strong>분석하지 못했습니다</strong>
                <p>{error}</p>
              </div>
            </div>
          ) : result ? (
            <>
              <div className="adv-result__head">
                <div className="adv-result__question">
                  <span className="adv-label">질문</span>
                  <h2>{askedQuestion}</h2>
                </div>
                <span className={`ui-badge${status.tone}`}>
                  <span className="ui-badge__dot" />
                  {status.text}
                </span>
              </div>
              {isDemoMode && !hasAsked && (
                <p className="adv-result__hint">아래는 예시 결과입니다. 질문하면 실제 학생 질문 기록을 분석합니다.</p>
              )}

              {/* 주요 수치 */}
              <dl className="adv-stats">
                <div className="adv-stat">
                  <dt>관련 질문</dt>
                  <dd>
                    <span className="adv-stat__value">{result.matched_count}</span>
                    <span className="adv-stat__unit">건</span>
                  </dd>
                  <dd className="adv-stat__sub">
                    전체 {result.total_count}건{matchedShare !== null ? ` 중 ${matchedShare}%` : ''}
                  </dd>
                </div>
                <div className="adv-stat">
                  <dt>질문 유형</dt>
                  <dd>
                    <span className="adv-stat__value">{result.groups.length}</span>
                    <span className="adv-stat__unit">개</span>
                  </dd>
                  <dd className="adv-stat__sub">비슷한 질문끼리 묶음</dd>
                </div>
                <div className="adv-stat">
                  <dt>주제</dt>
                  <dd className="adv-stat__text">{result.topic ?? '전체'}</dd>
                  <dd className="adv-stat__sub">{periodText(result.period_days)}</dd>
                </div>
                <div className="adv-stat">
                  <dt>작업</dt>
                  <dd className="adv-stat__text">{TASK_TITLE[task]}</dd>
                  <dd className="adv-stat__sub">{result.item_count ? `${result.item_count}문항` : 'Claude 분석'}</dd>
                </div>
              </dl>

              <div className={`adv-grid${isGeneration ? ' adv-grid--generation' : ''}`}>
                <article className="ui-card adv-panel adv-panel--answer">
                  <h3 className="adv-panel__title">{TASK_TITLE[task]}</h3>
                  {isGeneration ? (
                    <QuizBody text={result.answer} kind={task as 'quiz' | 'exam'} />
                  ) : (
                    <ReportBody text={result.answer} />
                  )}
                </article>

                <aside className="ui-card adv-panel">
                  <h3 className="adv-panel__title">
                    {isGeneration ? '문항의 근거가 된 학생 질문 유형' : '질문 유형별 건수'}
                  </h3>
                  {result.groups.length > 0 ? (
                    <ol className="adv-groups">
                      {result.groups.map((group, i) => (
                        <li key={`${group.label}-${i}`} className="adv-group">
                          <div className="adv-group__head">
                            <span className="adv-group__rank">{i + 1}</span>
                            <strong className="adv-group__label">{group.label}</strong>
                            <span className="adv-group__count">{group.count}건</span>
                          </div>
                          <div className="adv-group__bar" aria-hidden="true">
                            <span style={{ width: `${(group.count / maxCount) * 100}%` }} />
                          </div>
                          {group.examples.length > 0 && (
                            <ul className="adv-group__examples">
                              {group.examples.map((example, j) => (
                                <li key={j}>“{example}”</li>
                              ))}
                            </ul>
                          )}
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <div className="adv-empty">
                      <strong>관련 학생 질문이 없습니다</strong>
                      <p>분석 기간을 넓히거나 다른 주제로 물어보세요.</p>
                    </div>
                  )}
                </aside>
              </div>
            </>
          ) : null}
        </section>
      </main>
    </div>
  )
}

export default Advisor
