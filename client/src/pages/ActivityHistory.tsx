import React, { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { ActivityLog } from "@/components/ActivityLog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Activity, TrendingUp } from "lucide-react";

export const ActivityHistory: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [selectedFilter, setSelectedFilter] = useState<string | null>(null);

  // Simulamos datos de actividad - en producción vendrían del backend
  const mockActivities = [
    {
      id: 1,
      userId: 1,
      resourceType: "project",
      resourceId: 1,
      action: "access" as const,
      metadata: {},
      createdAt: new Date(Date.now() - 1000 * 60 * 5), // 5 minutos atrás
      userName: "Carlos",
      userEmail: "carlos@example.com",
      ipAddress: "192.168.1.1",
    },
    {
      id: 2,
      userId: 1,
      resourceType: "project",
      resourceId: 1,
      action: "edit" as const,
      metadata: { changes: { name: "Test Project", description: "Updated" } },
      createdAt: new Date(Date.now() - 1000 * 60 * 15), // 15 minutos atrás
      userName: "Carlos",
      userEmail: "carlos@example.com",
    },
    {
      id: 3,
      userId: 2,
      resourceType: "project",
      resourceId: 1,
      action: "access" as const,
      metadata: {},
      createdAt: new Date(Date.now() - 1000 * 60 * 30), // 30 minutos atrás
      userName: "María",
      userEmail: "maria@example.com",
      ipAddress: "192.168.1.2",
    },
    {
      id: 4,
      userId: 1,
      resourceType: "seo",
      resourceId: 5,
      action: "create" as const,
      metadata: { keyword: "React hooks" },
      createdAt: new Date(Date.now() - 1000 * 60 * 60), // 1 hora atrás
      userName: "Carlos",
      userEmail: "carlos@example.com",
    },
    {
      id: 5,
      userId: 1,
      resourceType: "project",
      resourceId: 1,
      action: "share" as const,
      metadata: { sharedWith: "maria@example.com", permission: "edit" },
      createdAt: new Date(Date.now() - 1000 * 60 * 120), // 2 horas atrás
      userName: "Carlos",
      userEmail: "carlos@example.com",
    },
    {
      id: 6,
      userId: 2,
      resourceType: "project",
      resourceId: 1,
      action: "comment" as const,
      metadata: { comment: "Excelente trabajo en este proyecto" },
      createdAt: new Date(Date.now() - 1000 * 60 * 180), // 3 horas atrás
      userName: "María",
      userEmail: "maria@example.com",
    },
    {
      id: 7,
      userId: 1,
      resourceType: "seo",
      resourceId: 5,
      action: "favorite" as const,
      metadata: {},
      createdAt: new Date(Date.now() - 1000 * 60 * 240), // 4 horas atrás
      userName: "Carlos",
      userEmail: "carlos@example.com",
    },
    {
      id: 8,
      userId: 1,
      resourceType: "project",
      resourceId: 2,
      action: "create" as const,
      metadata: { name: "Multimedia Project" },
      createdAt: new Date(Date.now() - 1000 * 60 * 300), // 5 horas atrás
      userName: "Carlos",
      userEmail: "carlos@example.com",
    },
  ];

  const projectActivities = mockActivities.filter((a) => a.resourceType === "project");
  const seoActivities = mockActivities.filter((a) => a.resourceType === "seo");
  const allActivities = mockActivities;

  const getActivityStats = () => {
    const stats = {
      total: allActivities.length,
      today: allActivities.filter((a) => {
        const date = new Date(a.createdAt);
        const today = new Date();
        return date.toDateString() === today.toDateString();
      }).length,
      thisWeek: allActivities.filter((a) => {
        const date = new Date(a.createdAt);
        const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        return date > weekAgo;
      }).length,
      byAction: Object.entries(
        allActivities.reduce(
          (acc, a) => {
            acc[a.action] = (acc[a.action] || 0) + 1;
            return acc;
          },
          {} as Record<string, number>
        )
      ),
    };
    return stats;
  };

  const stats = getActivityStats();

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
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Activity className="w-8 h-8" />
          Historial de Actividad
        </h1>
        <p className="text-gray-600 mt-2">
          Visualiza todas las acciones realizadas en tus proyectos y análisis
        </p>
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
              Tendencia
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">↑ 23%</div>
            <p className="text-xs text-gray-500 mt-1">vs semana anterior</p>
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
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="all">
                Todas ({allActivities.length})
              </TabsTrigger>
              <TabsTrigger value="projects">
                Proyectos ({projectActivities.length})
              </TabsTrigger>
              <TabsTrigger value="seo">
                SEO ({seoActivities.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="mt-6">
              <ActivityLog
                activities={allActivities}
                onFilterChange={setSelectedFilter}
              />
            </TabsContent>

            <TabsContent value="projects" className="mt-6">
              <ActivityLog
                activities={projectActivities}
                onFilterChange={setSelectedFilter}
              />
            </TabsContent>

            <TabsContent value="seo" className="mt-6">
              <ActivityLog
                activities={seoActivities}
                onFilterChange={setSelectedFilter}
              />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Detalles de acciones */}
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
    </div>
  );
};

export default ActivityHistory;
