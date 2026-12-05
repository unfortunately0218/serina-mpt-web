import App from './App.vue'
import { createApp } from 'vue'
import { initStore } from './store'                 // Store
import { initRouter } from './router'               // Router
import language from './locales'                    // 国际化
import '@styles/core/tailwind.css'                  // tailwind
import '@styles/index.scss'                         // 样式
import '@utils/sys/console.ts'                      // 控制台输出内容
import { setupGlobDirectives } from './directives'
import { setupErrorHandle } from './utils/sys/error-handle'
import './plugins/element-plus-defaults' // 编辑弹窗统一禁用遮罩 / ESC 关闭

// 旧版默认蓝迁移到 Apple 系统蓝；用户自定义的其他主题色保持不变
try {
  const settingKeys = Object.keys(localStorage).filter(
    key => key === 'setting' || key.endsWith('-setting')
  )
  settingKeys.forEach(key => {
    try {
      const raw = localStorage.getItem(key)
      if (!raw) return
      const saved = JSON.parse(raw)
      const state = saved?.state ?? saved
      if (state?.systemThemeColor === '#5D87FF') {
        state.systemThemeColor = '#0071E3'
        localStorage.setItem(key, JSON.stringify(saved))
      }
    } catch {
      // 单个本地配置异常时跳过
    }
  })
} catch {
  // 本地配置异常时忽略，使用默认主题
}

document.addEventListener(
  'touchstart',
  function () {},
  { passive: false }
)

const app = createApp(App)
initStore(app)
initRouter(app)
setupGlobDirectives(app)
setupErrorHandle(app)

app.use(language)
app.mount('#app')