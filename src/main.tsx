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
