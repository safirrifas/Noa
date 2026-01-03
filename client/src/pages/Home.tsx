import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { Bot, Code, Database, FileText, Sparkles, FolderKanban, Mic, Image, Download, Heart, Globe, Zap, BarChart, FileCode, Activity } from "lucide-react";
import { Link } from "wouter";
import { RecentActivityWidget } from "@/components/RecentActivityWidget";

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();
  const { data: projects } = trpc.projects.list.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const { data: favorites = [] } = trpc.favorites.list.useQuery({}, {
    enabled: isAuthenticated,
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-background via-background to-primary/5 px-4">
        <div className="max-w-2xl w-full text-center space-y-8">
          <div className="space-y-4">
            <div className="flex items-center justify-center gap-3 mb-6">
              <Sparkles className="h-12 w-12 text-primary" />
              <h1 className="text-5xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                Noa
              </h1>
            </div>
            <h2 className="text-3xl font-bold text-foreground">
              IA Extractiva y Generativa
            </h2>
            <p className="text-xl text-muted-foreground max-w-xl mx-auto">
              Plataforma completa de gestión de proyectos impulsada por inteligencia artificial para extracción de datos, generación de código y automatización.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl mx-auto">
            <Card className="bg-card/50 backdrop-blur border-border/50">
              <CardHeader className="pb-3">
                <FileText className="h-8 w-8 text-primary mb-2" />
                <CardTitle className="text-lg">Extracción</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Procesa documentos, web scraping y análisis de datos
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="bg-card/50 backdrop-blur border-border/50">
              <CardHeader className="pb-3">
                <Code className="h-8 w-8 text-primary mb-2" />
                <CardTitle className="text-lg">Generación</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Crea código, configuraciones y componentes automáticamente
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="bg-card/50 backdrop-blur border-border/50">
              <CardHeader className="pb-3">
                <Bot className="h-8 w-8 text-primary mb-2" />
                <CardTitle className="text-lg">Chatbot IA</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Asistente conversacional integrado con contexto de proyectos
                </CardDescription>
              </CardContent>
            </Card>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" asChild className="text-lg px-8">
              <a href={getLoginUrl()}>Comenzar ahora</a>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Bienvenido, {user?.name || "Usuario"}
          </h1>
          <p className="text-muted-foreground mt-2">
            Gestiona tus proyectos de IA y automatización desde un solo lugar
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Proyectos Activos
              </CardTitle>
              <FolderKanban className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">
                {projects?.filter(p => p.status === "active").length || 0}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Proyectos
              </CardTitle>
              <Database className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">
                {projects?.length || 0}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Extracciones
              </CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">0</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Generaciones
              </CardTitle>
              <Code className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">0</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Favoritos
              </CardTitle>
              <Heart className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">
                {favorites.length}
              </div>
              <Link href="/favorites">
                <p className="text-xs text-muted-foreground hover:text-primary cursor-pointer mt-1">
                  Ver todos →
                </p>
              </Link>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">Acciones Rápidas</CardTitle>
              <CardDescription>Comienza un nuevo proyecto o tarea</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button asChild className="w-full justify-start" variant="outline">
                <Link href="/projects/new">
                  <FolderKanban className="mr-2 h-4 w-4" />
                  Crear Nuevo Proyecto
                </Link>
              </Button>
              <Button asChild className="w-full justify-start" variant="outline">
                <Link href="/extractions">
                  <FileText className="mr-2 h-4 w-4" />
                  Nueva Extracción
                </Link>
              </Button>
              <Button asChild className="w-full justify-start" variant="outline">
                <Link href="/generations">
                  <Code className="mr-2 h-4 w-4" />
                  Generar Código
                </Link>
              </Button>
              <Button asChild className="w-full justify-start" variant="outline">
                <Link href="/chat">
                  <Bot className="mr-2 h-4 w-4" />
                  Abrir Chat IA
                </Link>
              </Button>
              <Button asChild className="w-full justify-start" variant="outline">
                <Link href="/diagnostics">
                  <Activity className="mr-2 h-4 w-4" />
                  Diagnósticos del Sistema
                </Link>
              </Button>
              <Button asChild className="w-full justify-start" variant="outline">
                <Link href="/seo-analysis">
                  <BarChart className="mr-2 h-4 w-4" />
                  Análisis SEO
                </Link>
              </Button>
              <Button asChild className="w-full justify-start" variant="outline">
                <Link href="/dashboard">
                  <BarChart className="mr-2 h-4 w-4" />
                  Dashboard Ejecutivo
                </Link>
              </Button>
              <Button asChild className="w-full justify-start" variant="outline">
                <Link href="/voice">
                  <Mic className="mr-2 h-4 w-4" />
                  Reconocimiento de Voz
                </Link>
              </Button>
              <Button asChild className="w-full justify-start" variant="outline">
                <Link href="/image">
                  <Image className="mr-2 h-4 w-4" />
                  Reconocimiento de Imagen
                </Link>
              </Button>
              <Button asChild className="w-full justify-start" variant="outline">
                <Link href="/export">
                  <Download className="mr-2 h-4 w-4" />
                  Exportar Proyectos
                </Link>
              </Button>
              <Button asChild className="w-full justify-start" variant="outline">
                <Link href="/sentiment">
                  <Heart className="mr-2 h-4 w-4" />
                  Análisis de Sentimientos
                </Link>
              </Button>
              <Button asChild className="w-full justify-start" variant="outline">
                <Link href="/integrations">
                  <Globe className="mr-2 h-4 w-4" />
                  Integraciones Web
                </Link>
              </Button>
              <Button asChild className="w-full justify-start" variant="outline">
                <Link href="/automations">
                  <Zap className="mr-2 h-4 w-4" />
                  Automatizaciones
                </Link>
              </Button>
              <Button asChild className="w-full justify-start" variant="outline">
                <Link href="/templates">
                  <FileCode className="mr-2 h-4 w-4" />
                  Plantillas Personalizables
                </Link>
              </Button>
              <Button asChild className="w-full justify-start" variant="outline">
                <Link href="/analytics">
                  <BarChart className="mr-2 h-4 w-4" />
                  Analytics y Métricas
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">Proyectos Recientes</CardTitle>
              <CardDescription>Tus últimos proyectos</CardDescription>
            </CardHeader>
            <CardContent>
              {projects && projects.length > 0 ? (
                <div className="space-y-3">
                  {projects.slice(0, 5).map((project) => (
                    <Link key={project.id} href={`/projects/${project.id}`}>
                      <div className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-accent/50 transition-colors cursor-pointer">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-foreground truncate">
                            {project.name}
                          </p>
                          <p className="text-sm text-muted-foreground truncate">
                            {project.description || "Sin descripción"}
                          </p>
                        </div>
                        <span className={`ml-3 px-2 py-1 text-xs rounded-full ${
                          project.status === "active"
                            ? "bg-primary/10 text-primary"
                            : project.status === "completed"
                            ? "bg-green-500/10 text-green-500"
                            : "bg-muted text-muted-foreground"
                        }`}>
                          {project.status === "active" ? "Activo" : project.status === "completed" ? "Completado" : "Archivado"}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <FolderKanban className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No tienes proyectos aún</p>
                  <Button asChild className="mt-4" size="sm">
                    <Link href="/projects/new">Crear tu primer proyecto</Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Widget de Actividad Reciente */}
          <RecentActivityWidget />
        </div>
      </div>
    </DashboardLayout>
  );
}
