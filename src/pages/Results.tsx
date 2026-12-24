import { useState, type ReactNode } from 'react'
import SiteHeader from '../components/SiteHeader.tsx'
import results from '../data/results.json'
import './Results.css'

// 데이터는 four-leaf-AI의 `python eval/tracking.py export`가 만든다.
type Num = number | null
type HumanRow = Record<string, Num>
type Run = {
  id: string
  name: string
  created_at: string
  git_commit: string | null
  n_items: number | null
  judge_model: string | null
  note: string
  conditions: Record<string, Record<string, Num>>
}

const CONDITIONS = results.conditions
// 조건마다 색을 고정한다(색약 검사 통과 순서). 모든 차트에서 같은 조건은 같은 색.
const COLOR: Record<string, string> = {
  'Base Model': 'var(--series-1)',
  'Base Model + RAG': 'var(--series-2)',
  'Base Model + Student LoRA': 'var(--series-3)',
  'Base Model + Student LoRA + RAG': 'var(--series-4)',
}
const LABEL: Record<string, string> = {
  'Base Model': 'Base',
  'Base Model + RAG': 'Base + RAG',
  'Base Model + Student LoRA': 'Base + LoRA',
  'Base Model + Student LoRA + RAG': 'LoRA + RAG (서비스 구성)',
  'Base Model + Professor LoRA': 'Base + 교수자 LoRA',
}
const METRIC_LABEL: Record<string, string> = {
  'Overall Score': '종합',
  Accuracy: '정확성',
  Groundedness: '근거성',
  Completeness: '완결성',
  Usefulness: '유용성',
  'Hallucination Rate': '환각률',
  'ROUGE-L': 'ROUGE-L',
  'Generation Latency (s)': '생성 시간(초)',
}
// 값이 작을수록 좋은 지표
const LOWER_IS_BETTER = new Set(['Hallucination Rate', 'Generation Latency (s)'])
const TOPIC_LABEL: Record<string, string> = {
  registration_and_academic_calendar: '수강신청·학사일정',
  curriculum_and_major: '교육과정·전공',
  graduation_and_student_status: '졸업·학적',
  course_and_student_operations: '수업·학생 운영',
  student_financial_or_travel_support: '장학·지원',
  out_of_scope_abstention: '범위 밖 질문',
}
const HYPOTHESIS_LABEL: Record<string, string> = {
  'RAG effect on Base': 'RAG 효과 (Base+RAG − Base)',
  'Student LoRA effect without RAG': 'LoRA 효과 (Base+LoRA − Base)',
  'Student LoRA + RAG vs Base': '결합 효과 (LoRA+RAG − Base)',
  'RAG x Student LoRA interaction': 'RAG × LoRA 상호작용',
}
const CONTRAST_LABEL: Record<string, string> = {
  'RAG - Base': 'Base+RAG − Base',
  'StudentLoRA - Base': 'Base+LoRA − Base',
  'StudentLoRA_RAG - RAG': 'LoRA+RAG − Base+RAG',
  'StudentLoRA_RAG - StudentLoRA': 'LoRA+RAG − Base+LoRA',
  'RAG - StudentLoRA': 'Base+RAG − Base+LoRA',
}
const SCOPES = [
  { key: 'all', label: '전체 60문항' },
  { key: 'in_scope', label: '답이 있는 50문항' },
  { key: 'out_of_scope', label: '범위 밖 10문항' },
] as const
const OUTCOMES = [
  { key: 'correct_pct', label: '정답' },
  { key: 'abstain_pct', label: '답변 유보' },
  { key: 'other_semester_pct', label: '다른 학기 정보' },
  { key: 'hallucination_pct', label: '근거 없는 날조' },
  { key: 'no_majority_pct', label: '평가자 의견 갈림' },
] as const

const SIG_LEVEL = 0.05

const fmt = (v: Num, digits = 2) => (v === null || v === undefined ? '–' : v.toFixed(digits))
const fmtP = (p: Num) => (p === null ? '–' : p < 0.001 ? '< .001' : p.toFixed(3))
// 차이 값: 양수에 +, 음수는 수학 기호 −로 표시(자릿수는 fmt와 같음)
const fmtDiff = (v: Num, digits = 2) => {
  if (v === null || v === undefined) return '–'
  const text = Math.abs(v).toFixed(digits)
  if (Number(text) === 0) return text
  return `${v > 0 ? '+' : '−'}${text}`
}

