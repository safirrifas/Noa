import React, { useState, useMemo } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { ActivityLog, ActivityLogEntry } from "@/components/ActivityLog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Activity, TrendingUp, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export const ActivityHistory: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  const [selectedFilter, setSelectedFilter] = useState<string | null>(null);
  const utils = trpc.useUtils();

  // Obtener actividad del usuario desde el backend
  const { data: activityData, isLoading, refetch } = trpc.activity.getByUser.useQuery(
    { limit: 100 },
    { enabled: isAuthenticated }
  );

  // Transformar datos del backend al formato del componente
  const activities: ActivityLogEntry[] = useMemo(() => {
    if (!activityData) return [];
    
    return activityData.map((log) => ({
      id: log.id,
      userId: log.userId,
      resourceType: log.resourceType,
      resourceId: log.resourceId,
      action: log.action as ActivityLogEntry["action"],
      metadata: log.metadata ? JSON.parse(log.metadata) : undefined,
      ipAddress: log.ipAddress || undefined,
      userAgent: log.userAgent || undefined,
      createdAt: log.createdAt,
      userName: user?.name || "Usuario",
      userEmail: user?.email || undefined,
    }));
  }, [activityData, user]);

  // Filtrar por tipo de recurso
  const projectActivities = useMemo(
    () => activities.filter((a) => a.resourceType === "project"),
    [activities]
  );
  const seoActivities = useMemo(
    () => activities.filter((a) => a.resourceType === "seo"),
    [activities]
  );
  const diagnosticActivities = useMemo(
    () => activities.filter((a) => a.resourceType === "diagnostic"),
    [activities]
  );

  // Calcular estadísticas
  const stats = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const todayCount = activities.filter((a) => {
      const date = new Date(a.createdAt);
      return date >= today;
    }).length;

    const thisWeekCount = activities.filter((a) => {
      const date = new Date(a.createdAt);
      return date > weekAgo;
    }).length;

    const byAction = Object.entries(
      activities.reduce(
        (acc, a) => {
          acc[a.action] = (acc[a.action] || 0) + 1;
          return acc;
        },
        {} as Record<string, number>
      )
    );

    return {
      total: activities.length,
      today: todayCount,
      thisWeek: thisWeekCount,
      byAction,
    };
  }, [activities]);

  if (!isAuthenticated) {
    return (
      <div className="p-8 text-center">
        <p className="text-gray-500">Debes iniciar sesión para ver el historial de actividad</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Activity className="w-8 h-8" />
            Historial de Actividad
          </h1>
          <p className="text-gray-600 mt-2">
            Visualiza todas las acciones realizadas en tus proyectos y análisis
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isLoading}
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
          Actualizar
        </Button>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total de Actividades</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-gray-500 mt-1">Todas las acciones registradas</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Hoy</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.today}</div>
            <p className="text-xs text-gray-500 mt-1">Actividades de hoy</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Esta Semana</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.thisWeek}</div>
            <p className="text-xs text-gray-500 mt-1">Últimos 7 días</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              Por Recurso
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm space-y-1">
              <p>Proyectos: <span className="font-bold">{projectActivities.length}</span></p>
              <p>SEO: <span className="font-bold">{seoActivities.length}</span></p>
              <p>Diagnósticos: <span className="font-bold">{diagnosticActivities.length}</span></p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs de actividad */}
      <Card>
        <CardHeader>
          <CardTitle>Actividades</CardTitle>
          <CardDescription>
            Historial detallado de todas las acciones en tu cuenta
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="all" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="all">
                Todas ({activities.length})
              </TabsTrigger>
              <TabsTrigger value="projects">
                Proyectos ({projectActivities.length})
              </TabsTrigger>
              <TabsTrigger value="seo">
                SEO ({seoActivities.length})
              </TabsTrigger>
              <TabsTrigger value="diagnostics">
                Diagnósticos ({diagnosticActivities.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="mt-6">
              <ActivityLog
                activities={activities}
                isLoading={isLoading}
                onFilterChange={setSelectedFilter}
              />
            </TabsContent>

            <TabsContent value="projects" className="mt-6">
              <ActivityLog
                activities={projectActivities}
                isLoading={isLoading}
                onFilterChange={setSelectedFilter}
              />
            </TabsContent>

            <TabsContent value="seo" className="mt-6">
              <ActivityLog
                activities={seoActivities}
                isLoading={isLoading}
                onFilterChange={setSelectedFilter}
              />
            </TabsContent>

            <TabsContent value="diagnostics" className="mt-6">
              <ActivityLog
                activities={diagnosticActivities}
                isLoading={isLoading}
                onFilterChange={setSelectedFilter}
              />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Resumen por tipo de acción */}
      {stats.byAction.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Resumen por Tipo de Acción</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {stats.byAction.map(([action, count]) => (
                <div key={action} className="p-3 bg-gray-50 rounded-lg text-center">
                  <p className="text-2xl font-bold text-blue-600">{count}</p>
                  <p className="text-sm text-gray-600 capitalize mt-1">{action}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Mensaje cuando no hay actividad */}
      {!isLoading && activities.length === 0 && (
        <Card className="p-8 text-center">
          <Activity className="w-12 h-12 mx-auto text-gray-300 mb-4" />
          <p className="text-gray-500 mb-2">No hay actividad registrada aún</p>
          <p className="text-sm text-gray-400">
            Las acciones como ver proyectos, editar análisis SEO y compartir recursos se registrarán aquí
          </p>
        </Card>
      )}
    </div>
  );
};

export default ActivityHistory;
