import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom'
import './index.css'
import App from './App.tsx'

// 첫 화면(소개)만 바로 받고, 나머지 화면은 들어갈 때 받는다.
// 진입 파일이라 Fast Refresh 대상이 아니다.
// oxlint-disable react/only-export-components
const Chat = lazy(() => import('./pages/Chat.tsx'))
const Advisor = lazy(() => import('./pages/Advisor.tsx'))
const Results = lazy(() => import('./pages/Results.tsx'))

// 페이지를 연 채로 새 버전이 배포되면 옛 화면 파일이 사라져 화면 이동이 실패한다.
// 그때 한 번만 새로고침해 새 버전을 받는다(같은 세션에서 반복하지 않는다).
window.addEventListener('vite:preloadError', (event) => {
  if (sessionStorage.getItem('reloaded-for-new-build')) return
  sessionStorage.setItem('reloaded-for-new-build', '1')
  event.preventDefault()
  window.location.reload()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<App />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/advisor" element={<Advisor />} />
          <Route path="/results" element={<Results />} />
          {/* 없는 주소는 빈 화면 대신 소개 화면으로 보낸다. */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  </StrictMode>,
)
