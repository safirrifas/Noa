import { useState } from 'react';
import { trpc } from '../lib/trpc';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Textarea } from '../components/ui/textarea';
import { Badge } from '../components/ui/badge';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { 
  Sparkles, 
  Play, 
  RotateCcw, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  AlertTriangle,
  FileCode,
  Zap,
  Shield
} from 'lucide-react';

export default function CreatorPanel() {
  const [command, setCommand] = useState('');
  const [selectedImprovement, setSelectedImprovement] = useState<number | null>(null);

  // Verificar si el usuario es el creador
  const { data: creatorCheck, isLoading: checkingCreator } = trpc.autoImprovement.isCreator.useQuery();
  
  // Listar mejoras
  const { data: improvements, refetch: refetchImprovements } = trpc.autoImprovement.listImprovements.useQuery(
    undefined,
    { enabled: creatorCheck?.isCreator === true }
  );

  // Obtener mejora seleccionada
  const { data: currentImprovement } = trpc.autoImprovement.getImprovement.useQuery(
    { id: selectedImprovement! },
    { enabled: selectedImprovement !== null }
  );

  // Obtener logs de mejora seleccionada
  const { data: logs } = trpc.autoImprovement.getLogs.useQuery(
    { improvementId: selectedImprovement! },
    { enabled: selectedImprovement !== null }
  );

  // Mutations
  const interpretMutation = trpc.autoImprovement.interpretCommand.useMutation({
    onSuccess: () => {
      setCommand('');
      refetchImprovements();
    }
  });

  const executeMutation = trpc.autoImprovement.executePlan.useMutation({
    onSuccess: () => {
      refetchImprovements();
    }
  });

  const rollbackMutation = trpc.autoImprovement.rollback.useMutation({
    onSuccess: () => {
      refetchImprovements();
    }
  });

  // Si está verificando, mostrar loading
  if (checkingCreator) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Clock className="w-12 h-12 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Verificando permisos...</p>
        </div>
      </div>
    );
  }

  // Si no es el creador, mostrar acceso denegado
  if (!creatorCheck?.isCreator) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="max-w-md">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Shield className="w-6 h-6 text-destructive" />
              <CardTitle>Acceso Denegado</CardTitle>
            </div>
            <CardDescription>
              Solo el creador de Noa puede acceder al Panel de Auto-Mejora
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Este panel está restringido exclusivamente al propietario del sistema.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleInterpretCommand = async () => {
    if (command.trim().length < 10) {
      alert('El comando debe tener al menos 10 caracteres');
      return;
    }

    try {
      await interpretMutation.mutateAsync({ command });
    } catch (error) {
      console.error('Error interpretando comando:', error);
    }
  };

  const handleExecutePlan = async (improvementId: number) => {
    if (!confirm('¿Estás seguro de que deseas ejecutar esta mejora? Los cambios se aplicarán al código.')) {
      return;
    }

    try {
      await executeMutation.mutateAsync({ improvementId });
    } catch (error) {
      console.error('Error ejecutando plan:', error);
    }
  };

  const handleRollback = async (improvementId: number) => {
    if (!confirm('¿Estás seguro de que deseas revertir esta mejora?')) {
      return;
    }

    try {
      await rollbackMutation.mutateAsync({ improvementId });
    } catch (error) {
      console.error('Error haciendo rollback:', error);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'processing':
        return <Clock className="w-4 h-4 text-blue-500 animate-spin" />;
      case 'rolled_back':
        return <RotateCcw className="w-4 h-4 text-orange-500" />;
      default:
        return <Clock className="w-4 h-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-500/10 text-green-500';
      case 'failed':
        return 'bg-red-500/10 text-red-500';
      case 'processing':
        return 'bg-blue-500/10 text-blue-500';
      case 'rolled_back':
        return 'bg-orange-500/10 text-orange-500';
      default:
        return 'bg-gray-500/10 text-gray-500';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'bg-red-500/10 text-red-500';
      case 'high':
        return 'bg-orange-500/10 text-orange-500';
      case 'medium':
        return 'bg-yellow-500/10 text-yellow-500';
      default:
        return 'bg-gray-500/10 text-gray-500';
    }
  };

  return (
    <div className="container mx-auto py-8">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <Sparkles className="w-8 h-8 text-primary" />
          <h1 className="text-3xl font-bold">Panel de Auto-Mejora</h1>
        </div>
        <p className="text-muted-foreground">
          Sistema exclusivo del creador para mejorar Noa con comandos en lenguaje natural
        </p>
      </div>

      <Tabs defaultValue="command" className="space-y-6">
        <TabsList>
          <TabsTrigger value="command">
            <Zap className="w-4 h-4 mr-2" />
            Nuevo Comando
          </TabsTrigger>
          <TabsTrigger value="history">
            <FileCode className="w-4 h-4 mr-2" />
            Historial
          </TabsTrigger>
        </TabsList>

        <TabsContent value="command" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Dar Orden de Mejora</CardTitle>
              <CardDescription>
                Escribe en lenguaje natural qué quieres mejorar en Noa. La IA interpretará tu orden y generará un plan de ejecución.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Comando
                </label>
                <Textarea
                  value={command}
                  onChange={(e) => setCommand(e.target.value)}
                  placeholder="Ejemplo: Mejora el análisis SEO para que use datos reales de IA en lugar de datos simulados"
                  rows={4}
                  className="resize-none"
                />
                <p className="text-xs text-muted-foreground mt-2">
                  Mínimo 10 caracteres. Sé específico sobre qué quieres mejorar.
                </p>
              </div>

              <Button
                onClick={handleInterpretCommand}
                disabled={interpretMutation.isPending || command.trim().length < 10}
                className="w-full"
              >
                {interpretMutation.isPending ? (
                  <>
                    <Clock className="w-4 h-4 mr-2 animate-spin" />
                    Interpretando...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Interpretar y Generar Plan
                  </>
                )}
              </Button>

              {interpretMutation.isError && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    {interpretMutation.error.message}
                  </AlertDescription>
                </Alert>
              )}

              {interpretMutation.isSuccess && (
                <Alert>
                  <CheckCircle2 className="h-4 w-4" />
                  <AlertDescription>
                    Plan generado exitosamente. Ve al historial para revisarlo y ejecutarlo.
                  </AlertDescription>
                </Alert>
              )}

              <div className="border-t pt-4">
                <h3 className="text-sm font-medium mb-2">Ejemplos de comandos:</h3>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• "Mejora el análisis SEO para que use datos reales"</li>
                  <li>• "Optimiza la velocidad de carga del dashboard"</li>
                  <li>• "Agrega exportación de reportes a Excel"</li>
                  <li>• "Corrige el error de datos N/A en SEO Analysis"</li>
                  <li>• "Implementa autenticación de dos factores"</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="space-y-6">
          <div className="grid gap-4">
            {!improvements || improvements.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <FileCode className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground">
                    No hay mejoras registradas aún
                  </p>
                </CardContent>
              </Card>
            ) : (
              improvements.map((improvement) => (
                <Card key={improvement.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          {getStatusIcon(improvement.status)}
                          <CardTitle className="text-lg">{improvement.command}</CardTitle>
                        </div>
                        <CardDescription>{improvement.interpretation}</CardDescription>
                      </div>
                      <div className="flex gap-2">
                        <Badge className={getStatusColor(improvement.status)}>
                          {improvement.status}
                        </Badge>
                        <Badge className={getPriorityColor(improvement.priority || 'medium')}>
                          {improvement.priority}
                        </Badge>
                        <Badge variant="outline">{improvement.category}</Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Tiempo Estimado</p>
                        <p className="font-medium">{improvement.estimatedTime} min</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Archivos Afectados</p>
                        <p className="font-medium">
                          {Array.isArray(improvement.filesAffected) 
                            ? improvement.filesAffected.length 
                            : 0} archivos
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Creado</p>
                        <p className="font-medium">
                          {new Date(improvement.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    {improvement.errorMessage && (
                      <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertDescription>{improvement.errorMessage}</AlertDescription>
                      </Alert>
                    )}

                    <div className="flex gap-2">
                      {improvement.status === 'pending' && (
                        <Button
                          onClick={() => handleExecutePlan(improvement.id)}
                          disabled={executeMutation.isPending}
                          size="sm"
                        >
                          <Play className="w-4 h-4 mr-2" />
                          Ejecutar Plan
                        </Button>
                      )}
                      
                      {improvement.status === 'completed' && (
                        <Button
                          onClick={() => handleRollback(improvement.id)}
                          disabled={rollbackMutation.isPending}
                          variant="outline"
                          size="sm"
                        >
                          <RotateCcw className="w-4 h-4 mr-2" />
                          Revertir
                        </Button>
                      )}

                      <Button
                        onClick={() => setSelectedImprovement(improvement.id)}
                        variant="outline"
                        size="sm"
                      >
                        Ver Detalles
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>

          {/* Modal de detalles */}
          {selectedImprovement && currentImprovement && (
            <Card className="fixed inset-4 z-50 overflow-auto">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle>Detalles de Mejora #{currentImprovement.id}</CardTitle>
                    <CardDescription>{currentImprovement.interpretation}</CardDescription>
                  </div>
                  <Button
                    onClick={() => setSelectedImprovement(null)}
                    variant="ghost"
                    size="sm"
                  >
                    Cerrar
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {currentImprovement.executionPlan && typeof currentImprovement.executionPlan === 'object' && 'steps' in currentImprovement.executionPlan && Array.isArray((currentImprovement.executionPlan as any).steps) ? (
                  <div>
                    <h3 className="font-semibold mb-3">Plan de Ejecución</h3>
                    <div className="space-y-3">
                      {(currentImprovement.executionPlan as any).steps.map((step: any, index: number) => (
                        <div key={index} className="border-l-2 border-primary pl-4">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="outline">{step.stepNumber}</Badge>
                            <Badge>{step.action}</Badge>
                            <span className="text-sm font-medium">{step.file}</span>
                          </div>
                          <p className="text-sm text-muted-foreground">{step.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                {/* Logs */}
                {logs && logs.length > 0 && (
                  <div>
                    <h3 className="font-semibold mb-3">Logs de Ejecución</h3>
                    <div className="space-y-2">
                      {logs.map((log) => (
                        <div key={log.id} className="flex items-start gap-2 text-sm">
                          {log.logType === 'error' && <XCircle className="w-4 h-4 text-red-500 mt-0.5" />}
                          {log.logType === 'success' && <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5" />}
                          {log.logType === 'warning' && <AlertTriangle className="w-4 h-4 text-yellow-500 mt-0.5" />}
                          {log.logType === 'info' && <Clock className="w-4 h-4 text-blue-500 mt-0.5" />}
                          <div className="flex-1">
                            <p>{log.message}</p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(log.timestamp).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
