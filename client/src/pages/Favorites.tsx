import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Heart, FolderKanban, FileCode, Zap, Star } from "lucide-react";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";

type FilterType = "all" | "project" | "template" | "automation";

export default function Favorites() {
  const { isAuthenticated } = useAuth();
  const [filter, setFilter] = useState<FilterType>("all");

  const { data: allFavorites = [], isLoading } = trpc.favorites.list.useQuery(
    {},
    { enabled: isAuthenticated }
  );

  const utils = trpc.useUtils();

  const removeFavoriteMutation = trpc.favorites.remove.useMutation({
    onSuccess: () => {
      utils.favorites.list.invalidate();
      utils.projects.list.invalidate();
      utils.templates.list.invalidate();
    },
  });

  const handleRemoveFavorite = (itemType: string, itemId: number) => {
    removeFavoriteMutation.mutate({
      itemType: itemType as "project" | "template" | "automation",
      itemId,
    });
  };

  if (!isAuthenticated) {
    return (
      <div className="container py-8">
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              Debes iniciar sesión para ver tus favoritos
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const filteredFavorites = filter === "all" 
    ? allFavorites 
    : allFavorites.filter(fav => fav.itemType === filter);

  const projectFavorites = allFavorites.filter(f => f.itemType === "project");
  const templateFavorites = allFavorites.filter(f => f.itemType === "template");
  const automationFavorites = allFavorites.filter(f => f.itemType === "automation");

  const getIcon = (type: string) => {
    switch (type) {
      case "project":
        return <FolderKanban className="h-5 w-5" />;
      case "template":
        return <FileCode className="h-5 w-5" />;
      case "automation":
        return <Zap className="h-5 w-5" />;
      default:
        return <Heart className="h-5 w-5" />;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case "project":
        return "Proyecto";
      case "template":
        return "Plantilla";
      case "automation":
        return "Automatización";
      default:
        return type;
    }
  };

  const getLink = (type: string, id: number) => {
    switch (type) {
      case "project":
        return `/projects/${id}`;
      case "template":
        return `/templates`;
      case "automation":
        return `/automations`;
      default:
        return "/";
    }
  };

  return (
    <div className="container py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Heart className="h-8 w-8 text-red-500 fill-red-500" />
            Mis Favoritos
          </h1>
          <p className="text-muted-foreground mt-2">
            Acceso rápido a tus proyectos, plantillas y automatizaciones favoritas
          </p>
        </div>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="text-xs">Total Favoritos</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{allFavorites.length}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="text-xs flex items-center gap-1">
              <FolderKanban className="h-3 w-3" />
              Proyectos
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{projectFavorites.length}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="text-xs flex items-center gap-1">
              <FileCode className="h-3 w-3" />
              Plantillas
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{templateFavorites.length}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="text-xs flex items-center gap-1">
              <Zap className="h-3 w-3" />
              Automatizaciones
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{automationFavorites.length}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <div className="flex gap-2">
        <Button
          variant={filter === "all" ? "default" : "outline"}
          size="sm"
          onClick={() => setFilter("all")}
        >
          Todos ({allFavorites.length})
        </Button>
        <Button
          variant={filter === "project" ? "default" : "outline"}
          size="sm"
          onClick={() => setFilter("project")}
        >
          <FolderKanban className="mr-2 h-4 w-4" />
          Proyectos ({projectFavorites.length})
        </Button>
        <Button
          variant={filter === "template" ? "default" : "outline"}
          size="sm"
          onClick={() => setFilter("template")}
        >
          <FileCode className="mr-2 h-4 w-4" />
          Plantillas ({templateFavorites.length})
        </Button>
        <Button
          variant={filter === "automation" ? "default" : "outline"}
          size="sm"
          onClick={() => setFilter("automation")}
        >
          <Zap className="mr-2 h-4 w-4" />
          Automatizaciones ({automationFavorites.length})
        </Button>
      </div>

      {/* Lista de favoritos */}
      <Card>
        <CardHeader>
          <CardTitle>
            {filter === "all" ? "Todos los Favoritos" : `${getTypeLabel(filter)}s Favoritos`}
          </CardTitle>
          <CardDescription>
            {filteredFavorites.length} elemento{filteredFavorites.length !== 1 ? "s" : ""}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : filteredFavorites.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredFavorites.map((favorite) => (
                <Card key={`${favorite.itemType}-${favorite.itemId}`} className="relative group">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={(e) => {
                      e.preventDefault();
                      handleRemoveFavorite(favorite.itemType, favorite.itemId);
                    }}
                  >
                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                  </Button>

                  <Link href={getLink(favorite.itemType, favorite.itemId)}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center gap-2">
                        {getIcon(favorite.itemType)}
                        <Badge variant="outline" className="text-xs">
                          {getTypeLabel(favorite.itemType)}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <h3 className="font-semibold mb-2">
                        {favorite.itemType === "project" && `Proyecto #${favorite.itemId}`}
                        {favorite.itemType === "template" && `Plantilla #${favorite.itemId}`}
                        {favorite.itemType === "automation" && `Automatización #${favorite.itemId}`}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Agregado {formatDistanceToNow(new Date(favorite.createdAt), {
                          addSuffix: true,
                          locale: es,
                        })}
                      </p>
                    </CardContent>
                  </Link>
                </Card>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Heart className="h-16 w-16 text-muted-foreground/50 mb-4" />
              <p className="text-muted-foreground mb-2">
                {filter === "all" 
                  ? "No tienes favoritos aún" 
                  : `No tienes ${getTypeLabel(filter).toLowerCase()}s favoritos`}
              </p>
              <p className="text-sm text-muted-foreground">
                Marca elementos como favoritos usando el ícono de estrella
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
