/**
 * Sistema de Auto-Mejora de Noa con Auto-Ejecución Real
 * Permite al creador dar órdenes en lenguaje natural para mejorar la aplicación
 * y ejecutar los cambios automáticamente
 */

import { invokeLLM } from "../_core/llm";
import * as fs from 'fs/promises';
import * as path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

/**
 * Detecta la raíz del proyecto dinámicamente
 * Prioriza: variable de entorno > process.cwd() > detección automática
 */
function getProjectRoot(): string {
  // 1. Variable de entorno explícita
  if (process.env.NOA_PROJECT_ROOT) {
    return process.env.NOA_PROJECT_ROOT;
  }

  // 2. Usar directorio de trabajo actual
  const cwd = process.cwd();

  // 3. Si estamos en un subdirectorio, buscar la raíz del proyecto
  // La raíz tiene package.json con "name": "noa"
  let currentDir = __dirname;
  while (currentDir !== path.dirname(currentDir)) {
    const packagePath = path.join(currentDir, 'package.json');
    try {
      // Verificación síncrona para inicialización
      const exists = require('fs').existsSync(packagePath);
      if (exists) {
        const pkg = JSON.parse(require('fs').readFileSync(packagePath, 'utf-8'));
        if (pkg.name === 'noa' || pkg.name === '@noa/app') {
          return currentDir;
        }
      }
    } catch {
      // Continuar buscando
    }
    currentDir = path.dirname(currentDir);
  }

  return cwd;
}

const PROJECT_ROOT = getProjectRoot();

export interface ImprovementPlan {
  interpretation: string;
  category: 'feature' | 'bugfix' | 'optimization' | 'security' | 'ui' | 'backend';
  priority: 'low' | 'medium' | 'high' | 'critical';
  estimatedTime: number; // minutos
  filesAffected: string[];
  steps: ImprovementStep[];
  requiresApproval: boolean;
  risks: string[];
  dependencies: string[];
}

export interface ImprovementStep {
  stepNumber: number;
  description: string;
  action: 'create' | 'modify' | 'delete';
  file: string;
  changes: string; // Descripción de los cambios o código a aplicar
  verification: string; // Cómo verificar que el cambio funcionó
}


/**
 * Interpreta un comando en lenguaje natural y genera un plan de mejora
 */
export async function interpretCommand(command: string): Promise<ImprovementPlan> {
  const prompt = `Eres un asistente de desarrollo de software especializado en analizar solicitudes de mejora y generar planes de ejecución detallados.

**Contexto del Proyecto:**
- Aplicación: Noa - Sistema de IA Extractiva y Generativa con funcionalidades SEO avanzadas
- Stack: React 19, TypeScript, tRPC, Express, MySQL (Drizzle ORM), Tailwind CSS
- Estructura:
  - Frontend: client/src/ (páginas, componentes, hooks)
  - Backend: server/ (routers.ts, db.ts, services/)
  - Base de datos: drizzle/schema.ts
  - Core: server/_core/ (NO MODIFICAR)

**Comando del usuario:**
"${command}"

**Tu tarea:**
Analiza el comando y genera un plan de mejora estructurado en formato JSON con esta estructura:

{
  "interpretation": "Descripción clara de lo que el usuario quiere lograr",
  "category": "feature|bugfix|optimization|security|ui|backend",
  "priority": "low|medium|high|critical",
  "estimatedTime": número_de_minutos,
  "filesAffected": ["lista", "de", "archivos", "a", "modificar"],
  "steps": [
    {
      "stepNumber": 1,
      "description": "Descripción del paso",
      "action": "create|modify|delete",
      "file": "ruta/del/archivo",
      "changes": "Código completo o cambios específicos a aplicar (usa sintaxis de búsqueda/reemplazo para modificaciones)",
      "verification": "Cómo verificar que funcionó"
    }
  ],
  "requiresApproval": true|false,
  "risks": ["lista", "de", "riesgos", "potenciales"],
  "dependencies": ["lista", "de", "dependencias", "o", "archivos", "relacionados"]
}

**Reglas importantes:**
1. NO modificar archivos en server/_core/ (son del sistema)
2. Para cambios en base de datos, modificar drizzle/schema.ts primero
3. Siempre incluir pasos de verificación
4. Ser MUY específico con los cambios de código - incluir código completo cuando sea posible
5. Para modificaciones, usar formato: "BUSCAR: código_a_buscar\nREEMPLAZAR: código_nuevo"
6. Identificar todos los archivos que necesitan cambios
7. Estimar tiempo realista (crear página: 15-30min, modificar servicio: 10-20min, etc.)
8. Marcar requiresApproval=true para cambios críticos (DB, auth, seguridad)

Responde SOLO con el JSON, sin texto adicional.`;

  try {
    const response = await invokeLLM({
      messages: [
        { role: "system", content: "Eres un asistente de desarrollo que genera planes de mejora en formato JSON con código ejecutable." },
        { role: "user", content: prompt }
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "improvement_plan",
          strict: true,
          schema: {
            type: "object",
            properties: {
              interpretation: { type: "string" },
              category: { type: "string", enum: ["feature", "bugfix", "optimization", "security", "ui", "backend"] },
              priority: { type: "string", enum: ["low", "medium", "high", "critical"] },
              estimatedTime: { type: "number" },
              filesAffected: { type: "array", items: { type: "string" } },
              steps: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    stepNumber: { type: "number" },
                    description: { type: "string" },
                    action: { type: "string", enum: ["create", "modify", "delete"] },
                    file: { type: "string" },
                    changes: { type: "string" },
                    verification: { type: "string" }
                  },
                  required: ["stepNumber", "description", "action", "file", "changes", "verification"],
                  additionalProperties: false
                }
              },
              requiresApproval: { type: "boolean" },
              risks: { type: "array", items: { type: "string" } },
              dependencies: { type: "array", items: { type: "string" } }
            },
            required: ["interpretation", "category", "priority", "estimatedTime", "filesAffected", "steps", "requiresApproval", "risks", "dependencies"],
            additionalProperties: false
          }
        }
      }
    });

    const content = response.choices[0]?.message?.content;
    if (!content || typeof content !== 'string') {
      throw new Error("No se recibió respuesta válida de la IA");
    }

    const plan: ImprovementPlan = JSON.parse(content);
    return plan;
  } catch (error) {
    console.error("[AutoImprovement] Error interpretando comando:", error);
    throw new Error(`Error al interpretar el comando: ${error instanceof Error ? error.message : 'Error desconocido'}`);
  }
}

