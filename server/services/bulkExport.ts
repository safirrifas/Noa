import archiver from 'archiver';
import { Readable } from 'stream';

export interface ExportItem {
  id: number;
  name: string;
  data: any;
}

/**
 * Genera un archivo ZIP con PDFs de múltiples proyectos
 */
export async function exportProjectsToZip(projects: ExportItem[]): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const archive = archiver('zip', {
      zlib: { level: 9 } // Máxima compresión
    });

    const chunks: Buffer[] = [];
    
    archive.on('data', (chunk) => chunks.push(chunk));
    archive.on('end', () => resolve(Buffer.concat(chunks)));
    archive.on('error', (err) => reject(err));

    // Agregar cada proyecto como PDF al ZIP
    projects.forEach((project) => {
      const pdfContent = generateProjectPDF(project);
      archive.append(pdfContent, { name: `${sanitizeFilename(project.name)}.pdf` });
    });

    archive.finalize();
  });
}

/**
 * Genera un archivo ZIP con PDFs de múltiples análisis SEO
 */
export async function exportSeoAnalysesToZip(analyses: ExportItem[]): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const archive = archiver('zip', {
      zlib: { level: 9 }
    });

    const chunks: Buffer[] = [];
    
    archive.on('data', (chunk) => chunks.push(chunk));
    archive.on('end', () => resolve(Buffer.concat(chunks)));
    archive.on('error', (err) => reject(err));

    // Agregar cada análisis SEO como PDF al ZIP
    analyses.forEach((analysis) => {
      const pdfContent = generateSeoAnalysisPDF(analysis);
      archive.append(pdfContent, { name: `SEO_${sanitizeFilename(analysis.name)}.pdf` });
    });

    archive.finalize();
  });
}

/**
 * Genera PDF de un proyecto
 */
function generateProjectPDF(project: ExportItem): Buffer {
  const PDFDocument = require('pdfkit');
  const doc = new PDFDocument();
  const chunks: Buffer[] = [];

  doc.on('data', (chunk: Buffer) => chunks.push(chunk));
  doc.on('end', () => {});

  // Título
  doc.fontSize(24).text(project.name, { align: 'center' });
  doc.moveDown();

  // Información del proyecto
  doc.fontSize(14).text(`ID: ${project.id}`);
  doc.text(`Estado: ${project.data.status || 'N/A'}`);
  doc.moveDown();

  if (project.data.description) {
    doc.fontSize(12).text('Descripción:', { underline: true });
    doc.fontSize(10).text(project.data.description);
    doc.moveDown();
  }

  // Fechas
  doc.fontSize(12).text('Información de fechas:', { underline: true });
  doc.fontSize(10).text(`Creado: ${new Date(project.data.createdAt).toLocaleString('es-ES')}`);
  doc.text(`Actualizado: ${new Date(project.data.updatedAt).toLocaleString('es-ES')}`);

  doc.end();

  return Buffer.concat(chunks);
}

/**
 * Genera PDF de un análisis SEO
 */
function generateSeoAnalysisPDF(analysis: ExportItem): Buffer {
  const PDFDocument = require('pdfkit');
  const doc = new PDFDocument();
  const chunks: Buffer[] = [];

  doc.on('data', (chunk: Buffer) => chunks.push(chunk));
  doc.on('end', () => {});

  // Título
  doc.fontSize(24).text(`Análisis SEO: ${analysis.name}`, { align: 'center' });
  doc.moveDown();

  // Métricas principales
  doc.fontSize(14).text('Métricas Principales', { underline: true });
  doc.fontSize(10);
  doc.text(`Volumen de búsqueda: ${analysis.data.searchVolume || 'N/A'}`);
  doc.text(`Competencia: ${analysis.data.competition || 'N/A'}`);
  doc.text(`CPC: ${analysis.data.cpc ? `$${analysis.data.cpc}` : 'N/A'}`);
  doc.text(`Tendencia: ${analysis.data.trend || 'N/A'}`);
  doc.moveDown();

  // Keywords relacionadas
  if (analysis.data.relatedKeywords && analysis.data.relatedKeywords.length > 0) {
    doc.fontSize(12).text('Palabras Clave Relacionadas:', { underline: true });
    doc.fontSize(10);
    analysis.data.relatedKeywords.forEach((kw: string) => {
      doc.text(`• ${kw}`);
    });
    doc.moveDown();
  }

  // Recomendaciones
  if (analysis.data.recommendations) {
    doc.fontSize(12).text('Recomendaciones:', { underline: true });
    doc.fontSize(10).text(analysis.data.recommendations);
    doc.moveDown();
  }

  // Fecha
  doc.fontSize(10).text(`Generado: ${new Date().toLocaleString('es-ES')}`, { align: 'right' });

  doc.end();

  return Buffer.concat(chunks);
}

/**
 * Sanitiza nombres de archivo para evitar caracteres inválidos
 */
function sanitizeFilename(filename: string): string {
  return filename
    .replace(/[^a-z0-9_\-\.]/gi, '_')
    .replace(/_{2,}/g, '_')
    .substring(0, 200); // Limitar longitud
}
