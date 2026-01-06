/**
 * Servidor de Webhooks para Despliegue Automático de Noa
 * 
 * Este servidor escucha webhooks de GitHub/GitLab y ejecuta
 * el script de despliegue automáticamente cuando hay cambios.
 */

const express = require('express');
const crypto = require('crypto');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.WEBHOOK_PORT || 9000;
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || 'change-this-secret';
const PROJECT_PATH = process.env.PROJECT_PATH || '/var/www/noa';
const LOG_FILE = path.join(PROJECT_PATH, 'logs', 'webhook.log');

// Middleware para parsear JSON
app.use(express.json());

/**
 * Función para escribir logs
 */
function log(message) {
  const timestamp = new Date().toISOString();
  const logMessage = `[${timestamp}] ${message}\n`;
  
  console.log(logMessage.trim());
  
  // Escribir en archivo de log
  const logDir = path.dirname(LOG_FILE);
  if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true });
  }
  fs.appendFileSync(LOG_FILE, logMessage);
}

/**
 * Verificar firma de GitHub
 */
function verifyGitHubSignature(payload, signature) {
  if (!signature) return false;
  
  const hmac = crypto.createHmac('sha256', WEBHOOK_SECRET);
  const digest = 'sha256=' + hmac.update(payload).digest('hex');
  
  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(digest)
  );
}

/**
 * Verificar token de GitLab
 */
function verifyGitLabToken(token) {
  return token === WEBHOOK_SECRET;
}

/**
 * Ejecutar script de despliegue
 */
function executeDeploy(branch, source) {
  return new Promise((resolve, reject) => {
    log(`🚀 Iniciando despliegue desde ${source} (branch: ${branch})`);
    
    const deployScript = path.join(PROJECT_PATH, 'deploy.sh');
    
    // Verificar que el script existe
    if (!fs.existsSync(deployScript)) {
      const error = `Script de despliegue no encontrado: ${deployScript}`;
      log(`❌ ${error}`);
      return reject(new Error(error));
    }
    
    // Ejecutar script de despliegue
    const command = `cd ${PROJECT_PATH} && bash deploy.sh`;
    
    exec(command, { maxBuffer: 1024 * 1024 * 10 }, (error, stdout, stderr) => {
      if (error) {
        log(`❌ Error en despliegue: ${error.message}`);
        log(`stderr: ${stderr}`);
        return reject(error);
      }
      
      log(`✅ Despliegue completado exitosamente`);
      log(`stdout: ${stdout}`);
      
      if (stderr) {
        log(`stderr: ${stderr}`);
      }
      
      resolve({ success: true, output: stdout });
    });
  });
}

/**
 * Endpoint de salud
 */
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

/**
 * Webhook de GitHub
 */
