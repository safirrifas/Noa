/**
 * Configuración Multi-Entorno para Noa
 * 
 * Este archivo gestiona la configuración según el entorno:
 * - local: Desarrollo en computadora local
 * - server: Servidor privado de producción
 * - production: Producción final (si aplica)
 */

export type Environment = 'local' | 'server' | 'production';

export interface AppConfig {
  env: Environment;
  isDevelopment: boolean;
  isProduction: boolean;
  isServer: boolean;
  
  // URLs
  frontendUrl: string;
  backendUrl: string;
  apiUrl: string;
  
  // Base de datos
  database: {
    host: string;
    port: number;
    name: string;
    syncEnabled: boolean;
  };
  
  // Autenticación
  auth: {
    sessionDuration: number; // en segundos
    multiUserEnabled: boolean;
    registrationEnabled: boolean;
  };
  
  // Features
  features: {
    creatorPanel: boolean;
    autoImprovement: boolean;
    multiUser: boolean;
    analytics: boolean;
    notifications: boolean;
  };
  
  // Sincronización
  sync: {
    enabled: boolean;
    gitRemote?: string;
    autoPush: boolean;
    autoPull: boolean;
  };
}

/**
 * Detecta el entorno actual basado en variables de entorno
 */
export function detectEnvironment(): Environment {
  const nodeEnv = process.env.NODE_ENV;
  const customEnv = process.env.APP_ENV as Environment | undefined;
  
  if (customEnv) {
    return customEnv;
  }
  
  if (nodeEnv === 'production') {
    return 'production';
  }
  
  // Por defecto, asumimos local
  return 'local';
}

/**
 * Configuración para entorno local
 */
const localConfig: AppConfig = {
  env: 'local',
  isDevelopment: true,
  isProduction: false,
  isServer: false,
  
  frontendUrl: 'http://localhost:5173',
  backendUrl: 'http://localhost:3000',
  apiUrl: 'http://localhost:3000/api',
  
  database: {
    host: 'localhost',
    port: 3306,
    name: 'noa',
    syncEnabled: false, // No sincronizar en local
  },
  
  auth: {
    sessionDuration: 7 * 24 * 60 * 60, // 7 días
    multiUserEnabled: false, // Solo creador en local
    registrationEnabled: false,
  },
  
  features: {
    creatorPanel: true,
    autoImprovement: true,
    multiUser: false,
    analytics: true,
    notifications: true,
  },
  
  sync: {
    enabled: true,
    autoPush: false, // Manual en local
    autoPull: false,
  },
};

/**
 * Configuración para servidor privado
 */
const serverConfig: AppConfig = {
  env: 'server',
  isDevelopment: false,
  isProduction: true,
  isServer: true,
  
  frontendUrl: process.env.FRONTEND_URL || 'https://noa.tudominio.com',
  backendUrl: process.env.BACKEND_URL || 'https://api.noa.tudominio.com',
  apiUrl: process.env.API_URL || 'https://api.noa.tudominio.com/api',
  
  database: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    name: process.env.DB_NAME || 'noa',
    syncEnabled: true, // Sincronizar con local
  },
  
  auth: {
    sessionDuration: 30 * 24 * 60 * 60, // 30 días
    multiUserEnabled: true, // Multi-usuario en servidor
    registrationEnabled: true,
  },
  
  features: {
    creatorPanel: true,
    autoImprovement: true,
    multiUser: true,
    analytics: true,
    notifications: true,
  },
  
  sync: {
    enabled: true,
    gitRemote: process.env.GIT_REMOTE,
    autoPush: false, // Solo el creador puede hacer push
    autoPull: true, // Auto-pull en servidor
  },
};

/**
 * Configuración para producción final (si aplica)
 */
const productionConfig: AppConfig = {
  ...serverConfig,
  env: 'production',
};

/**
 * Obtiene la configuración según el entorno actual
 */
export function getConfig(): AppConfig {
  const env = detectEnvironment();
  
  switch (env) {
    case 'local':
      return localConfig;
    case 'server':
      return serverConfig;
    case 'production':
      return productionConfig;
    default:
      return localConfig;
  }
}

/**
 * Configuración actual del sistema
 */
export const config = getConfig();

/**
 * Helper para verificar si estamos en un entorno específico
 */
export const isLocal = () => config.env === 'local';
export const isServer = () => config.env === 'server';
export const isProduction = () => config.env === 'production';

/**
 * Helper para verificar si una feature está habilitada
 */
export const isFeatureEnabled = (feature: keyof AppConfig['features']): boolean => {
  return config.features[feature];
};
