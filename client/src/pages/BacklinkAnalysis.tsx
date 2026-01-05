import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Link as LinkIcon, 
  ExternalLink, 
  AlertTriangle,
  TrendingUp,
  Shield,
  Target,
  BarChart3
} from "lucide-react";
import { toast } from "sonner";

export default function BacklinkAnalysis() {
  const [targetUrl, setTargetUrl] = useState("");
  const [selectedTarget, setSelectedTarget] = useState<string | null>(null);

  const analyzeMutation = trpc.seo.analyzeBacklinks.useMutation({
    onSuccess: () => {
      toast.success("Análisis de backlinks completado");
      backlinksQuery.refetch();
      setTargetUrl("");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const backlinksQuery = trpc.seo.getBacklinks.useQuery(
    selectedTarget ? { targetUrl: selectedTarget, limit: 200 } : { limit: 200 }
  );

  const toxicBacklinksQuery = trpc.seo.getToxicBacklinks.useQuery({ limit: 50 });

  const handleAnalyze = () => {
    if (!targetUrl.trim()) {
      toast.error("Por favor ingresa una URL válida");
      return;
    }

    try {
      new URL(targetUrl);
    } catch {
      toast.error("URL inválida");
      return;
    }

    analyzeMutation.mutate({ targetUrl: targetUrl.trim() });
  };

  // Calculate summary metrics
  const backlinks = backlinksQuery.data || [];
  const totalBacklinks = backlinks.length;
  const dofollowCount = backlinks.filter(b => b.linkType === "dofollow").length;
  const nofollowCount = backlinks.filter(b => b.linkType === "nofollow").length;
  const toxicCount = backlinks.filter(b => b.isToxic === 1).length;
  const avgDA = totalBacklinks > 0
    ? Math.round(backlinks.reduce((sum, b) => sum + (b.domainAuthority || 0), 0) / totalBacklinks)
    : 0;
  const uniqueDomains = new Set(backlinks.map(b => b.sourceDomain)).size;

  const getDAColor = (da: number | null) => {
    if (!da) return "text-gray-600";
    if (da >= 70) return "text-green-600";
    if (da >= 40) return "text-yellow-600";
    return "text-red-600";
  };

  const getTrustColor = (trust: number | null) => {
    if (!trust) return "text-gray-600";
    if (trust >= 70) return "text-green-600";
    if (trust >= 40) return "text-yellow-600";
    return "text-red-600";
  };

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Backlink Analysis</h1>
        <p className="text-muted-foreground mt-2">
          Analiza el perfil de backlinks de cualquier sitio web
        </p>
      </div>

      {/* Analyze Form */}
      <Card>
        <CardHeader>
          <CardTitle>Analizar Backlinks</CardTitle>
          <CardDescription>
            Descubre quién está enlazando a tu sitio y evalúa la calidad de tus backlinks
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <div className="flex-1 space-y-2">
              <Label htmlFor="target-url">URL del Sitio Web</Label>
              <Input
                id="target-url"
                placeholder="https://tusitio.com"
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
              />
            </div>
            <div className="flex items-end">
              <Button
                onClick={handleAnalyze}
                disabled={analyzeMutation.isPending}
              >
                {analyzeMutation.isPending ? "Analizando..." : "Analizar"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Metrics */}
      {totalBacklinks > 0 && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Total Backlinks</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalBacklinks.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground mt-1">
                De {uniqueDomains} dominios únicos
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Domain Authority Promedio</CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${getDAColor(avgDA)}`}>{avgDA}</div>
              <Progress value={avgDA} className="mt-2" />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Dofollow vs Nofollow</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Dofollow:</span>
                  <span className="font-medium">{dofollowCount} ({totalBacklinks > 0 ? Math.round((dofollowCount / totalBacklinks) * 100) : 0}%)</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Nofollow:</span>
                  <span className="font-medium">{nofollowCount} ({totalBacklinks > 0 ? Math.round((nofollowCount / totalBacklinks) * 100) : 0}%)</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Enlaces Tóxicos</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{toxicCount}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {totalBacklinks > 0 ? Math.round((toxicCount / totalBacklinks) * 100) : 0}% del total
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Backlinks Tabs */}
      {totalBacklinks > 0 && (
        <Tabs defaultValue="all" className="w-full">
          <TabsList>
            <TabsTrigger value="all">Todos ({totalBacklinks})</TabsTrigger>
            <TabsTrigger value="dofollow">Dofollow ({dofollowCount})</TabsTrigger>
            <TabsTrigger value="nofollow">Nofollow ({nofollowCount})</TabsTrigger>
            <TabsTrigger value="toxic">Tóxicos ({toxicCount})</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="space-y-4 mt-4">
            {backlinks.map((backlink) => (
              <Card key={backlink.id}>
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    {/* Header */}
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <a
                            href={backlink.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-medium hover:underline truncate flex items-center gap-1"
                          >
                            {backlink.sourceDomain}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                          <Badge variant={backlink.linkType === "dofollow" ? "default" : "secondary"}>
                            {backlink.linkType}
                          </Badge>
                          {backlink.isToxic === 1 && (
                            <Badge variant="destructive">
                              <AlertTriangle className="h-3 w-3 mr-1" />
                              Tóxico
                            </Badge>
                          )}
                          <Badge variant="outline">{backlink.status}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground truncate">
                          {backlink.sourceUrl}
                        </p>
                      </div>
                    </div>

                    {/* Anchor Text */}
                    <div className="p-3 rounded-lg bg-muted">
                      <div className="text-xs text-muted-foreground mb-1">Anchor Text:</div>
                      <div className="text-sm font-medium">{backlink.anchorText}</div>
                    </div>

                    {/* Metrics Grid */}
                    <div className="grid gap-4 md:grid-cols-4">
                      <div>
                        <div className="text-xs text-muted-foreground mb-1">Domain Authority</div>
                        <div className={`text-lg font-bold ${getDAColor(backlink.domainAuthority)}`}>
                          {backlink.domainAuthority || "N/A"}
                        </div>
                      </div>

                      <div>
                        <div className="text-xs text-muted-foreground mb-1">Page Authority</div>
                        <div className={`text-lg font-bold ${getDAColor(backlink.pageAuthority)}`}>
                          {backlink.pageAuthority || "N/A"}
                        </div>
                      </div>

                      <div>
                        <div className="text-xs text-muted-foreground mb-1">Trust Score</div>
                        <div className={`text-lg font-bold ${getTrustColor(backlink.trustScore)}`}>
                          {backlink.trustScore || "N/A"}
                        </div>
                      </div>

                      <div>
                        <div className="text-xs text-muted-foreground mb-1">Spam Score</div>
                        <div className={`text-lg font-bold ${backlink.spamScore && backlink.spamScore > 50 ? "text-red-600" : "text-green-600"}`}>
                          {backlink.spamScore || "N/A"}
                        </div>
                      </div>
                    </div>

                    {/* Additional Info */}
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Target className="h-4 w-4" />
                        <span>Posición: {backlink.linkPosition}</span>
                      </div>
                      {backlink.firstSeen && (
                        <div>
                          Descubierto: {new Date(backlink.firstSeen).toLocaleDateString("es-ES")}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="dofollow" className="space-y-4 mt-4">
            {backlinks
              .filter(b => b.linkType === "dofollow")
              .map((backlink) => (
                <Card key={backlink.id}>
                  <CardContent className="pt-6">
                    {/* Same content as "all" tab */}
                    <div className="space-y-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <a
                              href={backlink.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm font-medium hover:underline truncate flex items-center gap-1"
                            >
                              {backlink.sourceDomain}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                            <Badge variant="default">dofollow</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground truncate">
                            {backlink.anchorText}
                          </p>
                        </div>
                        <div className={`text-lg font-bold ${getDAColor(backlink.domainAuthority)}`}>
                          DA: {backlink.domainAuthority || "N/A"}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
          </TabsContent>

          <TabsContent value="nofollow" className="space-y-4 mt-4">
            {backlinks
              .filter(b => b.linkType === "nofollow")
              .map((backlink) => (
                <Card key={backlink.id}>
                  <CardContent className="pt-6">
                    <div className="space-y-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <a
                              href={backlink.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm font-medium hover:underline truncate flex items-center gap-1"
                            >
                              {backlink.sourceDomain}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                            <Badge variant="secondary">nofollow</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground truncate">
                            {backlink.anchorText}
                          </p>
                        </div>
                        <div className={`text-lg font-bold ${getDAColor(backlink.domainAuthority)}`}>
                          DA: {backlink.domainAuthority || "N/A"}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
          </TabsContent>

          <TabsContent value="toxic" className="space-y-4 mt-4">
            {backlinks
              .filter(b => b.isToxic === 1)
              .map((backlink) => (
                <Card key={backlink.id} className="border-red-200">
                  <CardContent className="pt-6">
                    <div className="space-y-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <a
                              href={backlink.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm font-medium hover:underline truncate flex items-center gap-1"
                            >
                              {backlink.sourceDomain}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                            <Badge variant="destructive">
                              <AlertTriangle className="h-3 w-3 mr-1" />
                              Tóxico
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground truncate">
                            {backlink.anchorText}
                          </p>
                        </div>
                        <div className="text-lg font-bold text-red-600">
                          Spam: {backlink.spamScore || "N/A"}
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20">
                        <p className="text-sm text-red-800 dark:text-red-200">
                          ⚠️ Este backlink puede estar dañando tu SEO. Considera usar Google Disavow Tool.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
          </TabsContent>
        </Tabs>
      )}

      {/* Empty State */}
      {totalBacklinks === 0 && !backlinksQuery.isLoading && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <LinkIcon className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No hay backlinks analizados</h3>
            <p className="text-muted-foreground text-center max-w-md">
              Analiza el perfil de backlinks de tu sitio para descubrir quién está enlazando a ti
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
