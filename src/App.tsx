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
            <li><Link to="/results">실험 결과</Link></li>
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
          캡스톤디자인프로젝트1 · 9팀
        </div>

        <h1 className="hero__title">
          공지 찾느라 헤매지 말고<br />
          <span className="text-gradient">네잎</span>에게 물어보세요.
        </h1>

        <p className="hero__subtitle">
          컴퓨터학부 공지와 강의계획서를 읽고 답해 주는 챗봇입니다.<br />
          교수님은 학생들이 어떤 질문을 많이 했는지 확인할 수 있어요.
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
              <span className="hero__terminal-title">zsh</span>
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
                <span className="highlight">검색 완료</span>
                <span className="output"> (공지 5건 참고)</span>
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
            학생은 수강신청 일정이나 졸업요건을 묻고,
            교수는 학생들이 남긴 질문을 모아서 봅니다.
          </p>
        </div>

        <div className="container">
          <div className="features-grid reveal" ref={addRevealRef}>
            {/* Track 1 */}
            <div className="feature-card">
              <h3 className="feature-card__title">AI 튜터 (학생용)</h3>
              <p className="feature-card__desc">
                학과 공지와 강의계획서에서 근거를 찾아 답하고, 어떤 공지를 참고했는지 같이 보여 줍니다.
              </p>
              <ul className="feature-card__list">
                <li>수강신청, 졸업요건, 장학금 같은 학사 질문</li>
                <li>"27년 2월 졸업예정자", "2023학번"처럼 물어도 맞는 학기 공지를 찾음</li>
                <li>학기나 분반이 애매하면 버튼으로 다시 물어봄</li>
                <li>Llama 3.1 8B를 공지 데이터로 LoRA 학습(RAFT)</li>
              </ul>
              <Link to="/chat" className="btn btn--secondary" style={{ marginTop: '1.25rem', display: 'inline-block' }}>
                AI 튜터 체험하기 →
              </Link>
            </div>

            {/* Track 2 */}
            <div className="feature-card">
              <h3 className="feature-card__title">AI 어드바이저 (교수용)</h3>
              <p className="feature-card__desc">
                튜터에 쌓인 최근 4개월 학생 질문을 Claude가 읽고, 교수님 질문에 답합니다.
              </p>
              <ul className="feature-card__list">
                <li>과목별로 어떤 질문이 몇 건 나왔는지</li>
                <li>학생들이 특히 헷갈려하는 부분</li>
                <li>한 학기 질문을 정리한 리포트</li>
                <li>학생 질문을 바탕으로 만든 퀴즈·시험문제</li>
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
            데이터 수집부터<br />
            <span className="text-gradient">서빙까지</span> 직접 만들었습니다.
          </h2>
          <p className="section__description section__description--centered">
            공지를 모으고, 학습 데이터를 만들고, 모델을 학습시켜 서버에 올리는 과정을
            팀에서 하나씩 구현했습니다.
          </p>
        </div>

        <div className="container">
          <div className="pipeline reveal" ref={addRevealRef}>
            <div className="pipeline__stage">
              <div className="pipeline__number">1</div>
              <h3 className="pipeline__stage-title">Data Crawling</h3>
              <p className="pipeline__stage-tech">BeautifulSoup + Tesseract OCR</p>
              <p className="pipeline__stage-desc">
                학부 공지사항과 강의계획서를 크롤링했습니다.
                이미지로 올라온 공지는 OCR로 글자를 뽑았고,
                OCR이 깨진 졸업요건 공지는 직접 옮겨 적었습니다.
              </p>
            </div>

            <div className="pipeline__stage">
              <div className="pipeline__number">2</div>
              <h3 className="pipeline__stage-title">Data Generation</h3>
              <p className="pipeline__stage-tech">Claude API 생성 · 자동 검수</p>
              <p className="pipeline__stage-desc">
                모은 공지를 보고 Claude가 학생이 물을 법한
                질문과 답을 만들고, 다른 모델이 한 번 더
                검수했습니다.
              </p>
            </div>

            <div className="pipeline__stage">
              <div className="pipeline__number">3</div>
              <h3 className="pipeline__stage-title">Fine-Tuning</h3>
              <p className="pipeline__stage-tech">Llama 3.1 8B + RAFT LoRA</p>
              <p className="pipeline__stage-desc">
                질문에 정답 공지와 관계없는 공지를 섞어 넣고
                학습시켰습니다(RAFT, LoRA rank 16).
                결과는 Base+RAG와 비교해 평가했습니다.
              </p>
            </div>

            <div className="pipeline__stage">
              <div className="pipeline__number">4</div>
              <h3 className="pipeline__stage-title">RAG Serving</h3>
              <p className="pipeline__stage-tech">FastAPI + ChromaDB + vLLM</p>
              <p className="pipeline__stage-desc">
                벡터 검색(BGE-M3)과 키워드 검색(BM25) 결과를
                합친 뒤 질문한 학기의 공지만 남깁니다.
                답변 생성은 Modal GPU의 vLLM에서 돌아갑니다.
              </p>
            </div>

            <div className="pipeline__stage">
              <div className="pipeline__number">5</div>
              <h3 className="pipeline__stage-title">Live Demo</h3>
              <p className="pipeline__stage-tech">React + Spring Boot</p>
              <p className="pipeline__stage-desc">
                이 홈페이지에서 튜터와 어드바이저를
                바로 써 볼 수 있습니다.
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
            서비스는 <span className="text-gradient">AWS EC2</span>에,<br />
            모델은 Modal에 올렸습니다.
          </h2>
          <p className="section__description">
            저장소는 AI, 백엔드, 프런트엔드, 인프라 4개로 나눴습니다.
            main에 머지하면 GitHub Actions가 이미지를 빌드해 EC2에 배포합니다.
          </p>
        </div>

        <div className="container">
          <pre className="arch-diagram reveal" ref={addRevealRef}>
            {`  ┌─────────────────────────────────────────────────┐
  │  `}<span className="accent">AWS EC2</span>{` (Ubuntu) · Docker Compose               │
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
            로컬에서 실행하기
          </h2>
          <p className="section__description section__description--centered">
            Docker Compose로 전체 서비스를 한 번에 띄울 수 있습니다.
            서비스별로 따로 실행하는 방법은 각 저장소 README에 있습니다.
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
            코드는 GitHub에<br />
            <span className="text-gradient">모두 공개</span>되어 있습니다.
          </h2>
          <p className="cta__desc">
            경북대학교 컴퓨터학부 캡스톤디자인프로젝트1 9팀이 만들었습니다.<br />
            질문이나 버그 제보는 GitHub 이슈로 남겨 주세요.
          </p>
          <div className="cta__actions">
            <a
              href="https://github.com/CapstoneDesignProject1-team9"
              className="btn btn--primary"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub 보기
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
