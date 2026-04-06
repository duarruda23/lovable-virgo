import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export function useTimeTracking() {
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Fetch all active (running) timers
  const { data: activeTimers } = useQuery({
    queryKey: ['time-tracking-active'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('time_tracking' as any)
        .select('*')
        .is('stopped_at', null);
      if (error) throw error;
      return data as any[];
    },
    refetchInterval: 30000, // Refresh every 30s to keep UI in sync
    staleTime: 10000,
  });

  // Fetch completed timers for a date range (for carga horaria)
  const useCompletedTimers = (startDate?: string, endDate?: string) => {
    return useQuery({
      queryKey: ['time-tracking-completed', startDate, endDate],
      queryFn: async () => {
        let query = supabase
          .from('time_tracking' as any)
          .select('*')
          .not('stopped_at', 'is', null);
        if (startDate) query = query.gte('started_at', startDate);
        if (endDate) query = query.lte('started_at', endDate);
        const { data, error } = await query;
        if (error) throw error;
        return data as any[];
      },
    });
  };

  // Get active timer for a specific demanda and current user
  const getActiveTimer = (demandaId: string) => {
    if (!user || !activeTimers) return null;
    return activeTimers.find(
      (t: any) => t.demanda_id === demandaId && t.user_id === user.id && !t.stopped_at
    ) || null;
  };

  // Check if ANY user has an active timer on a demanda
  const getAnyActiveTimer = (demandaId: string) => {
    if (!activeTimers) return null;
    return activeTimers.find((t: any) => t.demanda_id === demandaId && !t.stopped_at) || null;
  };

  const startTimer = async (demandaId: string) => {
    if (!user || !profile) return;

    // Check if user already has an active timer on this demanda
    const existing = getActiveTimer(demandaId);
    if (existing) {
      toast({ title: 'Timer já ativo', description: 'Você já tem um timer rodando nesta demanda.', variant: 'destructive' });
      return;
    }

    const { error } = await supabase.from('time_tracking' as any).insert({
      demanda_id: demandaId,
      profile_id: profile.id,
      user_id: user.id,
    } as any);

    if (error) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
      return;
    }

    queryClient.invalidateQueries({ queryKey: ['time-tracking-active'] });
    toast({ title: '⏱ Timer iniciado' });
  };

  const stopTimer = async (demandaId: string) => {
    if (!user) return;

    const timer = getActiveTimer(demandaId);
    if (!timer) {
      toast({ title: 'Sem timer ativo', variant: 'destructive' });
      return;
    }

    const startedAt = new Date(timer.started_at);
    const now = new Date();
    const durationMinutes = Math.round((now.getTime() - startedAt.getTime()) / 60000);

    const { error } = await supabase
      .from('time_tracking' as any)
      .update({
        stopped_at: now.toISOString(),
        duration_minutes: durationMinutes,
      } as any)
      .eq('id', timer.id);

    if (error) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
      return;
    }

    queryClient.invalidateQueries({ queryKey: ['time-tracking-active'] });
    queryClient.invalidateQueries({ queryKey: ['time-tracking-completed'] });
    toast({ title: '⏹ Timer parado', description: `Duração: ${durationMinutes} min` });
  };

  return {
    activeTimers,
    getActiveTimer,
    getAnyActiveTimer,
    startTimer,
    stopTimer,
    useCompletedTimers,
  };
}