// 음수만 수학 기호 −로 표시(효과 크기 dz, 신뢰구간 경계)
const fmtSigned = (v: Num, digits = 2) => fmt(v, digits).replace(/^-/, '−')

type Tip = { x: number; y: number; text: string } | null

type Bar = { key: string; label: string; value: Num; color: string; tip: string }

// 좋은 방향 표시: 색에 기대지 않고 화살표와 글로 알린다.
function Direction({ lower }: { lower?: boolean }) {
  return (
    <span className={`rs-direction${lower ? ' rs-direction--lower' : ''}`}>
      <span aria-hidden="true">{lower ? '↓' : '↑'}</span>
      {lower ? '낮을수록 좋음' : '높을수록 좋음'}
    </span>
  )
}

// 유의성 판정(Holm 보정 p 기준). 유의하지 않으면 회색 글자로만 둔다.
function Significance({ p }: { p: Num }) {
  if (p === null) return <span className="rs-sig rs-sig--na">–</span>
  return p < SIG_LEVEL ? (
    <span className="rs-sig rs-sig--yes">유의</span>
  ) : (
    <span className="rs-sig rs-sig--no">n.s.</span>
  )
}

function Swatch({ color }: { color: string }) {
  return <span className="rs-swatch" style={{ background: color }} aria-hidden="true" />
}

function BarList({
  bars,
  max,
  unit,
  digits,
  onTip,
  compact = false,
}: {
  bars: Bar[]
  max: number
  unit: string
  digits: number
  onTip: (tip: Tip) => void
  compact?: boolean
}) {
  return (
    <div className={`rs-bars${compact ? ' rs-bars--compact' : ''}`} role="list">
      {bars.map((bar) => (
        <div
          key={bar.key}
          className="rs-bar-row"
          role="listitem"
          onMouseMove={(e) => onTip({ x: e.clientX, y: e.clientY, text: bar.tip })}
          onMouseLeave={() => onTip(null)}
        >
          <span className="rs-bar-label">
            <Swatch color={bar.color} />
            {bar.label}
          </span>
          <span className="rs-bar-track">
            <span
              className="rs-bar-fill"
              style={{
                width: `${bar.value === null ? 0 : Math.max(0.5, (bar.value / max) * 100)}%`,
                background: bar.color,
              }}
            />
          </span>
          <span className="rs-bar-value">
            {fmt(bar.value, digits)}
            {bar.value === null ? '' : unit}
          </span>
        </div>
      ))}
    </div>
  )
}

function SectionHead({ id, title, children, aside }: { id: string; title: string; children?: ReactNode; aside?: ReactNode }) {
  return (
    <div className="rs-section__head">
      <div className="rs-section__titles">
        <h2 id={id}>{title}</h2>
        {children && <p className="rs-note">{children}</p>}
      </div>
      {aside}
    </div>
  )
}

