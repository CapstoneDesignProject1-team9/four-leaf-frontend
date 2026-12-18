# 🍀 four-leaf-frontend

> **Four-Leaf** 프로젝트의 프론트엔드입니다.  
> 소개 페이지, 학생용 AI 튜터 채팅, 교수자용 AI 어드바이저 화면으로 구성됩니다.

| 경로 | 화면 | 호출 API |
|------|------|---------|
| `/` | 프로젝트 소개 (구조·파이프라인·기술 스택) | 없음 |
| `/chat` | AI 튜터 채팅. 답변 아래 참고 공지를 보여 주고, AI가 학기·분반을 되물으면 선택 버튼을 띄웁니다. 같은 `session_id`로 이어서 대화합니다. 답변은 생성되는 대로(NDJSON 스트림) 화면에 이어 붙습니다. | `POST /api/v1/chat/stream` |
| `/advisor` | AI 어드바이저. 최근 N일 학생 질문을 묶어 요약·리포트·어려워하는 부분·퀴즈·시험문제를 만듭니다. | `POST /api/v1/advisor/ask` |
| `/results` | 실험 결과. 사람 평가·Claude 채점·가설 검정·주제별 점수와 평가 실행 기록을 비교합니다. 데이터는 `src/data/results.json`이며 four-leaf-AI의 `python eval/tracking.py export`로 갱신합니다. | 없음 (정적 JSON) |

채팅과 어드바이저 API는 백엔드(Spring Boot)를 거쳐 AI 서버로 전달됩니다. 채팅 화면은 열리자마자 LLM 서버(Modal)를 깨우려고 `GET /ai/api/v1/tutor/warmup`을 AI 서버로 직접 호출하며, 준비되면 확인을 멈춥니다.

---

## 🏗 기술 스택

| 분류 | 기술 |
|------|------|
| 프레임워크 | React 19 |
| 빌드 도구 | Vite 8 |
| 언어 | TypeScript |
| 린터 | oxlint (Rust 기반, ESLint 대비 50~100배 빠름) |
| 컨테이너 | Docker (nginx:alpine) |
| CI | GitHub Actions |

---

## 🏛 아키텍처

```
사용자 브라우저
      │
      ▼
  Nginx (80)  ← four-leaf-infra가 관리 (HTTPS는 아직 적용하지 않음)
   ├── /        → Frontend  (React SPA)   :3000
   ├── /api/    → Backend   (Spring Boot) :8080
   └── /ai/     → AI 튜터  (FastAPI)     :8000
```

### Docker 이미지 구조 (멀티스테이지)

```
Stage 1: node:20-alpine  → npm ci + vite build → dist/
Stage 2: nginx:1.27-alpine → dist/ 서빙 (포트 3000)
```

> SPA 라우팅을 위해 Nginx가 모든 경로를 `index.html`로 fallback합니다.

---

## 📁 프로젝트 구조

```
four-leaf-frontend/
├── .github/
│   └── workflows/
│       ├── ci.yml            # PR 시 lint + 타입 검사 + build
│       └── trigger-cd.yml    # main push 시 CI 재실행 → ECR push → infra dispatch
├── src/
│   ├── main.tsx              # React 진입점
│   ├── App.tsx               # 소개 페이지 (/)
│   ├── App.css, index.css    # 소개 페이지 스타일, 전역 디자인 토큰
│   ├── data/
│   │   └── results.json      # 실험 결과 데이터 (four-leaf-AI에서 내보냄)
│   └── pages/
│       ├── Chat.tsx          # 학생용 AI 튜터 채팅 (/chat)
│       ├── Advisor.tsx       # 교수자용 AI 어드바이저 (/advisor)
│       ├── Results.tsx       # 실험 결과 (/results)
│       └── *.css             # 각 화면의 스타일
├── Dockerfile                # 프로덕션 (nginx 서빙)
├── Dockerfile.dev            # 로컬 개발 (Vite dev server + HMR)
├── vite.config.ts            # Docker HMR 설정 포함
├── tsconfig.json
└── package.json
```

---

## 🔄 CI/CD 파이프라인

### CI (`ci.yml`) — main·develop 대상 PR

```
npm ci
  → oxlint (린트)
  → tsc --noEmit (타입 체크)
  → vite build (빌드 검증)
```

### CD (`trigger-cd.yml`) — main push만

```
CI 통과
  → Docker image build
  → AWS ECR push (SHA tag + latest)
  → repository_dispatch → four-leaf-infra
    → EC2에 자동 배포
```

---

## 💻 로컬 개발

### 1. 의존성 설치

```bash
npm install
```

### 2. 개발 서버 실행 (권장)

```bash
npm run dev
# http://localhost:3000
```

Node.js 20.19 이상 또는 22.12 이상이 필요합니다. `/api`와 `/ai` 요청은 각각 `localhost:8080`, `localhost:8000`으로 프록시되므로, 화면만 띄우면 채팅과 리포트 API는 502를 반환합니다.

교수자 화면(`/advisor`)은 서버에 연결할 수 없으면 코드에 들어 있는 예시 응답을 보여 주고 '예시' 표시를 띄웁니다. 실제 분석 결과가 아닙니다.

### 3. Docker로 실행 (전체 스택 연동 시)

```bash
# four-leaf-infra 폴더에서
cd ../four-leaf-infra
cp .env.dev.example .env.dev
docker compose -f docker-compose.dev.yml up -d --build
# http://localhost
```

저장소 배치와 `.env.dev` 작성은 [four-leaf-infra README](https://github.com/CapstoneDesignProject1-team9/four-leaf-infra#-로컬-개발-환경)를 참고합니다. ZIP으로 받았다면 폴더 이름의 `-main`을 지워야 합니다.

---

## 🔧 주요 스크립트

| 명령어 | 설명 |
|--------|------|
| `npm run dev` | Vite 개발 서버 실행 |
| `npm run build` | 프로덕션 빌드 |
| `npm run lint` | oxlint 실행 |
| `npm run preview` | 빌드 결과 미리보기 |

---

## 🌐 환경변수

| 변수 | 기본값 | 설명 |
|------|--------|------|
| `VITE_API_BASE_URL` | `/api` | Backend API 기본 경로 |
| `VITE_AI_BASE_URL` | `/ai` | AI 서비스 기본 경로 |

> Vite 환경변수는 `VITE_` 접두사가 있어야 클라이언트에서 접근 가능합니다.
> 현재 `src`에서는 위 변수를 사용하지 않으며, API 경로는 코드에 직접 지정되어 있습니다(`/api/v1/chat/stream`, `/api/v1/advisor/ask`, `/ai/api/v1/tutor/warmup`).

---

## 🔐 GitHub Secrets (CD 사용 시)

| Secret | 설명 |
|--------|------|
| `AWS_ACCESS_KEY_ID` | ECR push 권한 IAM 키 |
| `AWS_SECRET_ACCESS_KEY` | IAM 시크릿 |
| `INFRA_DISPATCH_TOKEN` | infra 레포 트리거용 PAT |
