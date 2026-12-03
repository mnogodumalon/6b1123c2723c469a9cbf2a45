/**
 * pages — the plan's DESIGNED public pages as data: ONE spec per page (`orchestrator/pagespec.py`), generated
 * from plan + structure. Its parts are in the plural (sources with their role, creates, selections,
 * counters, previews, extras); `src/config/entries.ts` and `src/config/lists.ts` are VIEWS of it.
 */
import type { PageSpec } from '@/lib/journey/pageSpec';

/** slug → the page's spec. Empty when the plan has no designed page shape. */
export const PAGES: Record<string, PageSpec> = {
  "repertoire-abstimmung": {
    "slug": "repertoire-abstimmung",
    "shape": "vote",
    "frame": {
      "link": null
    },
    "sources": [
      {
        "role": "options",
        "entity": "stueckeliste",
        "parentRef": null,
        "start": null,
        "end": null
      },
      {
        "role": "answers",
        "entity": "abstimmung",
        "listed": true
      }
    ],
    "creates": [
      {
        "role": "voter",
        "entity": "saengerinnen_und_saenger",
        "ref": "teilnehmer",
        "fields": [
          "teilnehmer_vorname",
          "teilnehmer_nachname",
          "stimmlage"
        ],
        "names": [
          "teilnehmer_vorname",
          "teilnehmer_nachname"
        ],
        "required": [
          "teilnehmer_vorname",
          "teilnehmer_nachname",
          "stimmlage"
        ],
        "deviceField": null,
        "keyField": null
      },
      {
        "role": "answer",
        "entity": "abstimmung",
        "fields": [],
        "names": [],
        "deviceField": null,
        "keyField": null,
        "edges": [
          {
            "field": "stueck",
            "to": "option"
          }
        ],
        "parentRef": null
      }
    ],
    "selections": [
      {
        "kind": "per_option",
        "field": "stueck",
        "choice": "antwort",
        "source": "stueckeliste"
      }
    ],
    "counters": [
      {
        "kind": "tally",
        "yes": "ja",
        "maybe": "wenn_noetig"
      }
    ],
    "previews": [],
    "extras": [],
    "reads": {}
  }
};