function Results() {
  const [scope, setScope] = useState<(typeof SCOPES)[number]['key']>('all')
  const [tip, setTip] = useState<Tip>(null)
  const human = results.human.summary as unknown as Record<string, Record<string, HumanRow>>
  const claude = results.claude.overall as unknown as Record<string, Record<string, Num>>
  const topics = results.claude.topics as unknown as Record<string, Record<string, Num>>
  const runs = results.runs as unknown as Run[]
  const humanScope = human[scope] ?? {}
  const kappa = (metric: string) =>
    results.human.agreement.find((a) => a.metric === metric)?.value ?? null

  const humanBars = (field: string): Bar[] =>
    CONDITIONS.map((c) => ({
      key: c,
      label: LABEL[c],
      value: humanScope[c]?.[field] ?? null,
      color: COLOR[c],
      tip: `${LABEL[c]} · ${fmt(humanScope[c]?.[field] ?? null, 1)}% (${humanScope[c]?.n_items ?? '–'}문항)`,
    }))

  const base = human.all?.['Base Model']
  const serving = human.all?.['Base Model + Student LoRA + RAG']
  const ragOnly = human.all?.['Base Model + RAG']

  const claudeTests = results.claude.tests.filter((t) => t.metric === 'Overall Score')
  // 신뢰구간 그림의 가로 범위: 0과 모든 구간을 포함하도록
  const ciMin = Math.min(0, ...claudeTests.map((t) => t.ci_low ?? 0))
  const ciMax = Math.max(0, ...claudeTests.map((t) => t.ci_high ?? 0))
  const ciPos = (v: number) => ((v - ciMin) / (ciMax - ciMin || 1)) * 100

  const scopeLabel = SCOPES.find((s) => s.key === scope)?.label

  return (
    <div className="rs-container">
      <SiteHeader />

      <main className="rs-main">
        {/* ─── Heading ─── */}
        <header className="rs-head">
          <p className="ui-eyebrow">실험 결과 · Evaluation</p>
          <h1>RAG와 LoRA가 답변을 얼마나 바꿨나</h1>
          <p className="rs-head__desc">
            학생 질문 {results.claude.n_items}문항을 네 가지 조건으로 답하게 하고, 평가자 4명과 Claude가
            채점했습니다. 같은 문항끼리 짝지어 비교했고, 여러 비교를 한 만큼 p값은 Holm 방식으로 보정했습니다.
          </p>
          <dl className="rs-conditions">
            <div>
              <dt>평가 문항</dt>
              <dd>{results.claude.n_items}문항</dd>
            </div>
            <div>
              <dt>채점</dt>
              <dd>평가자 4명 · Claude</dd>
            </div>
            <div>
              <dt>p값 보정</dt>
              <dd>Holm</dd>
            </div>
            <div className="rs-conditions__legend">
              <dt>비교 조건</dt>
              <dd>
                <ul className="rs-legend">
                  {CONDITIONS.map((c) => (
                    <li key={c}>
                      <Swatch color={COLOR[c]} />
                      {LABEL[c]}
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>
        </header>

        {/* ─── Key results ─── */}
        <section aria-labelledby="rs-key-title">
          <h2 id="rs-key-title" className="sr-only">
            핵심 결과
          </h2>
          <dl className="rs-tiles">
            <div className="rs-tile">
              <dt>
                정답률 <span className="rs-tile__scope">사람 평가, 전체</span>
              </dt>
              <dd className="rs-tile__value">
                {fmt(base?.correct_pct ?? null, 0)}%<span className="rs-tile__arrow">→</span>
                <strong>{fmt(serving?.correct_pct ?? null, 0)}%</strong>
              </dd>
              <dd className="rs-tile__note">
                Base → LoRA + RAG · <Direction />
              </dd>
            </div>
            <div className="rs-tile">
              <dt>근거 없는 날조</dt>
              <dd className="rs-tile__value">
                {fmt(base?.hallucination_pct ?? null, 0)}%<span className="rs-tile__arrow">→</span>
                <strong>{fmt(serving?.hallucination_pct ?? null, 0)}%</strong>
              </dd>
              <dd className="rs-tile__note">
                Base → LoRA + RAG · <Direction lower />
              </dd>
            </div>
            <div className="rs-tile">
              <dt>RAG만 붙였을 때 정답률</dt>
              <dd className="rs-tile__value">
                <strong>{fmt(ragOnly?.correct_pct ?? null, 0)}%</strong>
              </dd>
              <dd className="rs-tile__note">개선 대부분은 검색(RAG)에서 나왔습니다</dd>
            </div>
            <div className="rs-tile">
              <dt>평가자 간 일치도 (Fleiss κ)</dt>
              <dd className="rs-tile__value">
                <strong>{fmt(kappa('response_type'), 2)}</strong>
              </dd>
              <dd className="rs-tile__note">응답 유형 기준 · 정확성 점수는 {fmt(kappa('accuracy'), 2)}</dd>
            </div>
          </dl>
        </section>

        {/* ─── Human evaluation ─── */}
        <section className="rs-section" aria-labelledby="rs-human-title">
          <SectionHead
            id="rs-human-title"
            title="사람 평가"
            aside={
              <div className="rs-filter">
                <span className="rs-filter__label" id="rs-scope-label">
                  평가 범위
                </span>
                <div className="rs-filter__options" role="group" aria-labelledby="rs-scope-label">
                  {SCOPES.map((s) => (
                    <button
                      key={s.key}
                      type="button"
                      className="ui-chip"
                      aria-pressed={scope === s.key}
                      onClick={() => setScope(s.key)}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            }
          >
            평가자 4명의 채점입니다. 논문의 주 결과입니다.
          </SectionHead>

          <div className="rs-charts">
            <figure className="rs-panel">
              <figcaption className="rs-panel__head">
                <h3>정답 비율 (%)</h3>
                <Direction />
              </figcaption>
              <BarList bars={humanBars('correct_pct')} max={100} unit="%" digits={1} onTip={setTip} />
            </figure>
            <figure className="rs-panel">
              <figcaption className="rs-panel__head">
                <h3>근거 없는 날조 비율 (%)</h3>
                <Direction lower />
              </figcaption>
              <BarList bars={humanBars('hallucination_pct')} max={100} unit="%" digits={1} onTip={setTip} />
            </figure>
          </div>

          <div className="rs-panel">
            <div className="rs-panel__head">
              <h3>응답 유형 (평가자 다수결, %)</h3>
              <span className="rs-panel__meta">{scopeLabel}</span>
            </div>
            <div className="rs-table-wrap">
              <table className="rs-table">
                <thead>
                  <tr>
                    <th scope="col">조건</th>
                    <th scope="col">정확성 (1~5)</th>
                    {OUTCOMES.map((o) => (
                      <th scope="col" key={o.key}>
                        {o.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {CONDITIONS.map((c) => (
                    <tr key={c}>
                      <th scope="row">
                        <Swatch color={COLOR[c]} />
                        {LABEL[c]}
                      </th>
                      <td>{fmt(humanScope[c]?.accuracy_mean ?? null)}</td>
                      {OUTCOMES.map((o) => (
                        <td key={o.key}>{fmt(humanScope[c]?.[o.key] ?? null, 1)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ─── Claude judge ─── */}
        <section className="rs-section" aria-labelledby="rs-claude-title">
          <SectionHead id="rs-claude-title" title="Claude 자동 채점">
            1~5점 척도. 환각률과 ROUGE-L은 0~1입니다. 사람 평가를 보조하는 자동 채점이라 논문의 주 결과는 위
            사람 평가입니다.
          </SectionHead>

          <div className="rs-charts rs-charts--claude">
            <figure className="rs-panel">
              <figcaption className="rs-panel__head">
                <h3>종합 점수 (1~5)</h3>
                <Direction />
              </figcaption>
              <BarList
                bars={CONDITIONS.map((c) => ({
                  key: c,
                  label: LABEL[c],
                  value: claude[c]?.['Overall Score'] ?? null,
                  color: COLOR[c],
                  tip: `${LABEL[c]} · 종합 ${fmt(claude[c]?.['Overall Score'] ?? null)}점`,
                }))}
                max={5}
                unit="점"
                digits={2}
                onTip={setTip}
              />
            </figure>

            <div className="rs-panel">
              <div className="rs-panel__head">
                <h3>지표별 점수</h3>
                <span className="rs-panel__meta">
                  <span className="rs-best-key">굵은 값</span> = 지표별 가장 좋은 조건
                </span>
              </div>
              <div className="rs-table-wrap">
                <table className="rs-table">
                  <thead>
                    <tr>
                      <th scope="col">지표</th>
                      {CONDITIONS.map((c) => (
                        <th scope="col" key={c}>
                          <Swatch color={COLOR[c]} />
                          {LABEL[c]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {results.metrics.map((m) => {
                      const values = CONDITIONS.map((c) => claude[c]?.[m] ?? null)
                      const valid = values.filter((v): v is number => v !== null)
                      const best = LOWER_IS_BETTER.has(m) ? Math.min(...valid) : Math.max(...valid)
                      return (
                        <tr key={m}>
                          <th scope="row">
                            {METRIC_LABEL[m] ?? m}
                            <span
                              className="rs-metric-dir"
                              aria-label={LOWER_IS_BETTER.has(m) ? '낮을수록 좋음' : '높을수록 좋음'}
                            >
                              {LOWER_IS_BETTER.has(m) ? '↓' : '↑'}
                            </span>
                          </th>
                          {values.map((v, i) => (
                            <td key={CONDITIONS[i]} className={v === best ? 'rs-best' : undefined}>
                              {fmt(v)}
                              {v === best && <span className="sr-only"> (가장 좋음)</span>}
                            </td>
                          ))}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* ─── Hypothesis tests ─── */}
        <section className="rs-section" aria-labelledby="rs-test-title">
          <SectionHead id="rs-test-title" title="가설 검정">
            같은 문항끼리 짝지은 차이입니다. 정확성은 paired t / Wilcoxon, 날조 비율은 McNemar 검정이며 p는 Holm
            보정값입니다. Holm 보정 p &lt; .05이면 ‘유의’, 아니면 ‘n.s.’(유의하지 않음)로 표시합니다.
          </SectionHead>

          <div className="rs-panel">
            <div className="rs-panel__head">
              <h3>사람 평가 (전체 60문항)</h3>
              <span className="rs-panel__meta">차이 = 앞 조건 − 뒤 조건</span>
            </div>
            <div className="rs-table-wrap">
              <table className="rs-table rs-table--tests">
                <thead>
                  <tr className="rs-table__group">
                    <th scope="col" rowSpan={2}>
                      비교
                    </th>
                    <th scope="colgroup" colSpan={3}>
                      정확성 (1~5점)
                    </th>
                    <th scope="colgroup" colSpan={3}>
                      근거 없는 날조 (%p)
                    </th>
                  </tr>
                  <tr>
                    <th scope="col">차이</th>
                    <th scope="col">Holm p</th>
                    <th scope="col">판정</th>
                    <th scope="col">차이</th>
                    <th scope="col">Holm p</th>
                    <th scope="col">판정</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.keys(CONTRAST_LABEL).map((contrast) => {
                    const find = (metric: string) =>
                      results.human.tests.find(
                        (t) => t.scope === 'all' && t.metric === metric && t.contrast === contrast,
                      )
                    const acc = find('accuracy')
                    const hal = find('hallucination')
                    const accSig = (acc?.holm_p ?? 1) < SIG_LEVEL
                    const halSig = (hal?.holm_p ?? 1) < SIG_LEVEL
                    return (
                      <tr key={contrast}>
                        <th scope="row">{CONTRAST_LABEL[contrast]}</th>
                        <td className={accSig ? 'rs-strong' : 'rs-muted'}>{fmtDiff(acc?.mean_diff ?? null)}</td>
                        <td className={accSig ? undefined : 'rs-muted'}>{fmtP(acc?.holm_p ?? null)}</td>
                        <td className="rs-group-end">
                          <Significance p={acc?.holm_p ?? null} />
                        </td>
                        <td className={halSig ? 'rs-strong' : 'rs-muted'}>{fmtDiff(hal?.mean_diff ?? null, 1)}</td>
                        <td className={halSig ? undefined : 'rs-muted'}>{fmtP(hal?.holm_p ?? null)}</td>
                        <td>
                          <Significance p={hal?.holm_p ?? null} />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rs-panel">
            <div className="rs-panel__head">
              <h3>Claude 종합 점수</h3>
              <span className="rs-panel__meta">막대 = 95% 신뢰구간, 점 = 평균 차이, 세로선 = 0</span>
            </div>
            <div className="rs-table-wrap">
              <table className="rs-table rs-table--tests">
                <thead>
                  <tr>
                    <th scope="col">가설</th>
                    <th scope="col">평균 차이</th>
                    <th scope="col">95% CI</th>
                    <th scope="col" className="rs-ci-col">
                      <span className="sr-only">신뢰구간 그림</span>
                    </th>
                    <th scope="col">dz</th>
                    <th scope="col">Holm p</th>
                    <th scope="col">판정</th>
                  </tr>
                </thead>
                <tbody>
                  {claudeTests.map((t) => {
                    const sig = (t.p_holm ?? 1) < SIG_LEVEL
                    return (
                      <tr key={t.hypothesis}>
                        <th scope="row">{HYPOTHESIS_LABEL[t.hypothesis] ?? t.hypothesis}</th>
                        <td className={sig ? 'rs-strong' : 'rs-muted'}>{fmtDiff(t.mean_diff)}</td>
                        <td className="rs-muted">
                          [{fmtSigned(t.ci_low)}, {fmtSigned(t.ci_high)}]
                        </td>
                        <td className="rs-ci-col" aria-hidden="true">
                          {t.ci_low !== null && t.ci_high !== null && t.mean_diff !== null && (
                            <span className={`rs-ci${sig ? ' is-sig' : ''}`}>
                              <span className="rs-ci__zero" style={{ left: `${ciPos(0)}%` }} />
                              <span
                                className="rs-ci__range"
                                style={{ left: `${ciPos(t.ci_low)}%`, width: `${ciPos(t.ci_high) - ciPos(t.ci_low)}%` }}
                              />
                              <span className="rs-ci__dot" style={{ left: `${ciPos(t.mean_diff)}%` }} />
                            </span>
                          )}
                        </td>
                        <td className={sig ? undefined : 'rs-muted'}>{fmtSigned(t.cohen_dz)}</td>
                        <td className={sig ? undefined : 'rs-muted'}>{fmtP(t.p_holm)}</td>
                        <td>
                          <Significance p={t.p_holm} />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ─── Topics ─── */}
        <section className="rs-section" aria-labelledby="rs-topic-title">
          <SectionHead id="rs-topic-title" title="질문 주제별 Claude 종합 점수">
            색이 진할수록 높은 점수(1~5)입니다.
          </SectionHead>
          <div className="rs-panel">
            <div className="rs-table-wrap">
              <table className="rs-table rs-heat">
                <thead>
                  <tr>
                    <th scope="col">주제</th>
                    {CONDITIONS.map((c) => (
                      <th scope="col" key={c}>
                        <Swatch color={COLOR[c]} />
                        {LABEL[c]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(topics).map(([topic, row]) => (
                    <tr key={topic}>
                      <th scope="row">{TOPIC_LABEL[topic] ?? topic}</th>
                      {CONDITIONS.map((c) => {
                        const v = row[c] ?? null
                        const level = v === null ? 0 : Math.round(((v - 1) / 4) * 6)
                        return (
                          <td key={c} className={`rs-heat-${level}`}>
                            {fmt(v)}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ─── Experiment runs ─── */}
        <section className="rs-section" aria-labelledby="rs-run-title">
          <SectionHead id="rs-run-title" title="실험 기록">
            <code>eval/evaluate.py</code>를 실행할 때마다 조건별 점수가 <code>eval/runs/</code>에 한 건씩
            쌓입니다. 학습 설정이나 프롬프트를 바꾼 뒤 점수가 어떻게 달라졌는지 여기서 비교합니다.
          </SectionHead>

          <div className="rs-runs">
            {runs.map((run) => (
              <figure key={run.id} className="rs-panel">
                <figcaption className="rs-panel__head">
                  <h3>{run.name}</h3>
                  <span className="rs-panel__meta">{run.created_at}</span>
                </figcaption>
                <BarList
                  compact
                  bars={CONDITIONS.map((c) => ({
                    key: c,
                    label: LABEL[c],
                    value: run.conditions[c]?.['Overall Score'] ?? null,
                    color: COLOR[c],
                    tip: `${run.name} · ${LABEL[c]} · 종합 ${fmt(run.conditions[c]?.['Overall Score'] ?? null)}점`,
                  }))}
                  max={5}
                  unit="점"
                  digits={2}
                  onTip={setTip}
                />
              </figure>
            ))}
          </div>

          <div className="rs-panel">
            <div className="rs-table-wrap">
              <table className="rs-table rs-table--runs">
                <thead>
                  <tr>
                    <th scope="col">실행</th>
                    <th scope="col">날짜</th>
                    <th scope="col">문항</th>
                    <th scope="col">채점 모델</th>
                    <th scope="col">커밋</th>
                    <th scope="col">메모</th>
                  </tr>
                </thead>
                <tbody>
                  {runs.map((run) => (
                    <tr key={run.id}>
                      <th scope="row">{run.name}</th>
                      <td>{run.created_at}</td>
                      <td>{run.n_items ?? '–'}</td>
                      <td>{run.judge_model ?? '–'}</td>
                      <td>
                        <code>{run.git_commit ?? '–'}</code>
                      </td>
                      <td className="rs-note-cell">{run.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <pre className="ui-code rs-code">
            <span className="ui-code__muted"># four-leaf-AI에서 새 실험을 기록하고 이 페이지에 반영하기</span>
            {`
EVAL_RUN_NAME="RAFT 10% e3" python eval/evaluate.py
python eval/tracking.py export --out ../four-leaf-frontend/src/data/results.json`}
          </pre>
          <p className="rs-note rs-footnote">
            위 사람 평가·가설 검정은 처음 어댑터(v3) 기준이고, 서비스 중인 RAFT 어댑터는 실험 기록의 세 번째
            실행(Claude 채점)에만 있습니다. 결과 갱신: {results.generated_at}
          </p>
        </section>
      </main>

      {tip && (
        <div className="rs-tooltip" style={{ left: tip.x + 12, top: tip.y + 12 }} role="status">
          {tip.text}
        </div>
      )}
    </div>
  )
}

export default Results
