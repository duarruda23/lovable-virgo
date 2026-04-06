export type ClientStatus = 'critico' | 'atencao' | 'em_dia' | 'finalizado';

export function getClientStatus(
  magicNumber: string,
  totalTasks: number,
  completedTasks: number
): ClientStatus {
  if (totalTasks === 0) return 'em_dia';

  const pct = completedTasks / totalTasks;
  if (pct === 1) return 'finalizado';

  const today = new Date();
  const magic = new Date(magicNumber);
  const diffMs = magic.getTime() - today.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays <= 3 && pct < 0.8) return 'critico';
  if (diffDays <= 7 && pct < 0.5) return 'atencao';
  return 'em_dia';
}

export function getStatusConfig(status: ClientStatus) {
  switch (status) {
    case 'critico':
      return { label: 'Crítico', emoji: '🔴', color: 'text-red-500', bg: 'bg-red-500/10' };
    case 'atencao':
      return { label: 'Atenção', emoji: '🟡', color: 'text-yellow-500', bg: 'bg-yellow-500/10' };
    case 'em_dia':
      return { label: 'Em dia', emoji: '🟢', color: 'text-green-500', bg: 'bg-green-500/10' };
    case 'finalizado':
      return { label: 'Finalizado', emoji: '✅', color: 'text-emerald-400', bg: 'bg-emerald-500/10' };
  }
}

export function getDaysRemaining(magicNumber: string): number {
  const today = new Date();
  const magic = new Date(magicNumber);
  return Math.ceil((magic.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export const ETAPA_LABELS: Record<string, string> = {
  planejamento: 'Planejamento',
  gravacao: 'Gravação',
  drive: 'Drive',
  edicao: 'Edição',
  revisao: 'Revisão',
  aprovacao: 'Aprovação',
  ajuste: 'Ajuste',
  programacao: 'Programação',
  concluido: 'Concluído',
};

export const TIPO_LABELS: Record<string, string> = {
  pec: 'PEC',
  envio_pec: 'Envio do PEC para Cliente',
  agendamento_gravacao: 'Agendamento da Gravação',
  gravacao: 'Gravação',
  drive: 'Subir no Drive',
  edicao_video: 'Edição de Vídeo',
  design: 'Design',
  landing_page: 'Landing Page',
  revisao: 'Revisão',
  enviar_aprovacao: 'Enviar para Cliente Aprovar',
  programacao: 'Programação',
};
