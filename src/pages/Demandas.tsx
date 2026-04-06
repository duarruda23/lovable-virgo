import { useState, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useClients, useProfiles, useDemandas } from '@/hooks/use-virgo-data';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { DatePicker } from '@/components/DatePicker';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { Plus, Trash2, Pencil, GripVertical, ExternalLink, Play, Square, LayoutGrid, List } from 'lucide-react';
import { useTimeTracking } from '@/hooks/use-time-tracking';
import { useAuth } from '@/contexts/AuthContext';
import { TIPO_LABELS } from '@/lib/status-engine';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import { useDraggable, useDroppable } from '@dnd-kit/core';

function DroppableColumn({ id, children }: { id: string; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div
      ref={setNodeRef}
      className={`flex-1 p-2 transition-colors rounded-b-lg min-h-[100px] ${isOver ? 'bg-primary/10' : ''}`}
    >
      {children}
    </div>
  );
}

function DraggableCard({ id, children }: { id: string; children: React.ReactNode }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id });
  return (
    <div
      ref={setNodeRef}
      className={`${isDragging ? 'opacity-30' : ''}`}
      {...attributes}
    >
      <div className="flex items-stretch">
        <div
          {...listeners}
          className="flex items-center px-1 cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground shrink-0"
        >
          <GripVertical className="h-4 w-4" />
        </div>
        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </div>
  );
}