app.post('/webhook/github', async (req, res) => {
  try {
    const signature = req.headers['x-hub-signature-256'];
    const event = req.headers['x-github-event'];
    const payload = JSON.stringify(req.body);
    
    log(`📥 Webhook recibido de GitHub (evento: ${event})`);
    
    // Verificar firma
    if (!verifyGitHubSignature(payload, signature)) {
      log('❌ Firma de GitHub inválida');
      return res.status(401).json({ error: 'Firma inválida' });
    }
    
    // Solo procesar eventos push
    if (event !== 'push') {
      log(`⏭️  Evento ${event} ignorado (solo se procesan push)`);
      return res.json({ message: 'Evento ignorado' });
    }
    
    const data = req.body;
    const branch = data.ref?.replace('refs/heads/', '');
    
    // Solo desplegar desde la rama principal
    if (branch !== 'main' && branch !== 'master') {
      log(`⏭️  Branch ${branch} ignorado (solo main/master)`);
      return res.json({ message: 'Branch ignorado' });
    }
    
    // Responder inmediatamente
    res.json({ message: 'Despliegue iniciado' });
    
    // Ejecutar despliegue en background
    executeDeploy(branch, 'GitHub')
      .then(() => log('🎉 Despliegue desde GitHub completado'))
      .catch(error => log(`❌ Error en despliegue desde GitHub: ${error.message}`));
    
  } catch (error) {
    log(`❌ Error procesando webhook de GitHub: ${error.message}`);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

/**
 * Webhook de GitLab
 */
app.post('/webhook/gitlab', async (req, res) => {
  try {
    const token = req.headers['x-gitlab-token'];
    const event = req.headers['x-gitlab-event'];
    
    log(`📥 Webhook recibido de GitLab (evento: ${event})`);
    
    // Verificar token
    if (!verifyGitLabToken(token)) {
      log('❌ Token de GitLab inválido');
      return res.status(401).json({ error: 'Token inválido' });
    }
    
    // Solo procesar eventos push
    if (event !== 'Push Hook') {
      log(`⏭️  Evento ${event} ignorado (solo se procesan Push Hook)`);
      return res.json({ message: 'Evento ignorado' });
    }
    
    const data = req.body;
    const branch = data.ref?.replace('refs/heads/', '');
    
    // Solo desplegar desde la rama principal
    if (branch !== 'main' && branch !== 'master') {
      log(`⏭️  Branch ${branch} ignorado (solo main/master)`);
      return res.json({ message: 'Branch ignorado' });
    }
    
    // Responder inmediatamente
    res.json({ message: 'Despliegue iniciado' });
    
    // Ejecutar despliegue en background
    executeDeploy(branch, 'GitLab')
      .then(() => log('🎉 Despliegue desde GitLab completado'))
      .catch(error => log(`❌ Error en despliegue desde GitLab: ${error.message}`));
    
  } catch (error) {
    log(`❌ Error procesando webhook de GitLab: ${error.message}`);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

/**
 * Webhook genérico (para testing)
 */
app.post('/webhook/deploy', async (req, res) => {
  try {
    const { secret, branch = 'main' } = req.body;
    
    log(`📥 Webhook genérico recibido`);
    
    // Verificar secret
    if (secret !== WEBHOOK_SECRET) {
      log('❌ Secret inválido');
      return res.status(401).json({ error: 'Secret inválido' });
    }
    
    // Responder inmediatamente
    res.json({ message: 'Despliegue iniciado' });
    
    // Ejecutar despliegue en background
    executeDeploy(branch, 'Manual')
      .then(() => log('🎉 Despliegue manual completado'))
      .catch(error => log(`❌ Error en despliegue manual: ${error.message}`));
    
  } catch (error) {
    log(`❌ Error procesando webhook genérico: ${error.message}`);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

/**
 * Iniciar servidor
 */
app.listen(PORT, () => {
  log(`🎧 Servidor de webhooks escuchando en puerto ${PORT}`);
  log(`📁 Directorio del proyecto: ${PROJECT_PATH}`);
  log(`📝 Archivo de logs: ${LOG_FILE}`);
});

/**
 * Manejo de errores no capturados
 */
process.on('uncaughtException', (error) => {
  log(`❌ Excepción no capturada: ${error.message}`);
  log(error.stack);
});

process.on('unhandledRejection', (reason, promise) => {
  log(`❌ Promesa rechazada no manejada: ${reason}`);
});

/**
 * Manejo de señales de terminación
 */
process.on('SIGTERM', () => {
  log('📴 Recibida señal SIGTERM, cerrando servidor...');
  process.exit(0);
});

process.on('SIGINT', () => {
  log('📴 Recibida señal SIGINT, cerrando servidor...');
  process.exit(0);
});

/**
 * Instrucciones de uso:
 * 
 * 1. Configurar webhook en GitHub:
 *    - Ir a Settings > Webhooks > Add webhook
 *    - Payload URL: https://tudominio.com/webhook/github
 *    - Content type: application/json
 *    - Secret: [tu WEBHOOK_SECRET]
 *    - Events: Just the push event
 * 
 * 2. Configurar webhook en GitLab:
 *    - Ir a Settings > Webhooks
 *    - URL: https://tudominio.com/webhook/gitlab
 *    - Secret token: [tu WEBHOOK_SECRET]
 *    - Trigger: Push events
 *    - Branch: main
 * 
 * 3. Testing manual:
 *    curl -X POST https://tudominio.com/webhook/deploy \
 *      -H "Content-Type: application/json" \
 *      -d '{"secret": "tu-secret", "branch": "main"}'
 */
