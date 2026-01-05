# Sistema de Auto-Mejora de Noa

## Objetivo
Crear un sistema que permita al creador de Noa dar órdenes en lenguaje natural para que la aplicación se mejore y actualice automáticamente.

## Arquitectura

### 1. Autenticación de Creador
- **Verificación**: Usar `OWNER_OPEN_ID` del entorno para identificar al creador
- **Acceso**: Solo el usuario con `openId === OWNER_OPEN_ID` puede acceder al panel
- **Ruta protegida**: `/creator-panel` (oculta en navegación normal)

### 2. Base de Datos

#### Tabla: `system_improvements`
```typescript
{
  id: number (PK),
  creatorId: string, // OWNER_OPEN_ID
  command: string, // Orden en lenguaje natural
  interpretation: string, // Interpretación de la IA
  status: 'pending' | 'processing' | 'completed' | 'failed',
  priority: 'low' | 'medium' | 'high' | 'critical',
  category: 'feature' | 'bugfix' | 'optimization' | 'security' | 'ui' | 'backend',
  estimatedTime: number, // minutos
  actualTime: number, // minutos
  filesAffected: JSON, // Array de archivos modificados
  changesApplied: JSON, // Descripción de cambios
  rollbackData: JSON, // Datos para revertir
  createdAt: timestamp,
  startedAt: timestamp,
  completedAt: timestamp
}
```

#### Tabla: `improvement_logs`
```typescript
{
  id: number (PK),
  improvementId: number (FK),
  logType: 'info' | 'warning' | 'error' | 'success',
  message: string,
  details: JSON,
  timestamp: timestamp
}
```

### 3. Flujo de Trabajo

```
1. Creador ingresa orden → "Mejora el análisis SEO para que use datos reales"
2. IA interpreta la orden → Identifica archivos a modificar, cambios necesarios
3. Sistema genera plan de ejecución → Lista de pasos con archivos y código
4. Creador aprueba el plan → Revisión antes de ejecutar
5. Sistema ejecuta cambios → Modifica archivos, actualiza código
6. Sistema verifica cambios → Ejecuta tests, verifica que funcione
7. Sistema guarda rollback → Permite revertir si algo falla
8. Sistema notifica completado → Muestra resumen de cambios
```

### 4. Componentes del Sistema

#### A. Intérprete de Comandos (IA)
- **Input**: Orden en lenguaje natural del creador
- **Output**: Plan estructurado de mejora
- **Tecnología**: `invokeLLM` con prompt especializado
- **Capacidades**:
  - Identificar archivos a modificar
  - Generar código necesario
  - Estimar tiempo de ejecución
  - Detectar dependencias y conflictos

#### B. Motor de Ejecución
- **Funciones**:
  - Leer archivos existentes
  - Aplicar cambios de código
  - Ejecutar migraciones de DB si necesario
  - Reiniciar servicios afectados
- **Seguridad**:
  - Backup automático antes de cambios
  - Validación de sintaxis
  - Rollback automático si falla

#### C. Sistema de Rollback
- **Capacidades**:
  - Guardar estado anterior de archivos
  - Revertir cambios en caso de error
  - Restaurar base de datos si necesario
- **Almacenamiento**: JSON en campo `rollbackData`

#### D. Panel de Creador (UI)
- **Secciones**:
  1. **Comando**: Input para órdenes en lenguaje natural
  2. **Plan de Ejecución**: Vista previa de cambios antes de aplicar
  3. **Historial**: Lista de mejoras realizadas
  4. **Logs en Tiempo Real**: Seguimiento de ejecución
  5. **Rollback**: Botón para revertir mejoras

### 5. Ejemplos de Comandos

```
"Mejora el análisis SEO para que use datos reales de IA"
→ Modifica server/services/seo.ts, implementa invokeLLM

"Optimiza la velocidad de carga del dashboard"
→ Analiza componentes, implementa lazy loading, optimiza queries

"Agrega autenticación de dos factores"
→ Crea tablas, implementa lógica, agrega UI

"Corrige el error de datos N/A en SEO Analysis"
→ Identifica problema, modifica servicio, verifica funcionamiento

"Implementa exportación de reportes a Excel"
→ Agrega dependencia, crea función, agrega botón en UI
```

### 6. Seguridad y Limitaciones

#### Seguridad:
- Solo el creador (OWNER_OPEN_ID) puede acceder
- Todas las mejoras requieren aprobación antes de ejecutar
- Backup automático antes de cada cambio
- Rollback disponible para revertir

#### Limitaciones:
- No puede modificar archivos del sistema core (_core/)
- No puede eliminar tablas de base de datos (solo agregar/modificar)
- No puede cambiar variables de entorno del sistema
- Requiere aprobación manual para cambios críticos

### 7. Tecnologías Utilizadas

- **IA**: `invokeLLM` para interpretar comandos y generar código
- **Base de Datos**: MySQL (tablas system_improvements, improvement_logs)
- **Backend**: tRPC procedures para ejecutar mejoras
- **Frontend**: React con UI especializada para creador
- **File System**: Node.js fs para modificar archivos
- **Testing**: Vitest para verificar cambios

### 8. Métricas y Monitoreo

- **Tiempo de ejecución** de cada mejora
- **Tasa de éxito** (completadas vs fallidas)
- **Archivos más modificados**
- **Categorías más frecuentes**
- **Tiempo promedio por categoría**

## Implementación por Fases

### Fase 1: Base de Datos y Backend
1. Crear tablas en schema.ts
2. Crear helpers en db.ts
3. Implementar routers tRPC

### Fase 2: Intérprete de IA
1. Crear servicio de interpretación
2. Implementar prompts especializados
3. Generar planes de ejecución

### Fase 3: Motor de Ejecución
1. Implementar lectura/escritura de archivos
2. Crear sistema de backup
3. Implementar rollback

### Fase 4: UI del Panel de Creador
1. Crear página /creator-panel
2. Implementar formulario de comandos
3. Crear vista de historial
4. Implementar logs en tiempo real

### Fase 5: Testing y Seguridad
1. Implementar verificación de creador
2. Crear tests unitarios
3. Probar rollback
4. Documentar uso

## Resultado Final

Un sistema completo donde el creador puede escribir órdenes como:

```
"Mejora todas las funcionalidades SEO para que usen datos reales"
```

Y Noa automáticamente:
1. Interpreta la orden
2. Genera un plan de mejora
3. Muestra vista previa al creador
4. Ejecuta los cambios tras aprobación
5. Verifica que todo funcione
6. Guarda historial y permite rollback

**Beneficio**: El creador puede mejorar Noa sin escribir código manualmente, solo dando órdenes en lenguaje natural.
