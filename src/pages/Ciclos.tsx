import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useCycles, useClients } from '@/hooks/use-virgo-data';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/DatePicker';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { Plus, Trash2, Package } from 'lucide-react';
import { TIPO_LABELS, ETAPA_LABELS, getDaysRemaining } from '@/lib/status-engine';
import { Constants } from '@/integrations/supabase/types';

const Ciclos = () => {
  const { data: cycles, isLoading } = useCycles();
  const { data: clients } = useClients();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [open, setOpen] = useState(false);
  const [clientId, setClientId] = useState('');
  const [mesAno, setMesAno] = useState('');
  const [magicNumber, setMagicNumber] = useState('');

  const [delivOpen, setDelivOpen] = useState(false);
  const [selectedCycleId, setSelectedCycleId] = useState('');
  const [delivTipo, setDelivTipo] = useState<string>('video');
  const [delivQtd, setDelivQtd] = useState('1');

  const handleCreateCycle = async () => {
    if (!clientId || !mesAno || !magicNumber) return;
    const { error } = await supabase.from('cycles').insert({
      client_id: clientId, mes_ano: mesAno, magic_number: magicNumber,
    });
    if (error) { toast({ title: 'Erro', description: error.message, variant: 'destructive' }); return; }
    queryClient.invalidateQueries({ queryKey: ['cycles'] });
    setOpen(false);
    setClientId(''); setMesAno(''); setMagicNumber('');
  };

  const handleDeleteCycle = async (id: string) => {
    const { error } = await supabase.from('cycles').delete().eq('id', id);
    if (error) { toast({ title: 'Erro', description: error.message, variant: 'destructive' }); return; }
    queryClient.invalidateQueries({ queryKey: ['cycles'] });
  };

  const handleAddDeliverable = async () => {
    if (!selectedCycleId || !delivTipo) return;
    const qty = parseInt(delivQtd) || 1;
    // Create deliverable
    const { data: deliv, error: dErr } = await supabase
      .from('deliverables')
      .insert({ cycle_id: selectedCycleId, tipo: delivTipo as any, quantidade: qty })
      .select()
      .single();
    if (dErr || !deliv) { toast({ title: 'Erro', description: dErr?.message, variant: 'destructive' }); return; }

    // Auto-generate tasks for each etapa
    const etapas = Constants.public.Enums.task_etapa;
    const taskInserts = etapas.map(etapa => ({
      deliverable_id: deliv.id,
      etapa: etapa as any,
      tempo_estimado: 1,
    }));
    const { error: tErr } = await supabase.from('tasks').insert(taskInserts);
    if (tErr) { toast({ title: 'Erro ao criar tasks', description: tErr.message, variant: 'destructive' }); return; }

    queryClient.invalidateQueries({ queryKey: ['tasks'] });
    queryClient.invalidateQueries({ queryKey: ['deliverables'] });
    setDelivOpen(false);
    toast({ title: 'Entregável criado', description: `${qty}x ${TIPO_LABELS[delivTipo]} com 8 etapas geradas.` });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Ciclos</h1>
          <p className="text-muted-foreground text-sm">Gerencie ciclos mensais e entregáveis</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" />Novo Ciclo</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Novo Ciclo</DialogTitle></DialogHeader>
            <div className="space-y-4">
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
                <Label>Mês/Ano (ex: 2026-04)</Label>
                <Input value={mesAno} onChange={e => setMesAno(e.target.value)} placeholder="2026-04" />
              </div>
              <div className="space-y-2">
                <Label>Magic Number (Data Limite)</Label>
                <DatePicker value={magicNumber} onChange={setMagicNumber} placeholder="Selecione a data limite" />
              </div>
              <Button onClick={handleCreateCycle} className="w-full">Criar Ciclo</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Dialog open={delivOpen} onOpenChange={setDelivOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Adicionar Entregável</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Tipo</Label>
              <Select value={delivTipo} onValueChange={setDelivTipo}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(TIPO_LABELS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Quantidade</Label>
              <Input type="number" min="1" value={delivQtd} onChange={e => setDelivQtd(e.target.value)} />
            </div>
            <Button onClick={handleAddDeliverable} className="w-full">Adicionar</Button>
          </div>
        </DialogContent>
      </Dialog>

      {isLoading ? (
        <p className="text-muted-foreground">Carregando...</p>
      ) : (
        <div className="space-y-3">
          {cycles?.map(cycle => (
            <Card key={cycle.id}>
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <span className="font-medium">{(cycle.clients as any)?.nome}</span>
                  <span className="text-muted-foreground ml-3">{cycle.mes_ano}</span>
                  <span className="text-muted-foreground ml-3">Magic: {cycle.magic_number}</span>
                  <span className="text-sm text-muted-foreground ml-3">({getDaysRemaining(cycle.magic_number)}d)</span>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" onClick={() => { setSelectedCycleId(cycle.id); setDelivOpen(true); }}>
                    <Package className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDeleteCycle(cycle.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default Ciclos;
