import { Badge } from "@/components/ui/badge";
import { Eye, Edit, User } from "lucide-react";

type Permission = "view" | "edit" | null;

interface ResourcePermissionBadgeProps {
  isOwner: boolean;
  permission: Permission;
  className?: string;
}

export function ResourcePermissionBadge({
  isOwner,
  permission,
  className = "",
}: ResourcePermissionBadgeProps) {
  if (isOwner) {
    return (
      <Badge variant="default" className={`gap-1 ${className}`}>
        <User className="h-3 w-3" />
        Propio
      </Badge>
    );
  }

  if (permission === "edit") {
    return (
      <Badge variant="secondary" className={`gap-1 bg-blue-100 text-blue-700 hover:bg-blue-200 ${className}`}>
        <Edit className="h-3 w-3" />
        Compartido - Editar
      </Badge>
    );
  }

  if (permission === "view") {
    return (
      <Badge variant="secondary" className={`gap-1 bg-amber-100 text-amber-700 hover:bg-amber-200 ${className}`}>
        <Eye className="h-3 w-3" />
        Compartido - Ver
      </Badge>
    );
  }

  return null;
}
