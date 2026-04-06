import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useProfiles, useUserRoles } from '@/hooks/use-virgo-data';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { Plus } from 'lucide-react';

const Usuarios = () => {
  const { data: profiles, isLoading } = useProfiles();
  const { data: roles } = useUserRoles();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [createOpen, setCreateOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newNome, setNewNome] = useState('');
  const [newSenha, setNewSenha] = useState('');
  const [newRole, setNewRole] = useState('operador');

  const getRoleForUser = (userId: string) => roles?.find(r => r.user_id === userId)?.role ?? null;
  const getRoleId = (userId: string) => roles?.find(r => r.user_id === userId)?.id ?? null;

  const handleCreateUser = async () => {
    if (!newEmail || !newNome || !newSenha) return;
    const { data, error } = await supabase.functions.invoke('create-user', {
      body: { email: newEmail, password: newSenha, nome: newNome, role: newRole },
    });
    if (error || data?.error) {
      toast({ title: 'Erro', description: error?.message || data?.error, variant: 'destructive' });
      return;
    }
    queryClient.invalidateQueries({ queryKey: ['profiles'] });
    queryClient.invalidateQueries({ queryKey: ['user-roles'] });
    setCreateOpen(false);
    setNewEmail(''); setNewNome(''); setNewSenha(''); setNewRole('operador');
    toast({ title: 'Usuário criado com sucesso' });
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    const existingId = getRoleId(userId);
    if (existingId) {
      const { error } = await supabase.from('user_roles').update({ role: newRole as any }).eq('id', existingId);
      if (error) { toast({ title: 'Erro', description: error.message, variant: 'destructive' }); return; }
    } else {
      const { error } = await supabase.from('user_roles').insert({ user_id: userId, role: newRole as any });
      if (error) { toast({ title: 'Erro', description: error.message, variant: 'destructive' }); return; }
    }
    queryClient.invalidateQueries({ queryKey: ['user-roles'] });
    toast({ title: 'Role atualizada' });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Usuários</h1>
          <p className="text-muted-foreground text-sm">Gerencie usuários e permissões</p>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" />Novo Usuário</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Criar Usuário</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Nome</Label>
                <Input value={newNome} onChange={e => setNewNome(e.target.value)} placeholder="Nome completo" />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input type="email" value={newEmail} onChange={e => setNewEmail(e.target.value)} placeholder="email@exemplo.com" />
              </div>
              <div className="space-y-2">
                <Label>Senha</Label>
                <Input type="password" value={newSenha} onChange={e => setNewSenha(e.target.value)} placeholder="Mínimo 6 caracteres" />
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Select value={newRole} onValueChange={setNewRole}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="operador">Operador</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={handleCreateUser} className="w-full">Criar Usuário</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <p className="text-muted-foreground">Carregando...</p>
      ) : (
        <div className="space-y-3">
          {profiles?.map(profile => {
            const role = getRoleForUser(profile.user_id);
            return (
              <Card key={profile.id}>
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">
                      {profile.nome[0]}
                    </div>
                    <div>
                      <p className="font-medium">{profile.nome}</p>
                      <p className="text-sm text-muted-foreground">{profile.cargo ?? 'Sem cargo'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {role && (
                      <Badge variant="outline" className={role === 'admin' ? 'text-primary border-primary' : ''}>
                        {role}
                      </Badge>
                    )}
                    <Select value={role ?? ''} onValueChange={v => handleRoleChange(profile.user_id, v)}>
                      <SelectTrigger className="w-[130px]">
                        <SelectValue placeholder="Sem role" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="admin">Admin</SelectItem>
                        <SelectItem value="operador">Operador</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Usuarios;
