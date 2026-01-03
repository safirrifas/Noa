import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { FileText, Globe, Code, Loader2, Download, Eye } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Extractions() {
  const [projectId, setProjectId] = useState<number | null>(null);
  const [extractionType, setExtractionType] = useState<string>("text");
  const [sourceUrl, setSourceUrl] = useState("");
  const [sourceContent, setSourceContent] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [sentimentResult, setSentimentResult] = useState<any>(null);
  const [isAnalyzingSentiment, setIsAnalyzingSentiment] = useState(false);

  const { data: projects } = trpc.projects.list.useQuery();
  const { data: extractions, refetch } = trpc.extractions.list.useQuery();
  const extractMutation = trpc.extractions.extract.useMutation();
  const analyzeSentimentMutation = trpc.sentiment.analyze.useMutation();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleExtract = async () => {
    if (!projectId) {
      toast.error("Selecciona un proyecto");
      return;
    }

    setIsProcessing(true);
    setResult(null);

    try {
      let content = sourceContent;
      let fileName = undefined;

      // Si hay un archivo, leerlo
      if (file) {
        const reader = new FileReader();
        const fileContent = await new Promise<string>((resolve, reject) => {
          reader.onload = (e) => resolve(e.target?.result as string);
          reader.onerror = reject;
          reader.readAsText(file);
        });
        content = fileContent;
        fileName = file.name;
      }

      const extraction = await extractMutation.mutateAsync({
        projectId,
        sourceType: extractionType as any,
        sourceUrl: sourceUrl || undefined,
        sourceContent: content || undefined,
        fileName: fileName,
      });

      setResult(extraction);
      toast.success("Extracción completada");
      refetch();
      
      // Limpiar formulario
      setSourceUrl("");
      setSourceContent("");
      setFile(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al extraer");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Extracción de Datos</h1>
          <p className="text-muted-foreground mt-2">
            Extrae información de documentos, páginas web y archivos de configuración
          </p>
        </div>

        <Tabs defaultValue="extract" className="space-y-4">
          <TabsList>
            <TabsTrigger value="extract">Nueva Extracción</TabsTrigger>
            <TabsTrigger value="history">Historial</TabsTrigger>
          </TabsList>

          <TabsContent value="extract" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Configurar Extracción</CardTitle>
                <CardDescription>
                  Selecciona el tipo de fuente y proporciona los datos necesarios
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
                  <Label htmlFor="type">Tipo de Extracción</Label>
                  <Select value={extractionType} onValueChange={setExtractionType}>
                    <SelectTrigger id="type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="text">Texto Plano</SelectItem>
                      <SelectItem value="pdf">PDF</SelectItem>
                      <SelectItem value="word">Word (DOCX)</SelectItem>
                      <SelectItem value="web">Web Scraping</SelectItem>
                      <SelectItem value="json">JSON</SelectItem>
                      <SelectItem value="yaml">YAML</SelectItem>
                      <SelectItem value="xml">XML</SelectItem>
                      <SelectItem value="config">Configuración (.env, .ini)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {extractionType === "web" && (
                  <div className="space-y-2">
                    <Label htmlFor="url">URL</Label>
                    <div className="flex gap-2">
                      <Globe className="w-5 h-5 text-muted-foreground mt-2" />
                      <Input
                        id="url"
                        placeholder="https://ejemplo.com"
                        value={sourceUrl}
                        onChange={(e) => setSourceUrl(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                {["text", "json", "yaml", "xml", "config"].includes(extractionType) && (
                  <div className="space-y-2">
                    <Label htmlFor="content">Contenido</Label>
                    <Textarea
                      id="content"
                      placeholder="Pega aquí el contenido a extraer..."
                      value={sourceContent}
                      onChange={(e) => setSourceContent(e.target.value)}
                      rows={8}
                    />
                  </div>
                )}

                {["pdf", "word", "text", "config"].includes(extractionType) && (
                  <div className="space-y-2">
                    <Label htmlFor="file">O sube un archivo</Label>
                    <div className="flex items-center gap-2">
                      <FileText className="w-5 h-5 text-muted-foreground" />
                      <Input
                        id="file"
                        type="file"
                        onChange={handleFileChange}
                        accept={
                          extractionType === "pdf" ? ".pdf" :
                          extractionType === "word" ? ".docx" :
                          ".txt,.env,.ini,.conf"
                        }
                      />
                    </div>
                    {file && (
                      <p className="text-sm text-muted-foreground">
                        Archivo seleccionado: {file.name}
                      </p>
                    )}
                  </div>
                )}

                <Button
                  onClick={handleExtract}
                  disabled={isProcessing || !projectId}
                  className="w-full"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Procesando...
                    </>
                  ) : (
                    <>
                      <Code className="w-4 h-4 mr-2" />
                      Extraer Datos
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
                    Resultado de la Extracción
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Estado</Label>
                    <p className="text-sm">
                      <span className={`inline-block px-2 py-1 rounded ${
                        result.status === "completed" ? "bg-green-100 text-green-800" :
                        result.status === "failed" ? "bg-red-100 text-red-800" :
                        "bg-yellow-100 text-yellow-800"
                      }`}>
                        {result.status}
                      </span>
                    </p>
                  </div>

                  {result.extractedContent && (
                    <div className="space-y-2">
                      <Label>Contenido Extraído</Label>
                      <Textarea
                        value={result.extractedContent}
                        readOnly
                        rows={10}
                        className="font-mono text-sm"
                      />
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            navigator.clipboard.writeText(result.extractedContent);
                            toast.success("Copiado al portapapeles");
                          }}
                        >
                          <Download className="w-4 h-4 mr-2" />
                          Copiar
                        </Button>
                        <Button
                          variant="default"
                          size="sm"
                          onClick={async () => {
                            setIsAnalyzingSentiment(true);
                            try {
                              const sentiment = await analyzeSentimentMutation.mutateAsync({
                                projectId: projectId!,
                                sourceType: 'extraction',
                                sourceId: result.id,
                                content: result.extractedContent,
                              });
                              setSentimentResult(sentiment);
                              toast.success('Análisis completado');
                            } catch (error: any) {
                              toast.error(error.message || 'Error al analizar');
                            } finally {
                              setIsAnalyzingSentiment(false);
                            }
                          }}
                          disabled={isAnalyzingSentiment}
                        >
                          {isAnalyzingSentiment ? (
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          ) : (
                            <Eye className="w-4 h-4 mr-2" />
                          )}
                          Analizar Sentimiento
                        </Button>
                      </div>
                    </div>
                  )}

                  {result.metadata && (
                    <div className="space-y-2">
                      <Label>Metadatos</Label>
                      <pre className="bg-muted p-4 rounded text-sm overflow-auto">
                        {JSON.stringify(result.metadata, null, 2)}
                      </pre>
                    </div>
                  )}

                  {sentimentResult && (
                    <div className="space-y-4 mt-6 p-4 bg-muted/30 rounded-lg">
                      <h3 className="font-semibold text-lg">Análisis de Sentimientos</h3>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>Sentimiento General</Label>
                          <p className="text-2xl font-bold capitalize">{sentimentResult.sentiment}</p>
                        </div>
                        <div>
                          <Label>Confianza</Label>
                          <p className="text-2xl font-bold">{(sentimentResult.confidence * 100).toFixed(1)}%</p>
                        </div>
                      </div>

                      {sentimentResult.emotions && (
                        <div>
                          <Label>Emociones Detectadas</Label>
                          <div className="flex flex-wrap gap-2 mt-2">
                            {Object.entries(sentimentResult.emotions).map(([emotion, score]: [string, any]) => (
                              <span key={emotion} className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm">
                                {emotion}: {(score * 100).toFixed(0)}%
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {sentimentResult.keywords && sentimentResult.keywords.length > 0 && (
                        <div>
                          <Label>Palabras Clave</Label>
                          <div className="flex flex-wrap gap-2 mt-2">
                            {sentimentResult.keywords.map((keyword: string, idx: number) => (
                              <span key={idx} className="px-3 py-1 bg-secondary text-secondary-foreground rounded text-sm">
                                {keyword}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {sentimentResult.summary && (
                        <div>
                          <Label>Resumen</Label>
                          <p className="text-sm text-muted-foreground mt-1">{sentimentResult.summary}</p>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            {extractions && extractions.length > 0 ? (
              <div className="grid gap-4">
                {extractions.map((extraction) => (
                  <Card key={extraction.id}>
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-lg">
                            {extraction.sourceFileName || extraction.sourceUrl || "Extracción"}
                          </CardTitle>
                          <CardDescription>
                            Tipo: {extraction.sourceType} • {new Date(extraction.createdAt).toLocaleString()}
                          </CardDescription>
                        </div>
                        <span className={`px-2 py-1 rounded text-xs ${
                          extraction.status === "completed" ? "bg-green-100 text-green-800" :
                          extraction.status === "failed" ? "bg-red-100 text-red-800" :
                          "bg-yellow-100 text-yellow-800"
                        }`}>
                          {extraction.status}
                        </span>
                      </div>
                    </CardHeader>
                    {extraction.extractedContent && (
                      <CardContent>
                        <Textarea
                          value={extraction.extractedContent.substring(0, 200) + "..."}
                          readOnly
                          rows={3}
                          className="text-sm"
                        />
                      </CardContent>
                    )}
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                  No hay extracciones todavía
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
