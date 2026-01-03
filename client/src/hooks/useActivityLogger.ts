import { useCallback, useRef } from "react";
import { trpc } from "@/lib/trpc";

type ResourceType = "project" | "diagnostic" | "seo" | "template" | "automation";
type ActionType = "access" | "create" | "edit" | "delete" | "share" | "comment" | "favorite";

interface UseActivityLoggerOptions {
  resourceType: ResourceType;
  resourceId: number;
  debounceMs?: number;
}

export function useActivityLogger(options: UseActivityLoggerOptions) {
  const { resourceType, resourceId, debounceMs = 1000 } = options;
  const lastLoggedRef = useRef<{ action: ActionType; timestamp: number } | null>(null);
  
  const registerMutation = trpc.activity.register.useMutation();

  const logActivity = useCallback(
    async (action: ActionType, metadata?: Record<string, any>) => {
      // Debounce para evitar registros duplicados
      const now = Date.now();
      if (
        lastLoggedRef.current &&
        lastLoggedRef.current.action === action &&
        now - lastLoggedRef.current.timestamp < debounceMs
      ) {
        return;
      }

      lastLoggedRef.current = { action, timestamp: now };

      try {
        await registerMutation.mutateAsync({
          resourceType,
          resourceId,
          action,
          metadata,
        });
      } catch (error) {
        console.error("Error logging activity:", error);
      }
    },
    [resourceType, resourceId, debounceMs, registerMutation]
  );

  const logAccess = useCallback(
    (metadata?: Record<string, any>) => logActivity("access", metadata),
    [logActivity]
  );

  const logCreate = useCallback(
    (metadata?: Record<string, any>) => logActivity("create", metadata),
    [logActivity]
  );

  const logEdit = useCallback(
    (metadata?: Record<string, any>) => logActivity("edit", metadata),
    [logActivity]
  );

  const logDelete = useCallback(
    (metadata?: Record<string, any>) => logActivity("delete", metadata),
    [logActivity]
  );

  const logShare = useCallback(
    (metadata?: Record<string, any>) => logActivity("share", metadata),
    [logActivity]
  );

  const logComment = useCallback(
    (metadata?: Record<string, any>) => logActivity("comment", metadata),
    [logActivity]
  );

  const logFavorite = useCallback(
    (metadata?: Record<string, any>) => logActivity("favorite", metadata),
    [logActivity]
  );

  return {
    logActivity,
    logAccess,
    logCreate,
    logEdit,
    logDelete,
    logShare,
    logComment,
    logFavorite,
    isLogging: registerMutation.isPending,
  };
}

export default useActivityLogger;
