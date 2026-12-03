import { lookupLabel } from '@/i18n';

// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
/** A raw record URL (applookup reference). NEVER render this directly
 *  in JSX — it is a URL, not a display value. Show the enriched `*Name`
 *  field or resolve it via the entity map instead. Assignable to/from
 *  string everywhere; the `& {}` keeps the alias NAME visible in tsc
 *  error messages (a plain primitive alias gets normalized away). */
export type RecordUrl = string & {};
export type GeoLocation = { lat: number; long: number; info?: string };
/** A geo value as the REST API takes it on WRITE: `info` is required there
 *  (400 illegal_field_value "must contain the key 'info'" without it). A point
 *  nobody named — the device's position, a map click — is named by its
 *  coordinates. Every write path calls this (service, public client); anything
 *  that is not a point passes through untouched. */
export function geoForWire(v: unknown): unknown {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
  const g = v as { lat?: unknown; long?: unknown; info?: unknown };
  if (typeof g.lat !== 'number' || typeof g.long !== 'number') return v;
  if (typeof g.info === 'string' && g.info.trim()) return v;
  return { ...g, info: `${g.lat.toFixed(5)}, ${g.long.toFixed(5)}` };
}

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface Stueckeliste {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    titel?: string;
    komponist?: string;
    epoche?: LookupValue;
    schwierigkeit?: LookupValue;
  };
}

export interface SaengerinnenUndSaenger {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    teilnehmer_vorname?: string;
    teilnehmer_nachname?: string;
    stimmlage?: LookupValue;
  };
}

export interface Abstimmung {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    teilnehmer?: RecordUrl; // applookup -> URL zu 'SaengerinnenUndSaenger' Record
    stueck?: RecordUrl; // applookup -> URL zu 'Stueckeliste' Record
    antwort?: LookupValue;
  };
}

export const APP_IDS = {
  STUECKELISTE: '6b1123ad1f8e6efbfbfbb8d6',
  SAENGERINNEN_UND_SAENGER: '6b1123b291ffd5a0ae8f2836',
  ABSTIMMUNG: '6b1123b4101485acd03a3060',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'stueckeliste': {
    epoche: [{ key: "renaissance", get label() { return lookupLabel('stueckeliste', 'epoche', "renaissance") ?? "Renaissance"; } }, { key: "barock", get label() { return lookupLabel('stueckeliste', 'epoche', "barock") ?? "Barock"; } }, { key: "klassik", get label() { return lookupLabel('stueckeliste', 'epoche', "klassik") ?? "Klassik"; } }, { key: "romantik", get label() { return lookupLabel('stueckeliste', 'epoche', "romantik") ?? "Romantik"; } }, { key: "moderne", get label() { return lookupLabel('stueckeliste', 'epoche', "moderne") ?? "Moderne"; } }, { key: "zeitgenoessisch", get label() { return lookupLabel('stueckeliste', 'epoche', "zeitgenoessisch") ?? "Zeitgenössisch"; } }],
    schwierigkeit: [{ key: "leicht", get label() { return lookupLabel('stueckeliste', 'schwierigkeit', "leicht") ?? "Leicht"; } }, { key: "mittel", get label() { return lookupLabel('stueckeliste', 'schwierigkeit', "mittel") ?? "Mittel"; } }, { key: "schwer", get label() { return lookupLabel('stueckeliste', 'schwierigkeit', "schwer") ?? "Schwer"; } }],
  },
  'saengerinnen_und_saenger': {
    stimmlage: [{ key: "sopran", get label() { return lookupLabel('saengerinnen_und_saenger', 'stimmlage', "sopran") ?? "Sopran"; } }, { key: "alt", get label() { return lookupLabel('saengerinnen_und_saenger', 'stimmlage', "alt") ?? "Alt"; } }, { key: "tenor", get label() { return lookupLabel('saengerinnen_und_saenger', 'stimmlage', "tenor") ?? "Tenor"; } }, { key: "bass", get label() { return lookupLabel('saengerinnen_und_saenger', 'stimmlage', "bass") ?? "Bass"; } }],
  },
  'abstimmung': {
    antwort: [{ key: "ja", get label() { return lookupLabel('abstimmung', 'antwort', "ja") ?? "Ja"; } }, { key: "nein", get label() { return lookupLabel('abstimmung', 'antwort', "nein") ?? "Nein"; } }, { key: "wenn_noetig", get label() { return lookupLabel('abstimmung', 'antwort', "wenn_noetig") ?? "Wenn nötig"; } }],
  },
};

// Optimistic LookupValue writes: never re-type a label — resolve the schema
// option instead (its label is a locale-aware getter; falls back to the key).
// WRONG: status: { key: 'offen', label: 'Offen' }   (frozen in one language)
// RIGHT: status: lookupOption('<appKey>', 'status', 'offen')
export function lookupOption(app: string, field: string, key: string): LookupValue {
  return LOOKUP_OPTIONS[app]?.[field]?.find(o => o.key === key) ?? { key, label: key };
}

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'stueckeliste': {
    'titel': 'string/text',
    'komponist': 'string/text',
    'epoche': 'lookup/select',
    'schwierigkeit': 'lookup/select',
  },
  'saengerinnen_und_saenger': {
    'teilnehmer_vorname': 'string/text',
    'teilnehmer_nachname': 'string/text',
    'stimmlage': 'lookup/radio',
  },
  'abstimmung': {
    'teilnehmer': 'applookup/select',
    'stueck': 'applookup/select',
    'antwort': 'lookup/radio',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateStueckeliste = StripLookup<Stueckeliste['fields']>;
export type CreateSaengerinnenUndSaenger = StripLookup<SaengerinnenUndSaenger['fields']>;
export type CreateAbstimmung = StripLookup<Abstimmung['fields']>;