import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TrendingUp, TrendingDown, Minus, Search, MapPin, Monitor, Smartphone } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { toast } from "sonner";

export default function RankTracking() {
  const [keyword, setKeyword] = useState("");
  const [url, setUrl] = useState("");
  const [location, setLocation] = useState("US");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [selectedKeyword, setSelectedKeyword] = useState<string | null>(null);

  const trackMutation = trpc.seo.trackRanking.useMutation({
    onSuccess: () => {
      toast.success("Ranking tracked successfully");
      rankingsQuery.refetch();
      setKeyword("");
      setUrl("");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const rankingsQuery = trpc.seo.getRankings.useQuery({
    keyword: selectedKeyword || undefined,
    limit: 50,
  });

  const handleTrack = () => {
    if (!keyword.trim()) {
      toast.error("Por favor ingresa una palabra clave");
      return;
    }

    trackMutation.mutate({
      keyword: keyword.trim(),
      url: url.trim() || undefined,
      location,
      device,
    });
  };

  // Group rankings by keyword for chart
  const rankingsByKeyword = rankingsQuery.data?.reduce((acc, ranking) => {
    if (!acc[ranking.keyword]) {
      acc[ranking.keyword] = [];
    }
    acc[ranking.keyword].push(ranking);
    return acc;
  }, {} as Record<string, typeof rankingsQuery.data>);

  // Prepare chart data for selected keyword
  const chartData = selectedKeyword && rankingsByKeyword?.[selectedKeyword]
    ? rankingsByKeyword[selectedKeyword]
        .slice()
        .reverse()
        .map((r) => ({
          date: new Date(r.createdAt!).toLocaleDateString("es-ES", { month: "short", day: "numeric" }),
          position: r.position || 100,
        }))
    : [];

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Rank Tracking</h1>
        <p className="text-muted-foreground mt-2">
          Monitorea las posiciones de tus keywords en tiempo real
        </p>
      </div>

      {/* Track New Keyword */}
      <Card>
        <CardHeader>
          <CardTitle>Trackear Nueva Keyword</CardTitle>
          <CardDescription>
            Comienza a monitorear el posicionamiento de una palabra clave
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="keyword">Palabra Clave *</Label>
              <Input
                id="keyword"
                placeholder="ej: seo tools"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="url">URL Objetivo (opcional)</Label>
              <Input
                id="url"
                placeholder="https://tusitio.com"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">Ubicación</Label>
              <Select value={location} onValueChange={setLocation}>
                <SelectTrigger id="location">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="US">Estados Unidos</SelectItem>
                  <SelectItem value="ES">España</SelectItem>
                  <SelectItem value="MX">México</SelectItem>
                  <SelectItem value="AR">Argentina</SelectItem>
                  <SelectItem value="CO">Colombia</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="device">Dispositivo</Label>
              <Select value={device} onValueChange={(v) => setDevice(v as "desktop" | "mobile")}>
                <SelectTrigger id="device">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="desktop">
                    <div className="flex items-center gap-2">
                      <Monitor className="h-4 w-4" />
                      Desktop
                    </div>
                  </SelectItem>
                  <SelectItem value="mobile">
                    <div className="flex items-center gap-2">
                      <Smartphone className="h-4 w-4" />
                      Mobile
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button
            onClick={handleTrack}
            disabled={trackMutation.isPending}
            className="mt-4"
          >
            {trackMutation.isPending ? "Trackeando..." : "Trackear Posición"}
          </Button>
        </CardContent>
      </Card>

      {/* Rankings Overview */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Keywords Trackeadas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {rankingsByKeyword ? Object.keys(rankingsByKeyword).length : 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Trackings</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{rankingsQuery.data?.length || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Posición Promedio</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {rankingsQuery.data && rankingsQuery.data.length > 0
                ? Math.round(
                    rankingsQuery.data
                      .filter((r) => r.position)
                      .reduce((sum, r) => sum + (r.position || 0), 0) /
                      rankingsQuery.data.filter((r) => r.position).length
                  )
                : "-"}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Keyword Selection */}
      {rankingsByKeyword && Object.keys(rankingsByKeyword).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Selecciona una Keyword</CardTitle>
            <CardDescription>
              Visualiza el histórico de posiciones de una palabra clave específica
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
              {Object.entries(rankingsByKeyword).map(([kw, rankings]) => {
                const latest = rankings[0];
                const previous = rankings[1];
                const change = previous && latest.position && previous.position
                  ? previous.position - latest.position
                  : 0;

                return (
                  <Card
                    key={kw}
                    className={`cursor-pointer transition-all hover:shadow-md ${
                      selectedKeyword === kw ? "ring-2 ring-primary" : ""
                    }`}
                    onClick={() => setSelectedKeyword(kw)}
                  >
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className="font-medium truncate">{kw}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <span className="text-2xl font-bold">
                              {latest.position ? `#${latest.position}` : "N/A"}
                            </span>
                            {change !== 0 && (
                              <span
                                className={`flex items-center text-sm ${
                                  change > 0 ? "text-green-600" : change < 0 ? "text-red-600" : "text-gray-600"
                                }`}
                              >
                                {change > 0 ? (
                                  <TrendingUp className="h-4 w-4 mr-1" />
                                ) : change < 0 ? (
                                  <TrendingDown className="h-4 w-4 mr-1" />
                                ) : (
                                  <Minus className="h-4 w-4 mr-1" />
                                )}
                                {Math.abs(change)}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                            <MapPin className="h-3 w-3" />
                            {latest.location}
                            {latest.device === "mobile" ? (
                              <Smartphone className="h-3 w-3 ml-1" />
                            ) : (
                              <Monitor className="h-3 w-3 ml-1" />
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Ranking Chart */}
      {selectedKeyword && chartData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Histórico de Posiciones: {selectedKeyword}</CardTitle>
            <CardDescription>
              Evolución del ranking en los últimos trackings
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis reversed domain={[1, 100]} label={{ value: "Posición", angle: -90, position: "insideLeft" }} />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="position"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                  name="Posición"
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {rankingsQuery.data && rankingsQuery.data.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Search className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No hay rankings trackeados</h3>
            <p className="text-muted-foreground text-center max-w-md">
              Comienza a trackear palabras clave para monitorear tu posicionamiento en los motores de búsqueda
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