/**
 * Ejecuta un plan de mejora con auto-ejecución real
 */
export async function executePlan(plan: ImprovementPlan): Promise<{
  success: boolean;
  message: string;
  filesModified: string[];
  errors: string[];
}> {
  const result = {
    success: true,
    message: '',
    filesModified: [] as string[],
    errors: [] as string[]
  };

  try {
    // 1. Generar backup antes de aplicar cambios
    const rollbackData = await generateRollbackData(plan.filesAffected);
    
    // 2. Ejecutar cada paso del plan
    for (const step of plan.steps) {
      try {
        await executeStep(step);
        result.filesModified.push(step.file);
      } catch (error) {
        const errorMsg = `Error en paso ${step.stepNumber}: ${error instanceof Error ? error.message : 'Error desconocido'}`;
        result.errors.push(errorMsg);
        
        // Si hay error, hacer rollback
        console.error("[AutoImprovement]", errorMsg);
        await rollbackChanges(rollbackData);
        result.success = false;
        result.message = `Ejecución fallida en paso ${step.stepNumber}. Cambios revertidos.`;
        return result;
      }
    }

    // 3. Si hay cambios en schema.ts, ejecutar migraciones
    if (plan.filesAffected.some(f => f.includes('schema.ts'))) {
      try {
        await execAsync(`cd "${PROJECT_ROOT}" && pnpm db:push`, {
          timeout: 30000,
          cwd: PROJECT_ROOT
        });
        result.filesModified.push('database_migration');
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Error desconocido';
        result.errors.push(`Error al ejecutar migraciones de base de datos: ${errorMsg}`);
      }
    }

    // 4. Si hay cambios en package.json, instalar dependencias
    if (plan.filesAffected.some(f => f.includes('package.json'))) {
      try {
        await execAsync(`cd "${PROJECT_ROOT}" && pnpm install`, {
          timeout: 60000,
          cwd: PROJECT_ROOT
        });
        result.filesModified.push('dependencies_installed');
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Error desconocido';
        result.errors.push(`Error al instalar dependencias: ${errorMsg}`);
      }
    }

    result.success = result.errors.length === 0;
    result.message = result.success 
      ? `Plan ejecutado exitosamente: ${plan.steps.length} pasos completados`
      : `Plan ejecutado con ${result.errors.length} errores`;

  } catch (error) {
    result.success = false;
    result.message = `Error general en la ejecución: ${error instanceof Error ? error.message : 'Error desconocido'}`;
    result.errors.push(result.message);
  }

  return result;
}

