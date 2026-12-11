import { useState } from 'react'
import { Link } from 'react-router-dom'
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

const fmt = (v: Num, digits = 2) => (v === null || v === undefined ? '–' : v.toFixed(digits))
const fmtP = (p: Num) => (p === null ? '–' : p < 0.001 ? '< .001' : p.toFixed(3))

type Tip = { x: number; y: number; text: string } | null

type Bar = { key: string; label: string; value: Num; color: string; tip: string }

function BarList({
  bars,
  max,
  unit,
  digits,
  onTip,
}: {
  bars: Bar[]
  max: number
  unit: string
  digits: number
  onTip: (tip: Tip) => void
}) {
  return (
    <div className="rs-bars" role="list">
      {bars.map((bar) => (
        <div
          key={bar.key}
          className="rs-bar-row"
          role="listitem"
          onMouseMove={(e) => onTip({ x: e.clientX, y: e.clientY, text: bar.tip })}
          onMouseLeave={() => onTip(null)}
        >
          <span className="rs-bar-label">
            <span className="rs-swatch" style={{ background: bar.color }} />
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

  return (
    <div className="rs-container">
      <header className="rs-header">
        <Link to="/" className="rs-logo">
          <span>🍀</span> Four-Leaf
        </Link>
        <span className="rs-header-title">실험 결과</span>
        <nav className="rs-nav">
          <Link to="/chat">AI 튜터</Link>
          <Link to="/advisor">AI 어드바이저</Link>
        </nav>
      </header>

      <main className="rs-main">
        <section className="rs-hero">
          <p className="rs-eyebrow">Evaluation · Experiment Tracking</p>
          <h1>RAG와 LoRA가 답변을 얼마나 바꿨나</h1>
          <p className="rs-sub">
            학생 질문 {results.claude.n_items}문항을 네 가지 조건으로 답하게 하고, 평가자 4명과
            Claude가 채점했습니다. 같은 문항끼리 짝지어 비교했고, 여러 비교를 한 만큼 p값은
            Holm 방식으로 보정했습니다.
          </p>
        </section>

        <section className="rs-tiles" aria-label="핵심 결과">
          <div className="rs-tile">
            <span className="rs-tile-label">정답률 (사람 평가, 전체)</span>
            <span className="rs-tile-value">
              {fmt(base?.correct_pct ?? null, 0)}% → {fmt(serving?.correct_pct ?? null, 0)}%
            </span>
            <span className="rs-tile-note">Base → LoRA + RAG</span>
          </div>
          <div className="rs-tile">
            <span className="rs-tile-label">근거 없는 날조</span>
            <span className="rs-tile-value">
              {fmt(base?.hallucination_pct ?? null, 0)}% → {fmt(serving?.hallucination_pct ?? null, 0)}%
            </span>
            <span className="rs-tile-note">Base → LoRA + RAG</span>
          </div>
          <div className="rs-tile">
            <span className="rs-tile-label">RAG만 붙였을 때 정답률</span>
            <span className="rs-tile-value">{fmt(ragOnly?.correct_pct ?? null, 0)}%</span>
            <span className="rs-tile-note">개선 대부분은 검색(RAG)에서 나왔습니다</span>
          </div>
          <div className="rs-tile">
            <span className="rs-tile-label">평가자 간 일치도 (Fleiss κ)</span>
            <span className="rs-tile-value">{fmt(kappa('response_type'), 2)}</span>
            <span className="rs-tile-note">응답 유형 기준 · 정확성 점수는 {fmt(kappa('accuracy'), 2)}</span>
          </div>
        </section>

        <section className="rs-card">
          <div className="rs-card-head">
            <h2>사람 평가</h2>
            <div className="rs-filter" role="group" aria-label="문항 범위">
              {SCOPES.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  className={scope === s.key ? 'active' : ''}
                  onClick={() => setScope(s.key)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          <div className="rs-grid-2">
            <div>
              <h3>정답 비율 (%)</h3>
              <BarList bars={humanBars('correct_pct')} max={100} unit="%" digits={1} onTip={setTip} />
            </div>
            <div>
              <h3>근거 없는 날조 비율 (%) · 낮을수록 좋음</h3>
              <BarList bars={humanBars('hallucination_pct')} max={100} unit="%" digits={1} onTip={setTip} />
            </div>
          </div>
          <h3>응답 유형 (평가자 다수결, %)</h3>
          <div className="rs-table-wrap">
            <table className="rs-table">
              <thead>
                <tr>
                  <th>조건</th>
                  <th>정확성 (1~5)</th>
                  {OUTCOMES.map((o) => (
                    <th key={o.key}>{o.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {CONDITIONS.map((c) => (
                  <tr key={c}>
                    <td>
                      <span className="rs-swatch" style={{ background: COLOR[c] }} />
                      {LABEL[c]}
                    </td>
                    <td>{fmt(humanScope[c]?.accuracy_mean ?? null)}</td>
                    {OUTCOMES.map((o) => (
                      <td key={o.key}>{fmt(humanScope[c]?.[o.key] ?? null, 1)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rs-card">
          <h2>Claude 자동 채점</h2>
          <p className="rs-note">
            1~5점 척도. 환각률과 ROUGE-L은 0~1입니다. 사람 평가를 보조하는 자동 채점이라 논문의 주 결과는 위
            사람 평가입니다.
          </p>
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
          <div className="rs-table-wrap">
            <table className="rs-table">
              <thead>
                <tr>
                  <th>지표</th>
                  {CONDITIONS.map((c) => (
                    <th key={c}>{LABEL[c]}</th>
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
                      <td>{METRIC_LABEL[m] ?? m}</td>
                      {values.map((v, i) => (
                        <td key={CONDITIONS[i]} className={v === best ? 'rs-best' : ''}>
                          {fmt(v)}
                        </td>
                      ))}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rs-card">
          <h2>가설 검정</h2>
          <p className="rs-note">
            같은 문항끼리 짝지은 차이입니다. 정확성은 paired t / Wilcoxon, 날조 비율은 McNemar 검정이며 p는 Holm
            보정값입니다. 굵은 행은 p &lt; .05입니다.
          </p>
          <div className="rs-grid-2">
            <div className="rs-table-wrap">
              <table className="rs-table">
                <caption>사람 평가 (전체 60문항)</caption>
                <thead>
                  <tr>
                    <th>비교</th>
                    <th>정확성 차이</th>
                    <th>p</th>
                    <th>날조 차이(%p)</th>
                    <th>p</th>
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
                    return (
                      <tr key={contrast}>
                        <td>{CONTRAST_LABEL[contrast]}</td>
                        <td className={(acc?.holm_p ?? 1) < 0.05 ? 'rs-sig' : ''}>{fmt(acc?.mean_diff ?? null)}</td>
                        <td>{fmtP(acc?.holm_p ?? null)}</td>
                        <td className={(hal?.holm_p ?? 1) < 0.05 ? 'rs-sig' : ''}>{fmt(hal?.mean_diff ?? null, 1)}</td>
                        <td>{fmtP(hal?.holm_p ?? null)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div className="rs-table-wrap">
              <table className="rs-table">
                <caption>Claude 종합 점수</caption>
                <thead>
                  <tr>
                    <th>가설</th>
                    <th>평균 차이 [95% CI]</th>
                    <th>dz</th>
                    <th>p</th>
                  </tr>
                </thead>
                <tbody>
                  {results.claude.tests
                    .filter((t) => t.metric === 'Overall Score')
                    .map((t) => (
                      <tr key={t.hypothesis} className={(t.p_holm ?? 1) < 0.05 ? 'rs-sig' : ''}>
                        <td>{HYPOTHESIS_LABEL[t.hypothesis] ?? t.hypothesis}</td>
                        <td>
                          {fmt(t.mean_diff)} [{fmt(t.ci_low)}, {fmt(t.ci_high)}]
                        </td>
                        <td>{fmt(t.cohen_dz)}</td>
                        <td>{fmtP(t.p_holm)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="rs-card">
          <h2>질문 주제별 Claude 종합 점수</h2>
          <p className="rs-note">색이 진할수록 높은 점수(1~5)입니다.</p>
          <div className="rs-table-wrap">
            <table className="rs-table rs-heat">
              <thead>
                <tr>
                  <th>주제</th>
                  {CONDITIONS.map((c) => (
                    <th key={c}>{LABEL[c]}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Object.entries(topics).map(([topic, row]) => (
                  <tr key={topic}>
                    <td>{TOPIC_LABEL[topic] ?? topic}</td>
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
        </section>

        <section className="rs-card">
          <h2>실험 기록</h2>
          <p className="rs-note">
            <code>eval/evaluate.py</code>를 실행할 때마다 조건별 점수가 <code>eval/runs/</code>에 한 건씩 쌓입니다.
            학습 설정이나 프롬프트를 바꾼 뒤 점수가 어떻게 달라졌는지 여기서 비교합니다.
          </p>
          <div className="rs-runs">
            {runs.map((run) => (
              <div key={run.id} className="rs-run">
                <h3>
                  {run.name} <span className="rs-run-date">{run.created_at}</span>
                </h3>
                <BarList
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
              </div>
            ))}
          </div>
          <div className="rs-table-wrap">
            <table className="rs-table">
              <thead>
                <tr>
                  <th>실행</th>
                  <th>날짜</th>
                  <th>문항</th>
                  <th>채점 모델</th>
                  <th>커밋</th>
                  <th>메모</th>
                </tr>
              </thead>
              <tbody>
                {runs.map((run) => (
                  <tr key={run.id}>
                    <td>{run.name}</td>
                    <td>{run.created_at}</td>
                    <td>{run.n_items ?? '–'}</td>
                    <td>{run.judge_model ?? '–'}</td>
                    <td>
                      <code>{run.git_commit ?? '–'}</code>
                    </td>
                    <td>{run.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <pre className="rs-code">{`# four-leaf-AI에서 새 실험을 기록하고 이 페이지에 반영하기
EVAL_RUN_NAME="RAFT 10% e3" python eval/evaluate.py
python eval/tracking.py export --out ../four-leaf-frontend/src/data/results.json`}</pre>
          <p className="rs-note">
            위 사람 평가·가설 검정은 처음 어댑터(v3) 기준이고, 서비스 중인 RAFT 어댑터는 실험 기록의 세 번째 실행(Claude 채점)에만 있습니다. 결과 갱신:{' '}
            {results.generated_at}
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
