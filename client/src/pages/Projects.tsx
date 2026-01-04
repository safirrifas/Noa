import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { FolderKanban, Plus, Loader2, Star, Share2 } from "lucide-react";
import { Link } from "wouter";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { ShareModal } from "@/components/ShareModal";
import { ResourcePermissionBadge } from "@/components/ResourcePermissionBadge";
import { useResourcePermissions } from "@/hooks/useResourcePermissions";
import { useState } from "react";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { Download } from "lucide-react";

interface ProjectCardProps {
  project: any;
  isFavorite: boolean;
  isSelected: boolean;
  onToggleFavorite: (e: React.MouseEvent, projectId: number) => void;
  onOpenShareModal: (e: React.MouseEvent, project: { id: number; name: string }) => void;
  onToggleSelection: (e: React.MouseEvent, projectId: number) => void;
}

function ProjectCard({ project, isFavorite, isSelected, onToggleFavorite, onOpenShareModal, onToggleSelection }: ProjectCardProps) {
  const { user } = useAuth();
  const { isOwner, permission, canEdit } = useResourcePermissions(
    "project",
    project.id,
    project.userId
  );

  const handleShareClick = (e: React.MouseEvent) => {
    if (!canEdit) {
      e.preventDefault();
      e.stopPropagation();
      toast.error("No tienes permisos para compartir este proyecto");
      return;
    }
    onOpenShareModal(e, { id: project.id, name: project.name });
  };

  return (
    <Link href={`/projects/${project.id}`}>
      <Card className={`h-full hover:border-primary/50 transition-all cursor-pointer group ${
        isSelected ? 'border-primary ring-2 ring-primary/20' : ''
      }`}>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <Checkbox
                checked={isSelected}
                onCheckedChange={(checked) => {
                  const e = new MouseEvent('click') as any;
                  onToggleSelection(e, project.id);
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSelection(e, project.id);
                }}
              />
              <FolderKanban className="h-8 w-8 text-primary" />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <ResourcePermissionBadge isOwner={isOwner} permission={permission} />
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 -mt-1"
                onClick={handleShareClick}
                disabled={!canEdit}
              >
                <Share2 className={`h-4 w-4 ${canEdit ? "text-muted-foreground" : "text-muted-foreground/50"}`} />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 -mt-1"
                onClick={(e) => onToggleFavorite(e, project.id)}
              >
                <Star
                  className={`h-4 w-4 ${
                    isFavorite
                      ? "fill-yellow-400 text-yellow-400"
                      : "text-muted-foreground"
                  }`}
                />
              </Button>
              <span className={`px-2 py-1 text-xs rounded-full ${
                project.status === "active"
                  ? "bg-primary/10 text-primary"
                  : project.status === "completed"
                  ? "bg-green-500/10 text-green-500"
                  : "bg-muted text-muted-foreground"
              }`}>
                {project.status === "active" ? "Activo" : project.status === "completed" ? "Completado" : "Archivado"}
              </span>
            </div>
          </div>
          <CardTitle className="text-foreground group-hover:text-primary transition-colors">
            {project.name}
          </CardTitle>
          <CardDescription className="line-clamp-2">
            {project.description || "Sin descripción"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span className="capitalize">
              {project.type === "extraction" ? "Extracción" : project.type === "generation" ? "Generación" : "Mixto"}
            </span>
            <span>
              {formatDistanceToNow(new Date(project.updatedAt), { 
                addSuffix: true,
                locale: es 
              })}
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

export default function Projects() {
  const { isAuthenticated } = useAuth();
  const { data: projects, isLoading } = trpc.projects.list.useQuery(undefined, {
    enabled: isAuthenticated,
  });
  const { data: favorites = [] } = trpc.favorites.list.useQuery(
    { itemType: "project" },
    { enabled: isAuthenticated }
  );
  const utils = trpc.useUtils();
  
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<{ id: number; name: string } | null>(null);
  const [selectedProjects, setSelectedProjects] = useState<Set<number>>(new Set());
  const [isExporting, setIsExporting] = useState(false);
  
  const exportMutation = trpc.export.projects.useMutation();
  
  const addFavoriteMutation = trpc.favorites.add.useMutation({
    onSuccess: () => {
      utils.favorites.list.invalidate();
    },
  });
  
  const removeFavoriteMutation = trpc.favorites.remove.useMutation({
    onSuccess: () => {
      utils.favorites.list.invalidate();
    },
  });
  
  const isFavorite = (projectId: number) => {
    return favorites.some(f => f.itemId === projectId);
  };
  
  const toggleFavorite = (e: React.MouseEvent, projectId: number) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (isFavorite(projectId)) {
      removeFavoriteMutation.mutate({ itemType: "project", itemId: projectId });
    } else {
      addFavoriteMutation.mutate({ itemType: "project", itemId: projectId });
    }
  };
  
  const openShareModal = (e: React.MouseEvent, project: { id: number; name: string }) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedProject(project);
    setShareModalOpen(true);
  };
  
  const toggleProjectSelection = (projectId: number) => {
    const newSelection = new Set(selectedProjects);
    if (newSelection.has(projectId)) {
      newSelection.delete(projectId);
    } else {
      newSelection.add(projectId);
    }
    setSelectedProjects(newSelection);
  };
  
  const toggleSelectAll = () => {
    if (selectedProjects.size === projects?.length) {
      setSelectedProjects(new Set());
    } else {
      setSelectedProjects(new Set(projects?.map(p => p.id) || []));
    }
  };
  
  const handleExport = async () => {
    if (selectedProjects.size === 0) {
      toast.error("Selecciona al menos un proyecto para exportar");
      return;
    }
    
    setIsExporting(true);
    try {
      const result = await exportMutation.mutateAsync({
        projectIds: Array.from(selectedProjects)
      });
      
      // Descargar ZIP
      const blob = new Blob(
        [Uint8Array.from(atob(result.data), c => c.charCodeAt(0))],
        { type: 'application/zip' }
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = result.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      toast.success(`${result.count} proyecto(s) exportado(s) exitosamente`);
      setSelectedProjects(new Set());
    } catch (error) {
      toast.error("Error al exportar proyectos");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Proyectos</h1>
            <p className="text-muted-foreground mt-1">
              Gestiona todos tus proyectos de IA
            </p>
          </div>
          <div className="flex items-center gap-2">
            {selectedProjects.size > 0 && (
              <Button
                onClick={handleExport}
                disabled={isExporting}
                variant="outline"
              >
                {isExporting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Download className="mr-2 h-4 w-4" />
                )}
                Exportar {selectedProjects.size}
              </Button>
            )}
            <Button asChild>
              <Link href="/projects/new">
                <Plus className="mr-2 h-4 w-4" />
                Nuevo Proyecto
              </Link>
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : projects && projects.length > 0 ? (
          <>
            <div className="flex items-center justify-between mb-4">
              <Button
                variant="outline"
                size="sm"
                onClick={toggleSelectAll}
              >
                {selectedProjects.size === projects.length ? 'Deseleccionar Todos' : 'Seleccionar Todos'}
              </Button>
              {selectedProjects.size > 0 && (
                <span className="text-sm text-muted-foreground">
                  {selectedProjects.size} de {projects.length} seleccionado(s)
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                isFavorite={isFavorite(project.id)}
                isSelected={selectedProjects.has(project.id)}
                onToggleFavorite={toggleFavorite}
                onOpenShareModal={openShareModal}
                onToggleSelection={(e, id) => {
                  e.preventDefault();
                  e.stopPropagation();
                  toggleProjectSelection(id);
                }}
              />
            ))}
          </div>
          </>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FolderKanban className="h-16 w-16 text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">
                No tienes proyectos
              </h3>
              <p className="text-muted-foreground mb-6 text-center max-w-md">
                Crea tu primer proyecto para comenzar a usar las capacidades de extracción y generación de Noa
              </p>
              <Button asChild>
                <Link href="/projects/new">
                  <Plus className="mr-2 h-4 w-4" />
                  Crear Primer Proyecto
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
      
      {selectedProject && (
        <ShareModal
          open={shareModalOpen}
          onOpenChange={setShareModalOpen}
          resourceType="project"
          resourceId={selectedProject.id}
          resourceName={selectedProject.name}
        />
      )}
    </DashboardLayout>
  );
}
