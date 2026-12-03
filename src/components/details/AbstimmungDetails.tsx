import type { Abstimmung, SaengerinnenUndSaenger, Stueckeliste } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface AbstimmungDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Abstimmung;
  /** N:1-Ziel „SaengerinnenUndSaenger": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  saengerinnenUndSaengerList: SaengerinnenUndSaenger[];
  /** Klick auf die SaengerinnenUndSaenger-Relation → overlay.push auf dessen Detail. */
  onOpenSaengerinnenUndSaenger?: (record: SaengerinnenUndSaenger) => void;
  /** N:1-Ziel „Stueckeliste": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  stueckelisteList: Stueckeliste[];
  /** Klick auf die Stueckeliste-Relation → overlay.push auf dessen Detail. */
  onOpenStueckeliste?: (record: Stueckeliste) => void;
}

export function AbstimmungDetails({
  record,
  saengerinnenUndSaengerList,
  onOpenSaengerinnenUndSaenger,
  stueckelisteList,
  onOpenStueckeliste,
}: AbstimmungDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const teilnehmerTarget = saengerinnenUndSaengerList.find(r => r.record_id === extractRecordId(record.fields.teilnehmer));
  const stueckTarget = stueckelisteList.find(r => r.record_id === extractRecordId(record.fields.stueck));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('abstimmung', 'antwort')} value={record.fields.antwort} format="pill" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={2}>
        <RecordRelation
          label={fieldLabel('abstimmung', 'teilnehmer')}
          name={teilnehmerTarget ? (displayNameOf('saengerinnen_und_saenger', teilnehmerTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[teilnehmerTarget?.fields.teilnehmer_nachname].filter(Boolean).join(' · ') || undefined}
          onClick={teilnehmerTarget && onOpenSaengerinnenUndSaenger ? () => onOpenSaengerinnenUndSaenger!(teilnehmerTarget!) : undefined}
        />
        <RecordRelation
          label={fieldLabel('abstimmung', 'stueck')}
          name={stueckTarget ? (displayNameOf('stueckeliste', stueckTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[stueckTarget?.fields.komponist].filter(Boolean).join(' · ') || undefined}
          onClick={stueckTarget && onOpenStueckeliste ? () => onOpenStueckeliste!(stueckTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.ABSTIMMUNG} recordId={record.record_id} readOnly={!perms.canWrite('abstimmung')} />
    </>
  );
}