const Demandas = () => {
  const { clientId: filterClientId } = useParams<{ clientId?: string }>();
  const { data: allDemandas, isLoading } = useDemandas();
  const { data: clients } = useClients();
  const { data: profiles } = useProfiles();
  const { isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { getActiveTimer, getAnyActiveTimer, startTimer, stopTimer } = useTimeTracking();

  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [clientId, setClientId] = useState('');
  const [responsavelId, setResponsavelId] = useState('');
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [prazo, setPrazo] = useState('');
  const [tempoEstimado, setTempoEstimado] = useState('1');
  const [tipo, setTipo] = useState('pec');
  const [linkRoteiro, setLinkRoteiro] = useState('');
  const [linkDrive, setLinkDrive] = useState('');
  const [linkArquivoPronto, setLinkArquivoPronto] = useState('');
  const [mesReferente, setMesReferente] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [activeId, setActiveId] = useState<string | null>(null);
  const [filterUserId, setFilterUserId] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'kanban' | 'lista'>('kanban');

  const demandas = useMemo(() => {
    if (!allDemandas) return [];
    let filtered = allDemandas;
    if (filterClientId) filtered = filtered.filter((d: any) => d.client_id === filterClientId);
    if (filterUserId && filterUserId !== 'all') filtered = filtered.filter((d: any) => d.responsavel_id === filterUserId);
    return filtered;
  }, [allDemandas, filterClientId, filterUserId]);

  const filterClientName = filterClientId ? clients?.find(c => c.id === filterClientId)?.nome : null;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const resetForm = () => {
    setEditId(null);
    setClientId('');
    setResponsavelId('');
    setNome('');
    setDescricao('');
    setPrazo('');
    setTempoEstimado('1');
    setTipo('pec');
    setLinkRoteiro('');
    setLinkDrive('');
    setLinkArquivoPronto('');
    const now = new Date();
    setMesReferente(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
  };

  const handleOpenCreate = (presetTipo?: string) => {
    resetForm();
    if (presetTipo) setTipo(presetTipo);
    setOpen(true);
  };

  const handleOpenEdit = (d: any) => {
    setEditId(d.id);
    setNome(d.nome ?? '');
    setDescricao(d.descricao ?? '');
    setTipo(d.tipo ?? 'pec');
    setClientId(d.client_id);
    setResponsavelId(d.responsavel_id ?? '');
    setPrazo(d.prazo);
    setTempoEstimado(String(d.tempo_estimado));
    setMesReferente(d.mes_referente ?? '');
    setLinkRoteiro(d.link_roteiro ?? '');
    setLinkDrive(d.link_drive ?? '');
    setLinkArquivoPronto(d.link_arquivo_pronto ?? '');
    setOpen(true);
  };

  const handleSave = async () => {
    if (!clientId || !nome || !prazo) return;
    const payload = {
      client_id: clientId,
      responsavel_id: responsavelId || null,
      nome,
      descricao,
      prazo,
      tempo_estimado: parseFloat(tempoEstimado) || 1,
      tipo,
      mes_referente: mesReferente,
      link_roteiro: linkRoteiro,
      link_drive: linkDrive,
      link_arquivo_pronto: linkArquivoPronto,
    } as any;

    const { error } = editId
      ? await supabase.from('demandas').update(payload).eq('id', editId)
      : await supabase.from('demandas').insert(payload);

    if (error) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
      return;
    }
    queryClient.invalidateQueries({ queryKey: ['demandas'] });
    setOpen(false);
    resetForm();
    toast({ title: editId ? 'Demanda atualizada' : 'Demanda criada' });
  };

  const handleToggle = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'concluido' ? 'pendente' : 'concluido';
    const { error } = await supabase.from('demandas').update({ status: newStatus } as any).eq('id', id);
    if (error) { toast({ title: 'Erro', description: error.message, variant: 'destructive' }); return; }
    queryClient.invalidateQueries({ queryKey: ['demandas'] });
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('demandas').delete().eq('id', id);
    if (error) { toast({ title: 'Erro', description: error.message, variant: 'destructive' }); return; }
    queryClient.invalidateQueries({ queryKey: ['demandas'] });
  };

  const getDaysRemaining = (prazo: string) => {
    return Math.ceil((new Date(prazo).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;
    if (!over) return;

    const demandaId = active.id as string;
    const newTipo = over.id as string;

    // Find current demanda
    const demanda = (demandas as any[])?.find(d => d.id === demandaId);
    if (!demanda || demanda.tipo === newTipo) return;

    // Open edit dialog with new tipo pre-set so user can change responsável in the same save
    handleOpenEdit(demanda);
    setTipo(newTipo);
  };

  const columns = Object.entries(TIPO_LABELS);
  const activeDemanda = activeId ? (demandas as any[])?.find(d => d.id === activeId) : null;

  const renderCard = (d: any, isDragOverlay = false) => {
    const days = getDaysRemaining(d.prazo);
    const isOverdue = days < 0 && d.status !== 'concluido';
    const myActiveTimer = getActiveTimer(d.id);
    const anyActiveTimer = getAnyActiveTimer(d.id);
    const isMyTimer = !!myActiveTimer;
    const isSomeoneElseTimer = !isMyTimer && !!anyActiveTimer;

    return (
      <Card
        className={`cursor-pointer ${d.status === 'concluido' ? 'opacity-50' : ''} ${isDragOverlay ? 'shadow-lg ring-2 ring-primary/50' : ''} ${isMyTimer ? 'ring-1 ring-green-500/50' : ''}`}
        onClick={() => !isDragOverlay && handleOpenEdit(d)}
      >
        <CardContent className="p-3 space-y-2">
          <div className="flex items-start gap-2">
            <Checkbox
              checked={d.status === 'concluido'}
              onCheckedChange={() => !isDragOverlay && handleToggle(d.id, d.status)}
              className="mt-0.5"
              onClick={(e: React.MouseEvent) => e.stopPropagation()}
            />
            <p className={`text-sm font-medium leading-tight flex-1 ${d.status === 'concluido' ? 'line-through text-muted-foreground' : ''}`}>
              {d.nome}
            </p>
            {/* Timer button */}
            {!isDragOverlay && d.status !== 'concluido' && (
              <Button
                variant="ghost"
                size="icon"
                className={`h-7 w-7 shrink-0 ${isMyTimer ? 'text-green-500 hover:text-green-400 animate-pulse' : isSomeoneElseTimer ? 'text-muted-foreground/30 cursor-not-allowed' : 'text-muted-foreground hover:text-foreground'}`}
                disabled={isSomeoneElseTimer}
                title={isSomeoneElseTimer ? 'Outro usuário está com timer ativo' : isMyTimer ? 'Parar timer' : 'Iniciar timer'}
                onClick={(e) => {
                  e.stopPropagation();
                  if (isMyTimer) {
                    stopTimer(d.id);
                  } else {
                    startTimer(d.id);
                  }
                }}
              >
                {isMyTimer ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5" />}
              </Button>
            )}
          </div>
          <div className="flex items-center justify-between">
            <div className="flex flex-col gap-1">
              <span className="text-xs text-muted-foreground">{d.clients?.nome ?? '—'}</span>
              <span className="text-xs text-muted-foreground">{d.profiles?.nome ?? 'Sem resp.'}</span>
              {d.mes_referente && (
                <Badge variant="outline" className="text-[10px] px-1.5 py-0 w-fit">
                  {d.mes_referente.split('-').reverse().join('/')}
                </Badge>
              )}
              {/* Links */}
              <div className="flex gap-1.5 mt-1">
                {d.link_roteiro && (
                  <a href={d.link_roteiro} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} className="text-[10px] text-primary hover:underline">📝 Roteiro</a>
                )}
                {d.link_drive && (
                  <a href={d.link_drive} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} className="text-[10px] text-primary hover:underline">📁 Drive</a>
                )}
                {d.link_arquivo_pronto && (
                  <a href={d.link_arquivo_pronto} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} className="text-[10px] text-primary hover:underline">✅ Pronto</a>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Badge variant={isOverdue ? 'destructive' : d.status === 'concluido' ? 'secondary' : 'outline'} className="text-[10px] px-1.5 py-0">
                {d.status === 'concluido' ? '✅' : isOverdue ? `🔴 ${Math.abs(days)}d` : `${days}d`}
              </Badge>
              {isAdmin && !isDragOverlay && (
                <>
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={(e) => { e.stopPropagation(); handleOpenEdit(d); }}>
                    <Pencil className="h-3 w-3 text-muted-foreground" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={(e) => { e.stopPropagation(); handleDelete(d.id); }}>
                    <Trash2 className="h-3 w-3 text-destructive" />
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-4 h-full flex flex-col">
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-2xl font-bold">
            Demandas de Conteúdo{filterClientName ? ` — ${filterClientName}` : ''}
          </h1>
          <p className="text-muted-foreground text-sm">
            {viewMode === 'kanban' ? 'Kanban por categoria — arraste para mover' : 'Visualização em lista'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex items-center rounded-lg border border-border overflow-hidden">
            <button
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors ${viewMode === 'kanban' ? 'bg-primary text-primary-foreground' : 'bg-secondary/30 text-muted-foreground hover:text-foreground'}`}
              onClick={() => setViewMode('kanban')}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Kanban
            </button>
            <button
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors ${viewMode === 'lista' ? 'bg-primary text-primary-foreground' : 'bg-secondary/30 text-muted-foreground hover:text-foreground'}`}
              onClick={() => setViewMode('lista')}
            >
              <List className="h-3.5 w-3.5" />
              Lista
            </button>
          </div>
          <Select value={filterUserId} onValueChange={setFilterUserId}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filtrar por usuário" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os usuários</SelectItem>
              {profiles?.map(p => <SelectItem key={p.id} value={p.id}>{p.nome}</SelectItem>)}
            </SelectContent>
          </Select>
          {isAdmin && (
            <Button onClick={() => handleOpenCreate()}><Plus className="h-4 w-4 mr-2" />Nova Demanda</Button>
          )}
        </div>
      </div>

      <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
        <DialogContent className="max-h-[85vh] flex flex-col overflow-hidden">
          <DialogHeader className="shrink-0">
            <DialogTitle>{editId ? 'Editar Demanda' : 'Nova Demanda'}</DialogTitle>
          </DialogHeader>
          <ScrollArea className="flex-1 overflow-y-auto -mx-6 px-6 pointer-events-auto" style={{ maxHeight: 'calc(85vh - 140px)' }}>
          <div className="space-y-4 pb-2 pr-2 pointer-events-auto">
            <div className="space-y-2">
              <Label>Nome da Demanda</Label>
              <Input value={nome} onChange={e => setNome(e.target.value)} placeholder="Nome da demanda..." />
            </div>
            <div className="space-y-2">
              <Label>Descrição</Label>
              <Textarea value={descricao} onChange={e => setDescricao(e.target.value)} placeholder="Descreva os detalhes..." rows={3} />
            </div>
            <div className="space-y-2">
              <Label>Categoria</Label>
              <Select value={tipo} onValueChange={setTipo}>
                <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                <SelectContent>
                  {columns.map(([key, label]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Cliente</Label>
              <Select value={clientId} onValueChange={setClientId}>
                <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                <SelectContent>
                  {clients?.map(c => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Responsável</Label>
              <Select value={responsavelId} onValueChange={setResponsavelId}>
                <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                <SelectContent>
                  {profiles?.map(p => <SelectItem key={p.id} value={p.id}>{p.nome}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Mês Referente</Label>
              <div className="flex gap-2">
                <Select
                  value={mesReferente.split('-')[1] || '01'}
                  onValueChange={(month) => {
                    const year = mesReferente.split('-')[0] || String(new Date().getFullYear());
                    setMesReferente(`${year}-${month}`);
                  }}
                >
                  <SelectTrigger className="flex-1"><SelectValue placeholder="Mês" /></SelectTrigger>
                  <SelectContent>
                    {['01','02','03','04','05','06','07','08','09','10','11','12'].map((m, i) => (
                      <SelectItem key={m} value={m}>
                        {['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'][i]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={mesReferente.split('-')[0] || String(new Date().getFullYear())}
                  onValueChange={(year) => {
                    const month = mesReferente.split('-')[1] || '01';
                    setMesReferente(`${year}-${month}`);
                  }}
                >
                  <SelectTrigger className="w-[100px]"><SelectValue placeholder="Ano" /></SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 5 }, (_, i) => String(new Date().getFullYear() - 1 + i)).map(y => (
                      <SelectItem key={y} value={y}>{y}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Prazo de Entrega</Label>
              <DatePicker value={prazo} onChange={setPrazo} placeholder="Selecione o prazo" />
            </div>
            <div className="space-y-2">
              <Label>Tempo Estimado (minutos)</Label>
              <Input type="number" min="1" step="1" value={tempoEstimado} onChange={e => setTempoEstimado(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Link do Roteiro</Label>
              <Input value={linkRoteiro} onChange={e => setLinkRoteiro(e.target.value)} placeholder="https://..." />
            </div>
            <div className="space-y-2">
              <Label>Link do Drive</Label>
              <Input value={linkDrive} onChange={e => setLinkDrive(e.target.value)} placeholder="https://..." />
            </div>
            <div className="space-y-2">
              <Label>Link Arquivo Pronto</Label>
              <Input value={linkArquivoPronto} onChange={e => setLinkArquivoPronto(e.target.value)} placeholder="https://..." />
            </div>
            </div>
          </ScrollArea>
            <Button onClick={handleSave} className="w-full shrink-0">
              {editId ? 'Salvar Alterações' : 'Criar Demanda'}
            </Button>
        </DialogContent>
      </Dialog>

      {isLoading ? (
        <p className="text-muted-foreground">Carregando...</p>
      ) : viewMode === 'kanban' ? (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="flex-1 overflow-x-auto pb-4">
            <div className="flex gap-3 min-w-max h-full">
              {columns.map(([key, label]) => {
                const colDemandas = (demandas as any[])?.filter(d => d.tipo === key) ?? [];
                const done = colDemandas.filter(d => d.status === 'concluido').length;

                return (
                  <div key={key} className="w-[260px] shrink-0 flex flex-col rounded-lg bg-secondary/20 border border-border/50">
                    <div className="p-3 border-b border-border/50 flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-foreground">{label}</h3>
                        <span className="text-xs text-muted-foreground">{done}/{colDemandas.length}</span>
                      </div>
                      {isAdmin && (
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleOpenCreate(key)}>
                          <Plus className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>

                    <DroppableColumn id={key}>
                      <div className="space-y-2">
                        {colDemandas.map((d: any) => (
                          <DraggableCard key={d.id} id={d.id}>
                            {renderCard(d)}
                          </DraggableCard>
                        ))}
                        {colDemandas.length === 0 && (
                          <p className="text-xs text-muted-foreground text-center py-4">Nenhuma demanda</p>
                        )}
                      </div>
                    </DroppableColumn>
                  </div>
                );
              })}
            </div>
          </div>

          <DragOverlay>
            {activeDemanda ? (
              <div className="w-[240px]">
                {renderCard(activeDemanda, true)}
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      ) : (
        /* Lista view */
        <div className="flex-1 overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left p-3">Status</th>
                <th className="text-left p-3">Nome</th>
                <th className="text-left p-3">Categoria</th>
                <th className="text-left p-3">Cliente</th>
                <th className="text-left p-3">Responsável</th>
                <th className="text-left p-3">Prazo</th>
                <th className="text-left p-3">Tempo Est.</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {(demandas as any[])?.map((d: any) => {
                const days = getDaysRemaining(d.prazo);
                const isOverdue = days < 0 && d.status !== 'concluido';
                const myActiveTimer = getActiveTimer(d.id);
                const anyActiveTimer = getAnyActiveTimer(d.id);
                const isMyTimer = !!myActiveTimer;
                const isSomeoneElseTimer = !isMyTimer && !!anyActiveTimer;
                const tipoLabel = TIPO_LABELS[d.tipo] || d.tipo;

                return (
                  <tr
                    key={d.id}
                    className={`border-b border-border/50 hover:bg-secondary/30 cursor-pointer ${d.status === 'concluido' ? 'opacity-50' : ''} ${isMyTimer ? 'bg-green-500/5' : ''}`}
                    onClick={() => handleOpenEdit(d)}
                  >
                    <td className="p-3" onClick={e => e.stopPropagation()}>
                      <Checkbox
                        checked={d.status === 'concluido'}
                        onCheckedChange={() => handleToggle(d.id, d.status)}
                      />
                    </td>
                    <td className="p-3">
                      <span className={`font-medium ${d.status === 'concluido' ? 'line-through text-muted-foreground' : ''}`}>
                        {d.nome}
                      </span>
                    </td>
                    <td className="p-3">
                      <Badge variant="outline" className="text-[10px]">{tipoLabel}</Badge>
                    </td>
                    <td className="p-3 text-muted-foreground">{d.clients?.nome ?? '—'}</td>
                    <td className="p-3 text-muted-foreground">{d.profiles?.nome ?? 'Sem resp.'}</td>
                    <td className="p-3">
                      <Badge variant={isOverdue ? 'destructive' : d.status === 'concluido' ? 'secondary' : 'outline'} className="text-[10px] px-1.5 py-0">
                        {d.status === 'concluido' ? '✅' : isOverdue ? `🔴 ${Math.abs(days)}d` : `${days}d`}
                      </Badge>
                    </td>
                    <td className="p-3 text-muted-foreground text-xs">{d.tempo_estimado}min</td>
                    <td className="p-3" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center gap-1">
                        {d.status !== 'concluido' && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className={`h-7 w-7 ${isMyTimer ? 'text-green-500 animate-pulse' : isSomeoneElseTimer ? 'text-muted-foreground/30 cursor-not-allowed' : 'text-muted-foreground'}`}
                            disabled={isSomeoneElseTimer}
                            onClick={() => isMyTimer ? stopTimer(d.id) : startTimer(d.id)}
                          >
                            {isMyTimer ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5" />}
                          </Button>
                        )}
                        {isAdmin && (
                          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleDelete(d.id)}>
                            <Trash2 className="h-3 w-3 text-destructive" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {(!demandas || demandas.length === 0) && (
                <tr>
                  <td colSpan={8} className="text-center text-muted-foreground py-8">Nenhuma demanda encontrada.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default Demandas;
