import { useState } from 'react';
import { trpc } from '../lib/trpc';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Badge } from '../components/ui/badge';
import { Loader2, FileText, Download, Trash2, Target, Users, Link as LinkIcon } from 'lucide-react';
import { toast } from 'sonner';

export default function ContentBriefGenerator() {
  const [keyword, setKeyword] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [selectedBrief, setSelectedBrief] = useState<any>(null);

  const generateMutation = trpc.seo.generateBrief.useMutation({
    onSuccess: (data) => {
      setSelectedBrief(data);
      toast.success('Content Brief generado exitosamente');
      refetchBriefs();
    },
    onError: (error) => {
      toast.error(`Error: ${error.message}`);
    },
  });

  const { data: briefHistory, refetch: refetchBriefs } = trpc.seo.getContentBriefs.useQuery();

  const deleteMutation = trpc.seo.deleteContentBrief.useMutation({
    onSuccess: () => {
      toast.success('Brief eliminado');
      refetchBriefs();
      if (selectedBrief) setSelectedBrief(null);
    },
  });

  const handleGenerate = () => {
    if (!keyword.trim()) {
      toast.error('Por favor ingresa una palabra clave');
      return;
    }

    generateMutation.mutate({
      targetKeyword: keyword.trim(),
    });
  };

  const downloadBrief = (brief: any) => {
    const content = `# Content Brief: ${brief.keyword}\n\n` +
      `**Palabra Clave:** ${brief.keyword}\n` +
      `**Volumen de Búsqueda:** ${brief.searchVolume || 'N/A'}\n` +
      `**Dificultad:** ${brief.difficulty || 'N/A'}/100\n` +
      `**Palabras Recomendadas:** ${brief.recommendedWordCount || 'N/A'}\n\n` +
      `## Estructura Recomendada\n\n` +
      `${brief.recommendedStructure || 'No disponible'}\n\n` +
      `## Temas a Cubrir\n\n` +
      `${brief.topicsToCover || 'No disponible'}\n\n` +
      `## Preguntas a Responder\n\n` +
      `${brief.questionsToAnswer || 'No disponible'}\n\n` +
      `## LSI Keywords\n\n` +
      `${brief.lsiKeywords || 'No disponible'}\n\n` +
      `## Enlaces Sugeridos\n\n` +
      `### Internos\n${brief.internalLinks || 'No disponible'}\n\n` +
      `### Externos\n${brief.externalLinks || 'No disponible'}\n`;

    const blob = new Blob([content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `content-brief-${brief.keyword.replace(/\s+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Brief descargado');
  };

  return (
    <div className="container mx-auto py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Content Brief Generator</h1>
        <p className="text-muted-foreground">
          Genera outlines SEO detallados automáticamente con análisis de competencia
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Formulario de Generación */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Generar Brief
              </CardTitle>
              <CardDescription>
                Crea un content brief optimizado para SEO
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="keyword">Palabra Clave Principal *</Label>
                <Input
                  id="keyword"
                  placeholder="ej: marketing de contenidos"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="targetUrl">URL Objetivo (opcional)</Label>
                <Input
                  id="targetUrl"
                  placeholder="https://ejemplo.com/articulo"
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  URL donde se publicará el contenido
                </p>
              </div>

              <Button
                onClick={handleGenerate}
                disabled={generateMutation.isPending}
                className="w-full"
              >
                {generateMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generando Brief...
                  </>
                ) : (
                  <>
                    <FileText className="mr-2 h-4 w-4" />
                    Generar Brief
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Historial */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Historial</CardTitle>
              <CardDescription>Briefs generados recientemente</CardDescription>
            </CardHeader>
            <CardContent>
              {!briefHistory || briefHistory.length === 0 ? (
                <p className="text-sm text-muted-foreground">No hay briefs generados aún</p>
              ) : (
                <div className="space-y-2">
                  {briefHistory.slice(0, 10).map((item: any) => (
                    <button
                      key={item.id}
                      onClick={() => setSelectedBrief(item)}
                      className={`w-full text-left p-3 rounded-lg border transition-colors ${
                        selectedBrief?.id === item.id
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary/50'
                      }`}
                    >
                      <div className="font-medium text-sm truncate">{item.keyword}</div>
                      <div className="text-xs text-muted-foreground">
                        {item.recommendedWordCount || 'N/A'} palabras • Dificultad: {item.difficulty || 'N/A'}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Brief Generado */}
        <div className="lg:col-span-2">
          {selectedBrief ? (
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle>{selectedBrief.keyword}</CardTitle>
                    <CardDescription>
                      Content Brief generado el {new Date(selectedBrief.createdAt).toLocaleDateString()}
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => downloadBrief(selectedBrief)}
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteMutation.mutate({ id: selectedBrief.id })}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Métricas Clave */}
                <div className="grid grid-cols-4 gap-4">
                  <div className="text-center p-4 rounded-lg bg-muted">
                    <div className="text-2xl font-bold">{selectedBrief.searchVolume || 'N/A'}</div>
                    <div className="text-xs text-muted-foreground">Volumen</div>
                  </div>
                  <div className="text-center p-4 rounded-lg bg-muted">
                    <div className="text-2xl font-bold">{selectedBrief.difficulty || 'N/A'}</div>
                    <div className="text-xs text-muted-foreground">Dificultad</div>
                  </div>
                  <div className="text-center p-4 rounded-lg bg-muted">
                    <div className="text-2xl font-bold">{selectedBrief.recommendedWordCount || 'N/A'}</div>
                    <div className="text-xs text-muted-foreground">Palabras</div>
                  </div>
                  <div className="text-center p-4 rounded-lg bg-muted">
                    <div className="text-2xl font-bold">{selectedBrief.competitorCount || 0}</div>
                    <div className="text-xs text-muted-foreground">Competidores</div>
                  </div>
                </div>

                {/* Estructura Recomendada */}
                {selectedBrief.recommendedStructure && (
                  <div>
                    <h3 className="font-semibold mb-2 flex items-center gap-2">
                      <Target className="h-4 w-4" />
                      Estructura Recomendada
                    </h3>
                    <div className="p-4 rounded-lg bg-muted whitespace-pre-wrap text-sm">
                      {selectedBrief.recommendedStructure}
                    </div>
                  </div>
                )}

                {/* Temas a Cubrir */}
                {selectedBrief.topicsToCover && (
                  <div>
                    <h3 className="font-semibold mb-2 flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      Temas a Cubrir
                    </h3>
                    <div className="p-4 rounded-lg bg-muted whitespace-pre-wrap text-sm">
                      {selectedBrief.topicsToCover}
                    </div>
                  </div>
                )}

                {/* Preguntas a Responder */}
                {selectedBrief.questionsToAnswer && (
                  <div>
                    <h3 className="font-semibold mb-2">Preguntas a Responder</h3>
                    <div className="p-4 rounded-lg bg-muted whitespace-pre-wrap text-sm">
                      {selectedBrief.questionsToAnswer}
                    </div>
                  </div>
                )}

                {/* LSI Keywords */}
                {selectedBrief.lsiKeywords && (
                  <div>
                    <h3 className="font-semibold mb-2">LSI Keywords</h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedBrief.lsiKeywords.split(',').map((kw: string, index: number) => (
                        <Badge key={index} variant="secondary">
                          {kw.trim()}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Enlaces Sugeridos */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedBrief.internalLinks && (
                    <div>
                      <h3 className="font-semibold mb-2 flex items-center gap-2">
                        <LinkIcon className="h-4 w-4" />
                        Enlaces Internos
                      </h3>
                      <div className="p-4 rounded-lg bg-muted text-sm">
                        <div className="whitespace-pre-wrap">{selectedBrief.internalLinks}</div>
                      </div>
                    </div>
                  )}

                  {selectedBrief.externalLinks && (
                    <div>
                      <h3 className="font-semibold mb-2 flex items-center gap-2">
                        <LinkIcon className="h-4 w-4" />
                        Enlaces Externos
                      </h3>
                      <div className="p-4 rounded-lg bg-muted text-sm">
                        <div className="whitespace-pre-wrap">{selectedBrief.externalLinks}</div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Competidores Analizados */}
                {selectedBrief.competitorUrls && (
                  <div>
                    <h3 className="font-semibold mb-2">Competidores Analizados</h3>
                    <div className="space-y-2">
                      {selectedBrief.competitorUrls.split(',').slice(0, 5).map((url: string, index: number) => (
                        <a
                          key={index}
                          href={url.trim()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block p-2 rounded-lg bg-muted hover:bg-muted/80 text-sm text-primary truncate"
                        >
                          {url.trim()}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card className="h-full flex items-center justify-center">
              <CardContent className="text-center py-12">
                <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="font-semibold mb-2">Genera tu primer Content Brief</h3>
                <p className="text-sm text-muted-foreground">
                  Ingresa una palabra clave y haz clic en "Generar Brief" para comenzar
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
