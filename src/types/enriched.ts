import type { Abstimmung } from './app';

export type EnrichedAbstimmung = Abstimmung & {
  teilnehmerName: string;
  stueckName: string;
};
