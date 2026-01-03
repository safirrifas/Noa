import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Code, Loader2, Download, Eye, FileCode } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Generations() {
  const [projectId, setProjectId] = useState<number | null>(null);
  const [generationType, setGenerationType] = useState<string>("python-code");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [typescript, setTypescript] = useState(true);
  const [framework, setFramework] = useState("none");
  const [codeType, setCodeType] = useState("script");
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<any>(null);

  const { data: projects } = trpc.projects.list.useQuery();
  const { data: generations, refetch } = trpc.generations.list.useQuery();
  const generateMutation = trpc.generations.quickGenerate.useMutation();

  const handleGenerate = async () => {
    if (!projectId || !name) {
      toast.error("Completa todos los campos requeridos");
      return;
    }

    setIsGenerating(true);
    setResult(null);

    try {
      const options: Record<string, any> = {};

      if (generationType === "python-code") {
        options.codeType = codeType;
        options.description = description;
      } else if (generationType === "js-code") {
        options.codeType = codeType;
        options.typescript = typescript;
        options.framework = framework;
      } else if (generationType === "rest-api") {
        options.typescript = typescript;
        options.endpoints = [];
      }

      const generation = await generateMutation.mutateAsync({
        projectId,
        type: generationType as any,
        name,
        options,
      });

      setResult(generation);
      toast.success("Código generado exitosamente");
      refetch();

      setName("");
      setDescription("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al generar");
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadCode = () => {
    if (!result || !result.generatedContent) return;

    const blob = new Blob([result.generatedContent], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = result.fileName || "generated-code.txt";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Archivo descargado");
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Generación de Código</h1>
          <p className="text-muted-foreground mt-2">
            Genera código y configuraciones automáticamente con IA
          </p>
        </div>

        <Tabs defaultValue="generate" className="space-y-4">
          <TabsList>
            <TabsTrigger value="generate">Nueva Generación</TabsTrigger>
            <TabsTrigger value="history">Historial</TabsTrigger>
          </TabsList>

          <TabsContent value="generate" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Configurar Generación</CardTitle>
                <CardDescription>
                  Selecciona el tipo de código o configuración a generar
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="project">Proyecto</Label>
                  <Select
                    value={projectId?.toString() || ""}
                    onValueChange={(value) => setProjectId(parseInt(value))}
                  >
                    <SelectTrigger id="project">
                      <SelectValue placeholder="Selecciona un proyecto" />
                    </SelectTrigger>
                    <SelectContent>
                      {projects?.map((project) => (
                        <SelectItem key={project.id} value={project.id.toString()}>
                          {project.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="type">Tipo de Generación</Label>
                  <Select value={generationType} onValueChange={setGenerationType}>
                    <SelectTrigger id="type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="python-code">Código Python</SelectItem>
                      <SelectItem value="js-code">Código JavaScript/TypeScript</SelectItem>
                      <SelectItem value="rest-api">API REST</SelectItem>
                      <SelectItem value="env">Archivo .env</SelectItem>
                      <SelectItem value="react-config">Configuración React</SelectItem>
                      <SelectItem value="vue-config">Configuración Vue</SelectItem>
                      <SelectItem value="server-config">Configuración Servidor</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="name">Nombre *</Label>
                  <Input
                    id="name"
                    placeholder="Ej: UserService, MyComponent, api_handler"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                {generationType === "python-code" && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="codeType">Tipo de Código</Label>
                      <Select value={codeType} onValueChange={setCodeType}>
                        <SelectTrigger id="codeType">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="script">Script</SelectItem>
                          <SelectItem value="class">Clase</SelectItem>
                          <SelectItem value="function">Función</SelectItem>
                          <SelectItem value="api">API Flask</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="description">Descripción</Label>
                      <Textarea
                        id="description"
                        placeholder="Describe qué debe hacer el código..."
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        rows={4}
                      />
                    </div>
                  </>
                )}

                {generationType === "js-code" && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="codeType">Tipo de Código</Label>
                      <Select value={codeType} onValueChange={setCodeType}>
                        <SelectTrigger id="codeType">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="function">Función</SelectItem>
                          <SelectItem value="class">Clase</SelectItem>
                          <SelectItem value="component">Componente</SelectItem>
                          <SelectItem value="hook">Hook</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="typescript"
                        checked={typescript}
                        onCheckedChange={(checked) => setTypescript(checked as boolean)}
                      />
                      <Label htmlFor="typescript" className="cursor-pointer">
                        Usar TypeScript
                      </Label>
                    </div>

                    {codeType === "component" && (
                      <div className="space-y-2">
                        <Label htmlFor="framework">Framework</Label>
                        <Select value={framework} onValueChange={setFramework}>
                          <SelectTrigger id="framework">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Ninguno</SelectItem>
                            <SelectItem value="react">React</SelectItem>
                            <SelectItem value="vue">Vue</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </>
                )}

                {generationType === "rest-api" && (
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="typescript"
                      checked={typescript}
                      onCheckedChange={(checked) => setTypescript(checked as boolean)}
                    />
                    <Label htmlFor="typescript" className="cursor-pointer">
                      Usar TypeScript
                    </Label>
                  </div>
                )}

                <Button
                  onClick={handleGenerate}
                  disabled={isGenerating || !projectId || !name}
                  className="w-full"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Generando...
                    </>
                  ) : (
                    <>
                      <Code className="w-4 h-4 mr-2" />
                      Generar Código
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {result && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Eye className="w-5 h-5" />
                    Código Generado
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label>Archivo: {result.fileName}</Label>
                      <Button variant="outline" size="sm" onClick={downloadCode}>
                        <Download className="w-4 h-4 mr-2" />
                        Descargar
                      </Button>
                    </div>
                  </div>

                  {result.generatedContent && (
                    <div className="space-y-2">
                      <Textarea
                        value={result.generatedContent}
                        readOnly
                        rows={20}
                        className="font-mono text-sm"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          navigator.clipboard.writeText(result.generatedContent);
                          toast.success("Copiado al portapapeles");
                        }}
                      >
                        <FileCode className="w-4 h-4 mr-2" />
                        Copiar
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            {generations && generations.length > 0 ? (
              <div className="grid gap-4">
                {generations.map((generation) => (
                  <Card key={generation.id}>
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-lg">
                            {generation.prompt.split(":")[1] || generation.prompt}
                          </CardTitle>
                          <CardDescription>
                            Tipo: {generation.generationType} • Lenguaje: {generation.language || "N/A"} • {new Date(generation.createdAt).toLocaleString()}
                          </CardDescription>
                        </div>
                        <span className={`px-2 py-1 rounded text-xs ${
                          generation.status === "completed" ? "bg-green-100 text-green-800" :
                          generation.status === "failed" ? "bg-red-100 text-red-800" :
                          "bg-yellow-100 text-yellow-800"
                        }`}>
                          {generation.status}
                        </span>
                      </div>
                    </CardHeader>
                    {generation.generatedContent && (
                      <CardContent>
                        <Textarea
                          value={generation.generatedContent.substring(0, 300) + "..."}
                          readOnly
                          rows={5}
                          className="font-mono text-sm"
                        />
                      </CardContent>
                    )}
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                  No hay generaciones todavía
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
