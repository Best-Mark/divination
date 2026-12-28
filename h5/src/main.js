import { createApp } from 'vue';
import App from './App.vue';
import router from './router/index.js';
import './styles/base.css';
import './styles/motion.css';
import './styles/desktop.css';
import './styles/zhiming.css';
import './styles/retro.css';
import './styles/zhiming-theme.css';
import './styles/gold-festive.css';
import './styles/qingyu-mint.css';
import './styles/purple-vision.css';
import './styles/personality-vision.css';
import './styles/drama.css';
import { initPresentation } from './utils/presentation.js';
import { initSite } from './utils/site.js';
import { installSelfHeal } from './utils/selfHeal.js';
import { initAuth, maybeWechatAutoLogin } from './utils/auth.js';

// 微信 iOS 偶发把空 download 属性当成文件下载，弹出「下载: (null)」原生确认框；预先清理
if (typeof document !== 'undefined') {
  const stripEmptyDownload = () => {
    document.querySelectorAll?.('a[download]').forEach((a) => {
      if (!String(a.getAttribute('download') || '').trim()) a.removeAttribute('download');
    });
  };
  stripEmptyDownload();
  if (typeof MutationObserver !== 'undefined') {
    new MutationObserver(stripEmptyDownload).observe(document.documentElement, { childList: true, subtree: true });
  }
}

initPresentation();
initSite();
initAuth().then(maybeWechatAutoLogin);
const app = createApp(App);
installSelfHeal(app, router);
app.use(router).mount('#app');
