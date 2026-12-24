import { Link } from 'react-router-dom'
import Logo from './components/Logo.tsx'
import SiteHeader from './components/SiteHeader.tsx'
import './App.css'

const GITHUB_ORG = 'https://github.com/CapstoneDesignProject1-team9'

const LANDING_SECTIONS = [
  { href: '#features', label: '기능' },
  { href: '#pipeline', label: '파이프라인' },
  { href: '#architecture', label: '아키텍처' },
  { href: '#get-started', label: '시작하기' },
]

const TRACKS = [
  {
    audience: '학생용',
    title: 'AI 튜터',
    model: 'Llama 3.1 8B · RAFT LoRA',
    desc: '학과 공지와 강의계획서에서 근거를 찾아 답하고, 어떤 공지를 참고했는지 같이 보여 줍니다.',
    points: [
      '수강신청, 졸업요건, 장학금 같은 학사 질문',
      '"27년 2월 졸업예정자", "2023학번"처럼 물어도 맞는 학기 공지를 찾음',
      '학기나 분반이 애매하면 버튼으로 다시 물어봄',
      'Llama 3.1 8B를 공지 데이터로 LoRA 학습(RAFT)',
    ],
    to: '/chat',
    cta: 'AI 튜터 체험하기',
  },
  {
    audience: '교수용',
    title: 'AI 어드바이저',
    model: 'Claude',
    desc: '튜터에 쌓인 최근 4개월 학생 질문을 Claude가 읽고, 교수님 질문에 답합니다.',
    points: [
      '과목별로 어떤 질문이 몇 건 나왔는지',
      '학생들이 특히 헷갈려하는 부분',
      '한 학기 질문을 정리한 리포트',
      '학생 질문을 바탕으로 만든 퀴즈·시험문제',
    ],
    to: '/advisor',
    cta: '어드바이저 리포트 보기',
  },
]

const PIPELINE = [
  {
    title: 'Data Crawling',
    tech: 'BeautifulSoup + Tesseract OCR',
    desc: '학부 공지사항과 강의계획서를 크롤링했습니다. 이미지로 올라온 공지는 OCR로 글자를 뽑았고, OCR이 깨진 졸업요건 공지는 직접 옮겨 적었습니다.',
  },
  {
    title: 'Data Generation',
    tech: 'Claude API 생성 · 자동 검수',
    desc: '모은 공지를 보고 Claude가 학생이 물을 법한 질문과 답을 만들고, 다른 모델이 한 번 더 검수했습니다.',
  },
  {
    title: 'Fine-Tuning',
    tech: 'Llama 3.1 8B + RAFT LoRA',
    desc: '질문에 정답 공지와 관계없는 공지를 섞어 넣고 학습시켰습니다(RAFT, LoRA rank 16). 결과는 Base+RAG와 비교해 평가했습니다.',
  },
  {
    title: 'RAG Serving',
    tech: 'FastAPI + ChromaDB + vLLM',
    desc: '벡터 검색(BGE-M3)과 키워드 검색(BM25) 결과를 합친 뒤 질문한 학기의 공지만 남깁니다. 답변 생성은 Modal GPU의 vLLM에서 돌아갑니다.',
  },
  {
    title: 'Live Demo',
    tech: 'React + Spring Boot',
    desc: '이 홈페이지에서 튜터와 어드바이저를 바로 써 볼 수 있습니다.',
  },
]

const ROUTES = [
  { path: '/', name: 'Frontend', tech: 'React 19 + Vite 8', port: ':3000' },
  { path: '/api/', name: 'Backend', tech: 'Spring Boot 3', port: ':8080' },
  { path: '/ai/', name: 'AI 서비스', tech: 'FastAPI', port: ':8000', note: 'ChromaDB 내장' },
]

