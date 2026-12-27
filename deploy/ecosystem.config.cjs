// PM2 进程配置：数据目录显式固定到仓库根 data/，不依赖启动时的 cwd
const path = require('path');

const root = path.resolve(__dirname, '..');

module.exports = {
  apps: [{
    name: process.env.DIVINATION_PM2_NAME || 'divination-api',
    script: path.join(root, 'server', 'src', 'app.js'),
    cwd: path.join(root, 'server'),
    interpreter: 'node',
    env: {
      NODE_ENV: 'production',
      PORT: String(process.env.API_PORT || 3000),
      API_PORT: String(process.env.API_PORT || 3000),
      DIVINATION_PM2_NAME: process.env.DIVINATION_PM2_NAME || 'divination-api',
      DIVINATION_DATA_DIR: process.env.DIVINATION_DATA_DIR || path.join(root, 'data'),
    },
    autorestart: true,
    watch: false,
    max_memory_restart: '256M',
  }],
};
