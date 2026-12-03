import { useMemo } from 'react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import type { EnrichedAbstimmung } from '@/types/enriched';
import { lookupKey } from '@/lib/formatters';
import { tx, appLabel } from '@/i18n';
import { useClock, gruss } from '@/lib/polish';
import { submissionsOf } from '@/lib/journey';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatCardRow, StatCard } from '@/components/StatCard';
import { WorkList } from '@/components/WorkList';
import { Button } from '@/components/ui/button';
import { ChartWidget, type ChartRow } from '@/components/widgets/ChartWidget';
import { RepertoireAbstimmungQr } from '@/components/widgets/JoinQr';
import { IconPlus, IconUsers, IconMusic, IconCheck } from '@tabler/icons-react';

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { stueckeliste, saengerinnenUndSaenger, abstimmung } = data;
  const crud = useEntityCrud(data);
  const enrichedAbstimmung = crud.enriched.abstimmung as EnrichedAbstimmung[];
  const clock = useClock();

  const stimmenAbgegeben = submissionsOf(abstimmung, { names: [] }).length;

  const jaRows = useMemo<ChartRow<EnrichedAbstimmung>[]>(
    () => enrichedAbstimmung
      .filter(a => lookupKey(a.fields.antwort) === 'ja')
      .map(a => ({ id: `abstimmung:${a.record_id}`, data: a })),
    [enrichedAbstimmung],
  );
  const saengerRows = useMemo<ChartRow<(typeof saengerinnenUndSaenger)[number]>[]>(
    () => saengerinnenUndSaenger.map(s => ({ id: `saenger:${s.record_id}`, data: s })),
    [saengerinnenUndSaenger],
  );

  // Stücke ohne eine einzige Ja-Stimme
  const jaPerStueck = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of jaRows) {
      const id = (r.data.fields.stueck ?? '').split('/').pop() ?? '';
      m.set(id, (m.get(id) ?? 0) + 1);
    }
    return m;
  }, [jaRows]);
  const ohneJa = stueckeliste.filter(s => !jaPerStueck.get(s.record_id));

  const intro = stueckeliste.length === 0
    ? tx('Lege die ersten Stücke an, dann kann der Chor abstimmen.')
    : stimmenAbgegeben === 0
      ? tx('Noch hat niemand abgestimmt — teile den Link mit dem Chor.')
      : tx`${stimmenAbgegeben} Abstimmungen sind eingegangen, ${ohneJa.length} Stücke haben noch kein Ja.`;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">{gruss(clock)}</h1>
          <p className="text-muted-foreground">{intro}</p>
        </div>
        {crud.stueckeliste.canWrite && (
          <Button onClick={() => crud.stueckeliste.openCreate({})}>
            <IconPlus size={16} className="mr-1 shrink-0" />
            {tx('Neues Stück')}
          </Button>
        )}
      </div>

      <DashboardGrid
        variant="split"
        kpis={
          <StatCardRow>
            <StatCard
              title={tx('Abgegebene Stimmen')}
              value={stimmenAbgegeben}
              description={tx('Abstimmungen von Sängerinnen und Sängern')}
              icon={<IconCheck size={18} className="text-muted-foreground" />}
            />
            <StatCard
              title={tx('Stücke zur Wahl')}
              value={stueckeliste.length}
              description={tx('aktueller Stand der Stückeliste')}
              icon={<IconMusic size={18} className="text-muted-foreground" />}
            />
            <StatCard
              title={appLabel('saengerinnen_und_saenger')}
              value={saengerinnenUndSaenger.length}
              description={tx('im Chor erfasst')}
              icon={<IconUsers size={18} className="text-muted-foreground" />}
            />
          </StatCardRow>
        }
        primary={
          <ChartWidget<EnrichedAbstimmung>
            title={tx('Ja-Stimmen je Stück')}
            rows={jaRows}
            dimension={{ kind: 'category', accessor: r => r.data.stueckName, label: tx('Stück') }}
            measure={{ aggregate: 'sum', label: tx('Ja-Stimmen'), value: () => 1, format: 'number' }}
          />
        }
        aside={
          <>
            <ChartWidget<(typeof saengerinnenUndSaenger)[number]>
              title={tx('Sängerinnen und Sänger je Stimmlage')}
              rows={saengerRows}
              dimension={{ kind: 'category', accessor: r => r.data.fields.stimmlage, label: tx('Stimmlage') }}
              interaction={{ mode: 'drill', onSegmentClick: seg => {
                const rec = saengerinnenUndSaenger.find(s => seg.rowIds.includes(`saenger:${s.record_id}`));
                if (rec) crud.saengerinnenUndSaenger.openDetail(rec);
              } }}
            />
            <WorkList
              title={tx('Stücke ohne Ja-Stimme')}
              items={ohneJa.map(s => ({
                id: s.record_id,
                title: s.fields.titel ?? '',
                secondLine: <span className="text-muted-foreground">{s.fields.komponist}</span>,
                action: crud.stueckeliste.canWrite ? { label: tx('Bearbeiten'), onClick: () => crud.stueckeliste.openEdit(s) } : undefined,
              }))}
              onItemClick={id => {
                const r = stueckeliste.find(x => x.record_id === id);
                if (r) crud.stueckeliste.openDetail(r);
              }}
              empty={{ text: tx('Jedes Stück hat mindestens eine Ja-Stimme.') }}
            />
            <div className="rounded-[27px] bg-card p-5 shadow-lg overflow-hidden space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{tx('Link zur Abstimmung')}</h3>
              <RepertoireAbstimmungQr size={160} />
            </div>
          </>
        }
      />
      {crud.surfaces}
    </div>
  );
}
