/**
 * Panel de Despliegue - Gestión del servidor en hosting propio
 */

import { useState, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/_core/trpc";
import {
  Server,
  GitBranch,
  RefreshCw,
  Play,
  Terminal,
  Database,
  Package,
  Hammer,
  History,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Clock,
  Cpu,
  HardDrive,
  Zap,
  Activity,
} from "lucide-react";

// Formateo de bytes
function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

// Formateo de duración
function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.floor(ms / 60000)}m ${Math.floor((ms % 60000) / 1000)}s`;
}

// Formateo de uptime
function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export default function Deployment() {
  const [activeTab, setActiveTab] = useState<
    "status" | "deploy" | "logs" | "history"
  >("status");
  const [selectedProcess, setSelectedProcess] = useState<string>("");
  const [commandOutput, setCommandOutput] = useState<string>("");
  const [isDeploying, setIsDeploying] = useState(false);

  // Queries
  const { data: serverStatus, refetch: refetchStatus } =
    trpc.deployment.getStatus.useQuery(undefined, {
      refetchInterval: 30000,
    });

  const { data: gitStatus, refetch: refetchGit } =
    trpc.deployment.getGitStatus.useQuery(undefined, {
      refetchInterval: 60000,
    });

  const { data: healthCheck, refetch: refetchHealth } =
    trpc.deployment.healthCheck.useQuery();

  const { data: deployHistory } = trpc.deployment.getHistory.useQuery();

  const { data: processLogs, refetch: refetchLogs } =
    trpc.deployment.getLogs.useQuery(
      { processName: selectedProcess || "noa", lines: 100 },
      { enabled: activeTab === "logs" }
    );

  // Mutations
  const gitPull = trpc.deployment.gitPull.useMutation({
    onSuccess: () => {
      refetchGit();
      refetchStatus();
    },
  });

  const installDeps = trpc.deployment.installDependencies.useMutation();
  const runMigrations = trpc.deployment.runMigrations.useMutation();
  const build = trpc.deployment.build.useMutation();
  const restartServices = trpc.deployment.restartServices.useMutation({
    onSuccess: () => refetchStatus(),
  });
  const fullDeploy = trpc.deployment.fullDeploy.useMutation({
    onSuccess: () => {
      refetchStatus();
      refetchGit();
      refetchHealth();
      setIsDeploying(false);
    },
    onError: () => setIsDeploying(false),
  });

  const runCommand = trpc.deployment.runCommand.useMutation({
    onSuccess: (data) => setCommandOutput(data.output),
  });

  // Auto-select first PM2 process
  useEffect(() => {
    if (serverStatus?.pm2Processes?.length && !selectedProcess) {
      setSelectedProcess(serverStatus.pm2Processes[0].name);
    }
  }, [serverStatus, selectedProcess]);

  const handleFullDeploy = () => {
    if (
      confirm(
        "Esto ejecutara: Git Pull -> Instalar Deps -> Migraciones -> Build -> Reiniciar. Continuar?"
      )
    ) {
      setIsDeploying(true);
      fullDeploy.mutate();
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-slate-200 flex items-center gap-2">
              <Server className="w-6 h-6 text-blue-400" />
              Panel de Despliegue
            </h1>
            <p className="text-slate-400 mt-1">
              Gestiona el servidor y despliega cambios
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => {
                refetchStatus();
                refetchGit();
                refetchHealth();
              }}
              className="px-3 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-slate-300 flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Actualizar
            </button>
            <button
              onClick={handleFullDeploy}
              disabled={isDeploying || fullDeploy.isPending}
              className="px-4 py-2 bg-green-600 hover:bg-green-500 disabled:bg-green-800 disabled:cursor-not-allowed rounded-lg text-white flex items-center gap-2"
            >
              {isDeploying ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Desplegando...
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  Despliegue Completo
                </>
              )}
            </button>
          </div>
        </div>

        {/* Health Check Banner */}
        {healthCheck && (
          <div
            className={`p-4 rounded-lg ${
              healthCheck.healthy
                ? "bg-green-900/30 border border-green-700"
                : "bg-red-900/30 border border-red-700"
            }`}
          >
            <div className="flex items-center gap-4 flex-wrap">
              {healthCheck.checks.map((check) => (
                <div key={check.name} className="flex items-center gap-2">
                  {check.ok ? (
                    <CheckCircle className="w-4 h-4 text-green-400" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-400" />
                  )}
                  <span className="text-slate-300 text-sm">
                    {check.name}: {check.message}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 border-b border-slate-700 pb-2">
          {[
            { id: "status", label: "Estado", icon: Activity },
            { id: "deploy", label: "Desplegar", icon: Hammer },
            { id: "logs", label: "Logs", icon: Terminal },
            { id: "history", label: "Historial", icon: History },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2 rounded-t-lg flex items-center gap-2 transition-colors ${
                activeTab === tab.id
                  ? "bg-slate-700 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="bg-slate-800 rounded-xl p-6">
          {/* Status Tab */}
          {activeTab === "status" && serverStatus && (
            <div className="space-y-6">
              {/* Server Info Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-slate-700/50 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-slate-400 mb-2">
                    <Server className="w-4 h-4" />
                    Servidor
                  </div>
                  <div className="text-lg font-semibold text-slate-200">
                    {serverStatus.hostname}
                  </div>
                  <div className="text-sm text-slate-400">
                    {serverStatus.platform}
                  </div>
                  <div className="text-sm text-slate-400">
                    Node {serverStatus.nodeVersion}
                  </div>
                </div>

                <div className="bg-slate-700/50 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-slate-400 mb-2">
                    <Clock className="w-4 h-4" />
                    Uptime
                  </div>
                  <div className="text-lg font-semibold text-slate-200">
                    {formatUptime(serverStatus.uptime)}
                  </div>
                  <div className="text-sm text-slate-400">
                    Load: {serverStatus.loadAverage.map((l) => l.toFixed(2)).join(", ")}
                  </div>
                </div>

                <div className="bg-slate-700/50 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-slate-400 mb-2">
                    <Cpu className="w-4 h-4" />
                    Memoria
                  </div>
                  <div className="text-lg font-semibold text-slate-200">
                    {serverStatus.memory.percentUsed.toFixed(1)}% usado
                  </div>
                  <div className="text-sm text-slate-400">
                    {formatBytes(serverStatus.memory.used)} /{" "}
                    {formatBytes(serverStatus.memory.total)}
                  </div>
                  <div className="mt-2 h-2 bg-slate-600 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${
                        serverStatus.memory.percentUsed > 80
                          ? "bg-red-500"
                          : serverStatus.memory.percentUsed > 60
                          ? "bg-yellow-500"
                          : "bg-green-500"
                      }`}
                      style={{ width: `${serverStatus.memory.percentUsed}%` }}
                    />
                  </div>
                </div>

                {serverStatus.disk && (
                  <div className="bg-slate-700/50 rounded-lg p-4">
                    <div className="flex items-center gap-2 text-slate-400 mb-2">
                      <HardDrive className="w-4 h-4" />
                      Disco
                    </div>
                    <div className="text-lg font-semibold text-slate-200">
                      {serverStatus.disk.percentUsed.toFixed(1)}% usado
                    </div>
                    <div className="text-sm text-slate-400">
                      {formatBytes(serverStatus.disk.used)} /{" "}
                      {formatBytes(serverStatus.disk.total)}
                    </div>
                    <div className="mt-2 h-2 bg-slate-600 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${
                          serverStatus.disk.percentUsed > 80
                            ? "bg-red-500"
                            : serverStatus.disk.percentUsed > 60
                            ? "bg-yellow-500"
                            : "bg-green-500"
                        }`}
                        style={{ width: `${serverStatus.disk.percentUsed}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Git Status */}
              {gitStatus && (
                <div className="bg-slate-700/50 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2 text-slate-300">
                      <GitBranch className="w-5 h-5 text-purple-400" />
                      <span className="font-semibold">Git Status</span>
                    </div>
                    <button
                      onClick={() => gitPull.mutate()}
                      disabled={gitPull.isPending}
                      className="px-3 py-1 bg-purple-600 hover:bg-purple-500 disabled:bg-purple-800 rounded text-sm text-white flex items-center gap-1"
                    >
                      {gitPull.isPending ? (
                        <RefreshCw className="w-3 h-3 animate-spin" />
                      ) : (
                        <GitBranch className="w-3 h-3" />
                      )}
                      Git Pull
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <div className="text-slate-400 text-sm">Rama</div>
                      <div className="text-slate-200 font-mono">
                        {gitStatus.branch}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400 text-sm">Estado</div>
                      <div className="flex items-center gap-2">
                        {gitStatus.behind > 0 && (
                          <span className="text-yellow-400">
                            {gitStatus.behind} commits atras
                          </span>
                        )}
                        {gitStatus.ahead > 0 && (
                          <span className="text-green-400">
                            {gitStatus.ahead} commits adelante
                          </span>
                        )}
                        {gitStatus.hasChanges && (
                          <span className="text-orange-400">
                            Cambios locales
                          </span>
                        )}
                        {!gitStatus.behind && !gitStatus.ahead && !gitStatus.hasChanges && (
                          <span className="text-green-400">Actualizado</span>
                        )}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400 text-sm">Ultimo commit</div>
                      <div className="text-slate-200 font-mono text-sm">
                        {gitStatus.lastCommit.hash}:{" "}
                        {gitStatus.lastCommit.message.substring(0, 50)}...
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* PM2 Processes */}
              <div className="bg-slate-700/50 rounded-lg p-4">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2 text-slate-300">
                    <Activity className="w-5 h-5 text-blue-400" />
                    <span className="font-semibold">Procesos PM2</span>
                  </div>
                  <button
                    onClick={() => restartServices.mutate({})}
                    disabled={restartServices.isPending}
                    className="px-3 py-1 bg-orange-600 hover:bg-orange-500 disabled:bg-orange-800 rounded text-sm text-white flex items-center gap-1"
                  >
                    {restartServices.isPending ? (
                      <RefreshCw className="w-3 h-3 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3 h-3" />
                    )}
                    Reiniciar Todo
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-slate-400 border-b border-slate-600">
                        <th className="text-left py-2">Nombre</th>
                        <th className="text-left py-2">Estado</th>
                        <th className="text-left py-2">CPU</th>
                        <th className="text-left py-2">Memoria</th>
                        <th className="text-left py-2">Uptime</th>
                        <th className="text-left py-2">Reinicios</th>
                        <th className="text-left py-2">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {serverStatus.pm2Processes.map((process) => (
                        <tr key={process.id} className="border-b border-slate-700">
                          <td className="py-2 text-slate-200">{process.name}</td>
                          <td className="py-2">
                            <span
                              className={`px-2 py-1 rounded text-xs ${
                                process.status === "online"
                                  ? "bg-green-900/50 text-green-400"
                                  : "bg-red-900/50 text-red-400"
                              }`}
                            >
                              {process.status}
                            </span>
                          </td>
                          <td className="py-2 text-slate-300">{process.cpu}%</td>
                          <td className="py-2 text-slate-300">
                            {formatBytes(process.memory)}
                          </td>
                          <td className="py-2 text-slate-300">
                            {formatUptime(process.uptime / 1000)}
                          </td>
                          <td className="py-2 text-slate-300">{process.restarts}</td>
                          <td className="py-2">
                            <button
                              onClick={() =>
                                restartServices.mutate({ processName: process.name })
                              }
                              className="text-blue-400 hover:text-blue-300 text-xs"
                            >
                              Reiniciar
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Deploy Tab */}
          {activeTab === "deploy" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Git Pull */}
                <div className="bg-slate-700/50 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <GitBranch className="w-5 h-5 text-purple-400" />
                    <span className="font-semibold text-slate-200">Git Pull</span>
                  </div>
                  <p className="text-slate-400 text-sm mb-4">
                    Descarga los ultimos cambios del repositorio
                  </p>
                  <button
                    onClick={() => gitPull.mutate()}
                    disabled={gitPull.isPending}
                    className="w-full px-4 py-2 bg-purple-600 hover:bg-purple-500 disabled:bg-purple-800 rounded-lg text-white flex items-center justify-center gap-2"
                  >
                    {gitPull.isPending ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                    Ejecutar
                  </button>
                  {gitPull.data && (
                    <div
                      className={`mt-2 text-sm ${
                        gitPull.data.success ? "text-green-400" : "text-red-400"
                      }`}
                    >
                      {gitPull.data.message}
                    </div>
                  )}
                </div>

                {/* Install Dependencies */}
                <div className="bg-slate-700/50 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Package className="w-5 h-5 text-blue-400" />
                    <span className="font-semibold text-slate-200">
                      Dependencias
                    </span>
                  </div>
                  <p className="text-slate-400 text-sm mb-4">
                    Instala o actualiza las dependencias del proyecto
                  </p>
                  <button
                    onClick={() => installDeps.mutate()}
                    disabled={installDeps.isPending}
                    className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 rounded-lg text-white flex items-center justify-center gap-2"
                  >
                    {installDeps.isPending ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                    Ejecutar
                  </button>
                  {installDeps.data && (
                    <div
                      className={`mt-2 text-sm ${
                        installDeps.data.success ? "text-green-400" : "text-red-400"
                      }`}
                    >
                      {installDeps.data.message} ({formatDuration(installDeps.data.duration)})
                    </div>
                  )}
                </div>

                {/* Database Migrations */}
                <div className="bg-slate-700/50 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Database className="w-5 h-5 text-green-400" />
                    <span className="font-semibold text-slate-200">
                      Migraciones BD
                    </span>
                  </div>
                  <p className="text-slate-400 text-sm mb-4">
                    Ejecuta las migraciones de base de datos
                  </p>
                  <button
                    onClick={() => runMigrations.mutate()}
                    disabled={runMigrations.isPending}
                    className="w-full px-4 py-2 bg-green-600 hover:bg-green-500 disabled:bg-green-800 rounded-lg text-white flex items-center justify-center gap-2"
                  >
                    {runMigrations.isPending ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                    Ejecutar
                  </button>
                  {runMigrations.data && (
                    <div
                      className={`mt-2 text-sm ${
                        runMigrations.data.success ? "text-green-400" : "text-red-400"
                      }`}
                    >
                      {runMigrations.data.message}
                    </div>
                  )}
                </div>

                {/* Build */}
                <div className="bg-slate-700/50 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Hammer className="w-5 h-5 text-orange-400" />
                    <span className="font-semibold text-slate-200">Build</span>
                  </div>
                  <p className="text-slate-400 text-sm mb-4">
                    Compila el proyecto para produccion
                  </p>
                  <button
                    onClick={() => build.mutate()}
                    disabled={build.isPending}
                    className="w-full px-4 py-2 bg-orange-600 hover:bg-orange-500 disabled:bg-orange-800 rounded-lg text-white flex items-center justify-center gap-2"
                  >
                    {build.isPending ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                    Ejecutar
                  </button>
                  {build.data && (
                    <div
                      className={`mt-2 text-sm ${
                        build.data.success ? "text-green-400" : "text-red-400"
                      }`}
                    >
                      {build.data.message} ({formatDuration(build.data.duration)})
                    </div>
                  )}
                </div>

                {/* Restart Services */}
                <div className="bg-slate-700/50 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <RefreshCw className="w-5 h-5 text-red-400" />
                    <span className="font-semibold text-slate-200">
                      Reiniciar
                    </span>
                  </div>
                  <p className="text-slate-400 text-sm mb-4">
                    Reinicia todos los servicios PM2
                  </p>
                  <button
                    onClick={() => restartServices.mutate({})}
                    disabled={restartServices.isPending}
                    className="w-full px-4 py-2 bg-red-600 hover:bg-red-500 disabled:bg-red-800 rounded-lg text-white flex items-center justify-center gap-2"
                  >
                    {restartServices.isPending ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                    Ejecutar
                  </button>
                  {restartServices.data && (
                    <div
                      className={`mt-2 text-sm ${
                        restartServices.data.success
                          ? "text-green-400"
                          : "text-red-400"
                      }`}
                    >
                      {restartServices.data.message}
                    </div>
                  )}
                </div>

                {/* Full Deploy */}
                <div className="bg-slate-700/50 rounded-lg p-4 border-2 border-green-600">
                  <div className="flex items-center gap-2 mb-3">
                    <Zap className="w-5 h-5 text-green-400" />
                    <span className="font-semibold text-slate-200">
                      Despliegue Completo
                    </span>
                  </div>
                  <p className="text-slate-400 text-sm mb-4">
                    Pull + Deps + Migrate + Build + Restart
                  </p>
                  <button
                    onClick={handleFullDeploy}
                    disabled={fullDeploy.isPending || isDeploying}
                    className="w-full px-4 py-2 bg-green-600 hover:bg-green-500 disabled:bg-green-800 rounded-lg text-white flex items-center justify-center gap-2"
                  >
                    {fullDeploy.isPending || isDeploying ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Zap className="w-4 h-4" />
                    )}
                    Desplegar Todo
                  </button>
                </div>
              </div>

              {/* Full Deploy Progress */}
              {fullDeploy.data && (
                <div className="bg-slate-700/50 rounded-lg p-4 mt-4">
                  <h3 className="font-semibold text-slate-200 mb-4">
                    Resultado del Despliegue ({formatDuration(fullDeploy.data.totalDuration)})
                  </h3>
                  <div className="space-y-2">
                    {fullDeploy.data.steps.map((step, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-3 text-sm"
                      >
                        {step.result.success ? (
                          <CheckCircle className="w-5 h-5 text-green-400" />
                        ) : (
                          <XCircle className="w-5 h-5 text-red-400" />
                        )}
                        <span className="text-slate-300 w-40">{step.name}</span>
                        <span
                          className={
                            step.result.success ? "text-green-400" : "text-red-400"
                          }
                        >
                          {step.result.message}
                        </span>
                        <span className="text-slate-500">
                          ({formatDuration(step.result.duration)})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Logs Tab */}
          {activeTab === "logs" && (
            <div className="space-y-4">
              <div className="flex gap-4 items-center">
                <select
                  value={selectedProcess}
                  onChange={(e) => setSelectedProcess(e.target.value)}
                  className="bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-slate-200"
                >
                  {serverStatus?.pm2Processes.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => refetchLogs()}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-slate-300 flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Actualizar
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div>
                  <h3 className="text-slate-300 font-semibold mb-2">Logs</h3>
                  <pre className="bg-slate-900 rounded-lg p-4 text-sm text-green-400 font-mono overflow-auto max-h-96">
                    {processLogs?.logs || "Sin logs disponibles"}
                  </pre>
                </div>
                <div>
                  <h3 className="text-slate-300 font-semibold mb-2">Errores</h3>
                  <pre className="bg-slate-900 rounded-lg p-4 text-sm text-red-400 font-mono overflow-auto max-h-96">
                    {processLogs?.errors || "Sin errores"}
                  </pre>
                </div>
              </div>

              {/* Quick Commands */}
              <div className="mt-6">
                <h3 className="text-slate-300 font-semibold mb-3">
                  Comandos Rapidos
                </h3>
                <div className="flex flex-wrap gap-2">
                  {[
                    "pm2 status",
                    "git status",
                    "git log -5 --oneline",
                    "df -h",
                    "free -h",
                    "uptime",
                  ].map((cmd) => (
                    <button
                      key={cmd}
                      onClick={() => runCommand.mutate({ command: cmd as any })}
                      disabled={runCommand.isPending}
                      className="px-3 py-1 bg-slate-700 hover:bg-slate-600 rounded text-sm text-slate-300 font-mono"
                    >
                      {cmd}
                    </button>
                  ))}
                </div>
                {commandOutput && (
                  <pre className="mt-4 bg-slate-900 rounded-lg p-4 text-sm text-slate-300 font-mono overflow-auto max-h-64">
                    {commandOutput}
                  </pre>
                )}
              </div>
            </div>
          )}

          {/* History Tab */}
          {activeTab === "history" && (
            <div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-slate-400 border-b border-slate-600">
                    <th className="text-left py-3">Fecha</th>
                    <th className="text-left py-3">Tipo</th>
                    <th className="text-left py-3">Estado</th>
                    <th className="text-left py-3">Mensaje</th>
                    <th className="text-left py-3">Duracion</th>
                  </tr>
                </thead>
                <tbody>
                  {deployHistory?.map((entry, index) => (
                    <tr key={index} className="border-b border-slate-700">
                      <td className="py-3 text-slate-300">
                        {new Date(entry.timestamp).toLocaleString()}
                      </td>
                      <td className="py-3">
                        <span className="px-2 py-1 bg-slate-600 rounded text-xs text-slate-200">
                          {entry.type}
                        </span>
                      </td>
                      <td className="py-3">
                        {entry.success ? (
                          <span className="flex items-center gap-1 text-green-400">
                            <CheckCircle className="w-4 h-4" />
                            Exitoso
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-red-400">
                            <XCircle className="w-4 h-4" />
                            Fallido
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-slate-300">{entry.message}</td>
                      <td className="py-3 text-slate-400">
                        {formatDuration(entry.duration)}
                      </td>
                    </tr>
                  ))}
                  {(!deployHistory || deployHistory.length === 0) && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        No hay historial de despliegues
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
