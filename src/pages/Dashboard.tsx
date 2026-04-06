import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useClients, useDemandas } from '@/hooks/use-virgo-data';
import { getStatusConfig, TIPO_LABELS } from '@/lib/status-engine';
import type { ClientStatus } from '@/lib/status-engine';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

function getClientStatusFromDemandas(
  demandas: { prazo: string; status: string }[]
): ClientStatus {
  if (demandas.length === 0) return 'em_dia';
  const total = demandas.length;
  const completed = demandas.filter(d => d.status === 'concluido').length;
  if (completed === total) return 'finalizado';

  const pending = demandas.filter(d => d.status !== 'concluido');
  const closestPrazo = pending.reduce((min, d) => {
    const t = new Date(d.prazo).getTime();
    return t < min ? t : min;
  }, Infinity);

  const diffDays = Math.ceil((closestPrazo - Date.now()) / (1000 * 60 * 60 * 24));
  const pct = completed / total;

  if (diffDays <= 3 && pct < 0.8) return 'critico';
  if (diffDays <= 7 && pct < 0.5) return 'atencao';
  return 'em_dia';
}

const Dashboard = () => {
  const { data: clients, isLoading: clientsLoading } = useClients();
  const { data: allDemandas, isLoading: demandasLoading } = useDemandas();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const navigate = useNavigate();

  const clientCards = useMemo(() => {
    if (!clients || !allDemandas) return [];
    return clients
      .map(client => {
        const demandas = allDemandas.filter((d: any) => d.client_id === client.id);
        if (demandas.length === 0) return null;
        const total = demandas.length;
        const completed = demandas.filter((d: any) => d.status === 'concluido').length;
        const pct = Math.round((completed / total) * 100);
        const status = getClientStatusFromDemandas(demandas as any);

        // Group by tipo
        const byTipo: Record<string, any[]> = {};
        demandas.forEach((d: any) => {
          const tipo = d.tipo ?? 'video';
          if (!byTipo[tipo]) byTipo[tipo] = [];
          byTipo[tipo].push(d);
        });

        return { client, demandas, total, completed, pct, status, byTipo };
      })
      .filter(Boolean) as NonNullable<ReturnType<typeof Array.prototype.map>[number]>[];
  }, [clients, allDemandas]);

  const handleToggle = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'concluido' ? 'pendente' : 'concluido';
    const { error } = await supabase.from('demandas').update({ status: newStatus } as any).eq('id', id);
    if (error) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    } else {
      queryClient.invalidateQueries({ queryKey: ['demandas'] });
    }
  };

  if (clientsLoading || demandasLoading) {
    return <div className="text-muted-foreground p-6">Carregando...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground text-sm">Visão geral dos clientes e suas demandas</p>
      </div>

      {clientCards.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            Nenhuma demanda cadastrada. Crie demandas na seção de Demandas.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {clientCards.map((card: any) => {
            const cfg = getStatusConfig(card.status);
            return (
              <Card key={card.client.id} className="overflow-hidden">
                <CardContent className="p-5 space-y-4">
                  {/* Header */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-foreground uppercase tracking-wide">
                        {card.client.nome}
                      </span>
                      <span className="text-xs font-medium">—</span>
                      <span className={`text-xs font-semibold uppercase ${cfg.color}`}>
                        {cfg.label} {cfg.emoji}
                      </span>
                    </div>
                    <span className="text-lg font-bold text-foreground">{card.pct}%</span>
                  </div>

                  {/* Deliverable groups */}
                  <div className="space-y-2">
                    {Object.entries(card.byTipo).map(([tipo, tipoDemandas]: [string, any[]]) => (
                      <div key={tipo} className="flex items-center gap-3">
                        <span
                          className="text-sm font-semibold text-foreground uppercase min-w-[120px] cursor-pointer hover:text-primary transition-colors"
                          onClick={() => navigate(`/demandas/${card.client.id}`)}
                        >
                          {TIPO_LABELS[tipo] ?? tipo}
                        </span>
                        <TooltipProvider delayDuration={200}>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {tipoDemandas.map((d: any) => (
                              <Tooltip key={d.id}>
                                <TooltipTrigger asChild>
                                  <div
                                    className="cursor-pointer"
                                    onClick={() => navigate(`/demandas/${d.client_id}`)}
                                  >
                                    <Checkbox
                                      checked={d.status === 'concluido'}
                                      onCheckedChange={(e) => {
                                        e; // prevent navigation
                                        handleToggle(d.id, d.status);
                                      }}
                                      className="h-5 w-5 data-[state=checked]:bg-primary data-[state=checked]:border-primary pointer-events-auto"
                                    />
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent side="top" className="max-w-[250px]">
                                  <p className="text-xs font-medium">{d.nome}</p>
                                  {d.profiles?.nome && (
                                    <p className="text-xs text-muted-foreground">👤 {d.profiles.nome}</p>
                                  )}
                                  <p className="text-xs text-muted-foreground">📅 Prazo: {new Date(d.prazo).toLocaleDateString('pt-BR')}</p>
                                </TooltipContent>
                              </Tooltip>
                            ))}
                          </div>
                        </TooltipProvider>
                        <span className="text-xs text-muted-foreground">
                          ({tipoDemandas.filter((d: any) => d.status === 'concluido').length}/{tipoDemandas.length})
                        </span>
                      </div>
                    ))}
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

export default Dashboard;
