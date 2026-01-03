import { useState } from "react";
import { trpc } from "@/lib/trpc";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "sonner";
import { Loader2, Share2, Trash2, Eye, Edit } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

type ResourceType = "project" | "diagnostic" | "seo" | "template";
type Permission = "view" | "edit";

interface ShareModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  resourceType: ResourceType;
  resourceId: number;
  resourceName?: string;
}

export function ShareModal({
  open,
  onOpenChange,
  resourceType,
  resourceId,
  resourceName,
}: ShareModalProps) {
  const [sharedWithId, setSharedWithId] = useState("");
  const [permission, setPermission] = useState<Permission>("view");

  const utils = trpc.useUtils();

  // Obtener lista de compartidos existentes
  const { data: existingShares = [], refetch } = trpc.shares.list.useQuery(
    { resourceType, asOwner: true },
    { enabled: open }
  );

  // Mutation para registrar actividad
  const registerActivity = trpc.activity.register.useMutation();

  const createShareMutation = trpc.shares.create.useMutation({
    onSuccess: () => {
      // Registrar actividad de compartir
      registerActivity.mutate({
        resourceType: resourceType as "project" | "diagnostic" | "seo" | "template" | "automation",
        resourceId,
        action: "share",
        metadata: { 
          sharedWithUserId: parseInt(sharedWithId),
          permission,
          resourceName 
        },
      });
      toast.success("Recurso compartido exitosamente");
      setSharedWithId("");
      setPermission("view");
      refetch();
      utils.shares.list.invalidate();
    },
    onError: (error) => {
      toast.error(`Error al compartir: ${error.message}`);
    },
  });

  const deleteShareMutation = trpc.shares.delete.useMutation({
    onSuccess: () => {
      toast.success("Acceso revocado");
      refetch();
      utils.shares.list.invalidate();
    },
    onError: (error) => {
      toast.error(`Error al revocar: ${error.message}`);
    },
  });

  const handleShare = () => {
    const userId = parseInt(sharedWithId);
    if (isNaN(userId) || userId <= 0) {
      toast.error("Por favor ingresa un ID de usuario válido");
      return;
    }

    createShareMutation.mutate({
      sharedWithId: userId,
      resourceType,
      resourceId,
      permission,
    });
  };

  const handleRevoke = (shareId: number) => {
    deleteShareMutation.mutate({ id: shareId });
  };

  // Filtrar compartidos para este recurso específico
  const resourceShares = existingShares.filter(
    (share) => share.resourceId === resourceId && share.resourceType === resourceType
  );

  const getResourceTypeName = () => {
    const names: Record<ResourceType, string> = {
      project: "Proyecto",
      diagnostic: "Diagnóstico",
      seo: "Análisis SEO",
      template: "Plantilla",
    };
    return names[resourceType];
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="h-5 w-5" />
            Compartir {getResourceTypeName()}
          </DialogTitle>
          <DialogDescription>
            {resourceName && <span className="font-medium">{resourceName}</span>}
            {!resourceName && `${getResourceTypeName()} #${resourceId}`}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Formulario para compartir */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="userId">ID de Usuario</Label>
              <Input
                id="userId"
                type="number"
                placeholder="Ej: 123"
                value={sharedWithId}
                onChange={(e) => setSharedWithId(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Ingresa el ID del usuario con quien deseas compartir
              </p>
            </div>

            <div className="space-y-2">
              <Label>Permisos</Label>
              <RadioGroup value={permission} onValueChange={(v) => setPermission(v as Permission)}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="view" id="view" />
                  <Label htmlFor="view" className="font-normal cursor-pointer flex items-center gap-2">
                    <Eye className="h-4 w-4" />
                    Solo ver - Puede visualizar pero no editar
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="edit" id="edit" />
                  <Label htmlFor="edit" className="font-normal cursor-pointer flex items-center gap-2">
                    <Edit className="h-4 w-4" />
                    Editar - Puede visualizar y modificar
                  </Label>
                </div>
              </RadioGroup>
            </div>

            <Button
              onClick={handleShare}
              disabled={createShareMutation.isPending || !sharedWithId}
              className="w-full"
            >
              {createShareMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Compartiendo...
                </>
              ) : (
                <>
                  <Share2 className="mr-2 h-4 w-4" />
                  Compartir
                </>
              )}
            </Button>
          </div>

          {/* Lista de usuarios con acceso */}
          {resourceShares.length > 0 && (
            <div className="space-y-2">
              <Label>Usuarios con acceso ({resourceShares.length})</Label>
              <div className="space-y-2 max-h-[200px] overflow-y-auto">
                {resourceShares.map((share) => (
                  <Card key={share.id} className="p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex flex-col">
                          <span className="text-sm font-medium">Usuario #{share.sharedWithId}</span>
                          <Badge
                            variant={share.permission === "edit" ? "default" : "secondary"}
                            className="w-fit mt-1"
                          >
                            {share.permission === "edit" ? (
                              <>
                                <Edit className="mr-1 h-3 w-3" />
                                Editar
                              </>
                            ) : (
                              <>
                                <Eye className="mr-1 h-3 w-3" />
                                Ver
                              </>
                            )}
                          </Badge>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRevoke(share.id)}
                        disabled={deleteShareMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
