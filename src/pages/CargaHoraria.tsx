import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProfiles, useDemandas, useTimeLogs } from '@/hooks/use-virgo-data';
import { useTimeTracking } from '@/hooks/use-time-tracking';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

function getWeekDays(baseDate: Date): Date[] {
  const day = baseDate.getDay();
  const diff = baseDate.getDate() - day;
  const sunday = new Date(baseDate);
  sunday.setDate(diff);
  sunday.setHours(0, 0, 0, 0);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(sunday);
    d.setDate(sunday.getDate() + i);
    return d;
  });
}

const DAY_NAMES = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

const CargaHoraria = () => {
  const { data: profiles } = useProfiles();
  const { data: demandas } = useDemandas();
  const { useCompletedTimers } = useTimeTracking();
  const navigate = useNavigate();
  const [weekOffset, setWeekOffset] = useState(0);

  const today = new Date();
  const baseDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + weekOffset * 7);
    return d;
  }, [weekOffset]);

  const weekDays = useMemo(() => getWeekDays(baseDate), [baseDate]);

  // Fetch time_logs for the visible week range
  const weekStart = weekDays[0]?.toISOString();
  const weekEnd = weekDays[6] ? new Date(weekDays[6].getTime() + 86400000 - 1).toISOString() : undefined;
  const { data: timeLogs } = useTimeLogs(weekStart, weekEnd);
  const { data: completedTimers } = useCompletedTimers(weekStart, weekEnd);

  const weekLabel = useMemo(() => {
    const first = weekDays[0];
    const last = weekDays[6];
    const f = `${MONTH_NAMES[first.getMonth()]} ${first.getDate()}`;
    const l = `${MONTH_NAMES[last.getMonth()]} ${last.getDate()}`;
    return `${f} - ${l}`;
  }, [weekDays]);

  // Build grid: demandas (current assignments) + time_logs (historical transfers)
  const grid = useMemo(() => {
    if (!profiles || !demandas) return [];

    return profiles.map(p => {
      const userDemandas = (demandas as any[]).filter(d => d.responsavel_id === p.id);
      const totalMinutes = userDemandas.reduce((sum, d) => sum + Number(d.tempo_estimado), 0);

      const userTimeLogs = (timeLogs || []).filter(tl => tl.user_id === p.user_id);
      const userTracking = (completedTimers || []).filter((t: any) => t.profile_id === p.id);

      const dailyMinutes = weekDays.map(day => {
        const dayStr = day.toISOString().split('T')[0];

        const dayDemandas = userDemandas.filter(d => d.prazo === dayStr);
        const demandaMins = dayDemandas.reduce((sum: number, d: any) => sum + Number(d.tempo_estimado), 0);

        const dayLogs = userTimeLogs.filter(tl => tl.data_registro.split('T')[0] === dayStr);
        const logMins = dayLogs.reduce((sum: number, tl: any) => sum + Number(tl.horas_realizadas), 0);

        // Real tracked time (time_tracking completed entries)
        const dayTracking = userTracking.filter((t: any) => t.started_at.split('T')[0] === dayStr);
        const trackedMins = dayTracking.reduce((sum: number, t: any) => sum + Number(t.duration_minutes || 0), 0);

        return { demandaMins, logMins, trackedMins, total: demandaMins + logMins, dayDemandas, dayLogs, dayTracking };
      });

      const weekTotal = dailyMinutes.reduce((a, b) => a + b.total, 0);
      const weekTracked = dailyMinutes.reduce((a, b) => a + b.trackedMins, 0);

      return {
        profile: p,
        dailyMinutes,
        weekTotal,
        weekTracked,
        totalMinutes,
      };
    });
  }, [profiles, demandas, timeLogs, completedTimers, weekDays]);

  const isToday = (d: Date) =>
    d.getDate() === today.getDate() &&
    d.getMonth() === today.getMonth() &&
    d.getFullYear() === today.getFullYear();

  const formatMinutes = (mins: number) => {
    if (mins === 0) return '0min';
    if (mins < 60) return `${mins}min`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h}h${m}m` : `${h}h`;
  };

  return (
    <TooltipProvider delayDuration={200}>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Carga Horária</h1>
        <p className="text-muted-foreground text-sm">Visualização semanal por colaborador</p>
      </div>

      {/* Week navigation */}
      <div className="flex items-center gap-3">
        <Button variant="outline" size="sm" onClick={() => setWeekOffset(0)}>Hoje</Button>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setWeekOffset(o => o - 1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-medium min-w-[140px] text-center">{weekLabel}</span>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setWeekOffset(o => o + 1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-primary/15" />
          <span>Demandas atribuídas</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-accent" />
          <span>Horas registradas (transferências/conclusões)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-green-500/20" />
          <span>Tempo real rastreado</span>
        </div>
      </div>

      {/* Grid */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="text-left p-3 min-w-[200px] sticky left-0 bg-background z-10">Colaborador</th>
              {weekDays.map((day, i) => (
                <th key={i} className="p-2 text-center min-w-[90px]">
                  <div className="flex flex-col items-center gap-0.5">
                    <span className="text-xs text-muted-foreground">{DAY_NAMES[day.getDay()]}</span>
                    <span className={`text-sm font-bold w-8 h-8 flex items-center justify-center rounded-full ${
                      isToday(day) ? 'bg-primary text-primary-foreground' : ''
                    }`}>
                      {day.getDate()}
                    </span>
                  </div>
                </th>
              ))}
              <th className="p-2 text-center min-w-[80px]">
                <span className="text-xs text-muted-foreground">Total</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {grid.map(row => {
              const initials = row.profile.nome
                .split(' ')
                .map(w => w[0])
                .slice(0, 2)
                .join('')
                .toUpperCase();

              return (
                <tr key={row.profile.id} className="border-b border-border/50 hover:bg-secondary/30">
                  <td className="p-3 sticky left-0 bg-background z-10">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-primary/20 text-primary flex items-center justify-center text-xs font-bold shrink-0">
                        {initials}
                      </div>
                      <div>
                        <span className="font-medium text-foreground">{row.profile.nome}</span>
                        <p className="text-xs text-muted-foreground">{formatMinutes(row.totalMinutes)} total atribuído</p>
                      </div>
                    </div>
                  </td>
                  {row.dailyMinutes.map((day, i) => {
                    const hasContent = day.demandaMins > 0 || day.logMins > 0 || day.trackedMins > 0;
                    const tooltipLines: string[] = [];
                    if (day.dayDemandas.length > 0) {
                      day.dayDemandas.forEach((d: any) => {
                        const client = d.clients?.nome || '';
                        tooltipLines.push(`📋 ${d.nome}${client ? ` (${client})` : ''} — ${formatMinutes(Number(d.tempo_estimado))}`);
                      });
                    }
                    if (day.dayLogs.length > 0) {
                      tooltipLines.push(`⏱ ${day.dayLogs.length} registro(s) de horas — ${formatMinutes(day.logMins)}`);
                    }
                    if (day.trackedMins > 0) {
                      tooltipLines.push(`🕐 Tempo real rastreado — ${formatMinutes(day.trackedMins)}`);
                    }

                    const cellContent = (
                      <div className="flex flex-col gap-0.5">
                        {day.demandaMins > 0 && (
                          <div className="rounded-md py-1 px-1 text-xs font-medium bg-primary/15 text-primary">
                            {formatMinutes(day.demandaMins)}
                          </div>
                        )}
                        {day.logMins > 0 && (
                          <div className="rounded-md py-1 px-1 text-xs font-medium bg-accent text-accent-foreground">
                            {formatMinutes(day.logMins)}
                          </div>
                        )}
                        {day.trackedMins > 0 && (
                          <div className="rounded-md py-1 px-1 text-xs font-medium bg-green-500/20 text-green-400">
                            {formatMinutes(day.trackedMins)}
                          </div>
                        )}
                        {day.total === 0 && day.trackedMins === 0 && (
                          <div className="rounded-md py-1 px-1 text-xs font-medium bg-secondary/40 text-muted-foreground">
                            0min
                          </div>
                        )}
                      </div>
                    );

                    return (
                      <td key={i} className="p-2 text-center">
                        {hasContent ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div
                                className="cursor-pointer"
                                onClick={() => {
                                  const firstDemanda = day.dayDemandas[0];
                                  if (firstDemanda?.client_id) {
                                    navigate(`/demandas/${firstDemanda.client_id}`);
                                  } else {
                                    navigate('/demandas');
                                  }
                                }}
                              >{cellContent}</div>
                            </TooltipTrigger>
                            <TooltipContent side="top" className="max-w-[300px] text-left">
                              {tooltipLines.map((line, li) => (
                                <p key={li} className="text-xs whitespace-normal">{line}</p>
                              ))}
                            </TooltipContent>
                          </Tooltip>
                        ) : cellContent}
                      </td>
                    );
                  })}
                  <td className="p-2 text-center">
                    <div className="flex flex-col gap-1">
                      <div className={`rounded-md py-1.5 px-1 text-sm font-bold ${
                        row.weekTotal > 0
                          ? 'bg-primary/20 text-primary'
                          : 'bg-secondary/30 text-muted-foreground'
                      }`}>
                        {formatMinutes(row.weekTotal)}
                      </div>
                      {row.weekTracked > 0 && (
                        <div className="rounded-md py-1 px-1 text-xs font-medium bg-green-500/20 text-green-400">
                          🕐 {formatMinutes(row.weekTracked)}
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {grid.length === 0 && (
              <tr>
                <td colSpan={9} className="text-center text-muted-foreground py-8">
                  Nenhum colaborador cadastrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </TooltipProvider>
  );
};

export default CargaHoraria;
