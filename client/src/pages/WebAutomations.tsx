import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Plus, Play, Trash2, Image as ImageIcon, Star } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

type WebAction = {
  type: "navigate" | "click" | "type" | "select" | "wait" | "screenshot" | "extract";
  selector?: string;
  value?: string;
  timeout?: number;
};

export default function WebAutomations() {
  const { user, isAuthenticated } = useAuth();
  const [showDialog, setShowDialog] = useState(false);
  const [projectId, setProjectId] = useState<number | undefined>();
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [actions, setActions] = useState<WebAction[]>([]);
  const [selectedAutomation, setSelectedAutomation] = useState<any>(null);
  const utils = trpc.useUtils();
  
  const { data: favorites = [] } = trpc.favorites.list.useQuery(
    { itemType: "automation" },
    { enabled: isAuthenticated }
  );
  
  const addFavoriteMutation = trpc.favorites.add.useMutation({
    onSuccess: () => {
      utils.favorites.list.invalidate();
      toast.success("Agregado a favoritos");
    },
  });
  
  const removeFavoriteMutation = trpc.favorites.remove.useMutation({
    onSuccess: () => {
      utils.favorites.list.invalidate();
      toast.success("Eliminado de favoritos");
    },
  });
  
  const isFavorite = (automationId: number) => {
    return favorites.some(f => f.itemId === automationId);
  };
  
  const toggleFavorite = (e: React.MouseEvent, automationId: number) => {
    e.stopPropagation();
    if (isFavorite(automationId)) {
      removeFavoriteMutation.mutate({ itemType: "automation", itemId: automationId });
    } else {
      addFavoriteMutation.mutate({ itemType: "automation", itemId: automationId });
    }
  };

  // Current action being added
  const [actionType, setActionType] = useState<WebAction["type"]>("navigate");
  const [actionSelector, setActionSelector] = useState("");
  const [actionValue, setActionValue] = useState("");

  const projectsQuery = trpc.projects.list.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const automationsQuery = trpc.webAutomation.list.useQuery(
    { projectId },
    { enabled: isAuthenticated }
  );

  const executeMutation = trpc.webAutomation.execute.useMutation({
    onSuccess: (data) => {
      toast.success("Automatización ejecutada exitosamente");
      setSelectedAutomation(data);
      automationsQuery.refetch();
      setShowDialog(false);
      resetForm();
    },
    onError: (error) => {
      toast.error(`Error: ${error.message}`);
    },
  });

  const resetForm = () => {
    setName("");
    setUrl("");
    setActions([]);
    setActionSelector("");
    setActionValue("");
  };

  const addAction = () => {
    const newAction: WebAction = {
      type: actionType,
    };

    if (actionSelector) newAction.selector = actionSelector;
    if (actionValue) newAction.value = actionValue;

    setActions([...actions, newAction]);
    setActionSelector("");
    setActionValue("");
  };

  const removeAction = (index: number) => {
    setActions(actions.filter((_, i) => i !== index));
  };

  const handleExecute = () => {
    if (!name || !url || !projectId) {
      toast.error("Por favor completa el nombre, URL y proyecto");
      return;
    }

    if (actions.length === 0) {
      toast.error("Agrega al menos una acción");
      return;
    }

    executeMutation.mutate({
      projectId,
      name,
      url,
      actions,
    });
  };

  const getActionLabel = (action: WebAction) => {
    const parts = [action.type.toUpperCase()];
    if (action.selector) parts.push(`selector: ${action.selector}`);
    if (action.value) parts.push(`value: ${action.value}`);
    return parts.join(" | ");
  };

  if (!isAuthenticated) {
    return (
      <div className="container py-8">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              Debes iniciar sesión para acceder a las automatizaciones web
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
          <h1 className="text-3xl font-bold">Automatizaciones Web</h1>
          <p className="text-muted-foreground mt-2">
            Automatiza acciones en sitios web con Puppeteer
          </p>
        </div>

        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Nueva Automatización
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Nueva Automatización Web</DialogTitle>
              <DialogDescription>
                Crea una secuencia de acciones automatizadas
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
                <Label htmlFor="name">Nombre</Label>
                <Input
                  id="name"
                  placeholder="Login a panel de administración"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="url">URL inicial</Label>
                <Input
                  id="url"
                  type="url"
                  placeholder="https://ejemplo.com/admin"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                />
              </div>

              {/* Agregar acciones */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Agregar Acción</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-2">
                      <Label>Tipo</Label>
                      <Select value={actionType} onValueChange={(v: any) => setActionType(v)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="navigate">Navigate</SelectItem>
                          <SelectItem value="click">Click</SelectItem>
                          <SelectItem value="type">Type</SelectItem>
                          <SelectItem value="select">Select</SelectItem>
                          <SelectItem value="wait">Wait</SelectItem>
                          <SelectItem value="screenshot">Screenshot</SelectItem>
                          <SelectItem value="extract">Extract</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Selector CSS</Label>
                      <Input
                        placeholder="#username"
                        value={actionSelector}
                        onChange={(e) => setActionSelector(e.target.value)}
                        disabled={actionType === "navigate" || actionType === "screenshot"}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Valor</Label>
                      <Input
                        placeholder="texto o URL"
                        value={actionValue}
                        onChange={(e) => setActionValue(e.target.value)}
                        disabled={actionType === "click" || actionType === "screenshot" || actionType === "extract"}
                      />
                    </div>
                  </div>

                  <Button onClick={addAction} variant="outline" size="sm" className="w-full">
                    <Plus className="mr-2 h-3 w-3" />
                    Agregar Acción
                  </Button>
                </CardContent>
              </Card>

              {/* Lista de acciones */}
              {actions.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Secuencia de Acciones ({actions.length})</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {actions.map((action, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-3 border rounded-lg"
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-sm font-medium text-muted-foreground">
                              {index + 1}
                            </span>
                            <span className="text-sm font-mono">{getActionLabel(action)}</span>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeAction(index)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              <Button
                onClick={handleExecute}
                disabled={executeMutation.isPending}
                className="w-full"
              >
                {executeMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                <Play className="mr-2 h-4 w-4" />
                Ejecutar Automatización
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Resultado de la última automatización */}
      {selectedAutomation && (
        <Card>
          <CardHeader>
            <CardTitle>Resultado de la Automatización</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {selectedAutomation.success ? (
              <>
                <div className="text-green-600 font-medium">✓ Ejecutada exitosamente</div>
                
                {selectedAutomation.data && Object.keys(selectedAutomation.data).length > 0 && (
                  <div>
                    <h4 className="font-medium mb-2">Datos Extraídos:</h4>
                    <pre className="bg-muted p-4 rounded-lg text-sm overflow-x-auto">
                      {JSON.stringify(selectedAutomation.data, null, 2)}
                    </pre>
                  </div>
                )}

                {selectedAutomation.screenshots && selectedAutomation.screenshots.length > 0 && (
                  <div>
                    <h4 className="font-medium mb-2">Screenshots Capturadas:</h4>
                    <div className="grid grid-cols-2 gap-4">
                      {selectedAutomation.screenshots.map((screenshot: string, i: number) => (
                        <img
                          key={i}
                          src={`data:image/png;base64,${screenshot}`}
                          alt={`Screenshot ${i + 1}`}
                          className="border rounded-lg"
                        />
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-red-600 font-medium">
                ✗ Error: {selectedAutomation.error}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Historial de automatizaciones */}
      <Card>
        <CardHeader>
          <CardTitle>Historial de Automatizaciones</CardTitle>
          <CardDescription>
            {automationsQuery.data?.length || 0} automatizaciones ejecutadas
          </CardDescription>
        </CardHeader>
        <CardContent>
          {automationsQuery.isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : automationsQuery.data && automationsQuery.data.length > 0 ? (
            <div className="space-y-3">
              {automationsQuery.data.map((automation) => (
                <div
                  key={automation.id}
                  className="p-4 border rounded-lg hover:bg-accent cursor-pointer transition-colors"
                  onClick={() => setSelectedAutomation(automation)}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium">{automation.name}</h4>
                      <p className="text-sm text-muted-foreground">{automation.url}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={(e) => toggleFavorite(e, automation.id)}
                      >
                        <Star
                          className={`h-4 w-4 ${
                            isFavorite(automation.id)
                              ? "fill-yellow-400 text-yellow-400"
                              : "text-muted-foreground"
                          }`}
                        />
                      </Button>
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium ${
                          automation.status === "completed"
                            ? "bg-green-100 text-green-700"
                            : automation.status === "failed"
                            ? "bg-red-100 text-red-700"
                            : automation.status === "running"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {automation.status}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-8">
              No hay automatizaciones ejecutadas aún
            </p>
          )}
        </CardContent>
      </Card>

      {/* Guía de acciones */}
      <Card>
        <CardHeader>
          <CardTitle>Tipos de Acciones</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <strong>navigate:</strong> Navega a una URL (valor: URL)
            </div>
            <div>
              <strong>click:</strong> Hace clic en un elemento (selector requerido)
            </div>
            <div>
              <strong>type:</strong> Escribe texto en un campo (selector y valor requeridos)
            </div>
            <div>
              <strong>select:</strong> Selecciona una opción (selector y valor requeridos)
            </div>
            <div>
              <strong>wait:</strong> Espera un elemento o tiempo (selector o valor en ms)
            </div>
            <div>
              <strong>screenshot:</strong> Captura una imagen de la página
            </div>
            <div>
              <strong>extract:</strong> Extrae texto de elementos (selector requerido)
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
