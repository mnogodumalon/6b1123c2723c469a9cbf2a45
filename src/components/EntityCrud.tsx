/**
 * EntityCrud — pre-generated CRUD + overlay plumbing for the dashboard.
 * Compose it; NEVER re-roll dialog state, submit handlers, an overlay stack
 * or a RecordOverlayHost in the page — this file owns all of it.
 *
 * API at a glance:
 *   const data = useDashboardData();
 *   const crud = useEntityCrud(data, {
 *     // optional — the ONE semantic slot on the overlay: the record's next
 *     // workflow step. Return undefined for types without one.
 *     footer: (top) => top.type === 'stueckeliste'
 *       ? { label: …, onClick: () => … }
 *       : undefined,
 *   });
 *
 *   `top.type` is the SAME camelCase key as `crud.<entity>` — one spelling
 *   per entity, everywhere in this API.
 *   …
 *   crud.stueckeliste.openCreate({ …defaults })   // create dialog, prefilled — defaults are
 *                                       // shape-tolerant: bare lookup keys / record ids are fine
 *   crud.stueckeliste.openEdit(record)            // edit dialog (recordId + defaults wired)
 *   crud.stueckeliste.openDetail(record)          // record overlay — pass the RAW record,
 *                                       // enrichment is resolved inside
 *   crud.overlay                         // RecordOverlayStack<OverlayItem> for drills:
 *                                       // push / pop / replace / close
 *   crud.enriched.stueckeliste              // the display-ready array for EVERY entity —
 *                                       // Enriched* where relations exist, the raw array
 *                                       // otherwise. Reuse these; never call enrich*()
 *                                       // in the page, and never guess which entity has
 *                                       // one: they all do.
 *   {crud.surfaces}                      // render ONCE at the end of the page JSX:
 *                                       // all entity dialogs + the overlay host
 *
 * Built in (do NOT re-implement): optimistic update + Rückgängig counter-write
 * on edit, fetchAll-on-error, edit-from-overlay, and per-entity overlay bodies
 * (RecordHeader + <{Entity}Details> with every relation reachable and the
 * contextual "+" prefilled; list-field back-references additionally get a
 * "choose existing" picker that links an EXISTING record — built in, do not
 * re-roll). Drag writes (onEventDrop/onCardMove) stay YOURS:
 * optimistic setter first, PATCH in background, undoToast with counter-write.
 *
 * Overlay content per entity (the host renders these — you never compose
 * Details blocks yourself):
 *   stueckeliste: titel, komponist, epoche, schwierigkeit  ·  ← abstimmung (list + contextual +)
 *   saengerinnen_und_saenger: teilnehmer_vorname, teilnehmer_nachname, stimmlage  ·  ← abstimmung (list + contextual +)
 *   abstimmung: teilnehmer, stueck, antwort  ·  → saengerinnen_und_saenger · → stueckeliste
 */
import { useState, useMemo, type ReactNode } from 'react';
import type { Stueckeliste, SaengerinnenUndSaenger, Abstimmung } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl } from '@/services/livingAppsService';
import { enrichAbstimmung } from '@/lib/enrich';
import type { EnrichedAbstimmung } from '@/types/enriched';
import { useDashboardData } from '@/hooks/useDashboardData';
import {
  useRecordOverlayStack, RecordOverlayHost, RecordHeader,
  type RecordOverlayStack,
} from '@/components/widgets/RecordView';
import { StueckelisteDialog, type StueckelisteDialogDefaults } from '@/components/dialogs/StueckelisteDialog';
import { StueckelisteDetails } from '@/components/details/StueckelisteDetails';
import { SaengerinnenUndSaengerDialog, type SaengerinnenUndSaengerDialogDefaults } from '@/components/dialogs/SaengerinnenUndSaengerDialog';
import { SaengerinnenUndSaengerDetails } from '@/components/details/SaengerinnenUndSaengerDetails';
import { AbstimmungDialog, type AbstimmungDialogDefaults } from '@/components/dialogs/AbstimmungDialog';
import { AbstimmungDetails } from '@/components/details/AbstimmungDetails';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { t, appLabel } from '@/i18n';
import { undoToast } from '@/lib/polish';
import { usePermissions } from '@/lib/permissions';
import { toast } from 'sonner';
import { syncDoorsAfterWrite } from '@/lib/publicDoors';
import { displayNameOf } from '@/lib/journey/rules';

