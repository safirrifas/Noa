import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Search, TrendingUp, TrendingDown, Minus, Target, Lightbulb, BarChart3, DollarSign, Download, Share2 } from "lucide-react";
import { ShareModal } from "@/components/ShareModal";
import { ResourcePermissionBadge } from "@/components/ResourcePermissionBadge";
import { useResourcePermissions } from "@/hooks/useResourcePermissions";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { jsPDF } from "jspdf";
import { useEffect, useRef } from "react";

export default function SeoAnalysis() {
  const { isAuthenticated } = useAuth();
  const [keyword, setKeyword] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [selectedAnalysis, setSelectedAnalysis] = useState<any>(null);
  const [compareMode, setCompareMode] = useState(false);
  const [compareKeywords, setCompareKeywords] = useState<string[]>([""]);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [selectedAnalysisForShare, setSelectedAnalysisForShare] = useState<{ id: number; keyword: string } | null>(null);

  const utils = trpc.useUtils();
  const { user } = useAuth();
  const lastLoggedAnalysisId = useRef<number | null>(null);
  
  // Mutation para registrar actividad
  const registerActivity = trpc.activity.register.useMutation();
  
  // Hook de permisos para el análisis seleccionado
  const { isOwner, permission, canEdit } = useResourcePermissions(
    "seo",
    selectedAnalysis?.id,
    selectedAnalysis?.userId
  );

  // Registrar acceso cuando se selecciona un análisis
  useEffect(() => {
    if (selectedAnalysis?.id && selectedAnalysis.id !== lastLoggedAnalysisId.current) {
      lastLoggedAnalysisId.current = selectedAnalysis.id;
      registerActivity.mutate({
        resourceType: "seo",
        resourceId: selectedAnalysis.id,
        action: "access",
        metadata: { keyword: selectedAnalysis.keyword },
      });
    }
  }, [selectedAnalysis?.id]);

  const { data: analyses = [], isLoading: loadingHistory } = trpc.seo.list.useQuery(
    {},
    { enabled: isAuthenticated }
  );

  const analyzeMutation = trpc.seo.analyze.useMutation({
    onSuccess: (data) => {
      toast.success("Análisis completado");
      setSelectedAnalysis(data);
      utils.seo.list.invalidate();
      setKeyword("");
      setTargetUrl("");
    },
    onError: (error) => {
      toast.error(`Error: ${error.message}`);
    },
  });

  const compareMutation = trpc.seo.compare.useMutation({
    onSuccess: (data) => {
      toast.success("Comparación completada");
      setSelectedAnalysis({ type: "comparison", ...data });
      setCompareKeywords([""]);
    },
    onError: (error) => {
      toast.error(`Error: ${error.message}`);
    },
  });

  const suggestionsMutation = trpc.seo.suggestions.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.suggestions.length} sugerencias generadas`);
      setSelectedAnalysis({ type: "suggestions", ...data });
    },
    onError: (error) => {
      toast.error(`Error: ${error.message}`);
    },
  });

  const handleExportPdf = async () => {
    if (!selectedAnalysis || !selectedAnalysis.id) {
      toast.error("No hay análisis seleccionado para exportar");
      return;
    }

    try {
      toast.info("Generando PDF...");
      
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 20;
      let yPosition = margin;

      // Título
      doc.setFontSize(20);
      doc.setFont("helvetica", "bold");
      doc.text("REPORTE DE ANÁLISIS SEO", pageWidth / 2, yPosition, { align: "center" });
      yPosition += 15;

      // Palabra clave
      doc.setFontSize(16);
      doc.text(`Palabra Clave: ${selectedAnalysis.keyword}`, margin, yPosition);
      yPosition += 10;

      // Fecha
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(`Generado: ${new Date().toLocaleString('es')}`, margin, yPosition);
      yPosition += 15;

      // Métricas principales
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("MÉTRICAS PRINCIPALES", margin, yPosition);
      yPosition += 8;

      doc.setFontSize(11);
      doc.setFont("helvetica", "normal");
      const metrics = [
        `Volumen de Búsqueda: ${selectedAnalysis.searchVolume?.toLocaleString() || 'N/A'} búsquedas/mes`,
        `Competencia: ${selectedAnalysis.competition || 'N/A'}`,
        `CPC Estimado: $${selectedAnalysis.cpc ? (selectedAnalysis.cpc / 100).toFixed(2) : 'N/A'}`,
        `Tendencia: ${selectedAnalysis.trend || 'N/A'}`,
      ];

      if (selectedAnalysis.ranking) {
        metrics.push(`Ranking Actual: Posición ${selectedAnalysis.ranking}`);
      }

      metrics.forEach(metric => {
        doc.text(`• ${metric}`, margin + 5, yPosition);
        yPosition += 6;
      });
      yPosition += 5;

      // Métricas avanzadas
      if (selectedAnalysis.metrics) {
        doc.setFontSize(14);
        doc.setFont("helvetica", "bold");
        doc.text("MÉTRICAS AVANZADAS", margin, yPosition);
        yPosition += 8;

        doc.setFontSize(11);
        doc.setFont("helvetica", "normal");
        doc.text(`• Dificultad: ${selectedAnalysis.metrics.difficulty}/100`, margin + 5, yPosition);
        yPosition += 6;
        doc.text(`• Oportunidad: ${selectedAnalysis.metrics.opportunity}/100`, margin + 5, yPosition);
        yPosition += 6;
        doc.text(`• Intención de Búsqueda: ${selectedAnalysis.metrics.intent}`, margin + 5, yPosition);
        yPosition += 10;
      }

      // Palabras clave relacionadas
      if (selectedAnalysis.relatedKeywords && selectedAnalysis.relatedKeywords.length > 0) {
        if (yPosition > pageHeight - 40) {
          doc.addPage();
          yPosition = margin;
        }

        doc.setFontSize(14);
        doc.setFont("helvetica", "bold");
        doc.text("PALABRAS CLAVE RELACIONADAS", margin, yPosition);
        yPosition += 8;

        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        selectedAnalysis.relatedKeywords.forEach((kw: string, i: number) => {
          if (yPosition > pageHeight - 20) {
            doc.addPage();
            yPosition = margin;
          }
          doc.text(`${i + 1}. ${kw}`, margin + 5, yPosition);
          yPosition += 5;
        });
        yPosition += 5;
      }

      // Recomendaciones
      if (selectedAnalysis.suggestions && selectedAnalysis.suggestions.length > 0) {
        if (yPosition > pageHeight - 40) {
          doc.addPage();
          yPosition = margin;
        }

        doc.setFontSize(14);
        doc.setFont("helvetica", "bold");
        doc.text("RECOMENDACIONES", margin, yPosition);
        yPosition += 8;

        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        selectedAnalysis.suggestions.forEach((suggestion: string, i: number) => {
          if (yPosition > pageHeight - 30) {
            doc.addPage();
            yPosition = margin;
          }
          const lines = doc.splitTextToSize(`${i + 1}. ${suggestion}`, pageWidth - margin * 2 - 5);
          doc.text(lines, margin + 5, yPosition);
          yPosition += lines.length * 5 + 2;
        });
      }

      // Guardar PDF
      const fileName = `analisis-seo-${selectedAnalysis.keyword.replace(/\s+/g, '-')}-${new Date().getTime()}.pdf`;
      doc.save(fileName);
      toast.success("PDF generado exitosamente");
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast.error("Error al generar el PDF");
    }
  };

  const handleAnalyze = () => {
    if (!keyword.trim()) {
      toast.error("Por favor ingresa una palabra clave");
      return;
    }

    analyzeMutation.mutate({
      keyword: keyword.trim(),
      targetUrl: targetUrl.trim() || undefined,
    });
  };

  const handleCompare = () => {
    const validKeywords = compareKeywords.filter(k => k.trim().length > 0);
    if (validKeywords.length < 2) {
      toast.error("Ingresa al menos 2 palabras clave para comparar");
      return;
    }

    compareMutation.mutate({ keywords: validKeywords });
  };

  const handleSuggestions = () => {
    if (!keyword.trim()) {
      toast.error("Por favor ingresa una palabra clave semilla");
      return;
    }

    suggestionsMutation.mutate({
      seedKeyword: keyword.trim(),
      count: 10,
    });
  };

  const addCompareKeyword = () => {
    if (compareKeywords.length < 10) {
      setCompareKeywords([...compareKeywords, ""]);
    }
  };

  const updateCompareKeyword = (index: number, value: string) => {
    const updated = [...compareKeywords];
    updated[index] = value;
    setCompareKeywords(updated);
  };

  const removeCompareKeyword = (index: number) => {
    if (compareKeywords.length > 1) {
      setCompareKeywords(compareKeywords.filter((_, i) => i !== index));
    }
  };

  const getCompetitionColor = (competition?: string) => {
    switch (competition) {
      case "low":
        return "text-green-600";
      case "medium":
        return "text-yellow-600";
      case "high":
        return "text-red-600";
      default:
        return "text-gray-600";
    }
  };

  const getCompetitionBg = (competition?: string) => {
    switch (competition) {
      case "low":
        return "bg-green-100";
      case "medium":
        return "bg-yellow-100";
      case "high":
        return "bg-red-100";
      default:
        return "bg-gray-100";
    }
  };

  const getTrendIcon = (trend?: string) => {
    switch (trend) {
      case "rising":
        return <TrendingUp className="h-4 w-4 text-green-600" />;
      case "falling":
        return <TrendingDown className="h-4 w-4 text-red-600" />;
      case "stable":
        return <Minus className="h-4 w-4 text-gray-600" />;
      default:
        return null;
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="container py-8">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              Debes iniciar sesión para acceder al análisis SEO
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Análisis SEO y Palabras Clave</h1>
        <p className="text-muted-foreground mt-2">
          Analiza palabras clave, tendencias de búsqueda y posicionamiento
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Formulario de análisis */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Nuevo Análisis</CardTitle>
            <CardDescription>Analiza palabras clave y obtén insights</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2 mb-4">
              <Button
                variant={!compareMode ? "default" : "outline"}
                size="sm"
                onClick={() => setCompareMode(false)}
                className="flex-1"
              >
                Analizar
              </Button>
              <Button
                variant={compareMode ? "default" : "outline"}
                size="sm"
                onClick={() => setCompareMode(true)}
                className="flex-1"
              >
                Comparar
              </Button>
            </div>

            {!compareMode ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="keyword">Palabra Clave</Label>
                  <Input
                    id="keyword"
                    placeholder="marketing digital"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="url">URL (opcional)</Label>
                  <Input
                    id="url"
                    placeholder="https://ejemplo.com"
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                  />
                </div>

                <Button
                  onClick={handleAnalyze}
                  disabled={analyzeMutation.isPending}
                  className="w-full"
                >
                  {analyzeMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Analizando...
                    </>
                  ) : (
                    <>
                      <Search className="mr-2 h-4 w-4" />
                      Analizar Keyword
                    </>
                  )}
                </Button>

                <Button
                  onClick={handleSuggestions}
                  disabled={suggestionsMutation.isPending}
                  variant="outline"
                  className="w-full"
                >
                  {suggestionsMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Generando...
                    </>
                  ) : (
                    <>
                      <Lightbulb className="mr-2 h-4 w-4" />
                      Obtener Sugerencias
                    </>
                  )}
                </Button>
              </>
            ) : (
              <>
                <div className="space-y-3">
                  <Label>Palabras Clave a Comparar</Label>
                  {compareKeywords.map((kw, index) => (
                    <div key={index} className="flex gap-2">
                      <Input
                        placeholder={`Keyword ${index + 1}`}
                        value={kw}
                        onChange={(e) => updateCompareKeyword(index, e.target.value)}
                      />
                      {compareKeywords.length > 1 && (
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => removeCompareKeyword(index)}
                        >
                          ×
                        </Button>
                      )}
                    </div>
                  ))}
                  {compareKeywords.length < 10 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={addCompareKeyword}
                      className="w-full"
                    >
                      + Agregar Keyword
                    </Button>
                  )}
                </div>

                <Button
                  onClick={handleCompare}
                  disabled={compareMutation.isPending}
                  className="w-full"
                >
                  {compareMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Comparando...
                    </>
                  ) : (
                    <>
                      <BarChart3 className="mr-2 h-4 w-4" />
                      Comparar Keywords
                    </>
                  )}
                </Button>
              </>
            )}
          </CardContent>
        </Card>

        {/* Resultados del análisis */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Resultados</CardTitle>
            <CardDescription>
              {selectedAnalysis
                ? selectedAnalysis.type === "comparison"
                  ? "Comparación de palabras clave"
                  : selectedAnalysis.type === "suggestions"
                  ? "Sugerencias de keywords"
                  : `Análisis de "${selectedAnalysis.keyword}"`
                : "Selecciona un análisis del historial o ejecuta uno nuevo"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {selectedAnalysis && selectedAnalysis.id && (
              <>
                <div className="mb-4 flex items-center gap-2">
                  <ResourcePermissionBadge 
                    isOwner={isOwner} 
                    permission={permission}
                  />
                </div>
                <div className="mb-4 flex gap-2">
                  <Button
                    onClick={() => {
                      if (!canEdit) {
                        toast.error("No tienes permisos para compartir este análisis");
                        return;
                      }
                      setSelectedAnalysisForShare({
                        id: selectedAnalysis.id,
                        keyword: selectedAnalysis.keyword
                      });
                      setShareModalOpen(true);
                    }}
                    variant="outline"
                    className="flex-1"
                    disabled={!canEdit}
                  >
                    <Share2 className="mr-2 h-4 w-4" />
                    Compartir
                  </Button>
                  <Button
                    onClick={handleExportPdf}
                    variant="outline"
                    className="flex-1"
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Exportar PDF
                  </Button>
                </div>
              </>
            )}
            {selectedAnalysis ? (
              <div className="space-y-6">
                {selectedAnalysis.type === "comparison" ? (
                  /* Comparación */
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {selectedAnalysis.comparisons && selectedAnalysis.comparisons.length > 0 ? selectedAnalysis.comparisons.map((comp: any, index: number) => (
                        <Card key={index}>
                          <CardHeader className="pb-3">
                            <CardTitle className="text-base">{comp.keyword}</CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Volumen:</span>
                              <span className="font-medium">{comp.searchVolume?.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Competencia:</span>
                              <Badge className={getCompetitionBg(comp.competition)}>
                                {comp.competition}
                              </Badge>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Tendencia:</span>
                              {getTrendIcon(comp.trend)}
                            </div>
                          </CardContent>
                        </Card>
                      )) : (
                        <p className="text-muted-foreground text-center py-4">No hay datos de comparación disponibles</p>
                      )}
                    </div>
                    {selectedAnalysis.recommendation && (
                      <Card className="bg-blue-50 border-blue-200">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-base flex items-center gap-2">
                            <Target className="h-4 w-4" />
                            Recomendación
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm text-blue-900">{selectedAnalysis.recommendation}</p>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                ) : selectedAnalysis.type === "suggestions" ? (
                  /* Sugerencias */
                  <div className="space-y-3">
                    <h4 className="font-semibold">Keywords Sugeridas</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {selectedAnalysis.suggestions && selectedAnalysis.suggestions.length > 0 ? selectedAnalysis.suggestions.map((suggestion: string, index: number) => (
                        <div
                          key={index}
                          className="p-3 border rounded-lg hover:bg-accent cursor-pointer transition-colors"
                          onClick={() => {
                            setKeyword(suggestion);
                            setCompareMode(false);
                            setSelectedAnalysis(null);
                          }}
                        >
                          <p className="text-sm font-medium">{suggestion}</p>
                        </div>
                      )) : (
                        <p className="text-muted-foreground text-center py-4">No hay sugerencias disponibles</p>
                      )}
                    </div>
                  </div>
                ) : (
                  /* Análisis individual */
                  <>
                    {/* Métricas principales */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <Card>
                        <CardHeader className="pb-2">
                          <CardDescription className="text-xs">Volumen de Búsqueda</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <p className="text-2xl font-bold">
                            {selectedAnalysis.searchVolume?.toLocaleString() || "N/A"}
                          </p>
                          <p className="text-xs text-muted-foreground">búsquedas/mes</p>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardHeader className="pb-2">
                          <CardDescription className="text-xs">Competencia</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <Badge className={`${getCompetitionBg(selectedAnalysis.competition)} text-base`}>
                            {selectedAnalysis.competition || "N/A"}
                          </Badge>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardHeader className="pb-2">
                          <CardDescription className="text-xs">CPC Estimado</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <p className="text-2xl font-bold flex items-center gap-1">
                            <DollarSign className="h-5 w-5" />
                            {selectedAnalysis.cpc ? (selectedAnalysis.cpc / 100).toFixed(2) : "N/A"}
                          </p>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardHeader className="pb-2">
                          <CardDescription className="text-xs">Tendencia</CardDescription>
                        </CardHeader>
                        <CardContent className="flex items-center gap-2">
                          {getTrendIcon(selectedAnalysis.trend)}
                          <span className="text-lg font-medium capitalize">
                            {selectedAnalysis.trend || "N/A"}
                          </span>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Gráfico de tendencias */}
                    {selectedAnalysis.trendData && selectedAnalysis.trendData.length > 0 && (
                      <div>
                        <h4 className="font-semibold mb-3">Tendencia de Búsqueda (12 meses)</h4>
                        <ResponsiveContainer width="100%" height={200}>
                          <LineChart data={selectedAnalysis.trendData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis
                              dataKey="date"
                              tick={{ fontSize: 12 }}
                              tickFormatter={(value) => {
                                const date = new Date(value);
                                return date.toLocaleDateString("es", { month: "short" });
                              }}
                            />
                            <YAxis tick={{ fontSize: 12 }} />
                            <Tooltip
                              labelFormatter={(value) => {
                                const date = new Date(value as string);
                                return date.toLocaleDateString("es", { month: "long", year: "numeric" });
                              }}
                            />
                            <Line
                              type="monotone"
                              dataKey="value"
                              stroke="#3b82f6"
                              strokeWidth={2}
                              dot={{ r: 3 }}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    )}

                    {/* Métricas adicionales */}
                    {selectedAnalysis.metrics && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Card>
                          <CardHeader className="pb-2">
                            <CardDescription className="text-xs">Dificultad</CardDescription>
                          </CardHeader>
                          <CardContent>
                            <Progress value={selectedAnalysis.metrics.difficulty} className="mb-2" />
                            <p className="text-sm font-medium">{selectedAnalysis.metrics.difficulty}/100</p>
                          </CardContent>
                        </Card>

                        <Card>
                          <CardHeader className="pb-2">
                            <CardDescription className="text-xs">Oportunidad</CardDescription>
                          </CardHeader>
                          <CardContent>
                            <Progress value={selectedAnalysis.metrics.opportunity} className="mb-2" />
                            <p className="text-sm font-medium">{selectedAnalysis.metrics.opportunity}/100</p>
                          </CardContent>
                        </Card>

                        <Card>
                          <CardHeader className="pb-2">
                            <CardDescription className="text-xs">Intención</CardDescription>
                          </CardHeader>
                          <CardContent>
                            <Badge className="capitalize">{selectedAnalysis.metrics.intent}</Badge>
                          </CardContent>
                        </Card>
                      </div>
                    )}

                    {/* Keywords relacionadas */}
                    {selectedAnalysis.relatedKeywords && selectedAnalysis.relatedKeywords.length > 0 && (
                      <div>
                        <h4 className="font-semibold mb-3">Palabras Clave Relacionadas</h4>
                        <div className="flex flex-wrap gap-2">
                          {selectedAnalysis.relatedKeywords.map((kw: string, index: number) => (
                            <Badge
                              key={index}
                              variant="outline"
                              className="cursor-pointer hover:bg-accent"
                              onClick={() => {
                                setKeyword(kw);
                                setCompareMode(false);
                                setSelectedAnalysis(null);
                              }}
                            >
                              {kw}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Sugerencias */}
                    {selectedAnalysis.suggestions && selectedAnalysis.suggestions.length > 0 && (
                      <div>
                        <h4 className="font-semibold mb-3">Recomendaciones SEO</h4>
                        <div className="space-y-2">
                          {selectedAnalysis.suggestions.map((suggestion: string, index: number) => (
                            <div
                              key={index}
                              className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg"
                            >
                              <Lightbulb className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
                              <p className="text-sm text-blue-900">{suggestion}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Search className="h-16 w-16 text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">
                  No hay resultados para mostrar
                </p>
                <p className="text-sm text-muted-foreground mt-2">
                  Ejecuta un análisis o selecciona uno del historial
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Historial de análisis */}
      <Card>
        <CardHeader>
          <CardTitle>Historial de Análisis</CardTitle>
          <CardDescription>Análisis SEO recientes</CardDescription>
        </CardHeader>
        <CardContent>
          {loadingHistory ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : analyses.length > 0 ? (
            <div className="space-y-2">
              {analyses.map((analysis) => (
                <div
                  key={analysis.id}
                  className={`p-4 border rounded-lg cursor-pointer transition-colors hover:bg-accent ${
                    selectedAnalysis?.id === analysis.id
                      ? "border-primary bg-accent"
                      : ""
                  }`}
                  onClick={() => {
                    const parsedAnalysis = {
                      ...analysis,
                      trendData: analysis.trendData ? JSON.parse(analysis.trendData) : null,
                      relatedKeywords: analysis.relatedKeywords ? JSON.parse(analysis.relatedKeywords) : null,
                      suggestions: analysis.suggestions ? JSON.parse(analysis.suggestions) : null,
                      metrics: analysis.metrics ? JSON.parse(analysis.metrics) : null,
                    };
                    setSelectedAnalysis(parsedAnalysis);
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div>
                        <p className="font-medium">{analysis.keyword}</p>
                        <div className="flex items-center gap-2 mt-1">
                          {analysis.searchVolume && (
                            <span className="text-sm text-muted-foreground">
                              {analysis.searchVolume.toLocaleString()} búsquedas/mes
                            </span>
                          )}
                          {analysis.competition && (
                            <Badge variant="outline" className="text-xs">
                              {analysis.competition}
                            </Badge>
                          )}
                          {analysis.trend && getTrendIcon(analysis.trend)}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          {formatDistanceToNow(new Date(analysis.createdAt), {
                            addSuffix: true,
                            locale: es,
                          })}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground">
                No hay análisis en el historial
              </p>
            </div>
          )}
        </CardContent>
      </Card>
      
      {selectedAnalysisForShare && (
        <ShareModal
          open={shareModalOpen}
          onOpenChange={setShareModalOpen}
          resourceType="seo"
          resourceId={selectedAnalysisForShare.id}
          resourceName={`Análisis SEO: ${selectedAnalysisForShare.keyword}`}
        />
      )}
    </div>
  );
}
