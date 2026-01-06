/**
 * Configuración de PM2 para Noa
 * 
 * PM2 es un gestor de procesos para Node.js que permite:
 * - Mantener la aplicación corriendo 24/7
 * - Reiniciar automáticamente en caso de crash
 * - Gestionar logs
 * - Monitorear recursos
 * - Escalar horizontalmente (cluster mode)
 */

module.exports = {
  apps: [
    {
      // Configuración principal de Noa
      name: 'noa-server',
      script: './dist/server/index.js',
      
      // Directorio de trabajo
      cwd: '/var/www/noa',
      
      // Modo de ejecución
      instances: 2, // Número de instancias (usar 'max' para usar todos los CPUs)
      exec_mode: 'cluster', // 'cluster' para múltiples instancias, 'fork' para una sola
      
      // Variables de entorno
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
        APP_ENV: 'server', // Para usar la configuración de servidor en config.ts
      },
      
      // Reinicio automático
      autorestart: true,
      watch: false, // No observar cambios en producción (usar deploy.sh)
      max_memory_restart: '500M', // Reiniciar si usa más de 500MB
      
      // Gestión de errores
      min_uptime: '10s', // Tiempo mínimo antes de considerar que arrancó correctamente
      max_restarts: 10, // Máximo de reinicios en listen_timeout
      listen_timeout: 3000, // Timeout para escuchar el puerto
      kill_timeout: 5000, // Timeout para matar el proceso
      
      // Logs
      error_file: '/var/log/noa/error.log',
      out_file: '/var/log/noa/out.log',
      log_file: '/var/log/noa/combined.log',
      time: true, // Agregar timestamp a los logs
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true, // Combinar logs de todas las instancias
      
      // Rotación de logs (requiere pm2-logrotate)
      // Instalar con: pm2 install pm2-logrotate
      // pm2 set pm2-logrotate:max_size 10M
      // pm2 set pm2-logrotate:retain 30
      // pm2 set pm2-logrotate:compress true
      
      // Reinicio programado (opcional)
      // cron_restart: '0 0 * * *', // Reiniciar cada día a medianoche
      
      // Configuración de monitoreo
      instance_var: 'INSTANCE_ID',
      
      // Argumentos adicionales
      args: '',
      
      // Configuración de Node.js
      node_args: '--max-old-space-size=512', // Límite de memoria para Node.js
      
      // Ignorar señales
      ignore_watch: ['node_modules', 'logs', '.git'],
      
      // Comportamiento en caso de error
      wait_ready: true, // Esperar señal de "ready" desde la app
      shutdown_with_message: true, // Permitir shutdown graceful
    },
    
    // Configuración para webhook de despliegue (opcional)
    {
      name: 'noa-webhook',
      script: './webhook-server.js',
      cwd: '/var/www/noa',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        WEBHOOK_PORT: 9000,
        WEBHOOK_SECRET: process.env.WEBHOOK_SECRET || 'change-this-secret',
      },
      autorestart: true,
      max_memory_restart: '100M',
      error_file: '/var/log/noa/webhook-error.log',
      out_file: '/var/log/noa/webhook-out.log',
    },
  ],
  
  // Configuración de despliegue
  deploy: {
    production: {
      // Usuario SSH
      user: 'root',
      
      // Host del servidor
      host: ['tuservidor.com'],
      
      // Puerto SSH (por defecto 22)
      port: 22,
      
      // Repositorio Git
      repo: 'git@github.com:tuusuario/noa.git',
      
      // Branch a desplegar
      ref: 'origin/main',
      
      // Directorio en el servidor
      path: '/var/www/noa',
      
      // Comandos pre-deploy (en servidor local)
      'pre-deploy-local': 'echo "Iniciando despliegue..."',
      
      // Comandos post-deploy (en servidor remoto)
      'post-deploy': 'pnpm install && pnpm build && pm2 reload ecosystem.config.js --env production && pm2 save',
      
      // Comandos pre-setup (primera vez)
      'pre-setup': 'apt-get update && apt-get install -y git',
      
      // Variables de entorno
      env: {
        NODE_ENV: 'production',
      },
    },
    
    staging: {
      user: 'root',
      host: ['staging.tuservidor.com'],
      repo: 'git@github.com:tuusuario/noa.git',
      ref: 'origin/develop',
      path: '/var/www/noa-staging',
      'post-deploy': 'pnpm install && pnpm build && pm2 reload ecosystem.config.js --env staging',
      env: {
        NODE_ENV: 'staging',
      },
    },
  },
};

/**
 * Comandos útiles de PM2:
 * 
 * Iniciar aplicación:
 *   pm2 start ecosystem.config.js
 * 
 * Detener aplicación:
 *   pm2 stop noa-server
 * 
 * Reiniciar aplicación:
 *   pm2 restart noa-server
 * 
 * Recargar sin downtime:
 *   pm2 reload noa-server
 * 
 * Ver logs:
 *   pm2 logs noa-server
 *   pm2 logs noa-server --lines 100
 * 
 * Monitorear:
 *   pm2 monit
 *   pm2 status
 * 
 * Guardar configuración:
 *   pm2 save
 * 
 * Configurar inicio automático:
 *   pm2 startup
 *   pm2 save
 * 
 * Desplegar desde local:
 *   pm2 deploy production setup    # Primera vez
 *   pm2 deploy production           # Despliegues posteriores
 *   pm2 deploy production revert 1  # Revertir al deploy anterior
 */
