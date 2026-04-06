import { useMemo, useState, useCallback } from 'react';
import { useClients } from '@/hooks/use-virgo-data';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const DIAS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta'] as const;

const CONTEUDO_OPTIONS = ['Postado', 'Em andamento', 'Não postou', 'Atrasado', 'Não tem'] as const;
const TRAFEGO_OPTIONS = ['Revisado', 'Subido', 'Não Iniciado', 'Não tem'] as const;

function getMonday(offset: number): Date {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1) + offset * 7;
  return new Date(d.getFullYear(), d.getMonth(), diff);
}

function formatDate(d: Date) {
  return d.toISOString().slice(0, 10);
}

function statusColor(status: string, categoria: 'conteudo' | 'trafego') {
  if (categoria === 'conteudo') {
    if (status === 'Postado') return 'bg-green-900/30 text-green-400 border-green-700';
    if (status === 'Atrasado') return 'bg-red-900/30 text-red-400 border-red-700';
    if (status === 'Em andamento') return 'bg-yellow-900/30 text-yellow-400 border-yellow-700';
  } else {
    if (status === 'Revisado') return 'bg-green-900/30 text-green-400 border-green-700';
    if (status === 'Subido') return 'bg-blue-900/30 text-blue-400 border-blue-700';
  }
  return '';
}

export default function Tata() {
  const [weekOffset, setWeekOffset] = useState(0);
  const { data: clients, isLoading: loadingClients } = useClients();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const monday = useMemo(() => getMonday(weekOffset), [weekOffset]);
  const weekLabel = useMemo(() => {
    const end = new Date(monday);
    end.setDate(end.getDate() + 4);
    const fmt = (d: Date) => `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}`;
    return `${fmt(monday)} – ${fmt(end)}`;
  }, [monday]);

  const mondayStr = formatDate(monday);

  const { data: entries } = useQuery({
    queryKey: ['tata_entries', mondayStr],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tata_entries')
        .select('*')
        .eq('semana_inicio', mondayStr);
      if (error) throw error;
      return data as { id: string; client_id: string; dia_semana: number; categoria: string; status: string }[];
    },
  });

  const entryMap = useMemo(() => {
    const m = new Map<string, string>();
    entries?.forEach((e) => {
      m.set(`${e.client_id}-${e.dia_semana}-${e.categoria}`, e.status);
    });
    return m;
  }, [entries]);

  const handleChange = useCallback(async (clientId: string, dia: number, categoria: 'conteudo' | 'trafego', value: string) => {
    const { error } = await supabase
      .from('tata_entries')
      .upsert(
        { client_id: clientId, semana_inicio: mondayStr, dia_semana: dia, categoria, status: value, updated_at: new Date().toISOString() },
        { onConflict: 'client_id,semana_inicio,dia_semana,categoria' }
      );
    if (error) {
      toast({ title: 'Erro ao salvar', description: error.message, variant: 'destructive' });
    } else {
      queryClient.invalidateQueries({ queryKey: ['tata_entries', mondayStr] });
    }
  }, [mondayStr, queryClient, toast]);

  if (loadingClients) return <div className="p-6 text-muted-foreground">Carregando...</div>;

  return (
    <div className="p-4 md:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">TATA</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => setWeekOffset(w => w - 1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setWeekOffset(0)}>Hoje</Button>
          <span className="text-sm font-medium text-muted-foreground min-w-[120px] text-center">{weekLabel}</span>
          <Button variant="outline" size="icon" onClick={() => setWeekOffset(w => w + 1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="border rounded-lg overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-[220px] sticky left-0 bg-background z-10">Cliente</TableHead>
              {DIAS.map((d) => (
                <TableHead key={d} className="text-center min-w-[180px]">{d}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {clients?.map((client) => (
              <TableRow key={client.id}>
                <TableCell className="font-medium sticky left-0 bg-background z-10 border-r py-3 leading-relaxed whitespace-normal">
                  {client.nome}
                </TableCell>
                {DIAS.map((_, di) => {
                  const conteudoVal = entryMap.get(`${client.id}-${di}-conteudo`) || '';
                  const trafegoVal = entryMap.get(`${client.id}-${di}-trafego`) || '';
                  return (
                    <TableCell key={di} className="p-2 space-y-1.5">
                      <Select value={conteudoVal} onValueChange={(v) => handleChange(client.id, di, 'conteudo', v)}>
                        <SelectTrigger className={`h-8 text-xs ${statusColor(conteudoVal, 'conteudo')}`}>
                          <SelectValue placeholder="Conteúdo" />
                        </SelectTrigger>
                        <SelectContent>
                          {CONTEUDO_OPTIONS.map((o) => (
                            <SelectItem key={o} value={o}>{o}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Select value={trafegoVal} onValueChange={(v) => handleChange(client.id, di, 'trafego', v)}>
                        <SelectTrigger className={`h-8 text-xs ${statusColor(trafegoVal, 'trafego')}`}>
                          <SelectValue placeholder="Tráfego" />
                        </SelectTrigger>
                        <SelectContent>
                          {TRAFEGO_OPTIONS.map((o) => (
                            <SelectItem key={o} value={o}>{o}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