const TECH_STACK = [
  { area: 'Frontend', name: 'React 19', desc: 'TypeScript + Vite 8' },
  { area: 'Backend', name: 'Spring Boot 3.3', desc: 'Java 21 + JPA' },
  { area: 'AI 서비스', name: 'FastAPI', desc: 'LangChain + 하이브리드 RAG' },
  { area: '모델', name: 'Llama 3.1 8B', desc: 'RAFT LoRA · Modal vLLM' },
  { area: '검색', name: 'ChromaDB', desc: 'BGE-M3 + BM25' },
  { area: '데이터베이스', name: 'PostgreSQL 16', desc: '사용자 데이터 영속화' },
  { area: '인프라', name: 'AWS EC2', desc: 'ECR + Docker Compose' },
  { area: 'CI/CD', name: 'GitHub Actions', desc: '4-Repo CI/CD' },
]

const REPOS = [
  { label: 'AI', href: `${GITHUB_ORG}/four-leaf-AI` },
  { label: 'Backend', href: `${GITHUB_ORG}/four-leaf-backend` },
  { label: 'Frontend', href: `${GITHUB_ORG}/four-leaf-frontend` },
  { label: 'Infra', href: `${GITHUB_ORG}/four-leaf-infra` },
]

function ArrowIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  )
}

