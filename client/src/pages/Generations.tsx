import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Code } from "lucide-react";

export default function Generations() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Generaciones</h1>
          <p className="text-muted-foreground mt-1">
            Genera código y configuraciones automáticamente
          </p>
        </div>

        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Code className="h-16 w-16 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">
              Módulo en desarrollo
            </h3>
            <p className="text-muted-foreground text-center max-w-md">
              La funcionalidad de generación de código estará disponible próximamente
            </p>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
