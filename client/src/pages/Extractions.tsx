import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { FileText } from "lucide-react";

export default function Extractions() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Extracciones</h1>
          <p className="text-muted-foreground mt-1">
            Procesa y extrae datos de documentos y fuentes web
          </p>
        </div>

        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="h-16 w-16 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">
              Módulo en desarrollo
            </h3>
            <p className="text-muted-foreground text-center max-w-md">
              La funcionalidad de extracción de datos estará disponible próximamente
            </p>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
