import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export function useClients() {
  return useQuery({
    queryKey: ['clients'],
    queryFn: async () => {
      const { data, error } = await supabase.from('clients').select('*').order('nome');
      if (error) throw error;
      return data;
    },
  });
}

export function useProfiles() {
  return useQuery({
    queryKey: ['profiles'],
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('*').order('nome');
      if (error) throw error;
      return data;
    },
  });
}

export function useCycles() {
  return useQuery({
    queryKey: ['cycles'],
    queryFn: async () => {
      const { data, error } = await supabase.from('cycles').select('*, clients(nome)').order('magic_number');
      if (error) throw error;
      return data;
    },
  });
}

export function useCurrentCycles() {
  const now = new Date();
  const mesAno = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return useQuery({
    queryKey: ['current-cycles', mesAno],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('cycles')
        .select('*, clients(nome, logo_url)')
        .eq('mes_ano', mesAno)
        .order('magic_number');
      if (error) throw error;
      return data;
    },
  });
}

export function useTasks(cycleIds?: string[]) {
  return useQuery({
    queryKey: ['tasks', cycleIds],
    queryFn: async () => {
      let query = supabase
        .from('tasks')
        .select('*, deliverables(*, cycles(*, clients(nome, logo_url))), profiles:responsavel_id(id, nome, user_id)')
        .order('etapa');
      if (cycleIds && cycleIds.length > 0) {
        const { data: delIds } = await supabase
          .from('deliverables')
          .select('id')
          .in('cycle_id', cycleIds);
        if (delIds) {
          query = query.in('deliverable_id', delIds.map(d => d.id));
        }
      }
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: cycleIds === undefined || cycleIds.length > 0,
  });
}

export function useTimeLogs(startDate?: string, endDate?: string) {
  const now = new Date();
  const defaultStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const defaultEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59).toISOString();
  const start = startDate || defaultStart;
  const end = endDate || defaultEnd;

  return useQuery({
    queryKey: ['time-logs', start, end],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('time_logs')
        .select('*')
        .gte('data_registro', start)
        .lte('data_registro', end);
      if (error) throw error;
      return data;
    },
  });
}

export function useUserRoles() {
  return useQuery({
    queryKey: ['user-roles'],
    queryFn: async () => {
      const { data, error } = await supabase.from('user_roles').select('*');
      if (error) throw error;
      return data;
    },
  });
}

export function useDemandas(clientId?: string) {
  return useQuery({
    queryKey: ['demandas', clientId],
    queryFn: async () => {
      let query = supabase.from('demandas').select('*, clients(nome), profiles:responsavel_id(nome)').order('prazo');
      if (clientId) query = query.eq('client_id', clientId);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
}

export function useDeliverables(cycleId?: string) {
  return useQuery({
    queryKey: ['deliverables', cycleId],
    queryFn: async () => {
      let query = supabase.from('deliverables').select('*');
      if (cycleId) query = query.eq('cycle_id', cycleId);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
}
