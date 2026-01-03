import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, AlertTriangle, Info, AlertCircle, CheckCircle2, X, Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { toast } from "sonner";

type SeverityFilter = "all" | "low" | "medium" | "high" | "critical";

export default function Alerts() {
  const { isAuthenticated } = useAuth();
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>("all");
  const [showResolved, setShowResolved] = useState(false);

  const { data: alerts = [], isLoading, refetch } = trpc.alerts.list.useQuery(
    {
      isRead: undefined,
      severity: severityFilter === "all" ? undefined : severityFilter,
    },
    { enabled: isAuthenticated }
  );

  const utils = trpc.useUtils();

  const markAsReadMutation = trpc.alerts.markAsRead.useMutation({
    onSuccess: () => {
      utils.alerts.list.invalidate();
      utils.alerts.unreadCount.invalidate();
      toast.success("Alerta marcada como leída");
    },
  });

  const markAllAsReadMutation = trpc.alerts.markAllAsRead.useMutation({
    onSuccess: () => {
      utils.alerts.list.invalidate();
      utils.alerts.unreadCount.invalidate();
      toast.success("Todas las alertas marcadas como leídas");
    },
  });

  const resolveMutation = trpc.alerts.resolve.useMutation({
    onSuccess: () => {
      utils.alerts.list.invalidate();
      toast.success("Alerta resuelta");
    },
  });

  const deleteMutation = trpc.alerts.delete.useMutation({
    onSuccess: () => {
      utils.alerts.list.invalidate();
      utils.alerts.unreadCount.invalidate();
      toast.success("Alerta eliminada");
    },
  });

  if (!isAuthenticated) {
    return (
      <div className="container py-8">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              Debes iniciar sesión para ver las alertas
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case "critical":
        return <AlertTriangle className="h-5 w-5 text-red-500" />;
      case "high":
        return <AlertCircle className="h-5 w-5 text-orange-500" />;
      case "medium":
        return <Info className="h-5 w-5 text-yellow-500" />;
      case "low":
        return <Info className="h-5 w-5 text-blue-500" />;
      default:
        return <Info className="h-5 w-5" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical":
        return "destructive";
      case "high":
        return "destructive";
      case "medium":
        return "default";
      case "low":
        return "secondary";
      default:
        return "default";
    }
  };

  const filteredAlerts = showResolved
    ? alerts
    : alerts.filter(alert => alert.isResolved === "no");

  const unreadCount = alerts.filter(a => a.isRead === "no").length;
  const criticalCount = alerts.filter(a => a.severity === "critical" && a.isResolved === "no").length;

  return (
    <div className="container py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <AlertTriangle className="h-8 w-8" />
            Centro de Alertas
          </h1>
          <p className="text-muted-foreground mt-2">
            Monitoreo y gestión de alertas del sistema
          </p>
        </div>
        {unreadCount > 0 && (
          <Button onClick={() => markAllAsReadMutation.mutate()}>
            <CheckCircle2 className="mr-2 h-4 w-4" />
            Marcar todas como leídas
          </Button>
        )}
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="text-xs">Total Alertas</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{alerts.length}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="text-xs">No Leídas</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{unreadCount}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="text-xs">Críticas</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-red-500">{criticalCount}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="text-xs">Resueltas</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{alerts.filter(a => a.isResolved === "yes").length}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <div className="flex gap-2 items-center flex-wrap">
        <Button
          variant={severityFilter === "all" ? "default" : "outline"}
          size="sm"
          onClick={() => setSeverityFilter("all")}
        >
          Todas
        </Button>
        <Button
          variant={severityFilter === "critical" ? "default" : "outline"}
          size="sm"
          onClick={() => setSeverityFilter("critical")}
        >
          <AlertTriangle className="mr-2 h-4 w-4" />
          Críticas
        </Button>
        <Button
          variant={severityFilter === "high" ? "default" : "outline"}
          size="sm"
          onClick={() => setSeverityFilter("high")}
        >
          Altas
        </Button>
        <Button
          variant={severityFilter === "medium" ? "default" : "outline"}
          size="sm"
          onClick={() => setSeverityFilter("medium")}
        >
          Medias
        </Button>
        <Button
          variant={severityFilter === "low" ? "default" : "outline"}
          size="sm"
          onClick={() => setSeverityFilter("low")}
        >
          Bajas
        </Button>
        <div className="ml-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowResolved(!showResolved)}
          >
            {showResolved ? "Ocultar resueltas" : "Mostrar resueltas"}
          </Button>
        </div>
      </div>

      {/* Lista de Alertas */}
      <Card>
        <CardHeader>
          <CardTitle>Alertas Activas</CardTitle>
          <CardDescription>
            {filteredAlerts.length} alerta{filteredAlerts.length !== 1 ? "s" : ""}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : filteredAlerts.length > 0 ? (
            <div className="space-y-4">
              {filteredAlerts.map((alert) => (
                <Card
                  key={alert.id}
                  className={`${alert.isRead === "no" ? "border-l-4 border-l-primary" : ""} ${
                    alert.isResolved === "yes" ? "opacity-60" : ""
                  }`}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3 flex-1">
                        {getSeverityIcon(alert.severity)}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold">{alert.title}</h3>
                            <Badge variant={getSeverityColor(alert.severity) as any}>
                              {alert.severity}
                            </Badge>
                            {alert.isRead === "no" && (
                              <Badge variant="outline">Nueva</Badge>
                            )}
                            {alert.isResolved === "yes" && (
                              <Badge variant="secondary">
                                <Check className="mr-1 h-3 w-3" />
                                Resuelta
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">{alert.message}</p>
                          <p className="text-xs text-muted-foreground mt-2">
                            {formatDistanceToNow(new Date(alert.createdAt), {
                              addSuffix: true,
                              locale: es,
                            })}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        {alert.isRead === "no" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => markAsReadMutation.mutate({ id: alert.id })}
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </Button>
                        )}
                        {alert.isResolved === "no" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => resolveMutation.mutate({ id: alert.id })}
                          >
                            <Check className="h-4 w-4" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteMutation.mutate({ id: alert.id })}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <CheckCircle2 className="h-16 w-16 text-green-500 mb-4" />
              <p className="text-muted-foreground mb-2">No hay alertas pendientes</p>
              <p className="text-sm text-muted-foreground">
                Todas las alertas han sido atendidas
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
