import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

export default function NewProject() {
  const [, setLocation] = useLocation();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<"extraction" | "generation" | "mixed">("mixed");

  // Mutation para registrar actividad
  const registerActivity = trpc.activity.register.useMutation();

  const createProject = trpc.projects.create.useMutation({
    onSuccess: (data) => {
      // Registrar actividad de creación
      registerActivity.mutate({
        resourceType: "project",
        resourceId: data.id,
        action: "create",
        metadata: { projectName: data.name, projectType: data.type },
      });
      toast.success("Proyecto creado exitosamente");
      setLocation(`/projects/${data.id}`);
    },
    onError: (error) => {
      toast.error(error.message || "Error al crear proyecto");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("El nombre del proyecto es requerido");
      return;
    }
    createProject.mutate({ name, description, type });
  };

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Nuevo Proyecto</h1>
          <p className="text-muted-foreground mt-1">
            Crea un nuevo proyecto de IA
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-foreground">Detalles del Proyecto</CardTitle>
            <CardDescription>
              Completa la información básica de tu proyecto
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="name">Nombre del Proyecto</Label>
                <Input
                  id="name"
                  placeholder="Mi proyecto de IA"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Descripción</Label>
                <Textarea
                  id="description"
                  placeholder="Describe el propósito y objetivos de tu proyecto..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="type">Tipo de Proyecto</Label>
                <Select value={type} onValueChange={(v) => setType(v as typeof type)}>
                  <SelectTrigger id="type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="extraction">Extracción de Datos</SelectItem>
                    <SelectItem value="generation">Generación de Código</SelectItem>
                    <SelectItem value="mixed">Mixto (Extracción + Generación)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  type="submit"
                  disabled={createProject.isPending}
                  className="flex-1"
                >
                  {createProject.isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Crear Proyecto
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setLocation("/projects")}
                >
                  Cancelar
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
