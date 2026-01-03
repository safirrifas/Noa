import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Share2, Eye, Edit, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Shared() {
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState<"received" | "shared">("received");

  const { data: receivedShares = [], isLoading: loadingReceived, refetch: refetchReceived } = trpc.shares.list.useQuery(
    { asOwner: false },
    { enabled: isAuthenticated }
  );

  const { data: sharedByMe = [], isLoading: loadingShared, refetch: refetchShared } = trpc.shares.list.useQuery(
    { asOwner: true },
    { enabled: isAuthenticated }
  );

  const deleteMutation = trpc.shares.delete.useMutation({
    onSuccess: () => {
      refetchReceived();
      refetchShared();
      toast.success("Compartido eliminado");
    },
  });

  if (!isAuthenticated) {
    return (
      <div className="container py-8">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              Debes iniciar sesión para ver recursos compartidos
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const getResourceTypeName = (type: string) => {
    const names: Record<string, string> = {
      project: "Proyecto",
      diagnostic: "Diagnóstico",
      seo: "Análisis SEO",
      template: "Plantilla",
    };
    return names[type] || type;
  };

  const getResourceTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      project: "bg-blue-500",
      diagnostic: "bg-green-500",
      seo: "bg-purple-500",
      template: "bg-orange-500",
    };
    return colors[type] || "bg-gray-500";
  };

  const isLoading = loadingReceived || loadingShared;

  return (
    <div className="container py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Share2 className="h-8 w-8" />
          Recursos Compartidos
        </h1>
        <p className="text-muted-foreground mt-2">
          Gestiona recursos compartidos contigo y los que has compartido
        </p>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="text-xs">Compartidos Conmigo</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{receivedShares.length}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="text-xs">Compartidos por Mí</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{sharedByMe.length}</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="received">Compartidos Conmigo</TabsTrigger>
          <TabsTrigger value="shared">Compartidos por Mí</TabsTrigger>
        </TabsList>

        <TabsContent value="received" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Recursos Compartidos Conmigo</CardTitle>
              <CardDescription>
                {receivedShares.length} recurso{receivedShares.length !== 1 ? "s" : ""}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : receivedShares.length > 0 ? (
                <div className="space-y-4">
                  {receivedShares.map((share) => (
                    <Card key={share.id}>
                      <CardHeader>
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3 flex-1">
                            <div className={`h-10 w-10 rounded-lg ${getResourceTypeColor(share.resourceType)} flex items-center justify-center text-white`}>
                              <Share2 className="h-5 w-5" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <h3 className="font-semibold">
                                  {getResourceTypeName(share.resourceType)} #{share.resourceId}
                                </h3>
                                <Badge variant={share.permission === "edit" ? "default" : "secondary"}>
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
                              <p className="text-sm text-muted-foreground">
                                Compartido por Usuario #{share.ownerId}
                              </p>
                              <p className="text-xs text-muted-foreground mt-1">
                                {formatDistanceToNow(new Date(share.createdAt), {
                                  addSuffix: true,
                                  locale: es,
                                })}
                              </p>
                            </div>
                          </div>
                        </div>
                      </CardHeader>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Share2 className="h-16 w-16 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground mb-2">No hay recursos compartidos contigo</p>
                  <p className="text-sm text-muted-foreground">
                    Cuando alguien comparta un recurso contigo, aparecerá aquí
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="shared" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Recursos que He Compartido</CardTitle>
              <CardDescription>
                {sharedByMe.length} recurso{sharedByMe.length !== 1 ? "s" : ""}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : sharedByMe.length > 0 ? (
                <div className="space-y-4">
                  {sharedByMe.map((share) => (
                    <Card key={share.id}>
                      <CardHeader>
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3 flex-1">
                            <div className={`h-10 w-10 rounded-lg ${getResourceTypeColor(share.resourceType)} flex items-center justify-center text-white`}>
                              <Share2 className="h-5 w-5" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <h3 className="font-semibold">
                                  {getResourceTypeName(share.resourceType)} #{share.resourceId}
                                </h3>
                                <Badge variant={share.permission === "edit" ? "default" : "secondary"}>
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
                              <p className="text-sm text-muted-foreground">
                                Compartido con Usuario #{share.sharedWithId}
                              </p>
                              <p className="text-xs text-muted-foreground mt-1">
                                {formatDistanceToNow(new Date(share.createdAt), {
                                  addSuffix: true,
                                  locale: es,
                                })}
                              </p>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => deleteMutation.mutate({ id: share.id })}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardHeader>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Share2 className="h-16 w-16 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground mb-2">No has compartido recursos aún</p>
                  <p className="text-sm text-muted-foreground">
                    Comparte proyectos, diagnósticos o análisis con otros usuarios
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
