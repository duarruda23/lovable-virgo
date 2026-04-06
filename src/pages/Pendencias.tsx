import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useClients, useDemandas } from '@/hooks/use-virgo-data';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { TIPO_LABELS } from '@/lib/status-engine';

const Pendencias = () => {
  const { data: clients } = useClients();
  const { data: demandas, isLoading } = useDemandas();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const navigate = useNavigate();

  const grouped = useMemo(() => {
    if (!clients || !demandas) return [];

    return clients
      .map(client => {
        const clientDemandas = (demandas as any[]).filter(
          d => d.client_id === client.id && d.status === 'pendente'
        );

        // Sort by prazo (closest first)
        clientDemandas.sort((a, b) => new Date(a.prazo).getTime() - new Date(b.prazo).getTime());

        const closestPrazo = clientDemandas.length > 0
          ? Math.ceil((new Date(clientDemandas[0].prazo).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
          : Infinity;

        return {
          client,
          pending: clientDemandas,
          closestPrazo,
        };
      })
      .filter(g => g.pending.length > 0)
      .sort((a, b) => a.closestPrazo - b.closestPrazo);
  }, [clients, demandas]);

  const handleToggle = async (id: string) => {
    const { error } = await supabase.from('demandas').update({ status: 'concluido' } as any).eq('id', id);
    if (error) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    } else {
      queryClient.invalidateQueries({ queryKey: ['demandas'] });
    }
  };

  const getDays = (prazo: string) => Math.ceil((new Date(prazo).getTime() - Date.now()) / (1000 * 60 * 60 * 24));

  if (isLoading) return <div className="text-muted-foreground">Carregando...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Pendências</h1>
        <p className="text-muted-foreground text-sm">Demandas pendentes ordenadas por urgência</p>
      </div>

      {grouped.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            Nenhuma pendência encontrada. 🎉
          </CardContent>
        </Card>
      ) : (
        grouped.map(group => (
          <Card key={group.client.id}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{group.client.nome}</CardTitle>
                <span className="text-sm text-muted-foreground">
                  {group.pending.length} pendente{group.pending.length > 1 ? 's' : ''}
                </span>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {group.pending.map((d: any) => {
                  const days = getDays(d.prazo);
                  const isOverdue = days < 0;

                  return (
                    <div
                      key={d.id}
                      className="flex items-center justify-between p-2 rounded bg-secondary/30 gap-3 cursor-pointer hover:bg-secondary/50 transition-colors"
                      onClick={() => navigate(`/demandas/${d.client_id}`)}
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <Checkbox
                          onCheckedChange={(e) => { handleToggle(d.id); }}
                          onClick={(e) => e.stopPropagation()}
                        />
                        <div className="min-w-0">
                          <p className="font-medium text-sm truncate">{d.nome}</p>
                          <div className="flex gap-2 text-xs text-muted-foreground mt-0.5">
                            <span>{TIPO_LABELS[d.tipo] ?? d.tipo}</span>
                            <span>·</span>
                            <span>{d.profiles?.nome ?? 'Sem resp.'}</span>
                            <span>·</span>
                            <span>{d.tempo_estimado}min</span>
                          </div>
                        </div>
                      </div>
                      <Badge variant={isOverdue ? 'destructive' : 'outline'} className="shrink-0 text-xs">
                        {isOverdue ? `🔴 ${Math.abs(days)}d atrasado` : `${days}d`}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
};

export default Pendencias;