/**
 * Ejecuta un paso individual del plan
 */
async function executeStep(step: ImprovementStep): Promise<void> {
  const filePath = path.join(PROJECT_ROOT, step.file);

  switch (step.action) {
    case 'create':
      await createFile(filePath, step.changes);
      break;
    
    case 'modify':
      await modifyFile(filePath, step.changes);
      break;
    
    case 'delete':
      await deleteFile(filePath);
      break;
  }
}

/**
 * Valida que una ruta esté dentro del proyecto y sea segura
 */
function validateFilePath(filePath: string): void {
  const normalizedPath = path.normalize(filePath);
  const normalizedRoot = path.normalize(PROJECT_ROOT);

  // Prevenir path traversal
  if (!normalizedPath.startsWith(normalizedRoot)) {
    throw new Error(`Ruta fuera del proyecto no permitida: ${filePath}`);
  }

  // Prevenir acceso a archivos del core
  const relativePath = path.relative(normalizedRoot, normalizedPath);
  if (relativePath.startsWith('server/_core')) {
    throw new Error(`No se permite modificar archivos del core: ${filePath}`);
  }

  // Prevenir acceso a archivos de configuración sensibles
  const sensitiveFiles = ['.env', '.env.local', '.env.production', 'credentials.json', 'private.key'];
  const basename = path.basename(normalizedPath);
  if (sensitiveFiles.includes(basename)) {
    throw new Error(`No se permite modificar archivos sensibles: ${filePath}`);
  }
}

/**
 * Crea un nuevo archivo con contenido
 */
async function createFile(filePath: string, content: string): Promise<void> {
  // Validar ruta antes de crear
  validateFilePath(filePath);

  // Crear directorio si no existe
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });

  // Escribir archivo
  await fs.writeFile(filePath, content, 'utf-8');
}

/**
 * Modifica un archivo existente
 * Soporta formato BUSCAR/REEMPLAZAR o reemplazo completo del contenido
 */
async function modifyFile(filePath: string, changes: string): Promise<void> {
  // Validar que el archivo está dentro del proyecto
  const normalizedPath = path.normalize(filePath);
  const normalizedRoot = path.normalize(PROJECT_ROOT);
  if (!normalizedPath.startsWith(normalizedRoot)) {
    throw new Error(`Ruta de archivo fuera del proyecto: ${filePath}`);
  }

  // Leer contenido actual
  const currentContent = await fs.readFile(filePath, 'utf-8');

  // Aplicar cambios
  let newContent = currentContent;

  // Si el cambio usa formato BUSCAR/REEMPLAZAR
  if (changes.includes('BUSCAR:') && changes.includes('REEMPLAZAR:')) {
    // Puede haber múltiples bloques BUSCAR/REEMPLAZAR separados por ---
    const blocks = changes.split(/\n---\n/).filter(block => block.trim());

    for (const block of blocks) {
      if (block.includes('BUSCAR:') && block.includes('REEMPLAZAR:')) {
        const parts = block.split('REEMPLAZAR:');
        const searchPart = parts[0].replace('BUSCAR:', '').trim();
        const replacePart = parts[1].trim();

        // Usar split/join para reemplazar TODAS las ocurrencias (más seguro que replaceAll)
        const occurrences = newContent.split(searchPart).length - 1;
        if (occurrences === 0) {
          console.warn(`[AutoImprovement] Advertencia: No se encontró el texto a buscar en ${filePath}`);
        }
        newContent = newContent.split(searchPart).join(replacePart);
      }
    }
  } else {
    // Si no, reemplazar todo el contenido
    newContent = changes;
  }

  // Escribir nuevo contenido
  await fs.writeFile(filePath, newContent, 'utf-8');
}

/**
 * Elimina un archivo
 */
async function deleteFile(filePath: string): Promise<void> {
  // Validar ruta antes de eliminar
  validateFilePath(filePath);

  await fs.unlink(filePath);
}

/**
 * Genera datos de rollback para poder revertir cambios
 */
export async function generateRollbackData(filesAffected: string[]): Promise<Record<string, string>> {
  const rollbackData: Record<string, string> = {};
  
  for (const file of filesAffected) {
    const filePath = path.join(PROJECT_ROOT, file);
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      rollbackData[file] = content;
    } catch (error) {
      // Archivo no existe, no hay nada que respaldar
      rollbackData[file] = '';
    }
  }
  
  return rollbackData;
}

