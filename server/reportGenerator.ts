import puppeteer from 'puppeteer';

interface ReportData {
  projectsCount: number;
  extractionsCount: number;
  generationsCount: number;
  sentimentsCount: number;
  extractionsByType: Record<string, number>;
  generationsByType: Record<string, number>;
  sentimentDistribution: Record<string, number>;
  activityData: Array<{ date: string; extracciones: number; generaciones: number }>;
  dateRange?: { from: string; to: string };
}

export async function generateAnalyticsReport(data: ReportData): Promise<Buffer> {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const page = await browser.newPage();
    
    // Generar HTML del reporte
    const html = generateReportHTML(data);
    
    await page.setContent(html, { waitUntil: 'networkidle0' });
    
    // Generar PDF
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '20mm',
        right: '15mm',
        bottom: '20mm',
        left: '15mm',
      },
    });

    return Buffer.from(pdfBuffer);
  } finally {
    await browser.close();
  }
}

function generateReportHTML(data: ReportData): string {
  const dateRangeText = data.dateRange 
    ? `Período: ${new Date(data.dateRange.from).toLocaleDateString('es-ES')} - ${new Date(data.dateRange.to).toLocaleDateString('es-ES')}`
    : 'Todos los períodos';

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Reporte de Analytics - Noa</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          color: #333;
          line-height: 1.6;
          background: #fff;
        }
        .header {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 40px 30px;
          margin-bottom: 30px;
        }
        .header h1 {
          font-size: 32px;
          margin-bottom: 10px;
        }
        .header p {
          font-size: 14px;
          opacity: 0.9;
        }
        .container {
          padding: 0 30px 30px;
        }
        .metrics-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 20px;
          margin-bottom: 40px;
        }
        .metric-card {
          background: #f8f9fa;
          border-radius: 8px;
          padding: 20px;
          border-left: 4px solid #667eea;
        }
        .metric-card h3 {
          font-size: 12px;
          text-transform: uppercase;
          color: #666;
          margin-bottom: 10px;
          font-weight: 600;
        }
        .metric-card .value {
          font-size: 36px;
          font-weight: bold;
          color: #333;
        }
        .metric-card .label {
          font-size: 12px;
          color: #888;
          margin-top: 5px;
        }
        .section {
          margin-bottom: 40px;
        }
        .section h2 {
          font-size: 20px;
          margin-bottom: 20px;
          color: #333;
          border-bottom: 2px solid #667eea;
          padding-bottom: 10px;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 20px;
        }
        th, td {
          padding: 12px;
          text-align: left;
          border-bottom: 1px solid #e0e0e0;
        }
        th {
          background: #f8f9fa;
          font-weight: 600;
          color: #666;
          font-size: 12px;
          text-transform: uppercase;
        }
        td {
          font-size: 14px;
        }
        .bar-chart {
          margin: 20px 0;
        }
        .bar-item {
          display: flex;
          align-items: center;
          margin-bottom: 15px;
        }
        .bar-label {
          width: 150px;
          font-size: 14px;
          font-weight: 500;
        }
        .bar-container {
          flex: 1;
          height: 30px;
          background: #e0e0e0;
          border-radius: 4px;
          overflow: hidden;
          position: relative;
        }
        .bar-fill {
          height: 100%;
          background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
          display: flex;
          align-items: center;
          justify-content: flex-end;
          padding-right: 10px;
          color: white;
          font-size: 12px;
          font-weight: 600;
        }
        .footer {
          margin-top: 50px;
          padding-top: 20px;
          border-top: 1px solid #e0e0e0;
          text-align: center;
          color: #888;
          font-size: 12px;
        }
        .page-break {
          page-break-after: always;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>📊 Reporte de Analytics - Noa</h1>
        <p>Informe generado el ${new Date().toLocaleDateString('es-ES', { 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        })}</p>
        <p>${dateRangeText}</p>
      </div>

      <div class="container">
        <div class="metrics-grid">
          <div class="metric-card">
            <h3>Total Proyectos</h3>
            <div class="value">${data.projectsCount}</div>
            <div class="label">Proyectos activos</div>
          </div>
          <div class="metric-card">
            <h3>Extracciones</h3>
            <div class="value">${data.extractionsCount}</div>
            <div class="label">Documentos procesados</div>
          </div>
          <div class="metric-card">
            <h3>Generaciones</h3>
            <div class="value">${data.generationsCount}</div>
            <div class="label">Códigos generados</div>
          </div>
          <div class="metric-card">
            <h3>Análisis</h3>
            <div class="value">${data.sentimentsCount}</div>
            <div class="label">Sentimientos analizados</div>
          </div>
        </div>

        <div class="section">
          <h2>Extracciones por Tipo</h2>
          <div class="bar-chart">
            ${Object.entries(data.extractionsByType).map(([type, count]) => {
              const maxValue = Math.max(...Object.values(data.extractionsByType));
              const percentage = (count / maxValue) * 100;
              return `
                <div class="bar-item">
                  <div class="bar-label">${type.toUpperCase()}</div>
                  <div class="bar-container">
                    <div class="bar-fill" style="width: ${percentage}%">${count}</div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="section">
          <h2>Generaciones por Tipo</h2>
          <div class="bar-chart">
            ${Object.entries(data.generationsByType).map(([type, count]) => {
              const maxValue = Math.max(...Object.values(data.generationsByType));
              const percentage = (count / maxValue) * 100;
              return `
                <div class="bar-item">
                  <div class="bar-label">${type.toUpperCase()}</div>
                  <div class="bar-container">
                    <div class="bar-fill" style="width: ${percentage}%">${count}</div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="page-break"></div>

        <div class="section">
          <h2>Distribución de Sentimientos</h2>
          <table>
            <thead>
              <tr>
                <th>Sentimiento</th>
                <th>Cantidad</th>
                <th>Porcentaje</th>
              </tr>
            </thead>
            <tbody>
              ${Object.entries(data.sentimentDistribution).map(([sentiment, count]) => {
                const total = Object.values(data.sentimentDistribution).reduce((a, b) => a + b, 0);
                const percentage = total > 0 ? ((count / total) * 100).toFixed(1) : 0;
                return `
                  <tr>
                    <td style="text-transform: capitalize;">${sentiment}</td>
                    <td>${count}</td>
                    <td>${percentage}%</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>

        <div class="section">
          <h2>Actividad Reciente</h2>
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Extracciones</th>
                <th>Generaciones</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              ${data.activityData.map(day => `
                <tr>
                  <td>${day.date}</td>
                  <td>${day.extracciones}</td>
                  <td>${day.generaciones}</td>
                  <td>${day.extracciones + day.generaciones}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <div class="footer">
          <p><strong>Noa - IA Extractiva y Generativa</strong></p>
          <p>Plataforma de automatización y análisis con inteligencia artificial</p>
        </div>
      </div>
    </body>
    </html>
  `;
}
