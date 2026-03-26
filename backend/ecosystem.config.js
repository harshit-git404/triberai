/**
 * PM2 process manager config.
 *
 * Usage:
 *   npm run build
 *   pm2 start ecosystem.config.js --env production
 *   pm2 save && pm2 startup
 */
module.exports = {
  apps: [
    {
      name: 'socialai-backend',
      script: 'dist/main.js',

      // Cluster mode: one process per CPU core for maximum throughput.
      // Use 'fork' instead if you debug WebSocket sticky-session issues.
      exec_mode: 'cluster',
      instances: 'max',

      // Restart on crash, but stop after 10 rapid crashes (avoids spin-loops)
      autorestart: true,
      max_restarts: 10,
      min_uptime: '10s',

      // Memory threshold — restart if a worker leaks above 512 MB
      max_memory_restart: '512M',

      // Zero-downtime reload
      watch: false,

      // Per-environment env variables (override secrets via your hosting platform)
      env: {
        NODE_ENV: 'development',
        PORT: 4000,
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 4000,
      },

      // Logging
      out_file: 'logs/out.log',
      error_file: 'logs/error.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
    },
  ],
};
