import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import './App.css'

function App() {
  const revealRefs = useRef<HTMLElement[]>([])

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible')
          }
        })
      },
      { threshold: 0.12 }
    )

    revealRefs.current.forEach((el) => {
      if (el) observer.observe(el)
    })

    return () => observer.disconnect()
  }, [])

  const addRevealRef = (el: HTMLElement | null) => {
    if (el && !revealRefs.current.includes(el)) {
      revealRefs.current.push(el)
    }
  }

  return (
    <>
      {/* ─── Navigation ─── */}
      <nav className="nav" id="nav">
        <div className="nav__inner">
          <div className="nav__logo">
            <span className="nav__logo-icon">🍀</span>
            Four-Leaf
          </div>
          <ul className="nav__links">
            <li><a href="#features">기능</a></li>
            <li><a href="#pipeline">파이프라인</a></li>
            <li><a href="#architecture">아키텍처</a></li>
            <li><a href="#get-started">시작하기</a></li>
            <li><Link to="/chat">AI 튜터</Link></li>
            <li><Link to="/advisor">AI 어드바이저</Link></li>
          </ul>
          <a
            className="nav__cta"
            href="https://github.com/CapstoneDesignProject1-team9"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub ↗
          </a>
        </div>
      </nav>

      {/* ─── Hero ─── */}
      <section className="hero" id="hero">
        <div className="hero__badge">
          <span className="hero__badge-dot" />
          오픈소스 · AWS + Modal 서버리스 GPU
        </div>

        <h1 className="hero__title">
          대학 교육에{' '}
          <span className="text-gradient">AI 튜터</span>를<br />
          심다.
        </h1>

        <p className="hero__subtitle">
          오픈소스 LLM 파인튜닝과 RAG 기술로 만든<br />
          24시간 맞춤형 학습·교수 지원 플랫폼
        </p>

        <div className="hero__actions">
          <a href="#get-started" className="btn btn--primary">
            시작하기 →
          </a>
          <Link to="/chat" className="btn btn--secondary">
            Demo
          </Link>
          <a
            href="https://github.com/CapstoneDesignProject1-team9"
            className="btn btn--secondary"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub에서 보기
          </a>
        </div>

        <div className="hero__visual">
          <div className="hero__terminal">
            <div className="hero__terminal-bar">
              <span className="hero__terminal-dot hero__terminal-dot--red" />
              <span className="hero__terminal-dot hero__terminal-dot--yellow" />
              <span className="hero__terminal-dot hero__terminal-dot--green" />
              <span className="hero__terminal-title">four-leaf-AI — zsh</span>
            </div>
            <div className="hero__terminal-body">
              <span className="line">
                <span className="prompt">$ </span>
                <span className="command">curl -X POST /api/v1/tutor/chat \</span>
              </span>
              <span className="line">
                <span className="command">  -d '{`{"message": "2023학번 심컴 졸업학점 몇 학점이야?"}`}'</span>
              </span>
              <span className="line">&nbsp;</span>
              <span className="line">
                <span className="success">✓ </span>
                <span className="highlight">하이브리드 검색 완료</span>
                <span className="output"> — 기준 학기 공지 5건에서 근거 확인</span>
              </span>
              <span className="line">&nbsp;</span>
              <span className="line">
                <span className="output">{`{`}</span>
              </span>
              <span className="line">
                <span className="output">  "answer": "</span>
                <span className="command">2023학번 심컴은 총 140학점 이상이에요.</span>
              </span>
              <span className="line">
                <span className="command">            공학전공 60학점(설계 14학점) 포함입니다.</span>
                <span className="output">",</span>
              </span>
              <span className="line">
                <span className="output">  "sources": [</span>
                <span className="highlight">"심화컴퓨터공학프로그램 졸업요건"</span>
                <span className="output">]</span>
              </span>
              <span className="line">
                <span className="output">{`}`}</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="divider" />

      {/* ─── Features: 2-Track ─── */}
      <section className="section" id="features" ref={addRevealRef}>
        <div className="container reveal" ref={addRevealRef}>
          <p className="section__eyebrow">2-Track Service</p>
          <h2 className="section__title">
            학생에게는 <span className="text-gradient">AI 튜터</span>,<br />
            교수에게는 <span className="text-gradient">AI 어드바이저</span>.
          </h2>
          <p className="section__description">
            단순 챗봇을 넘어 학습자와 교수자 모두를 지원하는
            양방향 워크플로우를 제공합니다.
          </p>
        </div>

        <div className="container">
          <div className="features-grid reveal" ref={addRevealRef}>
            {/* Track 1 */}
            <div className="feature-card">
              <h3 className="feature-card__title">AI 튜터 — 학생용</h3>
              <p className="feature-card__desc">
                대학 공식 문서 기반 RAG로 환각을 줄이고, 출처를 함께 제시하는 24시간 맞춤형 답변을 제공합니다.
              </p>
              <ul className="feature-card__list">
                <li>학사 공지·강의계획서 기반 질의응답, 답변마다 출처 공지 제시</li>
                <li>질문의 학기·학번·졸업 시기를 해석해 해당 학기 자료로 답변</li>
                <li>학기·분반이 애매하면 선택지 버튼으로 되묻고 대화 이어가기</li>
                <li>Llama 3.1 8B + RAFT 방식으로 학습한 LoRA 어댑터</li>
              </ul>
              <Link to="/chat" className="btn btn--secondary" style={{ marginTop: '1.25rem', display: 'inline-block' }}>
                AI 튜터 체험하기 →
              </Link>
            </div>

            {/* Track 2 */}
            <div className="feature-card">
              <h3 className="feature-card__title">AI 어드바이저 — 교수용</h3>
              <p className="feature-card__desc">
                AI 튜터에 들어온 학생 질문 기록(최근 4개월)을 Claude가 분석해 교수자의 질문에 답합니다.
              </p>
              <ul className="feature-card__list">
                <li>과목별로 많이 나온 질문을 주제별로 묶어 건수와 함께 제시</li>
                <li>학생들이 어려워하는 부분 분석</li>
                <li>종합 리포트 작성</li>
                <li>학생 질문을 바탕으로 퀴즈·시험문제 생성</li>
              </ul>
              <Link to="/advisor" className="btn btn--secondary" style={{ marginTop: '1.25rem', display: 'inline-block' }}>
                어드바이저 리포트 보기 →
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="divider" />

      {/* ─── Pipeline ─── */}
      <section className="section" id="pipeline">
        <div className="container text-center reveal" ref={addRevealRef}>
          <p className="section__eyebrow">End-to-End AI Pipeline</p>
          <h2 className="section__title">
            데이터 생성부터 서빙까지,<br />
            <span className="text-gradient">완전한 파이프라인</span>.
          </h2>
          <p className="section__description section__description--centered">
            단순 API 호출이 아닌 — 합성 데이터 생성, 오픈소스 LLM 파인튜닝,
            RAG 서빙까지 모든 과정을 직접 구축했습니다.
          </p>
        </div>

        <div className="container">
          <div className="pipeline reveal" ref={addRevealRef}>
            <div className="pipeline__stage">
              <div className="pipeline__number">1</div>
              <h3 className="pipeline__stage-title">Data Crawling</h3>
              <p className="pipeline__stage-tech">BeautifulSoup + Tesseract OCR</p>
              <p className="pipeline__stage-desc">
                대학 공지사항, 학사 규정 등의 웹 페이지와
                이미지/PDF 파일 등 원천 텍스트 데이터를
                크롤링하여 RAG 지식베이스를 구축합니다.
              </p>
            </div>

            <div className="pipeline__stage">
              <div className="pipeline__number">2</div>
              <h3 className="pipeline__stage-title">Data Generation</h3>
              <p className="pipeline__stage-tech">Claude API 생성 · 자동 검수</p>
              <p className="pipeline__stage-desc">
                크롤링된 원천 텍스트로부터
                Claude가 Instruction Q&A 데이터셋을 생성하고
                별도 모델이 검수해 JSONL로 저장합니다.
              </p>
            </div>

            <div className="pipeline__stage">
              <div className="pipeline__number">3</div>
              <h3 className="pipeline__stage-title">Fine-Tuning</h3>
              <p className="pipeline__stage-tech">Llama 3.1 8B + RAFT LoRA</p>
              <p className="pipeline__stage-desc">
                검색된 정답 공지와 방해 공지를 함께 넣어 학습하는
                RAFT 방식으로 LoRA(rank 16)를 학습하고,
                Base+RAG와 비교 평가합니다.
              </p>
            </div>

            <div className="pipeline__stage">
              <div className="pipeline__number">4</div>
              <h3 className="pipeline__stage-title">RAG Serving</h3>
              <p className="pipeline__stage-tech">FastAPI + ChromaDB + vLLM</p>
              <p className="pipeline__stage-desc">
                BGE-M3 벡터 검색과 BM25 키워드 검색을 합쳐
                기준 학기 공지를 찾고, Modal GPU의 vLLM이
                Llama 3.1 8B + LoRA로 답변과 출처를 생성합니다.
              </p>
            </div>

            <div className="pipeline__stage">
              <div className="pipeline__number">5</div>
              <h3 className="pipeline__stage-title">Live Demo</h3>
              <p className="pipeline__stage-tech">React + Spring Boot</p>
              <p className="pipeline__stage-desc">
                서빙 중인 AI 튜터를 홈페이지에 직접 연동하여,
                사용자가 언제든 실시간으로 질문하고
                AI 튜터를 체험해볼 수 있도록 구현했습니다.
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="divider" />

      {/* ─── Architecture ─── */}
      <section className="section" id="architecture">
        <div className="container reveal" ref={addRevealRef}>
          <p className="section__eyebrow">System Architecture</p>
          <h2 className="section__title">
            <span className="text-gradient">AWS</span> 위에 구축된<br />
            프로덕션 아키텍처.
          </h2>
          <p className="section__description">
            4개 독립 레포지토리, GitHub Actions CI/CD,
            AWS ECR 기반 자동 배포와 Modal 서버리스 GPU 추론.
          </p>
        </div>

        <div className="container">
          <pre className="arch-diagram reveal" ref={addRevealRef}>
            {`  ┌─────────────────────────────────────────────────┐
  │  `}<span className="accent">AWS EC2</span>{` (Ubuntu) — Docker Compose               │
  │                                                   │
  │  ┌───────────────────────────────────────────┐    │
  │  │  `}<span className="blue">Nginx 1.27</span>{`  (리버스 프록시, HTTPS)         │    │
  │  │   ├── /      → `}<span className="accent">Frontend</span>{` (React 19+Vite 8):3000 │    │
  │  │   ├── /api/  → `}<span className="yellow">Backend</span>{`  (Spring Boot 3) :8080 │    │
  │  │   └── /ai/   → `}<span className="blue">AI 서비스</span>{` (FastAPI)       :8000 │    │
  │  └───────────────────────────────────────────┘    │
  │                                                   │
  │  `}<span className="dim">PostgreSQL 16  ·  ChromaDB(AI 컨테이너 내장)</span>{`   │
  └─────────────────────────────────────────────────┘
                          │
              (OpenAI 호환 API 호출)
                          ▼
  ┌─────────────────────────────────────────────────┐
  │  `}<span className="accent">Modal</span>{` (서버리스 GPU · LLM 추론)                │
  │   - vLLM으로 Llama 3.1 8B + LoRA 어댑터 서빙    │
  │   - 요청이 들어올 때만 GPU 컨테이너 기동        │
  └─────────────────────────────────────────────────┘`}
          </pre>
        </div>

        <div className="container">
          <div className="tech-grid reveal" ref={addRevealRef}>
            <div className="tech-item">
              <span className="tech-item__icon">⚛️</span>
              <div className="tech-item__name">React 19</div>
              <div className="tech-item__desc">TypeScript + Vite 8</div>
            </div>
            <div className="tech-item">
              <span className="tech-item__icon">🍃</span>
              <div className="tech-item__name">Spring Boot 3.3</div>
              <div className="tech-item__desc">Java 21 + JPA</div>
            </div>
            <div className="tech-item">
              <span className="tech-item__icon">⚡</span>
              <div className="tech-item__name">FastAPI</div>
              <div className="tech-item__desc">LangChain + 하이브리드 RAG</div>
            </div>
            <div className="tech-item">
              <span className="tech-item__icon">🦙</span>
              <div className="tech-item__name">Llama 3.1 8B</div>
              <div className="tech-item__desc">RAFT LoRA · Modal vLLM</div>
            </div>
            <div className="tech-item">
              <span className="tech-item__icon">🔍</span>
              <div className="tech-item__name">ChromaDB</div>
              <div className="tech-item__desc">BGE-M3 + BM25</div>
            </div>
            <div className="tech-item">
              <span className="tech-item__icon">🐘</span>
              <div className="tech-item__name">PostgreSQL 16</div>
              <div className="tech-item__desc">사용자 데이터 영속화</div>
            </div>
            <div className="tech-item">
              <span className="tech-item__icon">🚀</span>
              <div className="tech-item__name">AWS EC2</div>
              <div className="tech-item__desc">ECR + Docker Compose</div>
            </div>
            <div className="tech-item">
              <span className="tech-item__icon">🔄</span>
              <div className="tech-item__name">GitHub Actions</div>
              <div className="tech-item__desc">4-Repo CI/CD</div>
            </div>
          </div>
        </div>
      </section>

      <div className="divider" />

      {/* ─── Getting Started ─── */}
      <section className="section" id="get-started">
        <div className="container text-center reveal" ref={addRevealRef}>
          <p className="section__eyebrow">Getting Started</p>
          <h2 className="section__title">
            5분이면 충분합니다.
          </h2>
          <p className="section__description section__description--centered">
            Docker 하나로 전체 스택을 실행하거나,
            각 서비스를 개별적으로 실행할 수 있습니다.
          </p>
        </div>

        <div className="container container--narrow">
          <div className="getting-started reveal" ref={addRevealRef}>
            <div className="getting-started__steps">

              <div className="step">
                <div className="step__number">1</div>
                <div className="step__content">
                  <h4>레포지토리 클론</h4>
                  <div className="step__code">
                    <span className="comment"># 전체 프로젝트 클론</span>{'\n'}
                    <span className="prompt">$ </span>
                    <span className="command">git clone https://github.com/CapstoneDesignProject1-team9/four-leaf-infra.git</span>{'\n'}
                    <span className="prompt">$ </span>
                    <span className="command">cd four-leaf-infra</span>
                  </div>
                </div>
              </div>

              <div className="step">
                <div className="step__number">2</div>
                <div className="step__content">
                  <h4>환경변수 설정</h4>
                  <div className="step__code">
                    <span className="prompt">$ </span>
                    <span className="command">cp .env.dev.example .env.dev</span>{'\n'}
                    <span className="prompt">$ </span>
                    <span className="command">nano .env.dev</span>
                    <span className="comment">   # DB 비밀번호, ANTHROPIC_API_KEY, VLLM_BASE_URL(Modal) 입력</span>
                  </div>
                </div>
              </div>

              <div className="step">
                <div className="step__number">3</div>
                <div className="step__content">
                  <h4>Docker Compose로 전체 스택 실행</h4>
                  <div className="step__code">
                    <span className="prompt">$ </span>
                    <span className="command">docker compose -f docker-compose.dev.yml up -d --build</span>{'\n'}
                    <span className="comment"># ✅ http://localhost 접속</span>{'\n'}
                    <span className="comment"># ✅ Frontend → /  |  Backend → /api/  |  AI → /ai/</span>
                  </div>
                </div>
              </div>

              <div className="step">
                <div className="step__number">4</div>
                <div className="step__content">
                  <h4>AI 튜터에게 질문해보기</h4>
                  <div className="step__code">
                    <span className="prompt">$ </span>
                    <span className="command">{'curl -X POST http://localhost/ai/api/v1/tutor/chat \\'}</span>{'\n'}
                    <span className="command">{'  -H "Content-Type: application/json" \\'}</span>{'\n'}
                    <span className="command">{'  -d \'{"message": "수강신청 기간이 언제야?"}\''}</span>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>
      </section>

      <div className="divider" />

      {/* ─── CTA ─── */}
      <section className="cta reveal" ref={addRevealRef}>
        <div className="container">
          <h2 className="cta__title">
            함께 만들어갈<br />
            <span className="text-gradient">대학 교육의 미래</span>.
          </h2>
          <p className="cta__desc">
            Four-Leaf는 오픈소스입니다.<br />
            기여하고, 포크하고, 여러분의 대학에 배포하세요.
          </p>
          <div className="cta__actions">
            <a
              href="https://github.com/CapstoneDesignProject1-team9"
              className="btn btn--primary"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub에서 기여하기
            </a>
            <a href="#hero" className="btn btn--secondary">
              위로 돌아가기 ↑
            </a>
          </div>
        </div>
      </section>

      {/* ─── Footer ─── */}
      <footer className="footer">
        <div className="container">
          <p className="footer__text">
            © 2026 Four-Leaf(네잎) - CapstoneDesignProject1 Team 9
          </p>
          <ul className="footer__links">
            <li>
              <a
                href="https://github.com/CapstoneDesignProject1-team9/four-leaf-AI"
                target="_blank"
                rel="noopener noreferrer"
              >
                AI
              </a>
            </li>
            <li>
              <a
                href="https://github.com/CapstoneDesignProject1-team9/four-leaf-backend"
                target="_blank"
                rel="noopener noreferrer"
              >
                Backend
              </a>
            </li>
            <li>
              <a
                href="https://github.com/CapstoneDesignProject1-team9/four-leaf-frontend"
                target="_blank"
                rel="noopener noreferrer"
              >
                Frontend
              </a>
            </li>
            <li>
              <a
                href="https://github.com/CapstoneDesignProject1-team9/four-leaf-infra"
                target="_blank"
                rel="noopener noreferrer"
              >
                Infra
              </a>
            </li>
          </ul>
        </div>
      </footer>
    </>
  )
}

export default App
