import { translate, type Locale } from '../i18n';
import type { ArenaSetup, Contestant, Match } from '../types/arena';
import { isAnnouncement, matchSetup, summarize } from './arena';
import { renderEvent, renderPeriod, renderRoundTitle } from './arenaText';
import { ARENA_TEXTS } from './data';
import { label } from './labels';
import { capitalize } from './renderText';
import { KILL_CAUSES, killCause } from './storedRecords';

/** A match told from start to end, ready to be written as text or as a page (maintainer feedback). */
export type Chronicle = {
  title: string;
  /** Themed arena, season, tournament match. */
  subtitle?: string;
  lang: Locale;
  labels: {
    contestants: string;
    summary: string;
    contestant: string;
    defeats: string;
    fell: string;
    facts: string;
  };
  /** The match in numbers: periods, eliminations by cause, the monster. */
  facts: string[];
  sides: {
    name?: string;
    members: { id: string; name: string; detail: string }[];
  }[];
  rounds: { title: string; lines: { text: string; narrator: boolean }[] }[];
  /** "Winner", "Winning team"… and who. */
  verdict: { label: string; names: string; note?: string };
  rows: { name: string; defeats: number; fate: string }[];
};

const nameOf = (c: Contestant) =>
  `${c.character.firstName} ${c.character.lastName}`.trim();

export const chronicleOf = (
  base: ArenaSetup,
  match: Match,
  locale: Locale,
  voice?: string,
): Chronicle => {
  const t = (
    key: Parameters<typeof translate>[1],
    params?: Record<string, string | number>,
  ) => translate(locale, key, params);
  const setup = matchSetup(base, match);
  const texts = ARENA_TEXTS[locale];
  const byId = new Map(setup.contestants.map((c) => [c.id, c]));
  const summary = summarize(setup, match);
  const subtitle = [
    base.theme && texts.themes[base.theme]?.name,
    base.season && texts.seasons[base.season]?.name,
    base.tournament &&
      t('arena.matchOf', {
        current: base.tournament.current + 1,
        total: base.tournament.matches,
      }),
  ]
    .filter(Boolean)
    .join(' · ');
  const sides = setup.sides
    .map((side) => ({
      ...(side.kind === 'team' && side.name && { name: side.name }),
      members: setup.contestants
        .filter((c) => c.sideId === side.id)
        .map((c) => ({
          id: c.id,
          name: nameOf(c),
          detail:
            `${label('race', c.character.race, c.character.gender, locale)}, ${label(
              'class',
              c.character.characterClass,
              c.character.gender,
              locale,
            )}`.toLocaleLowerCase(locale),
        })),
    }))
    .filter((side) => side.members.length);
  const rounds = match.rounds.map((round) => ({
    title: renderRoundTitle(
      round,
      locale,
      round.events.some((e) => e.eventId.startsWith('event-finale')),
    ),
    lines: round.events.map((e) => ({
      text: renderEvent(e, setup, locale, voice),
      narrator: isAnnouncement(e),
    })),
  }));
  const winners = summary.winners.map((id) => nameOf(byId.get(id)!));
  const side = setup.sides.find(
    (s) => s.id === byId.get(summary.winners[0])?.sideId,
  );
  const team = side?.kind === 'team' ? side.name : undefined;
  const verdict = summary.couple
    ? { label: t('arena.winnerCouple'), names: winners.join(' & ') }
    : summary.shared
      ? { label: t('arena.winnersShared'), names: winners.join(', ') }
      : team
        ? {
            label: t('arena.winnerTeam'),
            names: `${team} (${winners.join(', ')})`,
          }
        : { label: t('arena.winner'), names: winners[0] };
  const fact = (name: string, value: string | number) =>
    t('arena.chronicle.fact', { label: name, value });
  const causes = new Map<string, number>();
  for (const e of match.rounds.flatMap((r) => r.events)) {
    if (!e.defeated.length) continue;
    const cause = killCause(e.eventId);
    causes.set(cause, (causes.get(cause) ?? 0) + e.defeated.length);
  }
  const monster = match.monster && texts.monsters[match.monster.id];
  const facts = [
    fact(t('arena.chronicle.periods'), match.rounds.length),
    ...KILL_CAUSES.filter((c) => causes.get(c)).map((c) =>
      fact(t(`arena.kill.${c}`), causes.get(c)!),
    ),
    ...(monster
      ? [
          fact(
            t('arena.chronicle.monster'),
            t(
              match.monster!.slain
                ? 'arena.chronicle.monsterSlain'
                : 'arena.chronicle.monsterLeft',
              { monster: capitalize(monster.the) },
            ),
          ),
        ]
      : []),
  ];
  return {
    title: t('arena.chronicle.title'),
    ...(subtitle && { subtitle }),
    lang: locale,
    labels: {
      contestants: t('arena.chronicle.contestants'),
      summary: t('arena.summary'),
      contestant: t('arena.contestant'),
      defeats: t('arena.defeats'),
      fell: t('arena.fell'),
      facts: t('arena.chronicle.facts'),
    },
    facts,
    sides,
    rounds,
    verdict: {
      ...verdict,
      ...(summary.decree && { note: t('arena.byDecree') }),
    },
    rows: summary.rows.map((row) => ({
      name: nameOf(byId.get(row.id)!),
      defeats: row.defeats,
      fate:
        row.defeatedRound === undefined
          ? t('arena.survived')
          : renderPeriod(row.defeatedRound, locale, summary.finaleRound),
    })),
  };
};

