/**
 * Helper para sincronización offline usando Background Sync API
 */

export interface OfflineAction {
  url: string;
  method?: string;
  headers?: Record<string, string>;
  body?: string;
}

/**
 * Encola una acción para sincronizar cuando haya conexión
 */
export async function queueOfflineAction(action: OfflineAction): Promise<void> {
  if (!('serviceWorker' in navigator)) {
    throw new Error('Service Worker not supported');
  }

  const registration = await navigator.serviceWorker.ready;
  
  if (!registration.active) {
    throw new Error('Service Worker not active');
  }

  // Enviar acción al Service Worker
  registration.active.postMessage({
    type: 'QUEUE_OFFLINE_ACTION',
    action
  });

  console.log('[OfflineSync] Action queued:', action.url);
}

/**
 * Hook para detectar estado online/offline
 */
export function useOnlineStatus() {
  const [isOnline, setIsOnline] = React.useState(navigator.onLine);

  React.useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

/**
 * Wrapper para fetch que automáticamente encola requests offline
 */
export async function fetchWithOfflineSupport(
  url: string,
  options?: RequestInit
): Promise<Response> {
  try {
    const response = await fetch(url, options);
    return response;
  } catch (error) {
    // Si falla por falta de conexión, encolar para sync
    if (!navigator.onLine) {
      await queueOfflineAction({
        url,
        method: options?.method || 'GET',
        headers: options?.headers as Record<string, string>,
        body: options?.body as string
      });
      
      throw new Error('Request queued for offline sync');
    }
    
    throw error;
  }
}

// Importar React para el hook
import * as React from 'react';