// The overlay union — one branch per entity, `record` typed the way the data
// flows: Enriched* where enrichment exists, the raw record type otherwise.
// The host resolves enrichment itself; pages pass raw records everywhere.
export type OverlayItem =
  | { type: 'stueckeliste'; record: Stueckeliste }
  | { type: 'saengerinnenUndSaenger'; record: SaengerinnenUndSaenger }
  | { type: 'abstimmung'; record: EnrichedAbstimmung };

/** The useDashboardData() return — pass it in, never re-fetch inside. */
export type EntityCrudData = ReturnType<typeof useDashboardData>;

export interface EntityCrudOptions {
  /** Per-type overlay footer — the record's next workflow step. */
  /** The action may return a sentence — the reason the step was NOT taken; the overlay shows it under the button. */
  footer?: (top: OverlayItem) => ReactNode | { label: ReactNode; onClick: () => void | string | Promise<void | string> } | undefined;
  placement?: 'side' | 'center';
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export interface EntityCrudApi<TRecord, TDefaults> {
  /** Open the create dialog, optionally prefilled (shape-tolerant defaults). */
  openCreate: (defaults?: TDefaults) => void;
  /** Open the edit dialog for a record (recordId + defaults are wired). */
  openEdit: (record: TRecord) => void;
  /** Open the record overlay (raw record is fine — enrichment resolved inside). */
  openDetail: (record: TRecord) => void;
  /** May the signed-in user create/change records of this list? (the
   *  platform's rights — show a „+ Neu“ only when true; openCreate/openEdit
   *  refuse with a notice otherwise). */
  canWrite: boolean;
}

export interface EntityCrud {
  /** The overlay stack for drills: push / pop / replace / close. */
  overlay: RecordOverlayStack<OverlayItem>;
  /** Render ONCE at the end of the page JSX — all dialogs + the overlay host. */
  surfaces: ReactNode;
  stueckeliste: EntityCrudApi<Stueckeliste, StueckelisteDialogDefaults>;
  saengerinnenUndSaenger: EntityCrudApi<SaengerinnenUndSaenger, SaengerinnenUndSaengerDialogDefaults>;
  abstimmung: EntityCrudApi<Abstimmung, AbstimmungDialogDefaults>;
  /** The display-ready array per entity: Enriched* where an enrich function
   *  exists, the raw array otherwise. One key per entity so no page has to
   *  know which is which. Reuse these; never re-enrich in the page. */
  enriched: { stueckeliste: Stueckeliste[]; saengerinnenUndSaenger: SaengerinnenUndSaenger[]; abstimmung: EnrichedAbstimmung[] };
}

export function useEntityCrud(data: EntityCrudData, options?: EntityCrudOptions): EntityCrud {
  const overlay = useRecordOverlayStack<OverlayItem>();
  // the platform's rights of the signed-in user (lib/permissions.ts) — unknown = allowed
  const perms = usePermissions();
  const refuse = () => { toast.error(t('perm_denied_title'), { description: t('perm_denied_desc') }); };
  const [stueckelisteDialog, setStueckelisteDialog] = useState<{ defaults?: StueckelisteDialogDefaults; editing?: Stueckeliste } | null>(null);
  const [saengerinnenUndSaengerDialog, setSaengerinnenUndSaengerDialog] = useState<{ defaults?: SaengerinnenUndSaengerDialogDefaults; editing?: SaengerinnenUndSaenger } | null>(null);
  const [abstimmungDialog, setAbstimmungDialog] = useState<{ defaults?: AbstimmungDialogDefaults; editing?: Abstimmung } | null>(null);
  const enrichedAbstimmung = useMemo(() => enrichAbstimmung(data.abstimmung, { saengerinnenUndSaengerMap: data.saengerinnenUndSaengerMap, stueckelisteMap: data.stueckelisteMap }), [data.abstimmung, data.saengerinnenUndSaengerMap, data.stueckelisteMap]);

  function detailStueckeliste(record: Stueckeliste, push = false) {
    const item: OverlayItem = { type: 'stueckeliste', record };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitStueckeliste(fields: Stueckeliste['fields']) {
    const editing = stueckelisteDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setStueckeliste(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateStueckelisteEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('stueckeliste')} — ${t('crud_updated')}`, async () => {
        data.setStueckeliste(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateStueckelisteEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('stueckeliste', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createStueckelisteEntry(fields);
      undoToast(`${appLabel('stueckeliste')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('stueckeliste', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailSaengerinnenUndSaenger(record: SaengerinnenUndSaenger, push = false) {
    const item: OverlayItem = { type: 'saengerinnenUndSaenger', record };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitSaengerinnenUndSaenger(fields: SaengerinnenUndSaenger['fields']) {
    const editing = saengerinnenUndSaengerDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setSaengerinnenUndSaenger(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateSaengerinnenUndSaengerEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('saengerinnen_und_saenger')} — ${t('crud_updated')}`, async () => {
        data.setSaengerinnenUndSaenger(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateSaengerinnenUndSaengerEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('saengerinnen_und_saenger', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createSaengerinnenUndSaengerEntry(fields);
      undoToast(`${appLabel('saengerinnen_und_saenger')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('saengerinnen_und_saenger', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailAbstimmung(record: Abstimmung, push = false) {
    const rec = enrichedAbstimmung.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'abstimmung', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitAbstimmung(fields: Abstimmung['fields']) {
    const editing = abstimmungDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setAbstimmung(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateAbstimmungEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('abstimmung')} — ${t('crud_updated')}`, async () => {
        data.setAbstimmung(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateAbstimmungEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('abstimmung', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createAbstimmungEntry(fields);
      undoToast(`${appLabel('abstimmung')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('abstimmung', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  const surfaces = (
    <>
      <StueckelisteDialog
        open={stueckelisteDialog !== null}
        onClose={() => setStueckelisteDialog(null)}
        onSubmit={submitStueckeliste}
        defaultValues={stueckelisteDialog?.defaults}
        recordId={stueckelisteDialog?.editing?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Stueckeliste']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Stueckeliste']}
      />
      <SaengerinnenUndSaengerDialog
        open={saengerinnenUndSaengerDialog !== null}
        onClose={() => setSaengerinnenUndSaengerDialog(null)}
        onSubmit={submitSaengerinnenUndSaenger}
        defaultValues={saengerinnenUndSaengerDialog?.defaults}
        recordId={saengerinnenUndSaengerDialog?.editing?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['SaengerinnenUndSaenger']}
        enablePhotoLocation={AI_PHOTO_LOCATION['SaengerinnenUndSaenger']}
      />
      <AbstimmungDialog
        open={abstimmungDialog !== null}
        onClose={() => setAbstimmungDialog(null)}
        onSubmit={submitAbstimmung}
        defaultValues={abstimmungDialog?.defaults}
        recordId={abstimmungDialog?.editing?.record_id}
        saengerinnenUndSaengerList={data.saengerinnenUndSaenger}
        stueckelisteList={data.stueckeliste}
        enablePhotoScan={AI_PHOTO_SCAN['Abstimmung']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Abstimmung']}
      />
      <RecordOverlayHost
        overlay={overlay}
        placement={options?.placement}
        size={options?.size}
        footer={options?.footer}
        render={(top) => {
          if (top.type === 'stueckeliste') {
            return (
              <>
                <RecordHeader title={displayNameOf('stueckeliste', top.record.fields as Record<string, unknown>) || appLabel('stueckeliste')} subtitle={undefined} />
                <StueckelisteDetails
                  record={top.record}
                  abstimmungList={data.abstimmung}
                  onOpenAbstimmung={(r) => detailAbstimmung(r, true)}
                  onAddAbstimmung={perms.canWrite('abstimmung') ? () => setAbstimmungDialog({ defaults: { stueck: createRecordUrl(APP_IDS.STUECKELISTE, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          if (top.type === 'saengerinnenUndSaenger') {
            return (
              <>
                <RecordHeader title={displayNameOf('saengerinnen_und_saenger', top.record.fields as Record<string, unknown>) || appLabel('saengerinnen_und_saenger')} subtitle={undefined} />
                <SaengerinnenUndSaengerDetails
                  record={top.record}
                  abstimmungList={data.abstimmung}
                  onOpenAbstimmung={(r) => detailAbstimmung(r, true)}
                  onAddAbstimmung={perms.canWrite('abstimmung') ? () => setAbstimmungDialog({ defaults: { teilnehmer: createRecordUrl(APP_IDS.SAENGERINNEN_UND_SAENGER, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          if (top.type === 'abstimmung') {
            return (
              <>
                <RecordHeader title={displayNameOf('abstimmung', top.record.fields as Record<string, unknown>) || appLabel('abstimmung')} subtitle={undefined} />
                <AbstimmungDetails
                  record={top.record}
                  saengerinnenUndSaengerList={data.saengerinnenUndSaenger}
                  onOpenSaengerinnenUndSaenger={(r) => detailSaengerinnenUndSaenger(r, true)}
                  stueckelisteList={data.stueckeliste}
                  onOpenStueckeliste={(r) => detailStueckeliste(r, true)}
                />
              </>
            );
          }
          return null;
        }}
        canEdit={(top) => {
          if (top.type === 'stueckeliste') return perms.canWrite('stueckeliste');
          if (top.type === 'saengerinnenUndSaenger') return perms.canWrite('saengerinnen_und_saenger');
          if (top.type === 'abstimmung') return perms.canWrite('abstimmung');
          return true;
        }}
        onEdit={(top) => {
          overlay.close();
          if (top.type === 'stueckeliste') setStueckelisteDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'saengerinnenUndSaenger') setSaengerinnenUndSaengerDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'abstimmung') setAbstimmungDialog({ editing: top.record, defaults: top.record.fields });
        }}
      />
    </>
  );

  return {
    overlay,
    surfaces,
    stueckeliste: {
      openCreate: (defaults?: StueckelisteDialogDefaults) => (perms.canWrite('stueckeliste') ? setStueckelisteDialog({ defaults }) : refuse()),
      openEdit: (record: Stueckeliste) => (perms.canWrite('stueckeliste') ? setStueckelisteDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Stueckeliste) => detailStueckeliste(record, false),
      canWrite: perms.canWrite('stueckeliste'),
    },
    saengerinnenUndSaenger: {
      openCreate: (defaults?: SaengerinnenUndSaengerDialogDefaults) => (perms.canWrite('saengerinnen_und_saenger') ? setSaengerinnenUndSaengerDialog({ defaults }) : refuse()),
      openEdit: (record: SaengerinnenUndSaenger) => (perms.canWrite('saengerinnen_und_saenger') ? setSaengerinnenUndSaengerDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: SaengerinnenUndSaenger) => detailSaengerinnenUndSaenger(record, false),
      canWrite: perms.canWrite('saengerinnen_und_saenger'),
    },
    abstimmung: {
      openCreate: (defaults?: AbstimmungDialogDefaults) => (perms.canWrite('abstimmung') ? setAbstimmungDialog({ defaults }) : refuse()),
      openEdit: (record: Abstimmung) => (perms.canWrite('abstimmung') ? setAbstimmungDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Abstimmung) => detailAbstimmung(record, false),
      canWrite: perms.canWrite('abstimmung'),
    },
    enriched: { stueckeliste: data.stueckeliste, saengerinnenUndSaenger: data.saengerinnenUndSaenger, abstimmung: enrichedAbstimmung },
  };
}
