import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useClients, useDemandas } from '@/hooks/use-virgo-data';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { Plus, Trash2, Pencil, ChevronDown, ChevronRight } from 'lucide-react';

const Clientes = () => {
  const { data: clients, isLoading } = useClients();
  const { data: allDemandas } = useDemandas();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [nome, setNome] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [expandedClient, setExpandedClient] = useState<string | null>(null);

  const resetForm = () => { setNome(''); setLogoUrl(''); setEditId(null); };

  const handleSave = async () => {
    if (!nome.trim()) return;
    if (editId) {
      const { error } = await supabase.from('clients').update({ nome, logo_url: logoUrl || null }).eq('id', editId);
      if (error) { toast({ title: 'Erro', description: error.message, variant: 'destructive' }); return; }
    } else {
      const { error } = await supabase.from('clients').insert({ nome, logo_url: logoUrl || null });
      if (error) { toast({ title: 'Erro', description: error.message, variant: 'destructive' }); return; }
    }
    queryClient.invalidateQueries({ queryKey: ['clients'] });
    setOpen(false);
    resetForm();
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('clients').delete().eq('id', id);
    if (error) { toast({ title: 'Erro', description: error.message, variant: 'destructive' }); return; }
    queryClient.invalidateQueries({ queryKey: ['clients'] });
  };

  const handleEdit = (client: any) => {
    setEditId(client.id);
    setNome(client.nome);
    setLogoUrl(client.logo_url || '');
    setOpen(true);
  };

  const handleToggleDemanda = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'concluido' ? 'pendente' : 'concluido';
    const { error } = await supabase.from('demandas').update({ status: newStatus } as any).eq('id', id);
    if (error) { toast({ title: 'Erro', description: error.message, variant: 'destructive' }); return; }
    queryClient.invalidateQueries({ queryKey: ['demandas'] });
  };

  const getClientDemandas = (clientId: string) => allDemandas?.filter((d: any) => d.client_id === clientId) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Clientes</h1>
          <p className="text-muted-foreground text-sm">Visualize clientes e suas demandas</p>
        </div>
        <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) resetForm(); }}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" />Novo Cliente</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editId ? 'Editar Cliente' : 'Novo Cliente'}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Nome</Label>
                <Input value={nome} onChange={e => setNome(e.target.value)} placeholder="Nome do cliente" />
              </div>
              <div className="space-y-2">
                <Label>Logo URL</Label>
                <Input value={logoUrl} onChange={e => setLogoUrl(e.target.value)} placeholder="https://..." />
              </div>
              <Button onClick={handleSave} className="w-full">Salvar</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <p className="text-muted-foreground">Carregando...</p>
      ) : (
        <div className="space-y-3">
          {clients?.map(client => {
            const demandas = getClientDemandas(client.id);
            const isExpanded = expandedClient === client.id;
            const total = demandas.length;
            const done = demandas.filter((d: any) => d.status === 'concluido').length;

            return (
              <Card key={client.id}>
                <CardContent className="p-0">
                  <div
                    className="p-4 flex items-center justify-between cursor-pointer hover:bg-muted/30 transition-colors"
                    onClick={() => setExpandedClient(isExpanded ? null : client.id)}
                  >
                    <div className="flex items-center gap-3">
                      {isExpanded ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                      {client.logo_url ? (
                        <img src={client.logo_url} alt={client.nome} className="h-10 w-10 rounded-full object-cover" />
                      ) : (
                        <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
                          {client.nome[0]}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <span className="font-medium whitespace-nowrap">{client.nome}</span>
                        <p className="text-xs text-muted-foreground">{total} demandas · {done} concluídas</p>
                      </div>
                    </div>
                    <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(client)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(client.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-border px-4 pb-4 pt-2 space-y-2">
                      {demandas.length === 0 ? (
                        <p className="text-sm text-muted-foreground py-2">Nenhuma demanda cadastrada para este cliente.</p>
                      ) : (
                        demandas.map((d: any) => (
                          <div key={d.id} className="flex items-center gap-3 py-2 border-b border-border/50 last:border-0">
                            <Checkbox
                              checked={d.status === 'concluido'}
                              onCheckedChange={() => handleToggleDemanda(d.id, d.status)}
                            />
                            <div className="flex-1 min-w-0">
                              <p className={`text-sm ${d.status === 'concluido' ? 'line-through text-muted-foreground' : ''}`}>
                                {d.nome}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                Resp: {(d as any).profiles?.nome ?? '—'} · {d.tempo_estimado}h · Prazo: {d.prazo}
                              </p>
                            </div>
                            <Badge variant={d.status === 'concluido' ? 'secondary' : 'outline'} className="text-xs">
                              {d.status === 'concluido' ? '✅' : '⏳'}
                            </Badge>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Clientes;
