import type { SaengerinnenUndSaenger, Abstimmung } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface SaengerinnenUndSaengerDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: SaengerinnenUndSaenger;
  /** 1:N „Abstimmung" (teilnehmer): VOLLE Liste — der Block filtert auf diesen Record. */
  abstimmungList: Abstimmung[];
  /** Zeilen-Klick → overlay.push auf das Abstimmung-Detail (nie der Edit-Dialog). */
  onOpenAbstimmung: (record: Abstimmung) => void;
  /** Kontextuelles „+": öffnet den Abstimmung-Dialog mit diesem Record vorgesetzt. */
  onAddAbstimmung?: () => void;
}

export function SaengerinnenUndSaengerDetails({
  record,
  abstimmungList,
  onOpenAbstimmung,
  onAddAbstimmung,
}: SaengerinnenUndSaengerDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('saengerinnen_und_saenger', 'teilnehmer_vorname')} value={record.fields.teilnehmer_vorname} format="text" />
        <RecordField label={fieldLabel('saengerinnen_und_saenger', 'teilnehmer_nachname')} value={record.fields.teilnehmer_nachname} format="text" />
        <RecordField label={fieldLabel('saengerinnen_und_saenger', 'stimmlage')} value={record.fields.stimmlage} format="pill" />
      </RecordSection>

      <SatelliteSection
        title={appLabel('abstimmung')}
        items={abstimmungList.filter(r => extractRecordId(r.fields.teilnehmer) === record.record_id)}
        map={r => ({ name: displayNameOf('abstimmung', r.fields as Record<string, unknown>) || appLabel('abstimmung'), meta: undefined })}
        onOpen={onOpenAbstimmung}
        onAdd={onAddAbstimmung}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.SAENGERINNEN_UND_SAENGER} recordId={record.record_id} readOnly={!perms.canWrite('saengerinnen_und_saenger')} />
    </>
  );
}
