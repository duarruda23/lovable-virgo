import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useClients } from '@/hooks/use-virgo-data';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, FileText, Trash2, ChevronRight, Search, GripVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface OnboardingPage {
  id: string;
  client_id: string;
  title: string;
  content: string;
  sort_order: number;
  parent_id: string | null;
  created_at: string;
  updated_at: string;
}

function useOnboardingPages(clientId?: string) {
  return useQuery({
    queryKey: ['onboarding_pages', clientId],
    queryFn: async () => {
      let q = supabase.from('onboarding_pages').select('*').order('sort_order');
      if (clientId) q = q.eq('client_id', clientId);
      const { data, error } = await q;
      if (error) throw error;
      return data as OnboardingPage[];
    },
    enabled: !!clientId,
  });
}

function SortablePageItem({
  page,
  isSelected,
  isAdmin,
  onSelect,
  onDelete,
}: {
  page: OnboardingPage;
  isSelected: boolean;
  isAdmin: boolean;
  onSelect: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: page.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={onSelect}
      className={cn(
        "w-full text-left px-3 py-2 rounded-md text-sm flex items-center gap-2 group transition-colors cursor-pointer",
        isSelected
          ? "bg-primary/10 text-primary font-medium"
          : "text-foreground/80 hover:bg-accent"
      )}
    >
      {isAdmin && (
        <GripVertical
          className="h-3.5 w-3.5 shrink-0 text-muted-foreground cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity"
          {...attributes}
          {...listeners}
        />
      )}
      <FileText className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate flex-1">{page.title}</span>
      {isAdmin && (
        <Trash2
          className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-destructive transition-all shrink-0"
          onClick={e => {
            e.stopPropagation();
            if (confirm('Excluir esta página?')) onDelete();
          }}
        />
      )}
    </div>
  );
}

