import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Plus, CheckCircle2, XCircle, Globe, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export default function WebIntegrations() {
  const { user, isAuthenticated } = useAuth();
  const [showDialog, setShowDialog] = useState(false);
  const [platform, setPlatform] = useState<"wordpress" | "prestashop" | "custom">("wordpress");
  const [projectId, setProjectId] = useState<number | undefined>();
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  
  // WordPress credentials
  const [wpUsername, setWpUsername] = useState("");
  const [wpPassword, setWpPassword] = useState("");
  
  // PrestaShop credentials
  const [psApiKey, setPsApiKey] = useState("");

  const projectsQuery = trpc.projects.list.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const integrationsQuery = trpc.webIntegrations.list.useQuery(
    { projectId },
    { enabled: isAuthenticated }
  );

  const createMutation = trpc.webIntegrations.create.useMutation({
    onSuccess: () => {
      toast.success("Integración creada exitosamente");
      integrationsQuery.refetch();
      setShowDialog(false);
      resetForm();
    },
    onError: (error) => {
      toast.error(`Error: ${error.message}`);
    },
  });

  const testMutation = trpc.webIntegrations.test.useMutation({
    onSuccess: () => {
      toast.success("Conexión exitosa");
      integrationsQuery.refetch();
    },
    onError: (error) => {
      toast.error(`Error de conexión: ${error.message}`);
    },
  });

  const resetForm = () => {
    setName("");
    setUrl("");
    setWpUsername("");
    setWpPassword("");
    setPsApiKey("");
  };

  const handleCreate = () => {
    if (!name || !url || !projectId) {
      toast.error("Por favor completa todos los campos requeridos");
      return;
    }

    let credentials: any = {};
    
    if (platform === "wordpress") {
      if (!wpUsername || !wpPassword) {
        toast.error("Por favor ingresa las credenciales de WordPress");
        return;
      }
      credentials = {
        url,
        username: wpUsername,
        applicationPassword: wpPassword,
      };
    } else if (platform === "prestashop") {
      if (!psApiKey) {
        toast.error("Por favor ingresa la API Key de PrestaShop");
        return;
      }
      credentials = {
        url,
        apiKey: psApiKey,
      };
    }

    createMutation.mutate({
      projectId,
      platform,
      name,
      url,
      credentials,
    });
  };

  const handleTest = (integrationId: number) => {
    testMutation.mutate({ id: integrationId });
  };

  if (!isAuthenticated) {
    return (
      <div className="container py-8">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              Debes iniciar sesión para acceder a las integraciones web
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Integraciones Web</h1>
          <p className="text-muted-foreground mt-2">
            Conecta con WordPress, PrestaShop y otras plataformas
          </p>
        </div>

        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Nueva Integración
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Nueva Integración Web</DialogTitle>
              <DialogDescription>
                Configura una nueva conexión con una plataforma web
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="project">Proyecto</Label>
                <Select value={projectId?.toString()} onValueChange={(v) => setProjectId(Number(v))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona un proyecto" />
                  </SelectTrigger>
                  <SelectContent>
                    {projectsQuery.data?.map((project) => (
                      <SelectItem key={project.id} value={project.id.toString()}>
                        {project.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="platform">Plataforma</Label>
                <Select value={platform} onValueChange={(v: any) => setPlatform(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="wordpress">WordPress</SelectItem>
                    <SelectItem value="prestashop">PrestaShop</SelectItem>
                    <SelectItem value="custom">Personalizada</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">Nombre</Label>
                <Input
                  id="name"
                  placeholder="Mi sitio WordPress"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="url">URL del sitio</Label>
                <Input
                  id="url"
                  type="url"
                  placeholder="https://misitio.com"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                />
              </div>

              {platform === "wordpress" && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="wp-username">Usuario de WordPress</Label>
                    <Input
                      id="wp-username"
                      placeholder="admin"
                      value={wpUsername}
                      onChange={(e) => setWpUsername(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="wp-password">Application Password</Label>
                    <Input
                      id="wp-password"
                      type="password"
                      placeholder="xxxx xxxx xxxx xxxx xxxx xxxx"
                      value={wpPassword}
                      onChange={(e) => setWpPassword(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Genera un Application Password en WordPress → Usuarios → Perfil
                    </p>
                  </div>
                </>
              )}

              {platform === "prestashop" && (
                <div className="space-y-2">
                  <Label htmlFor="ps-apikey">API Key de PrestaShop</Label>
                  <Input
                    id="ps-apikey"
                    type="password"
                    placeholder="XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"
                    value={psApiKey}
                    onChange={(e) => setPsApiKey(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Genera una API Key en PrestaShop → Parámetros avanzados → Webservice
                  </p>
                </div>
              )}

              <Button onClick={handleCreate} disabled={createMutation.isPending} className="w-full">
                {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Crear Integración
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Lista de integraciones */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {integrationsQuery.isLoading ? (
          <div className="col-span-full flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : integrationsQuery.data && integrationsQuery.data.length > 0 ? (
          integrationsQuery.data.map((integration) => (
            <Card key={integration.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {integration.platform === "wordpress" ? (
                      <Globe className="h-5 w-5 text-blue-500" />
                    ) : integration.platform === "prestashop" ? (
                      <ShoppingCart className="h-5 w-5 text-pink-500" />
                    ) : (
                      <Globe className="h-5 w-5 text-gray-500" />
                    )}
                    <CardTitle className="text-lg">{integration.name}</CardTitle>
                  </div>
                  {integration.status === "active" ? (
                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                  ) : integration.status === "error" ? (
                    <XCircle className="h-5 w-5 text-red-500" />
                  ) : null}
                </div>
                <CardDescription className="capitalize">{integration.platform}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="text-sm text-muted-foreground truncate">
                  {integration.url}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => handleTest(integration.id)}
                  disabled={testMutation.isPending}
                >
                  {testMutation.isPending ? (
                    <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                  ) : null}
                  Probar Conexión
                </Button>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="col-span-full">
            <Card>
              <CardContent className="py-12">
                <p className="text-center text-muted-foreground">
                  No hay integraciones configuradas aún
                </p>
                <p className="text-center text-sm text-muted-foreground mt-2">
                  Haz clic en "Nueva Integración" para comenzar
                </p>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Información de ayuda */}
      <Card>
        <CardHeader>
          <CardTitle>Plataformas Soportadas</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Globe className="h-5 w-5 text-blue-500" />
                <h3 className="font-semibold">WordPress</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                Gestiona posts, páginas, categorías y más a través de la API REST de WordPress.
                Requiere Application Password.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5 text-pink-500" />
                <h3 className="font-semibold">PrestaShop</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                Administra productos, inventario, pedidos y clientes a través del Webservice de PrestaShop.
                Requiere API Key.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
