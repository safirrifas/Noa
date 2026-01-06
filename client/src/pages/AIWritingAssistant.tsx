import { useState } from 'react';
import { trpc } from '../lib/trpc';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Loader2, Sparkles, Copy, Download, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

export default function AIWritingAssistant() {
  const [topic, setTopic] = useState('');
  const [targetKeyword, setTargetKeyword] = useState('');
  const [contentType, setContentType] = useState<'blog_post' | 'product_description' | 'landing_page' | 'meta_description'>('blog_post');
  const [tone, setTone] = useState<'professional' | 'casual' | 'friendly' | 'authoritative'>('professional');
  const [wordCount, setWordCount] = useState(500);
  const [selectedContent, setSelectedContent] = useState<any>(null);

  const generateMutation = trpc.seo.generateContent.useMutation({
    onSuccess: (data) => {
      setSelectedContent(data);
      toast.success('Contenido generado exitosamente');
      refetchContent();
    },
    onError: (error) => {
      toast.error(`Error: ${error.message}`);
    },
  });

  const { data: contentHistory, refetch: refetchContent } = trpc.seo.getGeneratedContent.useQuery();

  const deleteMutation = trpc.seo.deleteGeneratedContent.useMutation({
    onSuccess: () => {
      toast.success('Contenido eliminado');
      refetchContent();
      if (selectedContent) setSelectedContent(null);
    },
  });

  const handleGenerate = () => {
    if (!topic.trim()) {
      toast.error('Por favor ingresa un tema');
      return;
    }
    if (!targetKeyword.trim()) {
      toast.error('Por favor ingresa una palabra clave objetivo');
      return;
    }

    generateMutation.mutate({
      topic: topic.trim(),
      targetKeyword: targetKeyword.trim(),
      contentType,
      tone,
      wordCount,
    });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Contenido copiado al portapapeles');
  };

  const downloadAsFile = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Archivo descargado');
  };

  const getContentTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      blog_post: 'Artículo de Blog',
      product_description: 'Descripción de Producto',
      landing_page: 'Landing Page',
      meta_description: 'Meta Description',
    };
    return labels[type] || type;
  };

  const getToneLabel = (t: string) => {
    const labels: Record<string, string> = {
      professional: 'Profesional',
      casual: 'Casual',
      friendly: 'Amigable',
      authoritative: 'Autoritario',
    };
    return labels[t] || t;
  };

  return (
    <div className="container mx-auto py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">AI Writing Assistant</h1>
        <p className="text-muted-foreground">
          Genera contenido SEO optimizado automáticamente con inteligencia artificial
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Formulario de Generación */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                Generar Contenido
              </CardTitle>
              <CardDescription>
                Configura los parámetros para generar contenido optimizado
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="topic">Tema del Contenido *</Label>
                <Input
                  id="topic"
                  placeholder="ej: Guía completa de marketing digital"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="targetKeyword">Palabra Clave Objetivo *</Label>
                <Input
                  id="targetKeyword"
                  placeholder="ej: marketing digital"
                  value={targetKeyword}
                  onChange={(e) => setTargetKeyword(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="contentType">Tipo de Contenido</Label>
                <Select value={contentType} onValueChange={(value: any) => setContentType(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="blog_post">Artículo de Blog</SelectItem>
                    <SelectItem value="product_description">Descripción de Producto</SelectItem>
                    <SelectItem value="landing_page">Landing Page</SelectItem>
                    <SelectItem value="meta_description">Meta Description</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="tone">Tono</Label>
                <Select value={tone} onValueChange={(value: any) => setTone(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="professional">Profesional</SelectItem>
                    <SelectItem value="casual">Casual</SelectItem>
                    <SelectItem value="friendly">Amigable</SelectItem>
                    <SelectItem value="authoritative">Autoritario</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="wordCount">Número de Palabras</Label>
                <Input
                  id="wordCount"
                  type="number"
                  min="50"
                  max="5000"
                  value={wordCount}
                  onChange={(e) => setWordCount(parseInt(e.target.value) || 500)}
                />
                <p className="text-xs text-muted-foreground">Entre 50 y 5000 palabras</p>
              </div>

              <Button
                onClick={handleGenerate}
                disabled={generateMutation.isPending}
                className="w-full"
              >
                {generateMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generando...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Generar Contenido
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Historial */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Historial</CardTitle>
              <CardDescription>Contenido generado recientemente</CardDescription>
            </CardHeader>
            <CardContent>
              {!contentHistory || contentHistory.length === 0 ? (
                <p className="text-sm text-muted-foreground">No hay contenido generado aún</p>
              ) : (
                <div className="space-y-2">
                  {contentHistory.slice(0, 10).map((item: any) => (
                    <button
                      key={item.id}
                      onClick={() => setSelectedContent(item)}
                      className={`w-full text-left p-3 rounded-lg border transition-colors ${
                        selectedContent?.id === item.id
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary/50'
                      }`}
                    >
                      <div className="font-medium text-sm truncate">{item.targetKeyword}</div>
                      <div className="text-xs text-muted-foreground">
                        {getContentTypeLabel(item.contentType)} • {getToneLabel(item.tone)}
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

        {/* Contenido Generado */}
        <div className="lg:col-span-2">
          {selectedContent ? (
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle>{selectedContent.targetKeyword}</CardTitle>
                    <CardDescription>
                      {getContentTypeLabel(selectedContent.contentType)} • {getToneLabel(selectedContent.tone)} • {selectedContent.wordCount} palabras
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyToClipboard(selectedContent.generatedText)}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        downloadAsFile(
                          selectedContent.generatedText,
                          `${selectedContent.targetKeyword.replace(/\s+/g, '-')}.txt`
                        )
                      }
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteMutation.mutate({ id: selectedContent.id })}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Métricas */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center p-4 rounded-lg bg-muted">
                    <div className="text-2xl font-bold">{selectedContent.seoScore || 'N/A'}</div>
                    <div className="text-xs text-muted-foreground">SEO Score</div>
                  </div>
                  <div className="text-center p-4 rounded-lg bg-muted">
                    <div className="text-2xl font-bold">{selectedContent.readabilityScore || 'N/A'}</div>
                    <div className="text-xs text-muted-foreground">Readability</div>
                  </div>
                  <div className="text-center p-4 rounded-lg bg-muted">
                    <div className="text-2xl font-bold">{selectedContent.wordCount || 0}</div>
                    <div className="text-xs text-muted-foreground">Palabras</div>
                  </div>
                </div>

                {/* Contenido */}
                <div>
                  <h3 className="font-semibold mb-2">Contenido Generado</h3>
                  <div className="p-4 rounded-lg bg-muted whitespace-pre-wrap">
                    {selectedContent.generatedText}
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="h-full flex items-center justify-center">
              <CardContent className="text-center py-12">
                <Sparkles className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="font-semibold mb-2">Genera tu primer contenido</h3>
                <p className="text-sm text-muted-foreground">
                  Completa el formulario y haz clic en "Generar Contenido" para comenzar
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
