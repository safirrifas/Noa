import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";

type ResourceType = "project" | "diagnostic" | "seo" | "template";
type Permission = "view" | "edit" | null;

interface ResourcePermissionsResult {
  isOwner: boolean;
  permission: Permission;
  canEdit: boolean;
  canView: boolean;
  isLoading: boolean;
}

/**
 * Hook para verificar permisos de un recurso
 * @param resourceType Tipo de recurso (project, diagnostic, seo, template)
 * @param resourceId ID del recurso
 * @param ownerId ID del propietario del recurso
 * @returns Objeto con información de permisos
 */
export function useResourcePermissions(
  resourceType: ResourceType,
  resourceId: number | undefined,
  ownerId: number | undefined
): ResourcePermissionsResult {
  const { user } = useAuth();

  // Verificar si el usuario es el propietario
  const isOwner = user?.id === ownerId;

  // Obtener permisos compartidos solo si no es el propietario
  const { data: shares = [], isLoading } = trpc.shares.list.useQuery(
    { resourceType, asOwner: false },
    { enabled: !!user && !isOwner && !!resourceId }
  );

  // Buscar el permiso específico para este recurso
  const share = shares.find(
    (s) => s.resourceType === resourceType && s.resourceId === resourceId
  );

  const permission: Permission = isOwner ? "edit" : (share?.permission || null);

  return {
    isOwner,
    permission,
    canEdit: isOwner || permission === "edit",
    canView: isOwner || permission === "view" || permission === "edit",
    isLoading,
  };
}
