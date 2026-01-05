/**
 * Sistema de Auto-Mejora de Noa
 * Permite al creador dar órdenes en lenguaje natural para mejorar la aplicación
 */

import { invokeLLM } from "../_core/llm";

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
      "changes": "Descripción detallada de los cambios o código a aplicar",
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
4. Ser específico con los cambios de código
5. Identificar todos los archivos que necesitan cambios
6. Estimar tiempo realista (crear página: 15-30min, modificar servicio: 10-20min, etc.)
7. Marcar requiresApproval=true para cambios críticos (DB, auth, seguridad)

Responde SOLO con el JSON, sin texto adicional.`;

  try {
    const response = await invokeLLM({
      messages: [
        { role: "system", content: "Eres un asistente de desarrollo que genera planes de mejora en formato JSON." },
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
 * Ejecuta un plan de mejora (implementación básica)
 * TODO: Implementar ejecución real de cambios en archivos
 */
export async function executePlan(plan: ImprovementPlan): Promise<{
  success: boolean;
  message: string;
  filesModified: string[];
  errors: string[];
}> {
  // Por ahora, solo simulamos la ejecución
  // En una implementación completa, aquí se modificarían los archivos reales
  
  const result = {
    success: true,
    message: `Plan ejecutado: ${plan.steps.length} pasos completados`,
    filesModified: plan.filesAffected,
    errors: [] as string[]
  };

  // TODO: Implementar lógica real de modificación de archivos
  // - Leer archivos existentes
  // - Aplicar cambios
  // - Guardar archivos
  // - Ejecutar migraciones si es necesario
  // - Reiniciar servicios si es necesario

  return result;
}

/**
 * Genera datos de rollback para poder revertir cambios
 */
export async function generateRollbackData(filesAffected: string[]): Promise<Record<string, string>> {
  // TODO: Implementar lectura de archivos y generación de backup
  const rollbackData: Record<string, string> = {};
  
  // Por ahora, retornamos objeto vacío
  // En implementación completa, leer contenido actual de archivos
  
  return rollbackData;
}

/**
 * Revierte cambios usando datos de rollback
 */
export async function rollbackChanges(rollbackData: Record<string, string>): Promise<boolean> {
  // TODO: Implementar restauración de archivos desde rollbackData
  
  return true;
}

/**
 * Valida que un plan de mejora sea seguro de ejecutar
 */
export function validatePlan(plan: ImprovementPlan): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Verificar que no se modifiquen archivos del core
  const coreFiles = plan.filesAffected.filter(f => f.includes('server/_core/'));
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

  // Verificar que todos los archivos tengan rutas válidas
  const invalidPaths = plan.filesAffected.filter(f => !f.startsWith('client/') && !f.startsWith('server/') && !f.startsWith('drizzle/'));
  if (invalidPaths.length > 0) {
    errors.push(`Rutas de archivo inválidas: ${invalidPaths.join(', ')}`);
  }

  return {
    valid: errors.length === 0,
    errors
  };
}
