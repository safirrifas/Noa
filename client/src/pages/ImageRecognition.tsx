import { useState, useRef } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { trpc } from "@/lib/trpc";
import { Upload, Loader2, Image as ImageIcon, FileImage } from "lucide-react";
import { toast } from "sonner";
import { Streamdown } from "streamdown";

export default function ImageRecognition() {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<number | undefined>();
  const [extractText, setExtractText] = useState(true);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: projects } = trpc.projects.list.useQuery();
  const { data: recognitions, refetch: refetchRecognitions } = trpc.image.list.useQuery();

  const analyzeMutation = trpc.image.analyze.useMutation({
    onSuccess: (data) => {
      toast.success("Análisis completado");
      refetchRecognitions();
      setImageFile(null);
      setImagePreview(null);
    },
    onError: (error) => {
      toast.error(error.message || "Error al analizar imagen");
    },
  });

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Check if it's an image
      if (!file.type.startsWith("image/")) {
        toast.error("Por favor selecciona un archivo de imagen");
        return;
      }

      // Check file size (10MB limit for images)
      const sizeMB = file.size / (1024 * 1024);
      if (sizeMB > 10) {
        toast.error(`La imagen es demasiado grande (${sizeMB.toFixed(2)}MB). Máximo: 10MB`);
        return;
      }

      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
      toast.success("Imagen cargada");
    }
  };

  const handleAnalyze = async () => {
    if (!imageFile) {
      toast.error("No hay imagen para analizar");
      return;
    }

    try {
      // Upload to S3 first
      const formData = new FormData();
      formData.append("file", imageFile);

      const uploadResponse = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!uploadResponse.ok) {
        throw new Error("Error al subir la imagen");
      }

      const { url } = await uploadResponse.json();

      // Analyze
      analyzeMutation.mutate({
        imageUrl: url,
        fileName: imageFile.name,
        projectId: selectedProjectId,
        extractText,
      });
    } catch (error) {
      toast.error("Error al procesar la imagen");
      console.error(error);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Reconocimiento de Imagen</h1>
          <p className="text-muted-foreground mt-1">
            Analiza imágenes con IA y extrae texto (OCR)
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Upload Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">Subir Imagen</CardTitle>
              <CardDescription>
                Selecciona una imagen para analizar
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Image Preview */}
              {imagePreview ? (
                <div className="relative aspect-video bg-muted rounded-lg overflow-hidden">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-full h-full object-contain"
                  />
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="aspect-video bg-muted rounded-lg flex flex-col items-center justify-center cursor-pointer hover:bg-muted/80 transition-colors border-2 border-dashed border-border"
                >
                  <ImageIcon className="h-12 w-12 text-muted-foreground mb-3" />
                  <p className="text-sm text-muted-foreground">
                    Haz clic para seleccionar una imagen
                  </p>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />

              {/* Upload Button */}
              {!imagePreview && (
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  variant="outline"
                  className="w-full"
                >
                  <Upload className="mr-2 h-4 w-4" />
                  Seleccionar Imagen
                </Button>
              )}

              {imagePreview && (
                <Button
                  onClick={() => {
                    setImageFile(null);
                    setImagePreview(null);
                  }}
                  variant="outline"
                  className="w-full"
                >
                  Cambiar Imagen
                </Button>
              )}

              {/* Configuration */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label htmlFor="extract-text">Extraer texto (OCR)</Label>
                  <Switch
                    id="extract-text"
                    checked={extractText}
                    onCheckedChange={setExtractText}
                  />
                </div>

                {projects && projects.length > 0 && (
                  <div className="space-y-2">
                    <Label>Proyecto (opcional)</Label>
                    <Select
                      value={selectedProjectId?.toString() || "none"}
                      onValueChange={(v) => setSelectedProjectId(v === "none" ? undefined : parseInt(v))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Sin proyecto" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Sin proyecto</SelectItem>
                        {projects.map((project) => (
                          <SelectItem key={project.id} value={project.id.toString()}>
                            {project.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              {/* Analyze Button */}
              <Button
                onClick={handleAnalyze}
                disabled={!imageFile || analyzeMutation.isPending}
                className="w-full"
              >
                {analyzeMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Analizar Imagen
              </Button>
            </CardContent>
          </Card>

          {/* Analysis History */}
          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">Análisis Recientes</CardTitle>
              <CardDescription>
                Historial de tus análisis de imágenes
              </CardDescription>
            </CardHeader>
            <CardContent>
              {recognitions && recognitions.length > 0 ? (
                <div className="space-y-3 max-h-[500px] overflow-y-auto">
                  {recognitions.map((recognition) => (
                    <Card key={recognition.id} className="border-border">
                      <CardContent className="pt-4">
                        <div className="space-y-3">
                          {/* Image Thumbnail */}
                          <div className="relative aspect-video bg-muted rounded-lg overflow-hidden">
                            <img
                              src={recognition.imageUrl}
                              alt={recognition.fileName || "Imagen"}
                              className="w-full h-full object-cover"
                            />
                          </div>

                          {/* Description */}
                          {recognition.description && (
                            <div>
                              <p className="text-xs font-semibold text-muted-foreground mb-1">
                                Descripción:
                              </p>
                              <div className="prose prose-sm dark:prose-invert max-w-none">
                                <Streamdown>{recognition.description}</Streamdown>
                              </div>
                            </div>
                          )}

                          {/* Extracted Text */}
                          {recognition.extractedText && (
                            <div>
                              <p className="text-xs font-semibold text-muted-foreground mb-1">
                                Texto extraído:
                              </p>
                              <p className="text-sm text-foreground bg-muted p-2 rounded">
                                {recognition.extractedText}
                              </p>
                            </div>
                          )}

                          {/* Status */}
                          {recognition.status === "processing" && (
                            <p className="text-sm text-muted-foreground">
                              Procesando...
                            </p>
                          )}
                          {recognition.status === "failed" && (
                            <p className="text-sm text-destructive">
                              Error: {recognition.errorMessage}
                            </p>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <FileImage className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No hay análisis aún</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