/** The chronicle as Markdown text. */
export const chronicleText = (c: Chronicle): string => {
  const out: string[] = [`# ${c.title}`];
  if (c.subtitle) out.push('', `_${c.subtitle}_`);
  out.push('', `## ${c.labels.contestants}`, '');
  for (const side of c.sides) {
    const members = side.members.map((m) => `${m.name} (${m.detail})`);
    out.push(
      side.name
        ? `- **${side.name}**: ${members.join(', ')}`
        : `- ${members[0]}`,
    );
  }
  for (const round of c.rounds) {
    out.push('', `## ${round.title}`, '');
    for (const line of round.lines)
      out.push(line.narrator ? `> ${line.text}` : line.text, '');
    out.pop();
  }
  out.push('', `## ${c.labels.summary}`, '');
  out.push(`**${c.verdict.label}**`, '', c.verdict.names);
  if (c.verdict.note) out.push('', `_${c.verdict.note}_`);
  out.push(
    '',
    `| ${c.labels.contestant} | ${c.labels.defeats} | ${c.labels.fell} |`,
    '| --- | ---: | --- |',
    ...c.rows.map((r) => `| ${r.name} | ${r.defeats} | ${r.fate} |`),
  );
  out.push('', `## ${c.labels.facts}`, '', ...c.facts.map((f) => `- ${f}`));
  return out.join('\n') + '\n';
};

/** Text made safe for a standalone page. */
export const escapeHtml = (text: string): string =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/**
 * The chronicle as a standalone page, to keep or print as PDF; `portrait`
 * gives each contestant's image URL (absolute, or a data URL), if any.
 */
export const chronicleHtml = (
  c: Chronicle,
  portrait: (id: string) => string | undefined = () => undefined,
): string => {
  const member = (m: Chronicle['sides'][number]['members'][number]) => {
    const src = portrait(m.id);
    return `<li>${src ? `<img src="${escapeHtml(src)}" alt="">` : ''}<span><strong>${escapeHtml(m.name)}</strong><br><small>${escapeHtml(m.detail)}</small></span></li>`;
  };
  const sides = c.sides
    .map(
      (side) =>
        `<section class="side">${side.name ? `<h3>${escapeHtml(side.name)}</h3>` : ''}<ul>${side.members.map(member).join('')}</ul></section>`,
    )
    .join('');
  const rounds = c.rounds
    .map(
      (round) =>
        `<section><h2>${escapeHtml(round.title)}</h2>${round.lines
          .map((line) =>
            line.narrator
              ? `<p class="narrator">${escapeHtml(line.text)}</p>`
              : `<p>${escapeHtml(line.text)}</p>`,
          )
          .join('')}</section>`,
    )
    .join('');
  const rows = c.rows
    .map(
      (r) =>
        `<tr><td>${escapeHtml(r.name)}</td><td class="n">${r.defeats}</td><td>${escapeHtml(r.fate)}</td></tr>`,
    )
    .join('');
  return `<!doctype html>
<html lang="${c.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(c.title)}</title>
<style>
body { font-family: Georgia, 'Times New Roman', serif; max-width: 42rem; margin: 2rem auto; padding: 0 1rem; line-height: 1.55; color: #1f1a14; background: #fbf7ef; }
h1 { text-align: center; margin-bottom: 0.25rem; }
.subtitle { text-align: center; font-style: italic; margin-top: 0; }
h2 { border-bottom: 1px solid #b9a882; padding-bottom: 0.2rem; margin-top: 2rem; break-after: avoid; }
.sides { display: flex; flex-wrap: wrap; gap: 1rem; }
.side { flex: 1 1 12rem; }
.side h3 { margin: 0 0 0.4rem; }
.side ul { list-style: none; padding: 0; margin: 0; }
.side li { display: flex; gap: 0.5rem; align-items: center; margin-bottom: 0.4rem; }
.side img { width: 48px; height: 48px; object-fit: cover; object-position: top; border-radius: 4px; }
.narrator { font-style: italic; border-left: 3px solid #b9a882; padding-left: 0.75rem; }
.verdict { font-size: 1.2rem; }
table { border-collapse: collapse; width: 100%; }
th, td { text-align: left; padding: 0.25rem 0.5rem; border-bottom: 1px solid #ddd2bb; }
.n { text-align: right; }
@media print { body { background: none; margin: 0; } section { break-inside: auto; } }
</style>
</head>
<body>
<h1>${escapeHtml(c.title)}</h1>
${c.subtitle ? `<p class="subtitle">${escapeHtml(c.subtitle)}</p>` : ''}
<h2>${escapeHtml(c.labels.contestants)}</h2>
<div class="sides">${sides}</div>
${rounds}
<section>
<h2>${escapeHtml(c.labels.summary)}</h2>
<p class="verdict"><strong>${escapeHtml(c.verdict.label)}</strong><br>${escapeHtml(c.verdict.names)}</p>
${c.verdict.note ? `<p><em>${escapeHtml(c.verdict.note)}</em></p>` : ''}
<h3>${escapeHtml(c.labels.facts)}</h3>
<ul>${c.facts.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}</ul>
<table><thead><tr><th>${escapeHtml(c.labels.contestant)}</th><th class="n">${escapeHtml(c.labels.defeats)}</th><th>${escapeHtml(c.labels.fell)}</th></tr></thead><tbody>${rows}</tbody></table>
</section>
</body>
</html>
`;
};
