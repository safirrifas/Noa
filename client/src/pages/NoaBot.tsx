import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { trpc } from "@/lib/trpc";
import {
  Bot,
  Globe,
  Search,
  FileJson,
  Eye,
  AlertTriangle,
  CheckCircle,
  Clock,
  Download,
  Play,
  Settings,
  Trash2,
  RefreshCw,
  ExternalLink,
} from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function NoaBot() {
  const [activeTab, setActiveTab] = useState("crawl");
  const [crawlUrl, setCrawlUrl] = useState("");
  const [extractUrl, setExtractUrl] = useState("");
  const [extractType, setExtractType] = useState<"auto" | "products" | "articles" | "contact">("auto");
  const [monitorUrl, setMonitorUrl] = useState("");
  const [monitorName, setMonitorName] = useState("");
  const [analyzeUrl, setAnalyzeUrl] = useState("");

  // Queries
  const { data: crawls = [], isLoading: loadingCrawls, refetch: refetchCrawls } = trpc.noabot.getCrawls.useQuery({});
  const { data: monitors = [], isLoading: loadingMonitors, refetch: refetchMonitors } = trpc.noabot.getMonitors.useQuery({});
  const { data: extractions = [], refetch: refetchExtractions } = trpc.noabot.getExtractions.useQuery({});

  // Mutations
  const crawlMutation = trpc.noabot.crawl.useMutation({
    onSuccess: () => {
      refetchCrawls();
      setCrawlUrl("");
    },
  });

  const extractMutation = trpc.noabot.extract.useMutation({
    onSuccess: () => {
      refetchExtractions();
      setExtractUrl("");
    },
  });

  const createMonitorMutation = trpc.noabot.createMonitor.useMutation({
    onSuccess: () => {
      refetchMonitors();
      setMonitorUrl("");
      setMonitorName("");
    },
  });

  const analyzeMutation = trpc.noabot.analyzeSite.useMutation();

  const deleteMonitorMutation = trpc.noabot.deleteMonitor.useMutation({
    onSuccess: () => refetchMonitors(),
  });

  const checkMonitorMutation = trpc.noabot.checkMonitor.useMutation({
    onSuccess: () => refetchMonitors(),
  });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
              <Bot className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">NoaBot</h1>
              <p className="text-muted-foreground">Web Scraping Inteligente con IA</p>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Crawls Totales</CardTitle>
              <Globe className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{crawls.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Páginas Escaneadas</CardTitle>
              <Search className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {crawls.reduce((sum, c) => sum + (c.totalPages || 0), 0)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Monitores Activos</CardTitle>
              <Eye className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{monitors.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Extracciones</CardTitle>
              <FileJson className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{extractions.length}</div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid grid-cols-4 w-full max-w-2xl">
            <TabsTrigger value="crawl">
              <Globe className="h-4 w-4 mr-2" />
              Crawl
            </TabsTrigger>
            <TabsTrigger value="extract">
              <FileJson className="h-4 w-4 mr-2" />
              Extraer
            </TabsTrigger>
            <TabsTrigger value="monitor">
              <Eye className="h-4 w-4 mr-2" />
              Monitorear
            </TabsTrigger>
            <TabsTrigger value="analyze">
              <Search className="h-4 w-4 mr-2" />
              Analizar
            </TabsTrigger>
          </TabsList>

          {/* CRAWL TAB */}
          <TabsContent value="crawl" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Nuevo Crawl</CardTitle>
                <CardDescription>
                  Escanea un sitio web completo y extrae su estructura
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-4">
                  <Input
                    placeholder="https://ejemplo.com"
                    value={crawlUrl}
                    onChange={(e) => setCrawlUrl(e.target.value)}
                    className="flex-1"
                  />
                  <Button
                    onClick={() => crawlMutation.mutate({ url: crawlUrl })}
                    disabled={!crawlUrl || crawlMutation.isPending}
                  >
                    {crawlMutation.isPending ? (
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Play className="h-4 w-4 mr-2" />
                    )}
                    Iniciar Crawl
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Crawl History */}
            <Card>
              <CardHeader>
                <CardTitle>Historial de Crawls</CardTitle>
              </CardHeader>
              <CardContent>
                {loadingCrawls ? (
                  <div className="text-center py-8 text-muted-foreground">Cargando...</div>
                ) : crawls.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No hay crawls aún. Inicia uno nuevo arriba.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {crawls.slice(0, 10).map((crawl) => (
                      <div
                        key={crawl.id}
                        className="flex items-center justify-between p-4 border rounded-lg"
                      >
                        <div className="flex items-center gap-4">
                          <div>
                            {crawl.status === "completed" ? (
                              <CheckCircle className="h-5 w-5 text-green-500" />
                            ) : crawl.status === "running" ? (
                              <RefreshCw className="h-5 w-5 text-blue-500 animate-spin" />
                            ) : crawl.status === "failed" ? (
                              <AlertTriangle className="h-5 w-5 text-red-500" />
                            ) : (
                              <Clock className="h-5 w-5 text-gray-400" />
                            )}
                          </div>
                          <div>
                            <div className="font-medium truncate max-w-md">{crawl.startUrl}</div>
                            <div className="text-sm text-muted-foreground">
                              {crawl.totalPages || 0} páginas •{" "}
                              {new Date(crawl.createdAt).toLocaleString("es-ES")}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={
                              crawl.status === "completed"
                                ? "default"
                                : crawl.status === "failed"
                                  ? "destructive"
                                  : "secondary"
                            }
                          >
                            {crawl.status}
                          </Badge>
                          {crawl.status === "completed" && (
                            <Button size="sm" variant="outline">
                              <Download className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* EXTRACT TAB */}
          <TabsContent value="extract" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Extracción de Datos</CardTitle>
                <CardDescription>
                  Extrae datos estructurados de páginas web usando IA
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4">
                  <div>
                    <Label>URL a extraer</Label>
                    <Input
                      placeholder="https://ejemplo.com/productos"
                      value={extractUrl}
                      onChange={(e) => setExtractUrl(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>Tipo de extracción</Label>
                    <Select value={extractType} onValueChange={(v: any) => setExtractType(v)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="auto">Automático (IA decide)</SelectItem>
                        <SelectItem value="products">Productos</SelectItem>
                        <SelectItem value="articles">Artículos</SelectItem>
                        <SelectItem value="contact">Información de contacto</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button
                    onClick={() =>
                      extractMutation.mutate({
                        urls: extractUrl,
                        extractType,
                      })
                    }
                    disabled={!extractUrl || extractMutation.isPending}
                  >
                    {extractMutation.isPending ? (
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <FileJson className="h-4 w-4 mr-2" />
                    )}
                    Extraer Datos
                  </Button>
                </div>

                {extractMutation.data && (
                  <div className="mt-6 p-4 bg-muted rounded-lg">
                    <h4 className="font-medium mb-2">Resultado:</h4>
                    <pre className="text-sm overflow-auto max-h-96">
                      {JSON.stringify(extractMutation.data, null, 2)}
                    </pre>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* MONITOR TAB */}
          <TabsContent value="monitor" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Nuevo Monitor</CardTitle>
                <CardDescription>
                  Monitorea cambios en páginas web automáticamente
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label>URL a monitorear</Label>
                    <Input
                      placeholder="https://ejemplo.com/precios"
                      value={monitorUrl}
                      onChange={(e) => setMonitorUrl(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>Nombre del monitor</Label>
                    <Input
                      placeholder="Precios competencia"
                      value={monitorName}
                      onChange={(e) => setMonitorName(e.target.value)}
                    />
                  </div>
                </div>
                <Button
                  onClick={() =>
                    createMonitorMutation.mutate({
                      url: monitorUrl,
                      name: monitorName,
                      trackPrices: true,
                      trackContent: true,
                      trackAvailability: true,
                    })
                  }
                  disabled={!monitorUrl || !monitorName || createMonitorMutation.isPending}
                >
                  <Eye className="h-4 w-4 mr-2" />
                  Crear Monitor
                </Button>
              </CardContent>
            </Card>

            {/* Active Monitors */}
            <Card>
              <CardHeader>
                <CardTitle>Monitores Activos</CardTitle>
              </CardHeader>
              <CardContent>
                {loadingMonitors ? (
                  <div className="text-center py-8 text-muted-foreground">Cargando...</div>
                ) : monitors.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No hay monitores activos. Crea uno nuevo arriba.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {monitors.map((monitor) => (
                      <div
                        key={monitor.id}
                        className="flex items-center justify-between p-4 border rounded-lg"
                      >
                        <div>
                          <div className="font-medium">{monitor.name}</div>
                          <div className="text-sm text-muted-foreground truncate max-w-md">
                            {monitor.url}
                          </div>
                          <div className="text-xs text-muted-foreground mt-1">
                            {monitor.changesDetected || 0} cambios detectados •
                            Último check:{" "}
                            {monitor.lastChecked
                              ? new Date(monitor.lastChecked).toLocaleString("es-ES")
                              : "Nunca"}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => checkMonitorMutation.mutate({ monitorId: monitor.id })}
                            disabled={checkMonitorMutation.isPending}
                          >
                            <RefreshCw
                              className={`h-4 w-4 ${checkMonitorMutation.isPending ? "animate-spin" : ""}`}
                            />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => window.open(monitor.url, "_blank")}
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => deleteMonitorMutation.mutate({ id: monitor.id })}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ANALYZE TAB */}
          <TabsContent value="analyze" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Análisis de Sitio</CardTitle>
                <CardDescription>
                  Analiza el contenido, calidad y estructura de un sitio web
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-4">
                  <Input
                    placeholder="https://ejemplo.com"
                    value={analyzeUrl}
                    onChange={(e) => setAnalyzeUrl(e.target.value)}
                    className="flex-1"
                  />
                  <Button
                    onClick={() => analyzeMutation.mutate({ url: analyzeUrl })}
                    disabled={!analyzeUrl || analyzeMutation.isPending}
                  >
                    {analyzeMutation.isPending ? (
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Search className="h-4 w-4 mr-2" />
                    )}
                    Analizar
                  </Button>
                </div>

                {analyzeMutation.data && (
                  <div className="mt-6 space-y-4">
                    <div className="grid gap-4 md:grid-cols-3">
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm">Calidad</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="text-2xl font-bold">
                            {analyzeMutation.data.mainPage.quality.score}/100
                          </div>
                          <Progress
                            value={analyzeMutation.data.mainPage.quality.score}
                            className="mt-2"
                          />
                        </CardContent>
                      </Card>

                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm">Legibilidad</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="text-2xl font-bold">
                            {analyzeMutation.data.mainPage.readability.level}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            Score: {analyzeMutation.data.mainPage.readability.score}
                          </div>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm">Sentimiento</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <Badge
                            variant={
                              analyzeMutation.data.mainPage.sentiment === "positive"
                                ? "default"
                                : analyzeMutation.data.mainPage.sentiment === "negative"
                                  ? "destructive"
                                  : "secondary"
                            }
                          >
                            {analyzeMutation.data.mainPage.sentiment}
                          </Badge>
                        </CardContent>
                      </Card>
                    </div>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm">Resumen</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p>{analyzeMutation.data.mainPage.summary}</p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm">Temas Principales</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="flex flex-wrap gap-2">
                          {analyzeMutation.data.siteOverview.mainTopics.map((topic, i) => (
                            <Badge key={i} variant="outline">
                              {topic}
                            </Badge>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
