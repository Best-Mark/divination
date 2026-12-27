import { createApp } from 'vue';
import App from './App.vue';
import router from './router/index.js';
import './styles/base.css';
import './styles/motion.css';
import './styles/desktop.css';
import './styles/zhiming.css';
import './styles/retro.css';
import './styles/zhiming-theme.css';
import './styles/drama.css';
import { initPresentation } from './utils/presentation.js';
import { installSelfHeal } from './utils/selfHeal.js';
import { initAuth, maybeWechatAutoLogin } from './utils/auth.js';

initPresentation();
initAuth().then(maybeWechatAutoLogin);
const app = createApp(App);
installSelfHeal(app, router);
app.use(router).mount('#app');
