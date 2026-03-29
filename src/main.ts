import { createApp } from 'vue'
import { ensureMockAccessToken } from './app/auth/token'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import App from './App.vue'
import router from './router'
import {
  createCachePlugin,
  createEventPlugin,
  createPersistPlugin,
  createRouterTabsPlugin,
  createRulePlugin,
} from './router-tabs'
import './style.css'

async function bootstrap() {
  ensureMockAccessToken()

  const app = createApp(App)
  const routerTabs = createRouterTabsPlugin({
    router,
    plugins: [
      createRulePlugin({
        mode: 'multiple',
        maxTabs: 8,
        uniqueBy: 'tabKey',
      }),
      createPersistPlugin({
        storageKey: 'router-tabs:demo',
      }),
      createCachePlugin({
        max: 8,
      }),
      createEventPlugin(),
    ],
  })

  app.use(router).use(ElementPlus).use(routerTabs).mount('#app')
}

void bootstrap()
