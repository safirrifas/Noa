import React, { useState, useMemo } from "react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import {
  Eye,
  Edit3,
  Share2,
  Trash2,
  MessageSquare,
  Star,
  Plus,
  Filter,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface ActivityLogEntry {
  id: number;
  userId: number;
  resourceType: string;
  resourceId: number;
  action: "access" | "create" | "edit" | "delete" | "share" | "comment" | "favorite";
  metadata?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date | string;
  userName?: string;
  userEmail?: string;
}

interface ActivityLogProps {
  activities: ActivityLogEntry[];
  isLoading?: boolean;
  onFilterChange?: (action: string | null) => void;
}

const ACTION_CONFIG = {
  access: {
    icon: Eye,
    label: "Acceso",
    color: "bg-blue-100",
    textColor: "text-blue-700",
    badgeColor: "bg-blue-200",
    description: "Visualizó el recurso",
  },
  create: {
    icon: Plus,
    label: "Creación",
    color: "bg-green-100",
    textColor: "text-green-700",
    badgeColor: "bg-green-200",
    description: "Creó el recurso",
  },
  edit: {
    icon: Edit3,
    label: "Edición",
    color: "bg-yellow-100",
    textColor: "text-yellow-700",
    badgeColor: "bg-yellow-200",
    description: "Editó el recurso",
  },
  delete: {
    icon: Trash2,
    label: "Eliminación",
    color: "bg-red-100",
    textColor: "text-red-700",
    badgeColor: "bg-red-200",
    description: "Eliminó el recurso",
  },
  share: {
    icon: Share2,
    label: "Compartir",
    color: "bg-purple-100",
    textColor: "text-purple-700",
    badgeColor: "bg-purple-200",
    description: "Compartió el recurso",
  },
  comment: {
    icon: MessageSquare,
    label: "Comentario",
    color: "bg-indigo-100",
    textColor: "text-indigo-700",
    badgeColor: "bg-indigo-200",
    description: "Agregó un comentario",
  },
  favorite: {
    icon: Star,
    label: "Favorito",
    color: "bg-orange-100",
    textColor: "text-orange-700",
    badgeColor: "bg-orange-200",
    description: "Marcó como favorito",
  },
};

export const ActivityLog: React.FC<ActivityLogProps> = ({
  activities,
  isLoading = false,
  onFilterChange,
}) => {
  const [selectedFilter, setSelectedFilter] = useState<string | null>(null);

  const filteredActivities = useMemo(() => {
    if (!selectedFilter) return activities;
    return activities.filter((activity) => activity.action === selectedFilter);
  }, [activities, selectedFilter]);

  const handleFilterChange = (value: string) => {
    const newFilter = value === "all" ? null : value;
    setSelectedFilter(newFilter);
    onFilterChange?.(newFilter);
  };

  const getActionConfig = (action: string) => {
    return ACTION_CONFIG[action as keyof typeof ACTION_CONFIG] || ACTION_CONFIG.access;
  };

  const formatTimestamp = (date: Date | string) => {
    try {
      const dateObj = typeof date === "string" ? new Date(date) : date;
      return formatDistanceToNow(dateObj, { addSuffix: true, locale: es });
    } catch {
      return "Fecha desconocida";
    }
  };

  const getMetadataDescription = (action: string, metadata?: Record<string, any>) => {
    if (!metadata) return null;

    switch (action) {
      case "edit":
        if (metadata.changes) {
          const changeKeys = Object.keys(metadata.changes).slice(0, 2);
          return `Cambios: ${changeKeys.join(", ")}`;
        }
        break;
      case "share":
        return `Compartido con: ${metadata.sharedWith || "usuario"}`;
      case "comment":
        return metadata.comment?.substring(0, 60) + "...";
      case "delete":
        return metadata.reason || "Recurso eliminado";
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="flex gap-4 animate-pulse">
            <div className="w-10 h-10 bg-gray-200 rounded-full" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-gray-200 rounded w-3/4" />
              <div className="h-3 bg-gray-200 rounded w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <Card className="p-8 text-center">
        <User className="w-12 h-12 mx-auto text-gray-300 mb-4" />
        <p className="text-gray-500">No hay actividad registrada</p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filtro */}
      <div className="flex items-center gap-2">
        <Filter className="w-4 h-4 text-gray-500" />
        <Select value={selectedFilter || "all"} onValueChange={handleFilterChange}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filtrar por tipo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas las acciones</SelectItem>
            {Object.entries(ACTION_CONFIG).map(([key, config]) => (
              <SelectItem key={key} value={key}>
                {config.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {selectedFilter && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleFilterChange("all")}
            className="text-xs"
          >
            Limpiar filtro
          </Button>
        )}
      </div>

      {/* Timeline */}
      <div className="relative">
        {/* Línea vertical */}
        <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-gradient-to-b from-blue-200 to-purple-200" />

        {/* Actividades */}
        <div className="space-y-6">
          {filteredActivities.map((activity, index) => {
            const config = getActionConfig(activity.action);
            const Icon = config.icon;
            const metadataDesc = getMetadataDescription(activity.action, activity.metadata);

            return (
              <div key={activity.id} className="relative pl-16">
                {/* Punto en la línea */}
                <div
                  className={`absolute left-0 top-1 w-10 h-10 rounded-full flex items-center justify-center ${config.color} border-4 border-white shadow-md`}
                >
                  <Icon className={`w-5 h-5 ${config.textColor}`} />
                </div>

                {/* Contenido */}
                <Card className="p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge className={config.badgeColor}>{config.label}</Badge>
                        <span className="text-sm text-gray-500">
                          {formatTimestamp(activity.createdAt)}
                        </span>
                      </div>

                      <p className="text-sm font-medium text-gray-900">
                        {activity.userName || "Usuario"} {config.description}
                      </p>

                      {metadataDesc && (
                        <p className="text-sm text-gray-600 mt-1">{metadataDesc}</p>
                      )}

                      {activity.userEmail && (
                        <p className="text-xs text-gray-500 mt-2">{activity.userEmail}</p>
                      )}

                      {activity.ipAddress && (
                        <p className="text-xs text-gray-400 mt-1">IP: {activity.ipAddress}</p>
                      )}
                    </div>

                    {/* Indicador de índice */}
                    <div className="text-xs text-gray-400 font-mono">
                      #{filteredActivities.length - index}
                    </div>
                  </div>
                </Card>
              </div>
            );
          })}
        </div>
      </div>

      {/* Resumen */}
      {filteredActivities.length > 0 && (
        <div className="mt-6 pt-4 border-t">
          <p className="text-sm text-gray-600">
            Mostrando <span className="font-semibold">{filteredActivities.length}</span> de{" "}
            <span className="font-semibold">{activities.length}</span> actividades
            {selectedFilter && ` (filtrado por ${getActionConfig(selectedFilter).label.toLowerCase()})`}
          </p>
        </div>
      )}
    </div>
  );
};

export default ActivityLog;