export default function Onboarding() {
  const { clientId } = useParams();
  const navigate = useNavigate();
  const { data: clients } = useClients();
  const { isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const [selectedPageId, setSelectedPageId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [search, setSearch] = useState('');
  const [saveTimeout, setSaveTimeout] = useState<ReturnType<typeof setTimeout> | null>(null);

  const { data: pages, isLoading } = useOnboardingPages(clientId);

  const selectedPage = pages?.find(p => p.id === selectedPageId);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  useEffect(() => {
    if (pages && pages.length > 0 && !selectedPageId) {
      setSelectedPageId(pages[0].id);
      setEditTitle(pages[0].title);
      setEditContent(pages[0].content);
    }
  }, [pages, selectedPageId]);

  useEffect(() => {
    if (selectedPage) {
      setEditTitle(selectedPage.title);
      setEditContent(selectedPage.content);
    }
  }, [selectedPageId]);

  const savePage = useMutation({
    mutationFn: async ({ id, title, content }: { id: string; title: string; content: string }) => {
      const { error } = await supabase.from('onboarding_pages').update({ title, content }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['onboarding_pages'] }),
  });

  const handleContentChange = (field: 'title' | 'content', value: string) => {
    if (field === 'title') setEditTitle(value);
    else setEditContent(value);

    if (saveTimeout) clearTimeout(saveTimeout);
    const timeout = setTimeout(() => {
      if (selectedPageId) {
        savePage.mutate({
          id: selectedPageId,
          title: field === 'title' ? value : editTitle,
          content: field === 'content' ? value : editContent,
        });
      }
    }, 800);
    setSaveTimeout(timeout);
  };

  const addPage = useMutation({
    mutationFn: async () => {
      if (!clientId) return;
      const { error } = await supabase.from('onboarding_pages').insert({
        client_id: clientId,
        title: 'Nova Página',
        content: '',
        sort_order: (pages?.length || 0),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['onboarding_pages'] });
      toast.success('Página criada');
    },
  });

  const deletePage = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('onboarding_pages').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['onboarding_pages'] });
      setSelectedPageId(null);
      toast.success('Página excluída');
    },
  });

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id || !pages) return;

    const oldIndex = pages.findIndex(p => p.id === active.id);
    const newIndex = pages.findIndex(p => p.id === over.id);
    const reordered = arrayMove(pages, oldIndex, newIndex);

    // Optimistic update
    queryClient.setQueryData(['onboarding_pages', clientId], reordered);

    // Persist new sort_order values
    const updates = reordered.map((page, i) =>
      supabase.from('onboarding_pages').update({ sort_order: i }).eq('id', page.id)
    );
    await Promise.all(updates);
    queryClient.invalidateQueries({ queryKey: ['onboarding_pages'] });
  };

  const filteredClients = clients?.filter(c =>
    !search || c.nome.toLowerCase().includes(search.toLowerCase())
  );

  if (!clientId) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-foreground">Onboarding</h1>
        </div>
        <div className="max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar cliente..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredClients?.map(client => (
            <button
              key={client.id}
              onClick={() => navigate(`/onboarding/${client.id}`)}
              className="flex items-center gap-4 p-4 rounded-lg border border-border bg-card hover:border-primary/50 hover:bg-accent/50 transition-all text-left group"
            >
              {client.logo_url ? (
                <img src={client.logo_url} alt={client.nome} className="h-10 w-10 rounded-full object-cover" />
              ) : (
                <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-sm">
                  {client.nome.charAt(0)}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="font-medium text-foreground truncate">{client.nome}</p>
                <p className="text-xs text-muted-foreground">Documentos de onboarding</p>
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
            </button>
          ))}
        </div>
      </div>
    );
  }

  const currentClient = clients?.find(c => c.id === clientId);

  return (
    <div className="flex flex-col h-[calc(100vh-5rem)]">
      <div className="flex items-center gap-2 mb-4">
        <button onClick={() => navigate('/onboarding')} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
          Onboarding
        </button>
        <ChevronRight className="h-3 w-3 text-muted-foreground" />
        <span className="text-sm font-medium text-foreground">{currentClient?.nome}</span>
      </div>

      <div className="flex flex-1 gap-0 rounded-lg border border-border overflow-hidden bg-card min-h-0">
        <div className="w-64 border-r border-border flex flex-col bg-sidebar">
          <div className="p-3 border-b border-border flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Páginas</span>
            {isAdmin && (
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={() => addPage.mutate()}
                disabled={addPage.isPending}
              >
                <Plus className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
          <div className="flex-1 overflow-auto p-2 space-y-0.5">
            {isLoading && <p className="text-xs text-muted-foreground p-2">Carregando...</p>}
            {pages && pages.length > 0 && (
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={pages.map(p => p.id)} strategy={verticalListSortingStrategy}>
                  {pages.map(page => (
                    <SortablePageItem
                      key={page.id}
                      page={page}
                      isSelected={selectedPageId === page.id}
                      isAdmin={isAdmin}
                      onSelect={() => setSelectedPageId(page.id)}
                      onDelete={() => deletePage.mutate(page.id)}
                    />
                  ))}
                </SortableContext>
              </DndContext>
            )}
            {pages?.length === 0 && (
              <div className="text-xs text-muted-foreground p-4 text-center">
                Nenhuma página ainda.
                {isAdmin && (
                  <button onClick={() => addPage.mutate()} className="block mx-auto mt-2 text-primary hover:underline">
                    + Adicionar página
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 flex flex-col min-h-0">
          {selectedPage ? (
            <div className="flex-1 flex flex-col p-6 overflow-auto">
              <input
                value={editTitle}
                onChange={e => handleContentChange('title', e.target.value)}
                className="text-2xl font-bold bg-transparent border-none outline-none text-foreground placeholder:text-muted-foreground mb-1 w-full"
                placeholder="Título da página"
                readOnly={!isAdmin}
              />
              <p className="text-xs text-muted-foreground mb-6">
                Atualizado em {new Date(selectedPage.updated_at).toLocaleDateString('pt-BR')} às {new Date(selectedPage.updated_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
              </p>
              <Textarea
                value={editContent}
                onChange={e => handleContentChange('content', e.target.value)}
                className="flex-1 bg-transparent border-none outline-none resize-none text-foreground/90 text-sm leading-relaxed min-h-[400px] p-0 focus-visible:ring-0 focus-visible:ring-offset-0"
                placeholder="Comece a escrever aqui..."
                readOnly={!isAdmin}
              />
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
              Selecione uma página ou crie uma nova
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