/**
 * Revierte cambios usando datos de rollback
 */
export async function rollbackChanges(rollbackData: Record<string, string>): Promise<boolean> {
  try {
    for (const [file, content] of Object.entries(rollbackData)) {
      const filePath = path.join(PROJECT_ROOT, file);
      
      if (content === '') {
        // El archivo no existía, eliminarlo
        try {
          await fs.unlink(filePath);
        } catch (error) {
          // Ignorar si el archivo no existe
        }
      } else {
        // Restaurar contenido original
        await fs.writeFile(filePath, content, 'utf-8');
      }
    }
    return true;
  } catch (error) {
    console.error("[AutoImprovement] Error en rollback:", error);
    return false;
  }
}

/**
 * Valida que un plan de mejora sea seguro de ejecutar
 */
export function validatePlan(plan: ImprovementPlan): { valid: boolean; errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Verificar que no se modifiquen archivos del core
  const coreFiles = plan.filesAffected.filter(f => f.includes('server/_core/') || f.includes('_core/'));
  if (coreFiles.length > 0) {
    errors.push(`No se pueden modificar archivos del core: ${coreFiles.join(', ')}`);
  }

  // Verificar que no haya pasos de eliminación de tablas
  const dangerousSteps = plan.steps.filter(s =>
    s.action === 'delete' && s.file.includes('schema.ts')
  );
  if (dangerousSteps.length > 0) {
    errors.push('No se pueden eliminar tablas de base de datos');
  }

  // Verificar archivos sensibles
  const sensitivePatterns = ['.env', 'credentials', 'private.key', 'secret', '.pem'];
  const sensitiveFiles = plan.filesAffected.filter(f =>
    sensitivePatterns.some(pattern => f.toLowerCase().includes(pattern))
  );
  if (sensitiveFiles.length > 0) {
    errors.push(`No se pueden modificar archivos sensibles: ${sensitiveFiles.join(', ')}`);
  }

  // Verificar rutas válidas (prevenir path traversal)
  const pathTraversalPatterns = ['../', '..\\', '~/', '/etc/', '/usr/', '/var/'];
  const traversalPaths = plan.filesAffected.filter(f =>
    pathTraversalPatterns.some(pattern => f.includes(pattern))
  );
  if (traversalPaths.length > 0) {
    errors.push(`Rutas con path traversal detectadas: ${traversalPaths.join(', ')}`);
  }

  // Verificar que todos los archivos tengan rutas válidas dentro del proyecto
  const validPrefixes = ['client/', 'server/', 'drizzle/', 'shared/', 'public/', 'scripts/'];
  const invalidPaths = plan.filesAffected.filter(f => {
    const normalized = f.replace(/^\/+/, '').replace(/\\/g, '/');
    return !validPrefixes.some(prefix => normalized.startsWith(prefix));
  });
  if (invalidPaths.length > 0) {
    errors.push(`Rutas de archivo inválidas (deben estar en ${validPrefixes.join(', ')}): ${invalidPaths.join(', ')}`);
  }

  // Advertencias para cambios de alto riesgo
  if (plan.filesAffected.some(f => f.includes('schema.ts'))) {
    warnings.push('Este plan modifica el esquema de base de datos. Se ejecutará db:push automáticamente.');
  }

  if (plan.filesAffected.some(f => f.includes('package.json'))) {
    warnings.push('Este plan modifica dependencias. Se ejecutará pnpm install automáticamente.');
  }

  if (plan.category === 'security' || plan.priority === 'critical') {
    warnings.push('Este plan tiene alto impacto. Se recomienda revisión manual antes de aplicar.');
  }

  // Verificar que cada paso tenga información completa
  for (const step of plan.steps) {
    if (!step.file || step.file.trim() === '') {
      errors.push(`Paso ${step.stepNumber}: Falta especificar el archivo`);
    }
    if (!step.changes || step.changes.trim() === '') {
      errors.push(`Paso ${step.stepNumber}: Falta especificar los cambios`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * Obtiene información del proyecto para diagnóstico
 */
export function getProjectInfo(): {
  root: string;
  detected: boolean;
  packageName?: string;
} {
  try {
    const packagePath = path.join(PROJECT_ROOT, 'package.json');
    const pkg = JSON.parse(require('fs').readFileSync(packagePath, 'utf-8'));
    return {
      root: PROJECT_ROOT,
      detected: true,
      packageName: pkg.name
    };
  } catch {
    return {
      root: PROJECT_ROOT,
      detected: false
    };
  }
}
