import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Search, 
  TrendingUp, 
  Users, 
  Target,
  BarChart3,
  Link as LinkIcon,
  FileText,
  Trash2
} from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function CompetitorAnalysis() {
  const [domain, setDomain] = useState("");
  const [selectedCompetitor, setSelectedCompetitor] = useState<number | null>(null);

  const discoverMutation = trpc.seo.discoverCompetitors.useMutation({
    onSuccess: () => {
      toast.success("Competidores descubiertos exitosamente");
      competitorsQuery.refetch();
      setDomain("");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const deleteMutation = trpc.seo.deleteCompetitor.useMutation({
    onSuccess: () => {
      toast.success("Competidor eliminado");
      competitorsQuery.refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const competitorsQuery = trpc.seo.getCompetitors.useQuery({ limit: 50 });

  const handleDiscover = () => {
    if (!domain.trim()) {
      toast.error("Por favor ingresa un dominio válido");
      return;
    }

    discoverMutation.mutate({ domain: domain.trim() });
  };

  const handleDelete = (id: number) => {
    deleteMutation.mutate({ id });
  };

  const selectedCompetitorData = selectedCompetitor
    ? competitorsQuery.data?.find((c) => c.id === selectedCompetitor)
    : null;

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Análisis de Competencia</h1>
        <p className="text-muted-foreground mt-2">
          Descubre y analiza a tus competidores SEO
        </p>
      </div>

      {/* Discover Competitors */}
      <Card>
        <CardHeader>
          <CardTitle>Descubrir Competidores</CardTitle>
          <CardDescription>
            Identifica automáticamente a tus principales competidores SEO
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <div className="flex-1 space-y-2">
              <Label htmlFor="domain">Tu Dominio</Label>
              <Input
                id="domain"
                placeholder="tusitio.com"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
              />
            </div>
            <div className="flex items-end">
              <Button
                onClick={handleDiscover}
                disabled={discoverMutation.isPending}
              >
                {discoverMutation.isPending ? "Descubriendo..." : "Descubrir"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Competitors Overview */}
      {competitorsQuery.data && competitorsQuery.data.length > 0 && (
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Competidores Identificados</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{competitorsQuery.data.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Overlap Promedio</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {Math.round(
                  competitorsQuery.data
                    .filter((c) => c.overlapScore)
                    .reduce((sum, c) => sum + (c.overlapScore || 0), 0) /
                    competitorsQuery.data.filter((c) => c.overlapScore).length
                )}
                %
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Keywords en Común</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {competitorsQuery.data
                  .reduce((sum, c) => sum + (c.commonKeywords || 0), 0)}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Competitors List */}
      {competitorsQuery.data && competitorsQuery.data.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-2">
          {competitorsQuery.data.map((competitor) => {
            const topKeywords = competitor.topKeywords
              ? JSON.parse(competitor.topKeywords as string)
              : [];

            return (
              <Card
                key={competitor.id}
                className={`cursor-pointer transition-all hover:shadow-md ${
                  selectedCompetitor === competitor.id ? "ring-2 ring-primary" : ""
                }`}
                onClick={() => setSelectedCompetitor(competitor.id)}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg">{competitor.name || competitor.domain}</CardTitle>
                      <CardDescription className="mt-1">{competitor.domain}</CardDescription>
                    </div>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>¿Eliminar competidor?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Esta acción no se puede deshacer. Se eliminará permanentemente este competidor de tu lista.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(competitor.id)}
                          >
                            Eliminar
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Metrics Grid */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm text-muted-foreground mb-1">Overlap Score</div>
                      <div className="flex items-center gap-2">
                        <Progress value={competitor.overlapScore || 0} className="flex-1" />
                        <span className="text-sm font-medium">{competitor.overlapScore}%</span>
                      </div>
                    </div>

                    <div>
                      <div className="text-sm text-muted-foreground mb-1">Market Share</div>
                      <div className="flex items-center gap-2">
                        <Progress value={competitor.marketShare || 0} className="flex-1" />
                        <span className="text-sm font-medium">{competitor.marketShare}%</span>
                      </div>
                    </div>

                    <div>
                      <div className="text-sm text-muted-foreground mb-1">Domain Authority</div>
                      <div className="text-xl font-bold">{competitor.domainAuthority || "N/A"}</div>
                    </div>

                    <div>
                      <div className="text-sm text-muted-foreground mb-1">Keywords Comunes</div>
                      <div className="text-xl font-bold">{competitor.commonKeywords || 0}</div>
                    </div>
                  </div>

                  {/* Traffic */}
                  <div className="grid grid-cols-2 gap-4 pt-2 border-t">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-green-600" />
                      <div>
                        <div className="text-xs text-muted-foreground">Tráfico Orgánico</div>
                        <div className="text-sm font-medium">
                          {competitor.organicTraffic
                            ? competitor.organicTraffic.toLocaleString()
                            : "N/A"}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <LinkIcon className="h-4 w-4 text-blue-600" />
                      <div>
                        <div className="text-xs text-muted-foreground">Backlinks</div>
                        <div className="text-sm font-medium">
                          {competitor.backlinks
                            ? competitor.backlinks.toLocaleString()
                            : "N/A"}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Top Keywords Preview */}
                  {topKeywords.length > 0 && (
                    <div className="pt-2 border-t">
                      <div className="text-sm font-medium mb-2">Top Keywords</div>
                      <div className="flex flex-wrap gap-2">
                        {topKeywords.slice(0, 3).map((kw: any, idx: number) => (
                          <Badge key={idx} variant="secondary" className="text-xs">
                            {kw.keyword} (#{kw.position})
                          </Badge>
                        ))}
                        {topKeywords.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{topKeywords.length - 3} más
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Detailed View */}
      {selectedCompetitorData && (
        <Card>
          <CardHeader>
            <CardTitle>Análisis Detallado: {selectedCompetitorData.name}</CardTitle>
            <CardDescription>{selectedCompetitorData.domain}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Top Keywords */}
            {selectedCompetitorData.topKeywords && (
              <div>
                <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                  <Target className="h-4 w-4" />
                  Top Keywords
                </h4>
                <div className="space-y-2">
                  {JSON.parse(selectedCompetitorData.topKeywords as string).map((kw: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between p-3 rounded-lg bg-muted">
                      <div className="flex-1">
                        <div className="font-medium">{kw.keyword}</div>
                        <div className="text-sm text-muted-foreground">
                          Volumen: {kw.volume.toLocaleString()}
                        </div>
                      </div>
                      <Badge variant="outline">Posición #{kw.position}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Keyword Gaps */}
            {selectedCompetitorData.keywordGaps && (
              <div>
                <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                  <BarChart3 className="h-4 w-4" />
                  Keyword Gaps (Oportunidades)
                </h4>
                <div className="flex flex-wrap gap-2">
                  {JSON.parse(selectedCompetitorData.keywordGaps as string).map((kw: string, idx: number) => (
                    <Badge key={idx} variant="secondary">
                      {kw}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Top Pages */}
            {selectedCompetitorData.topPages && (
              <div>
                <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Top Pages
                </h4>
                <div className="space-y-2">
                  {JSON.parse(selectedCompetitorData.topPages as string).map((page: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between p-3 rounded-lg bg-muted">
                      <div className="flex-1 min-w-0">
                        <div className="font-medium truncate">{page.url}</div>
                        <div className="text-sm text-muted-foreground">
                          {page.traffic.toLocaleString()} visitas · {page.keywords} keywords
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Content Strategy */}
            {selectedCompetitorData.contentStrategy && (
              <div>
                <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Estrategia de Contenido
                </h4>
                <div className="p-4 rounded-lg bg-muted space-y-3">
                  {(() => {
                    const strategy = JSON.parse(selectedCompetitorData.contentStrategy as string);
                    return (
                      <>
                        <div>
                          <div className="text-sm font-medium mb-1">Enfoque Principal</div>
                          <p className="text-sm text-muted-foreground">{strategy.focus}</p>
                        </div>
                        {strategy.strengths && (
                          <div>
                            <div className="text-sm font-medium mb-2">Fortalezas</div>
                            <ul className="space-y-1">
                              {strategy.strengths.map((strength: string, idx: number) => (
                                <li key={idx} className="text-sm text-muted-foreground flex items-start gap-2">
                                  <span className="text-green-600 mt-1">•</span>
                                  {strength}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {competitorsQuery.data && competitorsQuery.data.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Search className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No hay competidores analizados</h3>
            <p className="text-muted-foreground text-center max-w-md">
              Descubre a tus competidores SEO para identificar oportunidades y estrategias ganadoras
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
