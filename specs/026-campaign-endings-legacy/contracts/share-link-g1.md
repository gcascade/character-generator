# Contract addendum: Arc Share Link `#g1.` (spec 026)

- **Stage 1**: no new element. A choice of 99 in element 5 means "the campaign was ended here" in an arc whose `rules`
  are ≥ 34; the choices after it are the last act's. A shared arc shows the last act and the epilogue when it holds
  them. Older versions of the app skip that choice and show the arc up to it.
- **Stage 2**: each arc entry may have an optional 7th element after `rules`, `legacy`: a list of at most two
  `[kindIndex, toneIndex, companyName | null, companyIndex, villainSlug, goalSlug, placeKindIndex, placeName,
characterPayload | null]` (tones: bright, dark). `characterPayload` is the member payload already used by the link. The
  finished campaign's id is never written. An unreadable trace makes the link unreadable, because the arc could not be
  replayed
  exactly.
- `rules` is always written when `legacy` is.
