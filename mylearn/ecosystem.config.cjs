// Chạy API ở chế độ cluster bằng PM2 (1 tiến trình / CPU) khi deploy lên VM:
//   npm i -g pm2 && pm2 start ecosystem.config.cjs
module.exports = {
  apps: [
    {
      name: 'mylearn-api',
      script: 'server/src/index.js',
      instances: 'max',
      exec_mode: 'cluster',
      env: { NODE_ENV: 'production', PORT: 4000 },
      max_memory_restart: '512M',
    },
  ],
};