function App() {
  return (
    <>
      <SiteHeader
        overlay
        sections={LANDING_SECTIONS}
        actions={
          <a className="ui-btn ui-btn--secondary ui-btn--sm" href={GITHUB_ORG} target="_blank" rel="noopener noreferrer">
            GitHub ↗
          </a>
        }
      />

      <main>
        {/* ─── Hero ─── */}
        <section className="lp-hero" id="hero">
          <div className="container">
            <span className="ui-badge lp-hero__badge">
              <span className="ui-badge__dot" />
              경북대 컴퓨터학부 · 캡스톤디자인프로젝트1 9팀
            </span>

            <h1 className="lp-hero__title">
              <span className="lp-keep">공지 찾느라 헤매지 말고</span>
              <br />
              <span className="lp-keep">
                <em>네잎</em>에게 물어보세요.
              </span>
            </h1>

            <p className="lp-hero__lead">
              컴퓨터학부 공지와 강의계획서를 읽고 답해 주는 챗봇입니다.{' '}
              <span className="lp-keep">교수님은 학생들이 어떤 질문을 많이 했는지 확인할 수 있어요.</span>
            </p>

            <div className="lp-hero__actions">
              <Link to="/chat" className="ui-btn ui-btn--primary ui-btn--lg">
                AI 튜터에게 질문하기
                <ArrowIcon />
              </Link>
              <Link to="/advisor" className="ui-btn ui-btn--secondary ui-btn--lg">
                교수자용 어드바이저
              </Link>
              <a href="#get-started" className="ui-btn ui-btn--ghost ui-btn--lg">
                로컬에서 실행하기
              </a>
            </div>

            {/* 실제 튜터 화면을 줄인 미리보기. 입력창을 누르면 튜터로 이동한다. */}
            <figure className="lp-preview">
              <div className="lp-preview__bar">
                <span className="lp-preview__title">
                  <Logo size={14} className="lp-preview__logo" />
                  AI 튜터
                </span>
                <span className="ui-badge">Llama 3.1 8B</span>
              </div>

              <div className="lp-preview__body">
                <p className="lp-preview__user">2023학번 심컴 졸업학점 몇 학점이야?</p>

                <div className="lp-preview__answer">
                  <span className="lp-preview__avatar" aria-hidden="true">
                    <Logo size={14} />
                  </span>
                  <div>
                    <p className="lp-preview__meta">공지 5건 참고</p>
                    <p>
                      2023학번 심컴은 총 <strong>140학점</strong> 이상이에요. 공학전공 60학점(설계 14학점)
                      포함입니다.
                    </p>
                    <p className="lp-preview__sources">
                      <span>참고 문서</span>
                      <span className="lp-preview__source">공지 · 심화컴퓨터공학프로그램 졸업요건</span>
                    </p>
                  </div>
                </div>
              </div>

              <Link to="/chat" className="lp-preview__input">
                <span>AI 튜터에게 직접 질문해 보세요</span>
                <span className="lp-preview__send" aria-hidden="true">
                  <ArrowIcon />
                </span>
              </Link>
              <figcaption className="sr-only">AI 튜터 대화 예시</figcaption>
            </figure>
          </div>
        </section>

        {/* ─── Features: 2-Track ─── */}
        <section className="lp-section" id="features">
          <div className="container">
            <header className="lp-section__head">
              <p className="ui-eyebrow">2-Track Service</p>
              <h2 className="ui-heading ui-heading--lg">
                <span className="lp-keep">학생에게는 AI 튜터,</span>{' '}
                <span className="lp-keep">교수에게는 AI 어드바이저.</span>
              </h2>
              <p className="ui-lead">학생은 수강신청 일정이나 졸업요건을 묻고, 교수는 학생들이 남긴 질문을 모아서 봅니다.</p>
            </header>

            <div className="lp-tracks">
              {TRACKS.map((track) => (
                <article key={track.to} className="ui-card lp-track">
                  <div className="lp-track__top">
                    <span className="lp-track__audience">{track.audience}</span>
                    <span className="ui-badge">{track.model}</span>
                  </div>
                  <h3 className="lp-track__title">{track.title}</h3>
                  <p className="ui-card__desc">{track.desc}</p>
                  <ul className="lp-track__points">
                    {track.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                  <div className="lp-track__footer">
                    <Link to={track.to} className="ui-btn ui-btn--secondary">
                      {track.cta}
                      <ArrowIcon />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ─── Pipeline ─── */}
        <section className="lp-section" id="pipeline">
          <div className="container">
            <header className="lp-section__head">
              <p className="ui-eyebrow">End-to-End AI Pipeline</p>
              <h2 className="ui-heading ui-heading--lg">
                <span className="lp-keep">데이터 수집부터 서빙까지</span>{' '}
                <span className="lp-keep">직접 만들었습니다.</span>
              </h2>
              <p className="ui-lead">
                공지를 모으고, 학습 데이터를 만들고, 모델을 학습시켜 서버에 올리는 과정을 팀에서 하나씩 구현했습니다.
              </p>
            </header>

            <ol className="lp-pipeline">
              {PIPELINE.map((step, i) => (
                <li key={step.title} className="lp-step">
                  <span className="lp-step__marker">{String(i + 1).padStart(2, '0')}</span>
                  <h3 className="lp-step__title">{step.title}</h3>
                  <p className="lp-step__tech">{step.tech}</p>
                  <p className="lp-step__desc">{step.desc}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ─── Architecture ─── */}
        <section className="lp-section" id="architecture">
          <div className="container">
            <header className="lp-section__head">
              <p className="ui-eyebrow">System Architecture</p>
              <h2 className="ui-heading ui-heading--lg">
                <span className="lp-keep">서비스는 AWS EC2에,</span>{' '}
                <span className="lp-keep">모델은 Modal에 올렸습니다.</span>
              </h2>
              <p className="ui-lead">
                저장소는 AI, 백엔드, 프런트엔드, 인프라 4개로 나눴습니다. main에 머지하면 GitHub Actions가 이미지를
                빌드해 EC2에 배포합니다.
              </p>
            </header>

            <figure className="lp-arch" aria-label="시스템 구조도">
              <div className="lp-arch__zone">
                <div className="lp-arch__zone-head">
                  <strong>AWS EC2</strong>
                  <span>Ubuntu · Docker Compose</span>
                </div>

                <div className="lp-arch__proxy">
                  <strong>Nginx 1.27</strong>
                  <span>리버스 프록시</span>
                </div>

                <ul className="lp-arch__services">
                  {ROUTES.map((route) => (
                    <li key={route.path} className="lp-arch__node">
                      <code className="lp-arch__route">{route.path}</code>
                      <strong>{route.name}</strong>
                      <span className="lp-arch__tech">
                        {route.tech}
                        <span className="lp-arch__port">{route.port}</span>
                      </span>
                      {route.note && <span className="lp-arch__note">{route.note}</span>}
                    </li>
                  ))}
                </ul>

                <div className="lp-arch__store">
                  <strong>PostgreSQL 16</strong>
                  <span>사용자 데이터</span>
                </div>
              </div>

              <div className="lp-arch__below">
                <div className="lp-arch__link">
                  <span>OpenAI 호환 API 호출</span>
                </div>
                <div className="lp-arch__zone lp-arch__zone--modal">
                  <div className="lp-arch__zone-head">
                    <strong>Modal</strong>
                    <span>서버리스 GPU · LLM 추론</span>
                  </div>
                  <ul className="lp-arch__modal-list">
                    <li>vLLM으로 Llama 3.1 8B + LoRA 어댑터 서빙</li>
                    <li>요청이 들어올 때만 GPU 컨테이너 기동</li>
                  </ul>
                </div>
              </div>
            </figure>

            <h3 className="lp-subheading">기술 스택</h3>
            <ul className="lp-stack">
              {TECH_STACK.map((tech) => (
                <li key={tech.name} className="lp-stack__item">
                  <span className="lp-stack__area">{tech.area}</span>
                  <strong className="lp-stack__name">{tech.name}</strong>
                  <span className="lp-stack__desc">{tech.desc}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ─── Getting Started ─── */}
        <section className="lp-section" id="get-started">
          <div className="container container--narrow">
            <header className="lp-section__head">
              <p className="ui-eyebrow">Getting Started</p>
              <h2 className="ui-heading ui-heading--lg">로컬에서 실행하기</h2>
              <p className="ui-lead">
                저장소 네 개를 같은 폴더에 클론하면 infra의 Docker Compose로 전체 서비스를 한 번에 띄울 수 있습니다.
                서비스별로 따로 실행하는 방법은 각 저장소 README에 있습니다.
              </p>
            </header>

            {/* four-leaf-infra/docker-compose.dev.yml과 각 저장소 README(main) 기준 */}
            <ol className="lp-steps">
              <li className="lp-steps__item">
                <h3 className="lp-steps__title">저장소 4개를 같은 폴더에 클론</h3>
                <pre className="ui-code">
                  <span className="ui-code__muted"># infra의 Compose 파일이 옆 폴더(../four-leaf-*)를 빌드하고 마운트합니다</span>
                  {'\n'}
                  <span className="ui-code__prompt">$ </span>
                  {'mkdir four-leaf && cd four-leaf\n'}
                  <span className="ui-code__prompt">$ </span>
                  {'git clone https://github.com/CapstoneDesignProject1-team9/four-leaf-infra.git\n'}
                  <span className="ui-code__prompt">$ </span>
                  {'git clone https://github.com/CapstoneDesignProject1-team9/four-leaf-frontend.git\n'}
                  <span className="ui-code__prompt">$ </span>
                  {'git clone https://github.com/CapstoneDesignProject1-team9/four-leaf-backend.git\n'}
                  <span className="ui-code__prompt">$ </span>
                  {'git clone https://github.com/CapstoneDesignProject1-team9/four-leaf-AI.git'}
                </pre>
              </li>

              <li className="lp-steps__item">
                <h3 className="lp-steps__title">벡터DB 받기</h3>
                <pre className="ui-code">
                  <span className="ui-code__muted"># 공지·강의계획서 ChromaDB 색인은 Git에 없습니다. S3 경로는 팀에 문의하세요</span>
                  {'\n'}
                  <span className="ui-code__prompt">$ </span>
                  {'cd four-leaf-AI\n'}
                  <span className="ui-code__prompt">$ </span>
                  {'aws s3 sync <AI_RAG_S3_URI> knowledge/vectorstores\n'}
                  <span className="ui-code__muted"># 결과: knowledge/vectorstores/knu_notice_bge_m3/, knu_syllabi_bge_m3/</span>
                  {'\n'}
                  <span className="ui-code__prompt">$ </span>
                  {'cd ..'}
                </pre>
              </li>

              <li className="lp-steps__item">
                <h3 className="lp-steps__title">환경변수 설정</h3>
                <pre className="ui-code">
                  <span className="ui-code__prompt">$ </span>
                  {'cd four-leaf-infra\n'}
                  <span className="ui-code__prompt">$ </span>
                  {'cp .env.dev.example .env.dev\n'}
                  <span className="ui-code__muted">
                    {'# VLLM_BASE_URL         Modal 주소(/v1 제외)\n'}
                    {'# VLLM_PROXY_KEY·SECRET Modal 프록시 인증을 켠 경우\n'}
                    {'# ANTHROPIC_API_KEY     교수자 어드바이저(Claude)용, 튜터만 쓰면 생략 가능'}
                  </span>
                  {'\n'}
                  <span className="ui-code__prompt">$ </span>
                  {'nano .env.dev'}
                </pre>
              </li>

              <li className="lp-steps__item">
                <h3 className="lp-steps__title">Docker Compose로 전체 스택 실행</h3>
                <pre className="ui-code">
                  <span className="ui-code__prompt">$ </span>
                  {'docker compose -f docker-compose.dev.yml up -d --build\n'}
                  <span className="ui-code__muted">
                    {'# GPU 머신에서 로컬 vLLM까지 띄우려면 --profile gpu 추가(VLLM_BASE_URL=http://vllm:8000)\n'}
                    {'# 첫 실행 때 AI 서버가 임베딩 모델(BGE-M3, 약 2.3GB)을 내려받습니다\n'}
                    {'# http://localhost 접속 · Frontend → /  |  Backend → /api/  |  AI → /ai/'}
                  </span>
                </pre>
              </li>

              <li className="lp-steps__item">
                <h3 className="lp-steps__title">AI 튜터에게 질문해보기</h3>
                <pre className="ui-code">
                  <span className="ui-code__prompt">$ </span>
                  {'curl -X POST http://localhost/ai/api/v1/tutor/chat \\\n'}
                  {'    -H "Content-Type: application/json" \\\n'}
                  {'    -d \'{"message": "수강신청 기간이 언제야?"}\'\n'}
                  <span className="ui-code__muted"># Modal GPU가 내려가 있으면 첫 답변까지 시간이 걸릴 수 있습니다</span>
                </pre>
              </li>
            </ol>
          </div>
        </section>

        {/* ─── CTA ─── */}
        <section className="lp-section lp-cta">
          <div className="container">
            <h2 className="ui-heading ui-heading--lg">
              <span className="lp-keep">코드는 GitHub에</span> <span className="lp-keep">모두 공개되어 있습니다.</span>
            </h2>
            <p className="ui-lead lp-cta__lead">
              경북대학교 컴퓨터학부 캡스톤디자인프로젝트1 9팀이 만들었습니다.{' '}
              <span className="lp-keep">질문이나 버그 제보는 GitHub 이슈로 남겨 주세요.</span>
            </p>
            <div className="lp-cta__actions">
              <a href={GITHUB_ORG} className="ui-btn ui-btn--primary ui-btn--lg" target="_blank" rel="noopener noreferrer">
                GitHub 보기 ↗
              </a>
              <a href="#hero" className="ui-btn ui-btn--ghost ui-btn--lg">
                위로 돌아가기 ↑
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* ─── Footer ─── */}
      <footer className="lp-footer">
        <div className="container lp-footer__inner">
          <div className="lp-footer__brand">
            <Logo size={16} className="lp-footer__logo" />
            <p>© 2026 Four-Leaf(네잎) - CapstoneDesignProject1 Team 9</p>
          </div>
          <ul className="lp-footer__links" aria-label="저장소">
            {REPOS.map((repo) => (
              <li key={repo.label}>
                <a href={repo.href} target="_blank" rel="noopener noreferrer">
                  {repo.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </footer>
    </>
  )
}

export default App
