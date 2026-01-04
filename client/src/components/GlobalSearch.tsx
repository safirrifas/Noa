import { useState, useEffect, useRef } from 'react';
import { Search, X, FileText, Layout, Zap, TrendingUp, Loader2 } from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { useLocation } from 'wouter';

export function GlobalSearch() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const [, setLocation] = useLocation();

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  // Keyboard shortcut (Ctrl+K or Cmd+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen(true);
      }
      
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Focus input when dialog opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  // Search query
  const { data: results, isLoading } = trpc.search.global.useQuery(
    { query: debouncedQuery, limit: 20 },
    { enabled: debouncedQuery.length >= 2 }
  );

  const handleResultClick = (type: string, id: number) => {
    setIsOpen(false);
    setQuery('');
    
    switch (type) {
      case 'project':
        setLocation(`/project/${id}`);
        break;
      case 'template':
        setLocation(`/templates`);
        break;
      case 'automation':
        setLocation(`/web-automations`);
        break;
      case 'seo':
        setLocation(`/seo-analysis`);
        break;
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'project':
        return <FileText className="h-4 w-4" />;
      case 'template':
        return <Layout className="h-4 w-4" />;
      case 'automation':
        return <Zap className="h-4 w-4" />;
      case 'seo':
        return <TrendingUp className="h-4 w-4" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'project':
        return 'Proyecto';
      case 'template':
        return 'Plantilla';
      case 'automation':
        return 'Automatización';
      case 'seo':
        return 'Análisis SEO';
      default:
        return type;
    }
  };

  return (
    <>
      {/* Search trigger button */}
      <Button
        variant="outline"
        className="relative h-9 w-full justify-start text-sm text-muted-foreground sm:pr-12 md:w-40 lg:w-64"
        onClick={() => setIsOpen(true)}
      >
        <Search className="mr-2 h-4 w-4" />
        <span className="hidden lg:inline-flex">Buscar...</span>
        <span className="inline-flex lg:hidden">Buscar</span>
        <kbd className="pointer-events-none absolute right-1.5 top-1.5 hidden h-6 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 sm:flex">
          <span className="text-xs">⌘</span>K
        </kbd>
      </Button>

      {/* Search dialog */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-2xl p-0">
          <DialogHeader className="px-4 pt-4 pb-0">
            <DialogTitle className="sr-only">Búsqueda Global</DialogTitle>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                ref={inputRef}
                type="text"
                placeholder="Buscar proyectos, plantillas, automatizaciones, análisis SEO..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-9 pr-9 h-12 text-base border-0 focus-visible:ring-0 shadow-none"
              />
              {query && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 p-0"
                  onClick={() => setQuery('')}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          </DialogHeader>

          <div className="max-h-[400px] overflow-y-auto border-t">
            {isLoading && query.length >= 2 && (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            )}

            {!isLoading && query.length >= 2 && results && results.totalResults === 0 && (
              <div className="py-8 text-center text-sm text-muted-foreground">
                No se encontraron resultados para "{query}"
              </div>
            )}

            {!isLoading && query.length >= 2 && results && results.totalResults > 0 && (
              <div className="p-2">
                {/* Proyectos */}
                {results.projects.length > 0 && (
                  <div className="mb-4">
                    <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
                      Proyectos ({results.projects.length})
                    </div>
                    {results.projects.map((project) => (
                      <button
                        key={`project-${project.id}`}
                        onClick={() => handleResultClick('project', project.id)}
                        className="w-full flex items-start gap-3 rounded-md px-2 py-2 text-left hover:bg-accent transition-colors"
                      >
                        <div className="mt-0.5">{getIcon('project')}</div>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm">{project.name}</div>
                          {project.description && (
                            <div className="text-xs text-muted-foreground line-clamp-1">
                              {project.description}
                            </div>
                          )}
                        </div>
                        <Badge variant="secondary" className="text-xs">
                          {getTypeLabel('project')}
                        </Badge>
                      </button>
                    ))}
                  </div>
                )}

                {/* Plantillas */}
                {results.templates.length > 0 && (
                  <div className="mb-4">
                    <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
                      Plantillas ({results.templates.length})
                    </div>
                    {results.templates.map((template) => (
                      <button
                        key={`template-${template.id}`}
                        onClick={() => handleResultClick('template', template.id)}
                        className="w-full flex items-start gap-3 rounded-md px-2 py-2 text-left hover:bg-accent transition-colors"
                      >
                        <div className="mt-0.5">{getIcon('template')}</div>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm">{template.name}</div>
                          {template.description && (
                            <div className="text-xs text-muted-foreground line-clamp-1">
                              {template.description}
                            </div>
                          )}
                        </div>
                        <Badge variant="secondary" className="text-xs">
                          {getTypeLabel('template')}
                        </Badge>
                      </button>
                    ))}
                  </div>
                )}

                {/* Automatizaciones */}
                {results.automations.length > 0 && (
                  <div className="mb-4">
                    <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
                      Automatizaciones ({results.automations.length})
                    </div>
                    {results.automations.map((automation) => (
                      <button
                        key={`automation-${automation.id}`}
                        onClick={() => handleResultClick('automation', automation.id)}
                        className="w-full flex items-start gap-3 rounded-md px-2 py-2 text-left hover:bg-accent transition-colors"
                      >
                        <div className="mt-0.5">{getIcon('automation')}</div>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm">{automation.name}</div>
                        </div>
                        <Badge variant="secondary" className="text-xs">
                          {getTypeLabel('automation')}
                        </Badge>
                      </button>
                    ))}
                  </div>
                )}

                {/* Análisis SEO */}
                {results.seoAnalyses.length > 0 && (
                  <div className="mb-4">
                    <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
                      Análisis SEO ({results.seoAnalyses.length})
                    </div>
                    {results.seoAnalyses.map((analysis) => (
                      <button
                        key={`seo-${analysis.id}`}
                        onClick={() => handleResultClick('seo', analysis.id)}
                        className="w-full flex items-start gap-3 rounded-md px-2 py-2 text-left hover:bg-accent transition-colors"
                      >
                        <div className="mt-0.5">{getIcon('seo')}</div>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm">{analysis.keyword}</div>
                          <div className="text-xs text-muted-foreground">
                            Volumen: {analysis.searchVolume} | Competencia: {analysis.competition}
                          </div>
                        </div>
                        <Badge variant="secondary" className="text-xs">
                          {getTypeLabel('seo')}
                        </Badge>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {query.length < 2 && (
              <div className="py-8 text-center text-sm text-muted-foreground">
                Escribe al menos 2 caracteres para buscar
              </div>
            )}
          </div>

          <div className="border-t px-4 py-2 text-xs text-muted-foreground">
            <kbd className="inline-flex h-5 items-center gap-1 rounded border bg-muted px-1.5 font-mono">
              ↑↓
            </kbd>{' '}
            para navegar{' '}
            <kbd className="inline-flex h-5 items-center gap-1 rounded border bg-muted px-1.5 font-mono">
              ↵
            </kbd>{' '}
            para seleccionar{' '}
            <kbd className="inline-flex h-5 items-center gap-1 rounded border bg-muted px-1.5 font-mono">
              ESC
            </kbd>{' '}
            para cerrar
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
