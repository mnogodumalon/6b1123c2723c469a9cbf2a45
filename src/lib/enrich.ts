import type { EnrichedAbstimmung } from '@/types/enriched';
import type { Abstimmung, SaengerinnenUndSaenger, Stueckeliste } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { displayPart } from '@/lib/journey/rules';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => displayPart(r.fields[f])).filter(Boolean).join(' ').trim();
}

interface AbstimmungMaps {
  saengerinnenUndSaengerMap: Map<string, SaengerinnenUndSaenger>;
  stueckelisteMap: Map<string, Stueckeliste>;
}

export function enrichAbstimmung(
  abstimmung: Abstimmung[],
  maps: AbstimmungMaps
): EnrichedAbstimmung[] {
  return abstimmung.map(r => ({
    ...r,
    teilnehmerName: resolveDisplay(r.fields.teilnehmer, maps.saengerinnenUndSaengerMap, 'teilnehmer_vorname'),
    stueckName: resolveDisplay(r.fields.stueck, maps.stueckelisteMap, 'titel'),
  }));
}
