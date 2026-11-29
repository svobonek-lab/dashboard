import type { Lead } from '@/entities/lead';

export type DashboardLead = Pick<Lead,
  'id' | 'title' | 'customerName' | 'price' | 'status' | 'priority' | 'assignedEmployeeName' | 'calculatedMargin'
> & Partial<Pick<Lead, 'createdDate'>>;

export interface OwnerAttentionItem {
  id: string;
  leadId: string;
  type: 'critical' | 'warning' | 'urgent';
  tag: string;
  client: string;
  amount: string;
  deadline: string;
  actionText: string;
}

const currency = new Intl.NumberFormat('cs-CZ', { style: 'currency', currency: 'CZK', maximumFractionDigits: 0 });

const HOUR_MS = 3_600_000;

/** Czech "waiting for" label from an ISO timestamp; null when the date is missing, unparsable or in the future. */
export function formatWaitingTime(createdDate: string | undefined, now: Date = new Date()): string | null {
  if (!createdDate || !/^\d{4}-\d{2}-\d{2}/.test(createdDate)) return null;
  const created = Date.parse(createdDate);
  if (!Number.isFinite(created)) return null;
  const hours = Math.floor((now.getTime() - created) / HOUR_MS);
  if (hours < 0) return null;
  if (hours < 1) return 'čeká méně než hodinu';
  if (hours < 24) return `čeká ${hours} h`;
  const days = Math.floor(hours / 24);
  return days === 1 ? 'čeká 1 den' : days < 5 ? `čeká ${days} dny` : `čeká ${days} dní`;
}

export function getOwnerAttentionItems(leads: DashboardLead[], now: Date = new Date()): OwnerAttentionItem[] {
  return leads
    .filter((lead) => lead.status === 'New' || lead.status === 'Quote')
    .map((lead) => {
      const isNew = lead.status === 'New';
      const urgent = lead.priority === 'Urgent' || lead.priority === 'High';
      return {
        id: lead.id,
        leadId: lead.id,
        type: isNew ? (urgent ? 'critical' : 'urgent') : 'warning',
        tag: isNew ? 'Nová poptávka' : 'Čeká na odpověď',
        client: `${lead.customerName}, ${lead.title}`,
        amount: lead.price > 0 ? currency.format(lead.price) : 'Cena není uvedena',
        deadline: [isNew ? 'Ozvat se zákazníkovi' : 'Navázat na nabídku', formatWaitingTime(lead.createdDate, now)].filter(Boolean).join(' · '),
        actionText: 'Otevřít poptávku',
      };
    });
}

export function getOwnerActiveJobs(leads: DashboardLead[]): DashboardLead[] {
  return leads.filter((lead) => lead.status === 'In Progress');
}

export function getOwnerAverageMargin(leads: Array<Pick<Lead, 'calculatedMargin'>>): number | null {
  const margins = leads
    .map((lead) => lead.calculatedMargin)
    .filter((margin): margin is number => typeof margin === 'number' && Number.isFinite(margin));
  if (!margins.length) return null;
  return Math.round((margins.reduce((sum, margin) => sum + margin, 0) / margins.length) * 10) / 10;
}
