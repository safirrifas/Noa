import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Download, FileJson, FileArchive, Loader2, Eye, Package } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";

export default function Export() {
  const [projectId, setProjectId] = useState<number | null>(null);
  const [format, setFormat] = useState<"json" | "zip">("json");
  const [isExporting, setIsExporting] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const { data: projects } = trpc.projects.list.useQuery();
  const exportMutation = (trpc.projects as any).export.useMutation();

  const handlePreview = async () => {
    if (!projectId) {
      toast.error("Selecciona un proyecto");
      return;
    }

    setIsExporting(true);
    setPreview(null);

    try {
      const result = await exportMutation.mutateAsync({
        id: projectId,
        format: "json", // Siempre JSON para preview
      });

      // Decodificar base64 y parsear JSON
      const jsonString = atob(result.data);
      const jsonData = JSON.parse(jsonString);
      const prettyJson = JSON.stringify(jsonData, null, 2);
      
      setPreview(prettyJson);
      setShowPreview(true);
      toast.success("Preview generado");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al generar preview");
    } finally {
      setIsExporting(false);
    }
  };

  const handleExport = async () => {
    if (!projectId) {
      toast.error("Selecciona un proyecto");
      return;
    }

    setIsExporting(true);

    try {
      const result = await exportMutation.mutateAsync({
        id: projectId,
        format,
      });

      // Decodificar base64
      const binaryString = atob(result.data);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      // Crear blob y descargar
      const blob = new Blob([bytes], { type: result.mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = result.fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success(`Proyecto exportado como ${format.toUpperCase()}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al exportar");
    } finally {
      setIsExporting(false);
    }
  };

  const selectedProject = projects?.find(p => p.id === projectId);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Exportar Proyectos</h1>
          <p className="text-muted-foreground mt-2">
            Descarga tus proyectos con todo su contenido en formato JSON o ZIP
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="w-5 h-5" />
                Configurar Exportación
              </CardTitle>
              <CardDescription>
                Selecciona el proyecto y formato de exportación
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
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

              {selectedProject && (
                <Card className="bg-muted/50">
                  <CardContent className="pt-4 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Tipo:</span>
                      <span className="font-medium">{selectedProject.type}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Estado:</span>
                      <span className={`font-medium ${
                        selectedProject.status === "active" ? "text-green-600" : ""
                      }`}>
                        {selectedProject.status}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Creado:</span>
                      <span className="font-medium">
                        {new Date(selectedProject.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              )}

              <div className="space-y-3">
                <Label>Formato de Exportación</Label>
                <RadioGroup value={format} onValueChange={(value) => setFormat(value as "json" | "zip")}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="json" id="json" />
                    <Label htmlFor="json" className="cursor-pointer flex items-center gap-2">
                      <FileJson className="w-4 h-4" />
                      <div>
                        <div className="font-medium">JSON</div>
                        <div className="text-xs text-muted-foreground">
                          Archivo JSON con toda la información estructurada
                        </div>
                      </div>
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="zip" id="zip" />
                    <Label htmlFor="zip" className="cursor-pointer flex items-center gap-2">
                      <FileArchive className="w-4 h-4" />
                      <div>
                        <div className="font-medium">ZIP</div>
                        <div className="text-xs text-muted-foreground">
                          Archivo comprimido con archivos organizados y README
                        </div>
                      </div>
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-2">
                <Button
                  onClick={handlePreview}
                  disabled={isExporting || !projectId}
                  variant="outline"
                  className="w-full"
                >
                  {isExporting && !showPreview ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Generando preview...
                    </>
                  ) : (
                    <>
                      <Eye className="w-4 h-4 mr-2" />
                      Ver Preview
                    </>
                  )}
                </Button>

                <Button
                  onClick={handleExport}
                  disabled={isExporting || !projectId}
                  className="w-full"
                >
                  {isExporting && showPreview ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Exportando...
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4 mr-2" />
                      Exportar Proyecto
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Preview del Contenido</CardTitle>
              <CardDescription>
                Vista previa de lo que se exportará
              </CardDescription>
            </CardHeader>
            <CardContent>
              {showPreview && preview ? (
                <div className="space-y-2">
                  <Textarea
                    value={preview}
                    readOnly
                    rows={20}
                    className="font-mono text-xs"
                  />
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        navigator.clipboard.writeText(preview);
                        toast.success("Copiado al portapapeles");
                      }}
                    >
                      Copiar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowPreview(false)}
                    >
                      Cerrar
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
                  <Eye className="w-12 h-12 mb-4 opacity-50" />
                  <p>Selecciona un proyecto y haz clic en "Ver Preview"</p>
                  <p className="text-sm mt-2">para visualizar el contenido antes de exportar</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>¿Qué se incluye en la exportación?</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <h4 className="font-medium mb-2">Formato JSON</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Información del proyecto</li>
                  <li>• Todas las extracciones realizadas</li>
                  <li>• Todas las generaciones de código</li>
                  <li>• Historial de versiones</li>
                  <li>• Metadatos y timestamps</li>
                </ul>
              </div>
              <div>
                <h4 className="font-medium mb-2">Formato ZIP</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Todo lo del formato JSON</li>
                  <li>• Archivos organizados en carpetas</li>
                  <li>• README.md con información del proyecto</li>
                  <li>• Metadatos separados por archivo</li>
                  <li>• Estructura lista para usar</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
