import { useState, useRef } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { Mic, Square, Upload, Loader2, FileAudio, Play, Pause } from "lucide-react";
import { toast } from "sonner";
import { Streamdown } from "streamdown";

export default function VoiceRecognition() {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<number | undefined>();
  const [selectedLanguage, setSelectedLanguage] = useState<string>("es");
  const [sentimentResult, setSentimentResult] = useState<any>(null);
  const [isAnalyzingSentiment, setIsAnalyzingSentiment] = useState(false);
  const [selectedTranscription, setSelectedTranscription] = useState<any>(null);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: projects } = trpc.projects.list.useQuery();
  const { data: recognitions, refetch: refetchRecognitions } = trpc.voice.list.useQuery();

  const analyzeSentimentMutation = trpc.sentiment.analyze.useMutation();

  const transcribeMutation = trpc.voice.transcribe.useMutation({
    onSuccess: (data) => {
      toast.success("Transcripción completada");
      refetchRecognitions();
      setAudioBlob(null);
      setAudioUrl(null);
    },
    onError: (error) => {
      toast.error(error.message || "Error al transcribir audio");
    },
  });

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      toast.info("Grabación iniciada");
    } catch (error) {
      toast.error("Error al acceder al micrófono");
      console.error(error);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      toast.info("Grabación detenida");
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Check file size (16MB limit)
      const sizeMB = file.size / (1024 * 1024);
      if (sizeMB > 16) {
        toast.error(`El archivo es demasiado grande (${sizeMB.toFixed(2)}MB). Máximo: 16MB`);
        return;
      }

      setAudioBlob(file);
      setAudioUrl(URL.createObjectURL(file));
      toast.success("Archivo cargado");
    }
  };

  const handleTranscribe = async () => {
    if (!audioBlob) {
      toast.error("No hay audio para transcribir");
      return;
    }

    try {
      // Upload to S3 first
      const formData = new FormData();
      formData.append("file", audioBlob, `audio-${Date.now()}.webm`);

      // Use storage helper to upload
      const uploadResponse = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!uploadResponse.ok) {
        throw new Error("Error al subir el audio");
      }

      const { url } = await uploadResponse.json();

      // Transcribe
      transcribeMutation.mutate({
        audioUrl: url,
        fileName: `audio-${Date.now()}.webm`,
        projectId: selectedProjectId,
        language: selectedLanguage,
      });
    } catch (error) {
      toast.error("Error al procesar el audio");
      console.error(error);
    }
  };

  const togglePlayPause = () => {
    if (!audioPlayerRef.current) return;

    if (isPlaying) {
      audioPlayerRef.current.pause();
      setIsPlaying(false);
    } else {
      audioPlayerRef.current.play();
      setIsPlaying(true);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Reconocimiento de Voz</h1>
          <p className="text-muted-foreground mt-1">
            Graba o sube audio para transcribir con Whisper AI
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recording/Upload Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">Grabar o Subir Audio</CardTitle>
              <CardDescription>
                Graba desde tu micrófono o sube un archivo de audio
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Recording Controls */}
              <div className="flex gap-3">
                {!isRecording ? (
                  <Button onClick={startRecording} className="flex-1" variant="default">
                    <Mic className="mr-2 h-4 w-4" />
                    Iniciar Grabación
                  </Button>
                ) : (
                  <Button onClick={stopRecording} className="flex-1" variant="destructive">
                    <Square className="mr-2 h-4 w-4" />
                    Detener Grabación
                  </Button>
                )}
                
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  variant="outline"
                  className="flex-1"
                >
                  <Upload className="mr-2 h-4 w-4" />
                  Subir Archivo
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>

              {/* Audio Player */}
              {audioUrl && (
                <div className="space-y-3">
                  <div className="flex items-center gap-3 p-4 bg-muted rounded-lg">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={togglePlayPause}
                    >
                      {isPlaying ? (
                        <Pause className="h-5 w-5" />
                      ) : (
                        <Play className="h-5 w-5" />
                      )}
                    </Button>
                    <audio
                      ref={audioPlayerRef}
                      src={audioUrl}
                      onEnded={() => setIsPlaying(false)}
                      className="flex-1"
                      controls
                    />
                  </div>
                </div>
              )}

              {/* Configuration */}
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label>Idioma (opcional)</Label>
                  <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="es">Español</SelectItem>
                      <SelectItem value="en">Inglés</SelectItem>
                      <SelectItem value="fr">Francés</SelectItem>
                      <SelectItem value="de">Alemán</SelectItem>
                      <SelectItem value="it">Italiano</SelectItem>
                      <SelectItem value="pt">Portugués</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {projects && projects.length > 0 && (
                  <div className="space-y-2">
                    <Label>Proyecto (opcional)</Label>
                    <Select
                      value={selectedProjectId?.toString() || "none"}
                      onValueChange={(v) => setSelectedProjectId(v === "none" ? undefined : parseInt(v))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Sin proyecto" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Sin proyecto</SelectItem>
                        {projects.map((project) => (
                          <SelectItem key={project.id} value={project.id.toString()}>
                            {project.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              {/* Transcribe Button */}
              <Button
                onClick={handleTranscribe}
                disabled={!audioBlob || transcribeMutation.isPending}
                className="w-full"
              >
                {transcribeMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Transcribir Audio
              </Button>
            </CardContent>
          </Card>

          {/* Transcriptions History */}
          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">Transcripciones Recientes</CardTitle>
              <CardDescription>
                Historial de tus transcripciones
              </CardDescription>
            </CardHeader>
            <CardContent>
              {recognitions && recognitions.length > 0 ? (
                <div className="space-y-3 max-h-[500px] overflow-y-auto">
                  {recognitions.map((recognition) => (
                    <Card key={recognition.id} className="border-border">
                      <CardContent className="pt-4">
                        <div className="flex items-start gap-3">
                          <FileAudio className="h-5 w-5 text-primary flex-shrink-0 mt-1" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-foreground mb-1">
                              {recognition.fileName || "Audio sin nombre"}
                            </p>
                            {recognition.transcription ? (
                              <div className="prose prose-sm dark:prose-invert max-w-none">
                                <Streamdown>{recognition.transcription}</Streamdown>
                              </div>
                            ) : (
                              <p className="text-sm text-muted-foreground">
                                {recognition.status === "processing" ? "Procesando..." : "Error en transcripción"}
                              </p>
                            )}
                            {recognition.language && (
                              <p className="text-xs text-muted-foreground mt-2">
                                Idioma: {recognition.language}
                              </p>
                            )}
                            {recognition.transcription && (
                              <div className="mt-3">
                                <Button
                                  variant="default"
                                  size="sm"
                                  onClick={async () => {
                                    if (!selectedProjectId) {
                                      toast.error("Selecciona un proyecto primero");
                                      return;
                                    }
                                    setSelectedTranscription(recognition);
                                    setIsAnalyzingSentiment(true);
                                    setSentimentResult(null);
                                    try {
                                      const sentiment = await analyzeSentimentMutation.mutateAsync({
                                        projectId: selectedProjectId,
                                        sourceType: 'transcription',
                                        sourceId: recognition.id,
                                        content: recognition.transcription!,
                                      });
                                      setSentimentResult(sentiment);
                                      toast.success('Análisis completado');
                                    } catch (error: any) {
                                      toast.error(error.message || 'Error al analizar');
                                    } finally {
                                      setIsAnalyzingSentiment(false);
                                    }
                                  }}
                                  disabled={isAnalyzingSentiment}
                                >
                                  {isAnalyzingSentiment && selectedTranscription?.id === recognition.id ? (
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                  ) : (
                                    <FileAudio className="w-4 h-4 mr-2" />
                                  )}
                                  Analizar Sentimiento
                                </Button>
                              </div>
                            )}
                            {sentimentResult && selectedTranscription?.id === recognition.id && (
                              <div className="mt-4 p-4 bg-muted/30 rounded-lg space-y-3">
                                <h4 className="font-semibold">Análisis de Sentimientos</h4>
                                <div className="grid grid-cols-2 gap-3">
                                  <div>
                                    <Label>Sentimiento</Label>
                                    <p className="text-lg font-bold capitalize">{sentimentResult.sentiment}</p>
                                  </div>
                                  <div>
                                    <Label>Confianza</Label>
                                    <p className="text-lg font-bold">{(sentimentResult.confidence * 100).toFixed(1)}%</p>
                                  </div>
                                </div>
                                {sentimentResult.emotions && (
                                  <div>
                                    <Label>Emociones</Label>
                                    <div className="flex flex-wrap gap-2 mt-1">
                                      {Object.entries(sentimentResult.emotions).map(([emotion, score]: [string, any]) => (
                                        <span key={emotion} className="px-2 py-1 bg-primary/10 text-primary rounded text-xs">
                                          {emotion}: {(score * 100).toFixed(0)}%
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                )}
                                {sentimentResult.keywords && sentimentResult.keywords.length > 0 && (
                                  <div>
                                    <Label>Palabras Clave</Label>
                                    <div className="flex flex-wrap gap-2 mt-1">
                                      {sentimentResult.keywords.map((keyword: string, idx: number) => (
                                        <span key={idx} className="px-2 py-1 bg-secondary text-secondary-foreground rounded text-xs">
                                          {keyword}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <FileAudio className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No hay transcripciones aún</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
