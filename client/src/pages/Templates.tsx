import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Plus, Eye, Copy, Trash2, Star } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Templates() {
  const { user, isAuthenticated } = useAuth();
  const [showDialog, setShowDialog] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const utils = trpc.useUtils();
  
  const { data: favorites = [] } = trpc.favorites.list.useQuery(
    { itemType: "template" },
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
  
  const isFavorite = (templateId: number) => {
    return favorites.some(f => f.itemId === templateId);
  };
  
  const toggleFavorite = (templateId: number) => {
    if (isFavorite(templateId)) {
      removeFavoriteMutation.mutate({ itemType: "template", itemId: templateId });
    } else {
      addFavoriteMutation.mutate({ itemType: "template", itemId: templateId });
    }
  };

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<"code" | "config" | "document" | "api">("code");
  const [language, setLanguage] = useState("");
  const [content, setContent] = useState("");
  const [variables, setVariables] = useState<Record<string, string>>({});
  const [newVarName, setNewVarName] = useState("");
  const [newVarValue, setNewVarValue] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState<any>(null);
  const [previewData, setPreviewData] = useState<Record<string, string>>({});

  const projectsQuery = trpc.projects.list.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const templatesQuery = trpc.customTemplates.list.useQuery(
    { includePublic: false },
    { enabled: isAuthenticated }
  );

  const publicTemplatesQuery = trpc.customTemplates.list.useQuery(
    { includePublic: true },
    { enabled: isAuthenticated }
  );

  const createMutation = trpc.customTemplates.create.useMutation({
    onSuccess: () => {
      toast.success("Plantilla creada exitosamente");
      templatesQuery.refetch();
      setShowDialog(false);
      resetForm();
    },
    onError: (error) => {
      toast.error(`Error: ${error.message}`);
    },
  });

  const renderMutation = trpc.customTemplates.render.useMutation({
    onSuccess: (data) => {
      setSelectedTemplate({ ...selectedTemplate, renderedContent: data.rendered });
      setShowPreview(true);
    },
    onError: (error) => {
      toast.error(`Error: ${error.message}`);
    },
  });



  const resetForm = () => {
    setName("");
    setDescription("");
    setContent("");
    setLanguage("");
    setVariables({});
    setNewVarName("");
    setNewVarValue("");
  };

  const addVariable = () => {
    if (!newVarName) {
      toast.error("Ingresa un nombre para la variable");
      return;
    }
    setVariables({ ...variables, [newVarName]: newVarValue });
    setNewVarName("");
    setNewVarValue("");
  };

  const removeVariable = (key: string) => {
    const newVars = { ...variables };
    delete newVars[key];
    setVariables(newVars);
  };

  const handleCreate = () => {
    if (!name || !content) {
      toast.error("Por favor completa nombre y contenido");
      return;
    }

    createMutation.mutate({

      name,
      description,
      category,
      language,
      template: content,
      variables: Object.entries(variables).map(([name, defaultValue]) => ({
        name,
        type: 'string',
        default: defaultValue,
        required: false,
      })),
      isPublic: false,
    });
  };

  const handleRender = (template: any) => {
    setSelectedTemplate(template);
    setPreviewData(template.variables || {});
    setShowPreview(true);
  };

  const handlePreviewRender = () => {
    if (!selectedTemplate) return;
    renderMutation.mutate({
      id: selectedTemplate.id,
      variables: previewData,
    });
  };

  const handleCopy = (template: any) => {
    navigator.clipboard.writeText(template.template);
    toast.success("Contenido copiado al portapapeles");
  };

  if (!isAuthenticated) {
    return (
      <div className="container py-8">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              Debes iniciar sesión para acceder a las plantillas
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
          <h1 className="text-3xl font-bold">Plantillas Personalizables</h1>
          <p className="text-muted-foreground mt-2">
            Crea y gestiona plantillas reutilizables con variables dinámicas
          </p>
        </div>

        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Nueva Plantilla
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Nueva Plantilla</DialogTitle>
              <DialogDescription>
                Crea una plantilla reutilizable con variables dinámicas
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">


                <div className="space-y-2">
                  <Label htmlFor="category">Categoría</Label>
                  <Select value={category} onValueChange={(v: any) => setCategory(v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="code">Código</SelectItem>
                      <SelectItem value="config">Configuración</SelectItem>
                      <SelectItem value="document">Documento</SelectItem>
                      <SelectItem value="api">API</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">Nombre</Label>
                <Input
                  id="name"
                  placeholder="Plantilla de API REST"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Descripción</Label>
                <Input
                  id="description"
                  placeholder="Plantilla para crear endpoints REST"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="language">Lenguaje (opcional)</Label>
                <Input
                  id="language"
                  placeholder="typescript, python, etc."
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="content">Contenido de la Plantilla</Label>
                <Textarea
                  id="content"
                  placeholder="Usa {{variable}} para variables dinámicas&#10;Ejemplo: function {{functionName}}() { ... }"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={12}
                  className="font-mono text-sm"
                />
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Variables Dinámicas</CardTitle>
                  <CardDescription>Define valores por defecto para las variables</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      placeholder="Nombre (sin {{}})"
                      value={newVarName}
                      onChange={(e) => setNewVarName(e.target.value)}
                    />
                    <div className="flex gap-2">
                      <Input
                        placeholder="Valor por defecto"
                        value={newVarValue}
                        onChange={(e) => setNewVarValue(e.target.value)}
                      />
                      <Button onClick={addVariable} size="sm">
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {Object.keys(variables).length > 0 && (
                    <div className="space-y-2">
                      {Object.entries(variables).map(([key, value]) => (
                        <div key={key} className="flex items-center justify-between p-2 border rounded">
                          <div className="flex items-center gap-2">
                            <code className="text-sm font-mono">{'{{' + key + '}}'}</code>
                            <span className="text-sm text-muted-foreground">=</span>
                            <span className="text-sm">{value || "(vacío)"}</span>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeVariable(key)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Button onClick={handleCreate} disabled={createMutation.isPending} className="w-full">
                {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Crear Plantilla
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="mine">
        <TabsList>
          <TabsTrigger value="mine">Mis Plantillas</TabsTrigger>
          <TabsTrigger value="public">Galería Pública</TabsTrigger>
        </TabsList>

        <TabsContent value="mine" className="space-y-4">
          {templatesQuery.isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : templatesQuery.data && templatesQuery.data.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {templatesQuery.data.map((template) => (
                <Card key={template.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <CardTitle className="text-lg">{template.name}</CardTitle>
                        <CardDescription className="capitalize">{template.category}</CardDescription>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => toggleFavorite(template.id)}
                      >
                        <Star
                          className={`h-4 w-4 ${
                            isFavorite(template.id)
                              ? "fill-yellow-400 text-yellow-400"
                              : "text-muted-foreground"
                          }`}
                        />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {template.description && (
                      <p className="text-sm text-muted-foreground">{template.description}</p>
                    )}
                    {template.language && (
                      <span className="inline-block px-2 py-1 bg-primary/10 text-primary rounded text-xs font-mono">
                        {template.language}
                      </span>
                    )}
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => handleRender(template)}
                      >
                        <Eye className="mr-2 h-3 w-3" />
                        Preview
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCopy(template)}
                      >
                        <Copy className="h-3 w-3" />
                      </Button>

                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="py-12">
                <p className="text-center text-muted-foreground">
                  No tienes plantillas aún
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="public" className="space-y-4">
          {publicTemplatesQuery.isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : publicTemplatesQuery.data && publicTemplatesQuery.data.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {publicTemplatesQuery.data.map((template) => (
                <Card key={template.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <CardTitle className="text-lg">{template.name}</CardTitle>
                        <CardDescription className="capitalize">{template.category}</CardDescription>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => toggleFavorite(template.id)}
                      >
                        <Star
                          className={`h-4 w-4 ${
                            isFavorite(template.id)
                              ? "fill-yellow-400 text-yellow-400"
                              : "text-muted-foreground"
                          }`}
                        />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {template.description && (
                      <p className="text-sm text-muted-foreground">{template.description}</p>
                    )}
                    {template.language && (
                      <span className="inline-block px-2 py-1 bg-primary/10 text-primary rounded text-xs font-mono">
                        {template.language}
                      </span>
                    )}
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => handleRender(template)}
                      >
                        <Eye className="mr-2 h-3 w-3" />
                        Preview
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCopy(template)}
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="py-12">
                <p className="text-center text-muted-foreground">
                  No hay plantillas públicas disponibles
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Preview: {selectedTemplate?.name}</DialogTitle>
            <DialogDescription>
              Configura las variables y visualiza el resultado
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {selectedTemplate?.variables && Object.keys(selectedTemplate.variables).length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Variables</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {Object.entries(selectedTemplate.variables).map(([key, defaultValue]: [string, any]) => (
                    <div key={key} className="space-y-2">
                      <Label htmlFor={`var-${key}`}>
                        <code className="font-mono">{'{{' + key + '}}'}</code>
                      </Label>
                      <Input
                        id={`var-${key}`}
                        placeholder={defaultValue || "Ingresa un valor"}
                        value={previewData[key] || ""}
                        onChange={(e) => setPreviewData({ ...previewData, [key]: e.target.value })}
                      />
                    </div>
                  ))}
                  <Button onClick={handlePreviewRender} className="w-full">
                    Renderizar
                  </Button>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Resultado</CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="bg-muted p-4 rounded-lg text-sm overflow-x-auto font-mono">
                  {selectedTemplate?.renderedContent || selectedTemplate?.content}
                </pre>
              </CardContent>
            </Card>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
