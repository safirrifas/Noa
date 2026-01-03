import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, TrendingUp, TrendingDown, AlertTriangle, CheckCircle, Activity, BarChart3, FolderKanban, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { Link } from "wouter";

const COLORS = {
  primary: "hsl(var(--primary))",
  success: "#10b981",
  warning: "#f59e0b",
  danger: "#ef4444",
  info: "#3b82f6",
};

export default function Dashboard() {
  const { isAuthenticated } = useAuth();
  const [dateRange] = useState(30); // días

  // Obtener datos de proyectos
  const { data: projects = [], isLoading: loadingProjects } = trpc.projects.list.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  // Obtener diagnósticos
  const { data: diagnostics = [], isLoading: loadingDiagnostics } = trpc.diagnostics.list.useQuery(
    {},
    { enabled: isAuthenticated }
  );

  // Obtener análisis SEO
  const { data: seoAnalyses = [], isLoading: loadingSeo } = trpc.seo.list.useQuery(
    {},
    { enabled: isAuthenticated }
  );

  if (!isAuthenticated) {
    return (
      <div className="container py-8">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              Debes iniciar sesión para ver el dashboard
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isLoading = loadingProjects || loadingDiagnostics || loadingSeo;

  // Calcular KPIs
  const activeProjects = projects.filter(p => p.status === "active").length;
  const completedProjects = projects.filter(p => p.status === "completed").length;
  const totalProjects = projects.length;

  const criticalDiagnostics = diagnostics.filter(d => {
    try {
      const issues = JSON.parse(d.issues || "[]");
      return issues.some((i: any) => i.severity === "critical");
    } catch {
      return false;
    }
  }).length;

  const risingKeywords = seoAnalyses.filter(s => s.trend === "rising").length;
  const fallingKeywords = seoAnalyses.filter(s => s.trend === "falling").length;

  // Datos para gráfico de proyectos por estado
  const projectsByStatus = [
    { name: "Activos", value: activeProjects, color: COLORS.success },
    { name: "Completados", value: completedProjects, color: COLORS.info },
    { name: "Archivados", value: projects.filter(p => p.status === "archived").length, color: COLORS.warning },
  ].filter(item => item.value > 0);

  // Datos para gráfico de diagnósticos por tipo
  const diagnosticsByType = [
    { name: "Web", count: diagnostics.filter(d => d.diagnosticType === "web").length },
    { name: "Sistema", count: diagnostics.filter(d => d.diagnosticType === "system").length },
    { name: "App", count: diagnostics.filter(d => d.diagnosticType === "app").length },
    { name: "Hardware", count: diagnostics.filter(d => d.diagnosticType === "hardware").length },
  ].filter(item => item.count > 0);

  // Datos para gráfico de tendencias SEO
  const seoTrends = [
    { name: "En Alza", value: risingKeywords, color: COLORS.success },
    { name: "Estable", value: seoAnalyses.filter(s => s.trend === "stable").length, color: COLORS.info },
    { name: "En Baja", value: fallingKeywords, color: COLORS.danger },
  ].filter(item => item.value > 0);

  // Actividad reciente (últimos 10 items)
  const recentActivity = [
    ...projects.slice(0, 3).map(p => ({
      type: "project",
      title: p.name,
      description: `Proyecto ${p.status}`,
      time: p.updatedAt,
      icon: FolderKanban,
      color: "text-blue-500",
    })),
    ...diagnostics.slice(0, 3).map(d => ({
      type: "diagnostic",
      title: `Diagnóstico ${d.diagnosticType}`,
      description: `Score: ${d.score || 0}/100`,
      time: d.createdAt,
      icon: Activity,
      color: "text-green-500",
    })),
    ...seoAnalyses.slice(0, 3).map(s => ({
      type: "seo",
      title: s.keyword,
      description: `Análisis SEO - ${s.trend}`,
      time: s.createdAt,
      icon: Search,
      color: "text-purple-500",
    })),
  ]
    .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
    .slice(0, 10);

  return (
    <div className="container py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <BarChart3 className="h-8 w-8" />
          Dashboard Ejecutivo
        </h1>
        <p className="text-muted-foreground mt-2">
          Vista consolidada de todas tus métricas y actividades
        </p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <>
          {/* KPIs Principales */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardDescription className="text-xs">Total Proyectos</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <p className="text-3xl font-bold">{totalProjects}</p>
                  <FolderKanban className="h-8 w-8 text-blue-500" />
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  {activeProjects} activos, {completedProjects} completados
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardDescription className="text-xs">Diagnósticos Críticos</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <p className="text-3xl font-bold">{criticalDiagnostics}</p>
                  <AlertTriangle className={`h-8 w-8 ${criticalDiagnostics > 0 ? "text-red-500" : "text-gray-400"}`} />
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  {diagnostics.length} diagnósticos totales
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardDescription className="text-xs">Keywords en Alza</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <p className="text-3xl font-bold">{risingKeywords}</p>
                  <TrendingUp className="h-8 w-8 text-green-500" />
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  {seoAnalyses.length} análisis SEO totales
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardDescription className="text-xs">Salud Promedio</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <p className="text-3xl font-bold">
                    {diagnostics.length > 0
                      ? Math.round(diagnostics.reduce((sum, d) => sum + (d.score || 0), 0) / diagnostics.length)
                      : 0}
                  </p>
                  <CheckCircle className="h-8 w-8 text-green-500" />
                </div>
                <Progress
                  value={
                    diagnostics.length > 0
                      ? diagnostics.reduce((sum, d) => sum + (d.score || 0), 0) / diagnostics.length
                      : 0
                  }
                  className="mt-2"
                />
              </CardContent>
            </Card>
          </div>

          {/* Gráficos */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Proyectos por Estado */}
            <Card>
              <CardHeader>
                <CardTitle>Proyectos por Estado</CardTitle>
                <CardDescription>Distribución de proyectos</CardDescription>
              </CardHeader>
              <CardContent>
                {projectsByStatus.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={projectsByStatus}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, value }) => `${name}: ${value}`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {projectsByStatus.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-center text-muted-foreground py-12">No hay datos disponibles</p>
                )}
              </CardContent>
            </Card>

            {/* Diagnósticos por Tipo */}
            <Card>
              <CardHeader>
                <CardTitle>Diagnósticos por Tipo</CardTitle>
                <CardDescription>Cantidad de diagnósticos ejecutados</CardDescription>
              </CardHeader>
              <CardContent>
                {diagnosticsByType.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={diagnosticsByType}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="count" fill={COLORS.primary} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-center text-muted-foreground py-12">No hay datos disponibles</p>
                )}
              </CardContent>
            </Card>

            {/* Tendencias SEO */}
            <Card>
              <CardHeader>
                <CardTitle>Tendencias SEO</CardTitle>
                <CardDescription>Keywords por tendencia</CardDescription>
              </CardHeader>
              <CardContent>
                {seoTrends.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={seoTrends}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, value }) => `${name}: ${value}`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {seoTrends.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-center text-muted-foreground py-12">No hay datos disponibles</p>
                )}
              </CardContent>
            </Card>

            {/* Actividad Reciente */}
            <Card>
              <CardHeader>
                <CardTitle>Actividad Reciente</CardTitle>
                <CardDescription>Últimas acciones en la plataforma</CardDescription>
              </CardHeader>
              <CardContent>
                {recentActivity.length > 0 ? (
                  <div className="space-y-4">
                    {recentActivity.map((activity, index) => {
                      const Icon = activity.icon;
                      return (
                        <div key={index} className="flex items-start gap-3 pb-3 border-b last:border-0">
                          <Icon className={`h-5 w-5 mt-0.5 ${activity.color}`} />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">{activity.title}</p>
                            <p className="text-xs text-muted-foreground">{activity.description}</p>
                            <p className="text-xs text-muted-foreground mt-1">
                              {formatDistanceToNow(new Date(activity.time), {
                                addSuffix: true,
                                locale: es,
                              })}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-center text-muted-foreground py-12">No hay actividad reciente</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Resumen por Categoría */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Proyectos</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Activos</span>
                  <Badge variant="default">{activeProjects}</Badge>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Completados</span>
                  <Badge variant="secondary">{completedProjects}</Badge>
                </div>
                <Link href="/projects">
                  <p className="text-xs text-primary hover:underline cursor-pointer mt-3">
                    Ver todos los proyectos →
                  </p>
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Diagnósticos</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Total</span>
                  <Badge variant="default">{diagnostics.length}</Badge>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Críticos</span>
                  <Badge variant="destructive">{criticalDiagnostics}</Badge>
                </div>
                <Link href="/diagnostics">
                  <p className="text-xs text-primary hover:underline cursor-pointer mt-3">
                    Ver diagnósticos →
                  </p>
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Análisis SEO</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>En Alza</span>
                  <Badge className="bg-green-500">{risingKeywords}</Badge>
                </div>
                <div className="flex justify-between text-sm">
                  <span>En Baja</span>
                  <Badge variant="destructive">{fallingKeywords}</Badge>
                </div>
                <Link href="/seo-analysis">
                  <p className="text-xs text-primary hover:underline cursor-pointer mt-3">
                    Ver análisis SEO →
                  </p>
                </Link>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
