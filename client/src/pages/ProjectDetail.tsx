import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { useRoute, useLocation } from "wouter";
import { Loader2, ArrowLeft, FileText, Code, History } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { useEffect, useRef } from "react";

export default function ProjectDetail() {
  const [, params] = useRoute("/projects/:id");
  const [, setLocation] = useLocation();
  const projectId = params?.id ? parseInt(params.id) : 0;
  const hasLoggedAccess = useRef(false);

  // Mutation para registrar actividad
  const registerActivity = trpc.activity.register.useMutation();

  const { data: project, isLoading } = trpc.projects.getById.useQuery(
    { id: projectId },
    { enabled: projectId > 0 }
  );

  // Registrar acceso al proyecto cuando se carga
  useEffect(() => {
    if (project && projectId > 0 && !hasLoggedAccess.current) {
      hasLoggedAccess.current = true;
      registerActivity.mutate({
        resourceType: "project",
        resourceId: projectId,
        action: "access",
        metadata: { projectName: project.name },
      });
    }
  }, [project, projectId]);

  const { data: extractions } = trpc.extractions.byProject.useQuery(
    { projectId },
    { enabled: projectId > 0 }
  );

  const { data: generations } = trpc.generations.byProject.useQuery(
    { projectId },
    { enabled: projectId > 0 }
  );

  const { data: versions } = trpc.projects.versions.useQuery(
    { projectId },
    { enabled: projectId > 0 }
  );

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  if (!project) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Proyecto no encontrado</p>
          <Button onClick={() => setLocation("/projects")} className="mt-4">
            Volver a Proyectos
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => setLocation("/projects")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-foreground">{project.name}</h1>
            <p className="text-muted-foreground mt-1">
              {project.description || "Sin descripción"}
            </p>
          </div>
          <span className={`px-3 py-1 text-sm rounded-full ${
            project.status === "active"
              ? "bg-primary/10 text-primary"
              : project.status === "completed"
              ? "bg-green-500/10 text-green-500"
              : "bg-muted text-muted-foreground"
          }`}>
            {project.status === "active" ? "Activo" : project.status === "completed" ? "Completado" : "Archivado"}
          </span>
        </div>

        <Tabs defaultValue="extractions" className="space-y-4">
          <TabsList>
            <TabsTrigger value="extractions">
              <FileText className="h-4 w-4 mr-2" />
              Extracciones
            </TabsTrigger>
            <TabsTrigger value="generations">
              <Code className="h-4 w-4 mr-2" />
              Generaciones
            </TabsTrigger>
            <TabsTrigger value="versions">
              <History className="h-4 w-4 mr-2" />
              Versiones
            </TabsTrigger>
          </TabsList>

          <TabsContent value="extractions" className="space-y-4">
            {extractions && extractions.length > 0 ? (
              extractions.map((extraction) => (
                <Card key={extraction.id}>
                  <CardHeader>
                    <CardTitle className="text-foreground text-lg">
                      {extraction.sourceFileName || extraction.sourceType}
                    </CardTitle>
                    <CardDescription>
                      {formatDistanceToNow(new Date(extraction.createdAt), { addSuffix: true, locale: es })}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground line-clamp-3">
                      {extraction.extractedContent || "Procesando..."}
                    </p>
                  </CardContent>
                </Card>
              ))
            ) : (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  No hay extracciones en este proyecto
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="generations" className="space-y-4">
            {generations && generations.length > 0 ? (
              generations.map((generation) => (
                <Card key={generation.id}>
                  <CardHeader>
                    <CardTitle className="text-foreground text-lg capitalize">
                      {generation.generationType.replace(/_/g, " ")}
                    </CardTitle>
                    <CardDescription>
                      {formatDistanceToNow(new Date(generation.createdAt), { addSuffix: true, locale: es })}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-2">{generation.prompt}</p>
                    {generation.generatedContent && (
                      <pre className="text-xs bg-muted p-3 rounded-lg overflow-x-auto">
                        {generation.generatedContent.substring(0, 200)}...
                      </pre>
                    )}
                  </CardContent>
                </Card>
              ))
            ) : (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  No hay generaciones en este proyecto
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="versions" className="space-y-4">
            {versions && versions.length > 0 ? (
              versions.map((version) => (
                <Card key={version.id}>
                  <CardHeader>
                    <CardTitle className="text-foreground text-lg">
                      Versión {version.versionNumber}
                    </CardTitle>
                    <CardDescription>
                      {formatDistanceToNow(new Date(version.createdAt), { addSuffix: true, locale: es })}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">
                      {version.changes || "Sin cambios registrados"}
                    </p>
                  </CardContent>
                </Card>
              ))
            ) : (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  No hay versiones guardadas
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
