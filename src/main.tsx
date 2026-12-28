import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App'
import { requestPersist } from './lib/storage'

registerSW({ immediate: true })
// 브라우저가 저장 공간 부족 시 데이터를 지우지 않도록 영구 저장 요청 (실패해도 무시)
void requestPersist()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
