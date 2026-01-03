/**
 * Project export utilities
 * Supports exporting project data to JSON and ZIP formats
 */

import archiver from "archiver";
import { Readable } from "stream";
import * as db from "./db";

export type ExportFormat = "json" | "zip";

export type ExportResult = {
  success: boolean;
  data?: Buffer | string;
  fileName: string;
  mimeType: string;
  error?: string;
};

/**
 * Export project data to JSON
 */
export async function exportProjectToJSON(projectId: number): Promise<ExportResult> {
  try {
    const project = await db.getProjectById(projectId);
    if (!project) {
      return {
        success: false,
        fileName: "project.json",
        mimeType: "application/json",
        error: "Proyecto no encontrado",
      };
    }

    // Get all related data
    const extractions = await db.getExtractionsByProjectId(projectId);
    const generations = await db.getGenerationsByProjectId(projectId);
    const versions = await db.getProjectVersions(projectId);

    const exportData = {
      project: {
        name: project.name,
        description: project.description,
        type: project.type,
        status: project.status,
        createdAt: project.createdAt,
        updatedAt: project.updatedAt,
      },
      extractions: extractions.map(e => ({
        id: e.id,
        sourceType: e.sourceType,
        sourceUrl: e.sourceUrl,
        sourceFileName: e.sourceFileName,
        extractedContent: e.extractedContent,
        status: e.status,
        metadata: e.metadata,
        createdAt: e.createdAt,
        completedAt: e.completedAt,
      })),
      generations: generations.map(g => ({
        id: g.id,
        generationType: g.generationType,
        prompt: g.prompt,
        generatedContent: g.generatedContent,
        language: g.language,
        status: g.status,
        metadata: g.metadata,
        createdAt: g.createdAt,
        completedAt: g.completedAt,
      })),
      versions: versions.map(v => ({
        versionNumber: v.versionNumber,
        changes: v.changes,
        createdAt: v.createdAt,
      })),
      exportedAt: new Date().toISOString(),
    };

    const jsonString = JSON.stringify(exportData, null, 2);

    return {
      success: true,
      data: jsonString,
      fileName: `${project.name.toLowerCase().replace(/\s+/g, "-")}-export.json`,
      mimeType: "application/json",
    };
  } catch (error) {
    return {
      success: false,
      fileName: "project.json",
      mimeType: "application/json",
      error: error instanceof Error ? error.message : "Error al exportar a JSON",
    };
  }
}

/**
 * Export project data to ZIP
 */
export async function exportProjectToZIP(projectId: number): Promise<ExportResult> {
  try {
    const project = await db.getProjectById(projectId);
    if (!project) {
      return {
        success: false,
        fileName: "project.zip",
        mimeType: "application/zip",
        error: "Proyecto no encontrado",
      };
    }

    // Get all related data
    const extractions = await db.getExtractionsByProjectId(projectId);
    const generations = await db.getGenerationsByProjectId(projectId);
    const versions = await db.getProjectVersions(projectId);

    // Create ZIP archive
    const archive = archiver("zip", {
      zlib: { level: 9 },
    });

    const chunks: Buffer[] = [];
    
    // Collect chunks
    archive.on("data", (chunk) => {
      chunks.push(chunk);
    });

    // Wait for archive to finish
    const archivePromise = new Promise<Buffer>((resolve, reject) => {
      archive.on("end", () => {
        resolve(Buffer.concat(chunks));
      });
      archive.on("error", (err) => {
        reject(err);
      });
    });

    // Add project info
    const projectInfo = {
      name: project.name,
      description: project.description,
      type: project.type,
      status: project.status,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
    };
    archive.append(JSON.stringify(projectInfo, null, 2), { name: "project.json" });

    // Add README
    const readme = `# ${project.name}

${project.description || ""}

## Información del Proyecto

- **Tipo**: ${project.type}
- **Estado**: ${project.status}
- **Creado**: ${project.createdAt}
- **Actualizado**: ${project.updatedAt}

## Contenido del Export

- \`project.json\` - Información del proyecto
- \`extractions/\` - Datos extraídos (${extractions.length} archivos)
- \`generations/\` - Código y configuraciones generadas (${generations.length} archivos)
- \`versions/\` - Historial de versiones (${versions.length} versiones)

---
Exportado el ${new Date().toISOString()}
`;
    archive.append(readme, { name: "README.md" });

    // Add extractions
    extractions.forEach((extraction, index) => {
      const fileName = extraction.sourceFileName || `extraction-${index + 1}.txt`;
      const content = extraction.extractedContent || "";
      archive.append(content, { name: `extractions/${fileName}` });

      // Add extraction metadata
      const metadata = {
        id: extraction.id,
        sourceType: extraction.sourceType,
        sourceUrl: extraction.sourceUrl,
        status: extraction.status,
        metadata: extraction.metadata,
        createdAt: extraction.createdAt,
        completedAt: extraction.completedAt,
      };
      archive.append(JSON.stringify(metadata, null, 2), { 
        name: `extractions/${fileName}.meta.json` 
      });
    });

    // Add generations
    generations.forEach((generation, index) => {
      const ext = generation.language === "python" ? "py" :
                  generation.language === "typescript" ? "ts" :
                  generation.language === "javascript" ? "js" : "txt";
      const fileName = `generation-${index + 1}.${ext}`;
      const content = generation.generatedContent || "";
      archive.append(content, { name: `generations/${fileName}` });

      // Add generation metadata
      const metadata = {
        id: generation.id,
        generationType: generation.generationType,
        prompt: generation.prompt,
        language: generation.language,
        status: generation.status,
        metadata: generation.metadata,
        createdAt: generation.createdAt,
        completedAt: generation.completedAt,
      };
      archive.append(JSON.stringify(metadata, null, 2), { 
        name: `generations/${fileName}.meta.json` 
      });
    });

    // Add versions
    if (versions.length > 0) {
      const versionsData = versions.map(v => ({
        versionNumber: v.versionNumber,
        changes: v.changes,
        createdAt: v.createdAt,
      }));
      archive.append(JSON.stringify(versionsData, null, 2), { name: "versions/history.json" });
    }

    // Finalize archive
    archive.finalize();

    // Wait for completion
    const buffer = await archivePromise;

    return {
      success: true,
      data: buffer,
      fileName: `${project.name.toLowerCase().replace(/\s+/g, "-")}-export.zip`,
      mimeType: "application/zip",
    };
  } catch (error) {
    return {
      success: false,
      fileName: "project.zip",
      mimeType: "application/zip",
      error: error instanceof Error ? error.message : "Error al exportar a ZIP",
    };
  }
}

/**
 * Main export function
 */
export async function exportProject(
  projectId: number,
  format: ExportFormat
): Promise<ExportResult> {
  switch (format) {
    case "json":
      return exportProjectToJSON(projectId);
    case "zip":
      return exportProjectToZIP(projectId);
    default:
      return {
        success: false,
        fileName: "export",
        mimeType: "application/octet-stream",
        error: `Formato no soportado: ${format}`,
      };
  }
}
