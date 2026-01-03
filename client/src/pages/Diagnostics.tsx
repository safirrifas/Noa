import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Activity, AlertCircle, CheckCircle2, AlertTriangle, Info } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";

type DiagnosticType = "web" | "system" | "app" | "hardware";

export default function Diagnostics() {
  const { isAuthenticated } = useAuth();
  const [diagnosticType, setDiagnosticType] = useState<DiagnosticType>("web");
  const [targetUrl, setTargetUrl] = useState("");
  const [selectedDiagnostic, setSelectedDiagnostic] = useState<any>(null);

  const utils = trpc.useUtils();

  const { data: diagnostics = [], isLoading: loadingHistory } = trpc.diagnostics.list.useQuery(
    { diagnosticType: diagnosticType },
    { enabled: isAuthenticated }
  );

  const runDiagnosticMutation = trpc.diagnostics.run.useMutation({
    onSuccess: (data) => {
      toast.success("Diagnóstico completado");
      setSelectedDiagnostic(data);
      utils.diagnostics.list.invalidate();
      setTargetUrl("");
    },
    onError: (error) => {
      toast.error(`Error: ${error.message}`);
    },
  });

  const handleRunDiagnostic = () => {
    if (diagnosticType === "web" || diagnosticType === "app") {
      if (!targetUrl) {
        toast.error("Por favor ingresa una URL");
        return;
      }
    }

    runDiagnosticMutation.mutate({
      diagnosticType: diagnosticType,
      target: targetUrl || undefined,
    });
  };

  const getHealthColor = (score: number | null) => {
    if (!score) return "text-gray-600";
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-yellow-600";
    if (score >= 40) return "text-orange-600";
    return "text-red-600";
  };

  const getHealthBg = (score: number | null) => {
    if (!score) return "bg-gray-100";
    if (score >= 80) return "bg-green-100";
    if (score >= 60) return "bg-yellow-100";
    if (score >= 40) return "bg-orange-100";
    return "bg-red-100";
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case "critical":
        return <AlertCircle className="h-4 w-4 text-red-600" />;
      case "high":
        return <AlertTriangle className="h-4 w-4 text-orange-600" />;
      case "medium":
        return <Info className="h-4 w-4 text-yellow-600" />;
      case "low":
        return <CheckCircle2 className="h-4 w-4 text-blue-600" />;
      default:
        return <Info className="h-4 w-4 text-gray-600" />;
    }
  };

  const getSeverityBadge = (severity: string) => {
    const variants: Record<string, string> = {
      critical: "bg-red-100 text-red-700",
      high: "bg-orange-100 text-orange-700",
      medium: "bg-yellow-100 text-yellow-700",
      low: "bg-blue-100 text-blue-700",
    };
    return variants[severity] || "bg-gray-100 text-gray-700";
  };

  if (!isAuthenticated) {
    return (
      <div className="container py-8">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              Debes iniciar sesión para acceder a los diagnósticos
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Diagnósticos del Sistema</h1>
        <p className="text-muted-foreground mt-2">
          Analiza sitios web, sistemas, aplicaciones y hardware
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Formulario de diagnóstico */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Nuevo Diagnóstico</CardTitle>
            <CardDescription>Selecciona el tipo y ejecuta</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="type">Tipo de Diagnóstico</Label>
              <Select
                value={diagnosticType}
                onValueChange={(v: DiagnosticType) => setDiagnosticType(v)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="web">Sitio Web (Lighthouse)</SelectItem>
                  <SelectItem value="system">Sistema Operativo</SelectItem>
                  <SelectItem value="app">Aplicación (Disponibilidad)</SelectItem>
                  <SelectItem value="hardware">Hardware/Ordenador</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {(diagnosticType === "web" || diagnosticType === "app") && (
              <div className="space-y-2">
                <Label htmlFor="url">URL</Label>
                <Input
                  id="url"
                  placeholder="https://ejemplo.com"
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                />
              </div>
            )}

            <Button
              onClick={handleRunDiagnostic}
              disabled={runDiagnosticMutation.isPending}
              className="w-full"
            >
              {runDiagnosticMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Analizando...
                </>
              ) : (
                <>
                  <Activity className="mr-2 h-4 w-4" />
                  Ejecutar Diagnóstico
                </>
              )}
            </Button>

            {diagnosticType === "web" && (
              <p className="text-xs text-muted-foreground">
                Analiza rendimiento, accesibilidad, SEO y mejores prácticas
              </p>
            )}
            {diagnosticType === "system" && (
              <p className="text-xs text-muted-foreground">
                Monitorea CPU, memoria, disco y procesos del sistema
              </p>
            )}
            {diagnosticType === "app" && (
              <p className="text-xs text-muted-foreground">
                Verifica disponibilidad y tiempo de respuesta
              </p>
            )}
            {diagnosticType === "hardware" && (
              <p className="text-xs text-muted-foreground">
                Analiza temperatura, discos y componentes del hardware
              </p>
            )}
          </CardContent>
        </Card>

        {/* Resultados del diagnóstico */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Resultados</CardTitle>
            <CardDescription>
              {selectedDiagnostic
                ? `Diagnóstico de ${selectedDiagnostic.type}`
                : "Selecciona un diagnóstico del historial o ejecuta uno nuevo"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {selectedDiagnostic ? (
              <div className="space-y-6">
                {/* Score de salud */}
                <div className="flex items-center gap-4">
                  <div
                    className={`flex items-center justify-center h-24 w-24 rounded-full ${getHealthBg(
                      selectedDiagnostic.score
                    )}`}
                  >
                    <span
                      className={`text-3xl font-bold ${getHealthColor(
                        selectedDiagnostic.score
                      )}`}
                    >
                      {selectedDiagnostic.score || "N/A"}
                    </span>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold">
                      Score de Salud: {selectedDiagnostic.score || "N/A"}/100
                    </h3>
                    <Progress
                      value={selectedDiagnostic.score || 0}
                      className="mt-2"
                    />
                    <p className="text-sm text-muted-foreground mt-2">
                      {!selectedDiagnostic.score
                        ? "Sin score disponible"
                        : selectedDiagnostic.score >= 80
                        ? "Excelente estado"
                        : selectedDiagnostic.score >= 60
                        ? "Buen estado, algunas mejoras recomendadas"
                        : selectedDiagnostic.score >= 40
                        ? "Estado regular, requiere atención"
                        : "Estado crítico, acción inmediata requerida"}
                    </p>
                  </div>
                </div>

                {/* Issues detectados */}
                {selectedDiagnostic.issues &&
                  selectedDiagnostic.issues.length > 0 && (
                    <div>
                      <h4 className="font-semibold mb-3">
                        Issues Detectados ({selectedDiagnostic.issues.length})
                      </h4>
                      <div className="space-y-2">
                        {selectedDiagnostic.issues.map(
                          (issue: any, index: number) => (
                            <div
                              key={index}
                              className="flex items-start gap-3 p-3 border rounded-lg"
                            >
                              {getSeverityIcon(issue.severity)}
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <p className="font-medium text-sm">
                                    {issue.description}
                                  </p>
                                  <Badge
                                    className={`text-xs ${getSeverityBadge(
                                      issue.severity
                                    )}`}
                                  >
                                    {issue.severity}
                                  </Badge>
                                </div>
                                {issue.recommendation && (
                                  <p className="text-xs text-muted-foreground">
                                    💡 {issue.recommendation}
                                  </p>
                                )}
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  )}

                {/* Recomendaciones */}
                {selectedDiagnostic.recommendations &&
                  selectedDiagnostic.recommendations.length > 0 && (
                    <div>
                      <h4 className="font-semibold mb-3">Recomendaciones</h4>
                      <div className="space-y-2">
                        {selectedDiagnostic.recommendations.map(
                          (rec: string, index: number) => (
                            <div
                              key={index}
                              className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg"
                            >
                              <CheckCircle2 className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
                              <p className="text-sm text-blue-900">{rec}</p>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  )}

                {/* Detalles adicionales */}
                {selectedDiagnostic.results && (
                  <div>
                    <h4 className="font-semibold mb-3">Detalles Técnicos</h4>
                    <pre className="p-4 bg-muted rounded-lg text-xs overflow-x-auto">
                      {JSON.stringify(selectedDiagnostic.results, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Activity className="h-16 w-16 text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">
                  No hay resultados para mostrar
                </p>
                <p className="text-sm text-muted-foreground mt-2">
                  Ejecuta un diagnóstico o selecciona uno del historial
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Historial de diagnósticos */}
      <Card>
        <CardHeader>
          <CardTitle>Historial de Diagnósticos</CardTitle>
          <CardDescription>
            Diagnósticos recientes de tipo {diagnosticType}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingHistory ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : diagnostics.length > 0 ? (
            <div className="space-y-2">
              {diagnostics.map((diagnostic) => (
                <div
                  key={diagnostic.id}
                  className={`p-4 border rounded-lg cursor-pointer transition-colors hover:bg-accent ${
                    selectedDiagnostic?.id === diagnostic.id
                      ? "border-primary bg-accent"
                      : ""
                  }`}
                  onClick={() => {
                    const parsedDiagnostic = {
                      ...diagnostic,
                      issues: diagnostic.issues ? JSON.parse(diagnostic.issues) : [],
                      recommendations: diagnostic.recommendations ? JSON.parse(diagnostic.recommendations) : [],
                      results: diagnostic.results ? JSON.parse(diagnostic.results) : null,
                    };
                    setSelectedDiagnostic(parsedDiagnostic);
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex items-center justify-center h-12 w-12 rounded-full ${getHealthBg(
                          diagnostic.score
                        )}`}
                      >
                        <span
                          className={`text-lg font-bold ${getHealthColor(
                            diagnostic.score
                          )}`}
                        >
                          {diagnostic.score || "N/A"}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium capitalize">
                          {diagnostic.diagnosticType}
                        </p>
                        {diagnostic.target && (
                          <p className="text-sm text-muted-foreground">
                            {diagnostic.target}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(diagnostic.createdAt), {
                            addSuffix: true,
                            locale: es,
                          })}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {diagnostic.issues && JSON.parse(diagnostic.issues).length > 0 && (
                        <Badge variant="outline">
                          {JSON.parse(diagnostic.issues).length} issues
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground">
                No hay diagnósticos en el historial
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
