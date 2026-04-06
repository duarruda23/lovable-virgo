import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useClients } from '@/hooks/use-virgo-data';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Plus, Pencil, Trash2, Eye, EyeOff, Copy } from 'lucide-react';

function useClientAcessos(clientId?: string) {
  return useQuery({
    queryKey: ['client-acessos', clientId],
    queryFn: async () => {
      let q = supabase.from('client_acessos' as any).select('*, clients(nome)').order('rede');
      if (clientId) q = q.eq('client_id', clientId);
      const { data, error } = await q;
      if (error) throw error;
      return data as any[];
    },
  });
}

const Acessos = () => {
  const { data: clients } = useClients();
  const { isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [filterClient, setFilterClient] = useState<string>('all');
  const { data: acessos, isLoading } = useClientAcessos(filterClient === 'all' ? undefined : filterClient);

  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [clientId, setClientId] = useState('');
  const [rede, setRede] = useState('');
  const [login, setLogin] = useState('');
  const [senha, setSenha] = useState('');
  const [visiblePasswords, setVisiblePasswords] = useState<Set<string>>(new Set());

  const resetForm = () => {
    setEditId(null);
    setClientId('');
    setRede('');
    setLogin('');
    setSenha('');
  };

  const handleOpenEdit = (a: any) => {
    setEditId(a.id);
    setClientId(a.client_id);
    setRede(a.rede);
    setLogin(a.login);
    setSenha(a.senha);
    setOpen(true);
  };

  const handleSave = async () => {
    if (!clientId || !rede) return;
    const payload = { client_id: clientId, rede, login, senha } as any;

    const { error } = editId
      ? await supabase.from('client_acessos' as any).update(payload).eq('id', editId)
      : await supabase.from('client_acessos' as any).insert(payload);

    if (error) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
      return;
    }
    queryClient.invalidateQueries({ queryKey: ['client-acessos'] });
    setOpen(false);
    resetForm();
    toast({ title: editId ? 'Acesso atualizado' : 'Acesso criado' });
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('client_acessos' as any).delete().eq('id', id);
    if (error) { toast({ title: 'Erro', description: error.message, variant: 'destructive' }); return; }
    queryClient.invalidateQueries({ queryKey: ['client-acessos'] });
    toast({ title: 'Acesso removido' });
  };

  const togglePassword = (id: string) => {
    setVisiblePasswords(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: 'Copiado!' });
  };

  // Group by client
  const grouped = (acessos ?? []).reduce<Record<string, { clientName: string; items: any[] }>>((acc, a) => {
    const cid = a.client_id;
    if (!acc[cid]) acc[cid] = { clientName: (a as any).clients?.nome ?? '—', items: [] };
    acc[cid].items.push(a);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Acessos</h1>
          <p className="text-muted-foreground text-sm">Credenciais de plataformas por cliente</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={filterClient} onValueChange={setFilterClient}>
            <SelectTrigger className="w-[200px]"><SelectValue placeholder="Filtrar cliente" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os clientes</SelectItem>
              {clients?.map(c => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
            </SelectContent>
          </Select>
          {isAdmin && (
            <Button onClick={() => { resetForm(); setOpen(true); }}>
              <Plus className="h-4 w-4 mr-2" />Novo Acesso
            </Button>
          )}
        </div>
      </div>

      <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editId ? 'Editar Acesso' : 'Novo Acesso'}</DialogTitle>
          </DialogHeader>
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
              <Label>Rede / Plataforma</Label>
              <Input value={rede} onChange={e => setRede(e.target.value)} placeholder="Ex: Instagram, Google, Hospedagem..." />
            </div>
            <div className="space-y-2">
              <Label>Login</Label>
              <Input value={login} onChange={e => setLogin(e.target.value)} placeholder="Usuário ou email" />
            </div>
            <div className="space-y-2">
              <Label>Senha</Label>
              <Input value={senha} onChange={e => setSenha(e.target.value)} placeholder="Senha da plataforma" />
            </div>
            <Button onClick={handleSave} className="w-full">
              {editId ? 'Salvar Alterações' : 'Criar Acesso'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {isLoading ? (
        <p className="text-muted-foreground">Carregando...</p>
      ) : Object.keys(grouped).length === 0 ? (
        <p className="text-muted-foreground">Nenhum acesso cadastrado.</p>
      ) : (
        Object.entries(grouped).map(([cid, { clientName, items }]) => (
          <Card key={cid}>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Acessos do [{clientName}]</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Rede</TableHead>
                    <TableHead>Login</TableHead>
                    <TableHead>Senha</TableHead>
                    {isAdmin && <TableHead className="w-[100px]">Ações</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((a: any) => (
                    <TableRow key={a.id}>
                      <TableCell className="font-medium">{a.rede}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <span className="text-sm">{a.login}</span>
                          {a.login && (
                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => copyToClipboard(a.login)}>
                              <Copy className="h-3 w-3 text-muted-foreground" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <span className="text-sm font-mono">
                            {visiblePasswords.has(a.id) ? a.senha : '••••••••'}
                          </span>
                          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => togglePassword(a.id)}>
                            {visiblePasswords.has(a.id) ? <EyeOff className="h-3 w-3 text-muted-foreground" /> : <Eye className="h-3 w-3 text-muted-foreground" />}
                          </Button>
                          {a.senha && (
                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => copyToClipboard(a.senha)}>
                              <Copy className="h-3 w-3 text-muted-foreground" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                      {isAdmin && (
                        <TableCell>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleOpenEdit(a)}>
                              <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDelete(a.id)}>
                              <Trash2 className="h-3.5 w-3.5 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
};

export default Acessos;
