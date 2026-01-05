import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Search, 
  AlertCircle, 
  CheckCircle2, 
  XCircle, 
  Clock,
  TrendingUp,
  Link as LinkIcon,
  FileText,
  Zap,
  Shield
} from "lucide-react";
import { toast } from "sonner";

export default function SiteAudit() {
  const [url, setUrl] = useState("");

  const runAuditMutation = trpc.seo.runAudit.useMutation({
    onSuccess: () => {
      toast.success("Auditoría completada exitosamente");
      auditsQuery.refetch();
      setUrl("");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const auditsQuery = trpc.seo.getAudits.useQuery({ limit: 20 });

  const handleRunAudit = () => {
    if (!url.trim()) {
      toast.error("Por favor ingresa una URL válida");
      return;
    }

    try {
      new URL(url);
    } catch {
      toast.error("URL inválida");
      return;
    }

    runAuditMutation.mutate({ url: url.trim() });
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-yellow-600";
    return "text-red-600";
  };

  const getScoreBgColor = (score: number) => {
    if (score >= 80) return "bg-green-100 dark:bg-green-900/20";
    if (score >= 60) return "bg-yellow-100 dark:bg-yellow-900/20";
    return "bg-red-100 dark:bg-red-900/20";
  };

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Site Audit</h1>
        <p className="text-muted-foreground mt-2">
          Auditoría técnica SEO completa de tu sitio web
        </p>
      </div>

      {/* Run New Audit */}
      <Card>
        <CardHeader>
          <CardTitle>Nueva Auditoría</CardTitle>
          <CardDescription>
            Analiza la salud técnica SEO de cualquier sitio web
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <div className="flex-1 space-y-2">
              <Label htmlFor="audit-url">URL del Sitio Web</Label>
              <Input
                id="audit-url"
                placeholder="https://tusitio.com"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>
            <div className="flex items-end">
              <Button
                onClick={handleRunAudit}
                disabled={runAuditMutation.isPending}
              >
                {runAuditMutation.isPending ? "Analizando..." : "Ejecutar Auditoría"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Audits List */}
      {auditsQuery.isLoading && (
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <Clock className="h-8 w-8 animate-spin text-muted-foreground" />
          </CardContent>
        </Card>
      )}

      {auditsQuery.data && auditsQuery.data.length > 0 && (
        <div className="space-y-4">
          {auditsQuery.data.map((audit) => {
            const issues = audit.issues ? JSON.parse(audit.issues as string) : [];
            const recommendations = audit.recommendations ? JSON.parse(audit.recommendations as string) : [];

            return (
              <Card key={audit.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg">{audit.url}</CardTitle>
                      <CardDescription>
                        {new Date(audit.createdAt!).toLocaleDateString("es-ES", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </CardDescription>
                    </div>
                    {audit.score !== null && (
                      <div className={`flex items-center justify-center w-20 h-20 rounded-full ${getScoreBgColor(audit.score)}`}>
                        <span className={`text-2xl font-bold ${getScoreColor(audit.score)}`}>
                          {audit.score}
                        </span>
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Status Badge */}
                  <div className="flex items-center gap-2">
                    {audit.status === "completed" && (
                      <Badge variant="default" className="bg-green-600">
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                        Completada
                      </Badge>
                    )}
                    {audit.status === "processing" && (
                      <Badge variant="secondary">
                        <Clock className="h-3 w-3 mr-1 animate-spin" />
                        Procesando
                      </Badge>
                    )}
                    {audit.status === "failed" && (
                      <Badge variant="destructive">
                        <XCircle className="h-3 w-3 mr-1" />
                        Fallida
                      </Badge>
                    )}
                    <span className="text-sm text-muted-foreground">
                      {audit.pagesAnalyzed} páginas analizadas
                    </span>
                  </div>

                  {/* Metrics Grid */}
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    {/* Crawl Errors */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <AlertCircle className="h-4 w-4 text-red-600" />
                        Errores de Crawl
                      </div>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">404 Errors:</span>
                          <span className="font-medium">{audit.errors404}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">500 Errors:</span>
                          <span className="font-medium">{audit.errors500}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">301 Redirects:</span>
                          <span className="font-medium">{audit.redirects301}</span>
                        </div>
                      </div>
                    </div>

                    {/* On-Page SEO */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <FileText className="h-4 w-4 text-blue-600" />
                        SEO On-Page
                      </div>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Sin Title:</span>
                          <span className="font-medium">{audit.missingTitles}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Sin Meta Desc:</span>
                          <span className="font-medium">{audit.missingMetaDescriptions}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Sin H1:</span>
                          <span className="font-medium">{audit.missingH1}</span>
                        </div>
                      </div>
                    </div>

                    {/* Performance */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <Zap className="h-4 w-4 text-yellow-600" />
                        Performance
                      </div>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Load Time:</span>
                          <span className="font-medium">
                            {audit.loadTime ? `${(audit.loadTime / 1000).toFixed(2)}s` : "N/A"}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">FCP:</span>
                          <span className="font-medium">
                            {audit.firstContentfulPaint ? `${(audit.firstContentfulPaint / 1000).toFixed(2)}s` : "N/A"}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">LCP:</span>
                          <span className="font-medium">
                            {audit.largestContentfulPaint ? `${(audit.largestContentfulPaint / 1000).toFixed(2)}s` : "N/A"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Content & Links */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <LinkIcon className="h-4 w-4 text-purple-600" />
                        Contenido & Enlaces
                      </div>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Contenido Delgado:</span>
                          <span className="font-medium">{audit.thinContent}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Duplicado:</span>
                          <span className="font-medium">{audit.duplicateContent}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Enlaces Rotos:</span>
                          <span className="font-medium">{audit.brokenLinks}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Technical Checks */}
                  <div>
                    <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                      <Shield className="h-4 w-4" />
                      Verificaciones Técnicas
                    </h4>
                    <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-5">
                      <div className="flex items-center gap-2">
                        {audit.httpsEnabled ? (
                          <CheckCircle2 className="h-4 w-4 text-green-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-600" />
                        )}
                        <span className="text-sm">HTTPS</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {audit.mobileFriendly ? (
                          <CheckCircle2 className="h-4 w-4 text-green-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-600" />
                        )}
                        <span className="text-sm">Mobile Friendly</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {audit.structuredDataValid ? (
                          <CheckCircle2 className="h-4 w-4 text-green-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-600" />
                        )}
                        <span className="text-sm">Structured Data</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {audit.robotsTxtValid ? (
                          <CheckCircle2 className="h-4 w-4 text-green-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-600" />
                        )}
                        <span className="text-sm">robots.txt</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {audit.sitemapValid ? (
                          <CheckCircle2 className="h-4 w-4 text-green-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-600" />
                        )}
                        <span className="text-sm">Sitemap</span>
                      </div>
                    </div>
                  </div>

                  {/* Issues */}
                  {issues.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium mb-3">Issues Encontrados</h4>
                      <div className="space-y-2">
                        {issues.slice(0, 5).map((issue: any, idx: number) => (
                          <div
                            key={idx}
                            className="flex items-start gap-3 p-3 rounded-lg bg-muted"
                          >
                            <AlertCircle
                              className={`h-4 w-4 mt-0.5 ${
                                issue.severity === "critical"
                                  ? "text-red-600"
                                  : issue.severity === "high"
                                  ? "text-orange-600"
                                  : issue.severity === "medium"
                                  ? "text-yellow-600"
                                  : "text-blue-600"
                              }`}
                            />
                            <div className="flex-1 space-y-1">
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="text-xs">
                                  {issue.type}
                                </Badge>
                                <Badge variant="outline" className="text-xs">
                                  {issue.severity}
                                </Badge>
                              </div>
                              <p className="text-sm">{issue.message}</p>
                              {issue.url && (
                                <p className="text-xs text-muted-foreground truncate">
                                  {issue.url}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Recommendations */}
                  {recommendations.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                        <TrendingUp className="h-4 w-4" />
                        Recomendaciones
                      </h4>
                      <ul className="space-y-2">
                        {recommendations.slice(0, 5).map((rec: string, idx: number) => (
                          <li key={idx} className="flex items-start gap-2 text-sm">
                            <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                            <span>{rec}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Empty State */}
      {auditsQuery.data && auditsQuery.data.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Search className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No hay auditorías realizadas</h3>
            <p className="text-muted-foreground text-center max-w-md">
              Ejecuta tu primera auditoría técnica SEO para identificar problemas y oportunidades de mejora
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
