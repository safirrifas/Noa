import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Smile, Frown, Meh, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

const EMOTION_COLORS = {
  joy: "#10b981",
  sadness: "#3b82f6",
  anger: "#ef4444",
  fear: "#a855f7",
  surprise: "#f59e0b",
  disgust: "#6b7280",
};

const SENTIMENT_ICONS = {
  positive: <Smile className="h-5 w-5 text-green-500" />,
  negative: <Frown className="h-5 w-5 text-red-500" />,
  neutral: <Meh className="h-5 w-5 text-gray-500" />,
  mixed: <TrendingUp className="h-5 w-5 text-blue-500" />,
};

export default function SentimentAnalysis() {
  const { user, isAuthenticated } = useAuth();
  const [content, setContent] = useState("");
  const [projectId, setProjectId] = useState<number | undefined>();
  const [selectedAnalysis, setSelectedAnalysis] = useState<any>(null);

  const projectsQuery = trpc.projects.list.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const analysesQuery = trpc.sentiment.list.useQuery(
    { projectId },
    { enabled: isAuthenticated }
  );

  const analyzeMutation = trpc.sentiment.analyze.useMutation({
    onSuccess: (data) => {
      toast.success("Análisis completado");
      setSelectedAnalysis(data);
      analysesQuery.refetch();
      setContent("");
    },
    onError: (error) => {
      toast.error(`Error: ${error.message}`);
    },
  });

  const handleAnalyze = () => {
    if (!content.trim()) {
      toast.error("Por favor ingresa un texto para analizar");
      return;
    }
    if (!projectId) {
      toast.error("Por favor selecciona un proyecto");
      return;
    }

    analyzeMutation.mutate({
      projectId,
      sourceType: "text",
      content: content.trim(),
    });
  };

  const getEmotionsData = (emotions: any) => {
    if (!emotions) return [];
    return Object.entries(emotions)
      .filter(([_, value]) => value !== undefined && value !== null)
      .map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value: Number(value),
        fill: EMOTION_COLORS[name as keyof typeof EMOTION_COLORS] || "#6b7280",
      }));
  };

  const getSentimentData = (analyses: any[]) => {
    const counts = { positive: 0, negative: 0, neutral: 0, mixed: 0 };
    analyses.forEach((a) => {
      if (a.sentiment) counts[a.sentiment as keyof typeof counts]++;
    });
    return Object.entries(counts).map(([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      value,
    }));
  };

  if (!isAuthenticated) {
    return (
      <div className="container py-8">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              Debes iniciar sesión para acceder al análisis de sentimientos
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Análisis de Sentimientos</h1>
        <p className="text-muted-foreground mt-2">
          Analiza emociones, sentimientos y palabras clave en textos con IA
        </p>
      </div>

      {/* Formulario de análisis */}
      <Card>
        <CardHeader>
          <CardTitle>Nuevo Análisis</CardTitle>
          <CardDescription>Ingresa un texto para analizar su sentimiento</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="project">Proyecto</Label>
            <Select value={projectId?.toString()} onValueChange={(v) => setProjectId(Number(v))}>
              <SelectTrigger>
                <SelectValue placeholder="Selecciona un proyecto" />
              </SelectTrigger>
              <SelectContent>
                {projectsQuery.data?.map((project) => (
                  <SelectItem key={project.id} value={project.id.toString()}>
                    {project.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="content">Texto a analizar</Label>
            <Textarea
              id="content"
              placeholder="Escribe o pega el texto que deseas analizar..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={6}
              className="resize-none"
            />
          </div>

          <Button onClick={handleAnalyze} disabled={analyzeMutation.isPending}>
            {analyzeMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Analizar Sentimiento
          </Button>
        </CardContent>
      </Card>

      {/* Resultado del análisis */}
      {selectedAnalysis && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {SENTIMENT_ICONS[selectedAnalysis.sentiment as keyof typeof SENTIMENT_ICONS]}
              Resultado del Análisis
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Métricas principales */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium">Sentimiento</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold capitalize">{selectedAnalysis.sentiment}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium">Confianza</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{selectedAnalysis.confidence}%</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium">Palabras Clave</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {selectedAnalysis.keywords?.slice(0, 3).map((keyword: string, i: number) => (
                      <span key={i} className="px-2 py-1 bg-primary/10 text-primary rounded-md text-sm">
                        {keyword}
                      </span>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Gráfico de emociones */}
            {selectedAnalysis.emotions && Object.keys(selectedAnalysis.emotions).length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Emociones Detectadas</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={getEmotionsData(selectedAnalysis.emotions)}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis domain={[0, 1]} />
                      <Tooltip />
                      <Bar dataKey="value" fill="#8884d8" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            {/* Resumen */}
            {selectedAnalysis.summary && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Resumen</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">{selectedAnalysis.summary}</p>
                </CardContent>
              </Card>
            )}
          </CardContent>
        </Card>
      )}

      {/* Historial de análisis */}
      <Card>
        <CardHeader>
          <CardTitle>Historial de Análisis</CardTitle>
          <CardDescription>
            {analysesQuery.data?.length || 0} análisis realizados
          </CardDescription>
        </CardHeader>
        <CardContent>
          {analysesQuery.isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : analysesQuery.data && analysesQuery.data.length > 0 ? (
            <div className="space-y-4">
              {/* Gráfico de distribución */}
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={getSentimentData(analysesQuery.data)}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(entry) => `${entry.name}: ${entry.value}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {getSentimentData(analysesQuery.data).map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={["#10b981", "#ef4444", "#6b7280", "#3b82f6"][index % 4]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>

              {/* Lista de análisis */}
              <div className="space-y-2">
                {analysesQuery.data.slice(0, 5).map((analysis) => (
                  <div
                    key={analysis.id}
                    className="p-4 border rounded-lg hover:bg-accent cursor-pointer transition-colors"
                    onClick={() => setSelectedAnalysis(analysis)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {SENTIMENT_ICONS[analysis.sentiment as keyof typeof SENTIMENT_ICONS]}
                        <span className="font-medium capitalize">{analysis.sentiment}</span>
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {analysis.confidence}% confianza
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                      {analysis.content}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-8">
              No hay análisis realizados aún
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
