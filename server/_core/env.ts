/**
 * Configuración y validación de variables de entorno
 * Este módulo asegura que todas las variables requeridas estén presentes
 */

// Variables requeridas para que la aplicación funcione
const REQUIRED_ENV_VARS = [
  "DATABASE_URL",
  "JWT_SECRET",
  "VITE_APP_ID",
] as const;

// Variables requeridas solo en producción
const REQUIRED_IN_PRODUCTION = [
  "OAUTH_SERVER_URL",
  "OWNER_OPEN_ID",
  "BUILT_IN_FORGE_API_URL",
  "BUILT_IN_FORGE_API_KEY",
] as const;

/**
 * Valida que las variables de entorno requeridas estén configuradas
 * @throws Error si faltan variables requeridas
 */
function validateEnv(): void {
  const missing: string[] = [];
  const isProduction = process.env.NODE_ENV === "production";

  // Validar variables siempre requeridas
  for (const envVar of REQUIRED_ENV_VARS) {
    if (!process.env[envVar]) {
      missing.push(envVar);
    }
  }

  // Validar variables requeridas en producción
  if (isProduction) {
    for (const envVar of REQUIRED_IN_PRODUCTION) {
      if (!process.env[envVar]) {
        missing.push(envVar);
      }
    }
  }

  if (missing.length > 0) {
    const message = `
╔══════════════════════════════════════════════════════════════╗
║  ERROR: Variables de entorno faltantes                       ║
╠══════════════════════════════════════════════════════════════╣
║  Las siguientes variables son requeridas:                    ║
${missing.map((v) => `║  - ${v.padEnd(55)}║`).join("\n")}
╠══════════════════════════════════════════════════════════════╣
║  Crea un archivo .env basado en .env.example                 ║
╚══════════════════════════════════════════════════════════════╝
`;
    console.error(message);

    // En desarrollo, solo advertir. En producción, fallar.
    if (isProduction) {
      throw new Error(`Variables de entorno faltantes: ${missing.join(", ")}`);
    } else {
      console.warn("⚠️  Continuando en modo desarrollo con configuración incompleta...\n");
    }
  }
}

// Ejecutar validación al importar el módulo
validateEnv();

/**
 * Configuración centralizada de la aplicación
 */
export const ENV = {
  // Aplicación
  appId: process.env.VITE_APP_ID ?? "noa-dev",
  isProduction: process.env.NODE_ENV === "production",
  port: parseInt(process.env.PORT ?? "3000", 10),

  // Base de datos
  databaseUrl: process.env.DATABASE_URL ?? "",

  // Autenticación
  cookieSecret: process.env.JWT_SECRET ?? "dev-secret-change-in-production",
  oAuthServerUrl: process.env.OAUTH_SERVER_URL ?? "",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",

  // LLM / IA
  forgeApiUrl: process.env.BUILT_IN_FORGE_API_URL ?? "https://api.openai.com/v1",
  forgeApiKey: process.env.BUILT_IN_FORGE_API_KEY ?? "",

  // AWS S3 (opcional)
  aws: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    region: process.env.AWS_REGION ?? "us-east-1",
    s3Bucket: process.env.S3_BUCKET_NAME,
  },
} as const;

// Tipo para acceso seguro a la configuración
export type EnvConfig = typeof ENV;
