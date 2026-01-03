import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { 
  Activity, 
  Eye, 
  Plus, 
  Edit, 
  Trash2, 
  Share2, 
  MessageSquare, 
  Star,
  FolderOpen,
  Search,
  Stethoscope,
  FileText,
  Zap,
  ArrowRight,
  Loader2
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";

type ActionType = "access" | "create" | "edit" | "delete" | "share" | "comment" | "favorite";
type ResourceType = "project" | "diagnostic" | "seo" | "template" | "automation";

interface ActivityItem {
  id: number;
  action: ActionType;
  resourceType: ResourceType;
  resourceId: number;
  metadata: Record<string, unknown> | null;
  createdAt: Date;
}

const actionConfig: Record<ActionType, { icon: typeof Eye; color: string; label: string }> = {
  access: { icon: Eye, color: "text-blue-500", label: "Accedió" },
  create: { icon: Plus, color: "text-green-500", label: "Creó" },
  edit: { icon: Edit, color: "text-amber-500", label: "Editó" },
  delete: { icon: Trash2, color: "text-red-500", label: "Eliminó" },
  share: { icon: Share2, color: "text-purple-500", label: "Compartió" },
  comment: { icon: MessageSquare, color: "text-cyan-500", label: "Comentó" },
  favorite: { icon: Star, color: "text-yellow-500", label: "Favorito" },
};

const resourceConfig: Record<ResourceType, { icon: typeof FolderOpen; label: string }> = {
  project: { icon: FolderOpen, label: "proyecto" },
  diagnostic: { icon: Stethoscope, label: "diagnóstico" },
  seo: { icon: Search, label: "análisis SEO" },
  template: { icon: FileText, label: "plantilla" },
  automation: { icon: Zap, label: "automatización" },
};

function getResourceName(activity: ActivityItem): string {
  const metadata = activity.metadata as Record<string, string> | null;
  if (metadata?.projectName) return metadata.projectName;
  if (metadata?.keyword) return metadata.keyword;
  if (metadata?.templateName) return metadata.templateName;
  if (metadata?.automationName) return metadata.automationName;
  return `#${activity.resourceId}`;
}

export function RecentActivityWidget() {
  const { data: activities = [], isLoading } = trpc.activity.getByUser.useQuery(
    { limit: 5 },
    { refetchInterval: 30000 } // Actualizar cada 30 segundos
  );

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary" />
            Actividad Reciente
          </CardTitle>
          <CardDescription>Tus últimas acciones</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              Actividad Reciente
            </CardTitle>
            <CardDescription>Tus últimas acciones</CardDescription>
          </div>
          <Link href="/activity">
            <Button variant="ghost" size="sm" className="text-xs">
              Ver todo
              <ArrowRight className="h-3 w-3 ml-1" />
            </Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        {activities.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground">
            <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No hay actividad reciente</p>
          </div>
        ) : (
          <div className="space-y-1">
            {activities.map((activity, index) => {
              const actionInfo = actionConfig[activity.action as ActionType] || actionConfig.access;
              const resourceInfo = resourceConfig[activity.resourceType as ResourceType] || resourceConfig.project;
              const ActionIcon = actionInfo.icon;
              const ResourceIcon = resourceInfo.icon;
              const resourceName = getResourceName(activity as ActivityItem);
              
              return (
                <div 
                  key={activity.id} 
                  className="flex items-start gap-3 py-2 group hover:bg-muted/50 rounded-lg px-2 -mx-2 transition-colors"
                >
                  {/* Timeline indicator */}
                  <div className="flex flex-col items-center">
                    <div className={`p-1.5 rounded-full bg-muted ${actionInfo.color}`}>
                      <ActionIcon className="h-3 w-3" />
                    </div>
                    {index < activities.length - 1 && (
                      <div className="w-px h-full min-h-[20px] bg-border mt-1" />
                    )}
                  </div>
                  
                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 text-sm">
                      <span className="font-medium text-foreground">{actionInfo.label}</span>
                      <ResourceIcon className="h-3 w-3 text-muted-foreground" />
                      <span className="text-muted-foreground truncate">{resourceInfo.label}</span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">
                      {resourceName}
                    </p>
                  </div>
                  
                  {/* Timestamp */}
                  <div className="text-xs text-muted-foreground whitespace-nowrap">
                    {formatDistanceToNow(new Date(activity.createdAt), { 
                      addSuffix: true, 
                      locale: es 
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
