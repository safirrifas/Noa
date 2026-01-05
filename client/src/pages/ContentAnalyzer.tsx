import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  FileText, 
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Target,
  BarChart3,
  Lightbulb
} from "lucide-react";
import { toast } from "sonner";

export default function ContentAnalyzer() {
  const [content, setContent] = useState("");
  const [keyword, setKeyword] = useState("");
  const [url, setUrl] = useState("");

  const analyzeMutation = trpc.seo.analyzeContent.useMutation({
    onSuccess: () => {
      toast.success("Análisis de contenido completado");
      analysesQuery.refetch();
      setContent("");
      setKeyword("");
      setUrl("");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const analysesQuery = trpc.seo.getContentAnalyses.useQuery({ limit: 20 });

  const handleAnalyze = () => {
    if (!content.trim()) {
      toast.error("Por favor ingresa el contenido a analizar");
      return;
    }

    if (!keyword.trim()) {
      toast.error("Por favor ingresa la keyword objetivo");
      return;
    }

    analyzeMutation.mutate({
      content: content.trim(),
      targetKeyword: keyword.trim(),
      url: url.trim() || undefined,
    });
  };

  const getScoreColor = (score: number | null) => {
    if (!score) return "text-gray-600";
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-yellow-600";
    return "text-red-600";
  };

  const getScoreBgColor = (score: number | null) => {
    if (!score) return "bg-gray-100 dark:bg-gray-900/20";
    if (score >= 80) return "bg-green-100 dark:bg-green-900/20";
    if (score >= 60) return "bg-yellow-100 dark:bg-yellow-900/20";
    return "bg-red-100 dark:bg-red-900/20";
  };

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Content Analyzer</h1>
        <p className="text-muted-foreground mt-2">
          Optimiza tu contenido para SEO con análisis avanzado y sugerencias de IA
        </p>
      </div>

      {/* Analyze Form */}
      <Card>
        <CardHeader>
          <CardTitle>Analizar Contenido</CardTitle>
          <CardDescription>
            Obtén un análisis completo de tu contenido con métricas SEO y sugerencias de mejora
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="keyword">Keyword Objetivo</Label>
              <Input
                id="keyword"
                placeholder="ej: marketing digital"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="url">URL (Opcional)</Label>
              <Input
                id="url"
                placeholder="https://tusitio.com/articulo"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="content">Contenido</Label>
            <Textarea
              id="content"
              placeholder="Pega aquí el contenido que deseas analizar..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={10}
              className="font-mono text-sm"
            />
            <p className="text-xs text-muted-foreground">
              {content.split(/\s+/).filter(w => w.length > 0).length} palabras
            </p>
          </div>

          <Button
            onClick={handleAnalyze}
            disabled={analyzeMutation.isPending}
            className="w-full"
          >
            {analyzeMutation.isPending ? "Analizando..." : "Analizar Contenido"}
          </Button>
        </CardContent>
      </Card>

      {/* Analyses List */}
      {analysesQuery.data && analysesQuery.data.length > 0 && (
        <div className="space-y-4">
          {analysesQuery.data.map((analysis) => {
            const lsiKeywords = analysis.lsiKeywords ? JSON.parse(analysis.lsiKeywords as string) : [];
            const suggestions = analysis.suggestions ? JSON.parse(analysis.suggestions as string) : [];
            const missingElements = analysis.missingElements ? JSON.parse(analysis.missingElements as string) : [];
            const competitorComparison = analysis.competitorComparison 
              ? JSON.parse(analysis.competitorComparison as string) 
              : null;

            return (
              <Card key={analysis.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg">
                        Keyword: {analysis.targetKeyword}
                      </CardTitle>
                      {analysis.url && (
                        <CardDescription className="mt-1">{analysis.url}</CardDescription>
                      )}
                      <CardDescription className="mt-1">
                        {new Date(analysis.createdAt!).toLocaleDateString("es-ES", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </CardDescription>
                    </div>
                    {analysis.overallScore !== null && (
                      <div className={`flex items-center justify-center w-20 h-20 rounded-full ${getScoreBgColor(analysis.overallScore)}`}>
                        <span className={`text-2xl font-bold ${getScoreColor(analysis.overallScore)}`}>
                          {analysis.overallScore}
                        </span>
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Status Badge */}
                  <div className="flex items-center gap-2">
                    {analysis.status === "completed" && (
                      <Badge variant="default" className="bg-green-600">
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                        Completado
                      </Badge>
                    )}
                    {analysis.status === "processing" && (
                      <Badge variant="secondary">
                        Procesando...
                      </Badge>
                    )}
                    {analysis.status === "failed" && (
                      <Badge variant="destructive">
                        <AlertCircle className="h-3 w-3 mr-1" />
                        Fallido
                      </Badge>
                    )}
                  </div>

                  {/* Score Cards */}
                  <div className="grid gap-4 md:grid-cols-4">
                    <div className="space-y-2">
                      <div className="text-sm font-medium">Optimización de Keyword</div>
                      <div className="flex items-center gap-2">
                        <Progress value={analysis.keywordOptimization || 0} className="flex-1" />
                        <span className={`text-sm font-medium ${getScoreColor(analysis.keywordOptimization)}`}>
                          {analysis.keywordOptimization}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-sm font-medium">Legibilidad</div>
                      <div className="flex items-center gap-2">
                        <Progress value={analysis.readabilityScore || 0} className="flex-1" />
                        <span className={`text-sm font-medium ${getScoreColor(analysis.readabilityScore)}`}>
                          {analysis.readabilityScore}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-sm font-medium">Calidad de Contenido</div>
                      <div className="flex items-center gap-2">
                        <Progress value={analysis.contentQuality || 0} className="flex-1" />
                        <span className={`text-sm font-medium ${getScoreColor(analysis.contentQuality)}`}>
                          {analysis.contentQuality}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-sm font-medium">Flesch Reading Ease</div>
                      <div className="flex items-center gap-2">
                        <Progress value={analysis.fleschReadingEase || 0} className="flex-1" />
                        <span className={`text-sm font-medium ${getScoreColor(analysis.fleschReadingEase)}`}>
                          {analysis.fleschReadingEase}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Content Metrics */}
                  <div>
                    <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                      <BarChart3 className="h-4 w-4" />
                      Métricas de Contenido
                    </h4>
                    <div className="grid gap-3 md:grid-cols-4">
                      <div className="p-3 rounded-lg bg-muted">
                        <div className="text-xs text-muted-foreground">Palabras</div>
                        <div className="text-lg font-bold">{analysis.wordCount}</div>
                      </div>
                      <div className="p-3 rounded-lg bg-muted">
                        <div className="text-xs text-muted-foreground">Párrafos</div>
                        <div className="text-lg font-bold">{analysis.paragraphCount}</div>
                      </div>
                      <div className="p-3 rounded-lg bg-muted">
                        <div className="text-xs text-muted-foreground">Encabezados</div>
                        <div className="text-lg font-bold">{analysis.headingCount}</div>
                      </div>
                      <div className="p-3 rounded-lg bg-muted">
                        <div className="text-xs text-muted-foreground">Enlaces</div>
                        <div className="text-lg font-bold">{analysis.linkCount}</div>
                      </div>
                    </div>
                  </div>

                  {/* Keyword Analysis */}
                  <div>
                    <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                      <Target className="h-4 w-4" />
                      Análisis de Keyword
                    </h4>
                    <div className="grid gap-3 md:grid-cols-3">
                      <div className="p-3 rounded-lg bg-muted">
                        <div className="text-xs text-muted-foreground">Frecuencia</div>
                        <div className="text-lg font-bold">{analysis.keywordFrequency}x</div>
                      </div>
                      <div className="p-3 rounded-lg bg-muted">
                        <div className="text-xs text-muted-foreground">Densidad</div>
                        <div className="text-lg font-bold">
                          {analysis.keywordDensity ? (analysis.keywordDensity / 100).toFixed(2) : 0}%
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-muted">
                        <div className="text-xs text-muted-foreground">Palabras/Oración</div>
                        <div className="text-lg font-bold">{analysis.avgWordsPerSentence}</div>
                      </div>
                    </div>
                  </div>

                  {/* LSI Keywords */}
                  {lsiKeywords.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium mb-3">LSI Keywords (Palabras Relacionadas)</h4>
                      <div className="flex flex-wrap gap-2">
                        {lsiKeywords.map((kw: string, idx: number) => (
                          <Badge key={idx} variant="secondary">
                            {kw}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Missing Elements */}
                  {missingElements.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 text-yellow-600" />
                        Elementos Faltantes
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {missingElements.map((element: string, idx: number) => (
                          <Badge key={idx} variant="outline" className="border-yellow-600 text-yellow-600">
                            {element}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Suggestions */}
                  {suggestions.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                        <Lightbulb className="h-4 w-4 text-blue-600" />
                        Sugerencias de Mejora
                      </h4>
                      <ul className="space-y-2">
                        {suggestions.map((suggestion: string, idx: number) => (
                          <li key={idx} className="flex items-start gap-2 text-sm">
                            <CheckCircle2 className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                            <span>{suggestion}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Competitor Comparison */}
                  {competitorComparison && (
                    <div>
                      <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                        <TrendingUp className="h-4 w-4" />
                        Comparación con Competidores
                      </h4>
                      <div className="p-4 rounded-lg bg-muted space-y-3">
                        <div className="grid gap-3 md:grid-cols-2">
                          <div>
                            <div className="text-xs text-muted-foreground mb-1">
                              Promedio de Palabras (Top 10)
                            </div>
                            <div className="text-lg font-bold">
                              {competitorComparison.avgWordCount}
                            </div>
                            <div className="text-xs text-muted-foreground mt-1">
                              Tu contenido: {analysis.wordCount} palabras
                            </div>
                          </div>
                          <div>
                            <div className="text-xs text-muted-foreground mb-1">
                              Densidad de Keyword Promedio
                            </div>
                            <div className="text-lg font-bold">
                              {competitorComparison.avgKeywordDensity.toFixed(2)}%
                            </div>
                            <div className="text-xs text-muted-foreground mt-1">
                              Tu densidad: {analysis.keywordDensity ? (analysis.keywordDensity / 100).toFixed(2) : 0}%
                            </div>
                          </div>
                        </div>

                        {competitorComparison.commonTopics && competitorComparison.commonTopics.length > 0 && (
                          <div>
                            <div className="text-xs text-muted-foreground mb-2">
                              Temas Comunes en Top 10
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {competitorComparison.commonTopics.map((topic: string, idx: number) => (
                                <Badge key={idx} variant="outline">
                                  {topic}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="pt-3 border-t">
                          <div className="text-sm font-medium mb-1">Recomendación:</div>
                          <p className="text-sm text-muted-foreground">
                            {competitorComparison.recommendation}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Empty State */}
      {analysesQuery.data && analysesQuery.data.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No hay análisis de contenido</h3>
            <p className="text-muted-foreground text-center max-w-md">
              Analiza tu contenido para obtener métricas SEO detalladas y sugerencias de mejora con IA
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
