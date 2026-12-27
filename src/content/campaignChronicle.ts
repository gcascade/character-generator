import { finaleAt, isLetterNews } from './campaignFinale';
import { translate, type Locale, type MessageKey } from '../i18n';
import type { Act, Campaign, CampaignState, Entry } from '../types/campaign';
import { rulesOf } from './campaignPlot';
import { clueSource, textsFor } from './campaignTextStory';
import type { Voice } from './storedPlayback';
import { characterOf, isClimax, situationById } from './campaign';
import { foeFateOf } from './campaignAdversary';
import { startState } from './campaignStart';
import { effectText, shownEffects } from './campaignEffects';
import { endingWords } from './campaignBook';
import { closingAt } from './campaignClosing';
import { epilogueChapters } from './campaignEpilogue';
import {
  askedLine,
  entryOption,
  renderEntry,
  renderEntryScene,
} from './campaignText';
import {
  companyNameOf,
  clueText,
  goalOf,
  placeTitle,
  villainOf,
} from './campaignTextPeople';
import {
  endLine,
  endTitleKey,
  fateLine,
  narratorLine,
  openingLines,
} from './campaignTextNarrator';
import {
  exitOf,
  leavingLine,
  settingOf,
  skyCounted,
  skyCountedKey,
} from './campaignTextScene';
import { escapeHtml } from './arenaChronicle';
import { label } from './labels';
import { itineraryOf, mapOf, mapSvg } from './campaignMap';
import { questOf } from './campaignQuest';
import { introOf, meetingsOf } from './campaignIntros';
import { beatsAt } from './campaignBeats';

export type ChronicleLine = {
  text: string;
  /** `act`: an act's name (spec 020), a heading of its own. */
  kind: 'scene' | 'choice' | 'narrator' | 'plain' | 'act';
};

/** A titled paragraph and its lines. */
type Section = { title: string; text: string; notebook: string[] };

/** A campaign told from its start to now (spec 018 FR-017, research R16): text or a page to print. */
export type CampaignChronicle = {
  title: string;
  subtitle: string;
  lang: Locale;
  labels: {
    company: string;
    epilogue: string;
    numbers: string;
    map: string;
    itinerary: string;
    /** Spec 020 stage 2: what the company learned in an arc. */
    learned: string;
    /** Spec 020 stage 5: the side leads still open. */
    side: string;
    /** Spec 024 stage 2: the people met in an arc. */
    met: string;
    /** Spec 023 stage 1: the members' personal quests. */
    personal: string;
    /** Spec 027 stage 3: the relics met. */
    relics: string;
    notebook: string;
  };
  /** The map of the travels (spec 019) as a standalone SVG, line glyphs only (prints in black and white). */
  map: string;
  /** The places in travel order, by arc (spec 019). */
  itinerary: { title: string; places: string[] }[];
  company: { id: string; name: string; detail: string }[];
  arcs: {
    title: string;
    meta: string;
    lines: ChronicleLine[];
    ending?: string;
    /** Spec 020 stage 2: the clues found in the arc, as facts. */
    learned?: string[];
    /** Spec 020 stage 5: the marks made in this arc and still open (a town's standing goes with the last arc). */
    side?: string[];
    /** Spec 024 stage 2: who the company met in the arc (name, title, look). */
    met?: string[];
  }[];
  ending?: string;
  /** Spec 023 stage 1: each personal quest met, its sentence and its notebook (dated lines). */
  personal: Section[];
  /** Spec 027 stage 3: each relic met: how it looks, what was learned of it and where it is. */
  relics: Section[];
  /** Spec 026: the last evening and its choices, after the last arc. */
  lastAct?: { title: string; lines: ChronicleLine[] };
  /** Spec 026: the epilogue by chapters; a member's paragraph opens on their name. */
  epilogue: { title: string; paragraphs: { name?: string; text: string }[] }[];
  facts: string[];
};

/** The whole history before the last act, arc by arc: an arc ends with its arc-end decision. */
const byArc = (state: CampaignState): Entry[][] => {
  const arcs: Entry[][] = [[]];
  const closing = closingAt(state);
  for (const entry of closing < 0
    ? state.history
    : state.history.slice(0, closing)) {
    arcs.at(-1)!.push(entry);
    if (entry.kind === 'arcEnd') arcs.push([]);
  }
  return arcs.slice(0, state.arc + 1);
};

export const chronicleOf = (
  campaign: Campaign,
  state: CampaignState,
  locale: Locale,
  voice: Voice = 'classic',
): CampaignChronicle => {
  const t = (key: MessageKey, params?: Record<string, string | number>) =>
    translate(locale, key, params);
  const nameOf = (id: string) => {
    const c = characterOf(campaign, id);
    return c ? `${c.firstName} ${c.lastName}`.trim() : id;
  };
  const say = (
    line: Parameters<typeof narratorLine>[0],
    arc: number,
    key: string,
  ) => narratorLine(line, voice, locale, campaign, arc, key);
  const at = new Map(state.history.map((entry, i) => [entry, i]));
  // Spec 020 stage 5: the marks still open, under the arc that made them.
  const quest = questOf(campaign, state, locale);
  const side = quest.sideQuests;
  const personal = quest.personal.map((p) => ({
    title: [
      p.title,
      p.name,
      t(`campaign.thread.word.${p.kind}`),
      ...(p.ending ? [t(`campaign.thread.end.${p.ending}`)] : []),
    ].join(' · '),
    text: p.sentence,
    notebook: p.notebook.map(
      (n) => `${t('campaign.quest.day', { day: n.day })}. ${n.text}`,
    ),
  }));
  const relics = quest.relics.map((r) => ({
    title: r.title,
    text: r.look,
    notebook: [...r.known, ...r.where],
  }));
  // Spec 024 stage 2: each person met, under the arc of the first meeting.
  const meetings = meetingsOf(campaign, state);
  const metIn = (arc: number) =>
    meetings
      .filter((m) => m.arc === arc)
      .map((m) => introOf(campaign, state, m, locale))
      .filter((i) => !!i)
      .map((i) => `${i.name}, ${i.title}. ${i.look}`);
  const sideLeads = (arc: number) =>
    side.filter((q) => (q.arc ?? state.arc) === arc).map((q) => q.text);
  // Spec 020: arcs begun with the plot are told act by act.
  /** The entries of an arc (or of the last act), in words. */
  const tell = (entries: Entry[], arc: number, lines: ChronicleLine[]) => {
    let scene = '';
    const { acts } = textsFor(campaign, arc, locale);
    for (const entry of entries) {
      if (entry.kind === 'arcEnd') continue;
      if (entry.kind === 'announcement') {
        if (
          entry.announce === 'act-hunt' ||
          entry.announce === 'act-confrontation'
        ) {
          lines.push({
            text: acts[entry.announce.slice(4) as Act].name,
            kind: 'act',
          });
        }
        lines.push({
          text: renderEntry(entry, state, campaign, locale, arc, voice),
          kind: 'narrator',
        });
        continue;
      }
      const index = at.get(entry) ?? -1;
      if (entry.kind === 'situation') {
        // Spec 020 stage 3: a scene opens on its sky and its place.
        // Spec 024 stage 3: a member's reaction joins the setting; the stake follows the scene.
        const beats = beatsAt(campaign, state, index, locale);
        const setting = [
          settingOf(campaign, state, index, locale),
          beats.reaction,
        ]
          .filter(Boolean)
          .join(' ');
        if (setting) lines.push({ text: setting, kind: 'plain' });
        const text = renderEntryScene(entry, state, campaign, locale, arc);
        const key = `${entry.situationId}:${entry.node}`;
        if (text && key !== scene) lines.push({ text, kind: 'scene' });
        if (beats.stake) lines.push({ text: beats.stake, kind: 'plain' });
        scene = key;
        const actor = entry.actor ? nameOf(entry.actor) : '';
        const roll =
          entry.roll !== undefined
            ? entry.rolls
              ? t('campaign.rolls', {
                  name: actor,
                  first: entry.rolls[0],
                  second: entry.rolls[1],
                  roll: entry.roll,
                  chance: `${entry.chance}%`,
                })
              : t('campaign.roll', {
                  name: actor,
                  roll: entry.roll,
                  chance: `${entry.chance}%`,
                })
            : actor;
        const option = entryOption(entry, locale, campaign, state);
        lines.push({
          text: [option, roll, t(`campaign.outcome.${entry.outcome}`)]
            .filter(Boolean)
            .join(' — '),
          kind: 'choice',
        });
      } else {
        scene = '';
        const asked = askedLine(entry, campaign, locale, arc);
        if (asked) lines.push({ text: asked, kind: 'scene' });
      }
      const told = renderEntry(entry, state, campaign, locale, arc, voice);
      if (told) lines.push({ text: told, kind: 'plain' });
      for (const modifier of skyCounted(entry)) {
        lines.push({
          text: t(`campaign.skyCounted.${skyCountedKey(modifier)}`),
          kind: 'plain',
        });
      }
      const exit = exitOf(state, campaign, index, locale, arc);
      if (exit) lines.push({ text: exit, kind: 'plain' });
      const effects = shownEffects(entry.effects)
        .map((e) => effectText(e, campaign, t, locale).label)
        // Spec 022 stage 1: a label that is a sentence ("… improves.") loses its period inside the list.
        .map((label) => label.replace(/[.!]+$/, ''))
        .filter(Boolean);
      if (effects.length) {
        lines.push({
          text: `${t('campaign.chronicle.effects')} ${effects.join(', ')}.`,
          kind: 'plain',
        });
      }
      const leaving = leavingLine(campaign, state, index, locale);
      if (leaving) lines.push({ text: leaving, kind: 'plain' });
    }
  };
  const arcs = byArc(state).map((entries, arc) => {
    const goal = goalOf(campaign, arc, locale);
    const villain = villainOf(campaign, arc, locale);
    const lines: ChronicleLine[] = [];
    if (arc === 0) {
      for (const text of openingLines(campaign, startState(campaign), locale)) {
        lines.push({ text, kind: 'plain' });
      }
    } else {
      lines.push({ text: goal.text, kind: 'plain' });
    }
    if (rulesOf(campaign, arc) >= 1) {
      lines.push({
        text: textsFor(campaign, arc, locale).acts.lead.name,
        kind: 'act',
      });
    }
    // Spec 029: what the letters say comes after the arc's last words.
    const news = entries.filter(isLetterNews);
    // A finale may open on them instead (a campaign that waited for it under older rules).
    const closed =
      !!state.endings[arc] && news.length > 0 && !finaleAt(campaign, arc);
    tell(
      closed ? entries.filter((e) => !isLetterNews(e)) : entries,
      arc,
      lines,
    );
    const ending = state.endings[arc];
    if (ending) {
      lines.push({
        text: [
          say(endLine(state, arc, ending, locale), arc, `${arc}:end`),
          fateLine(state, campaign, arc, locale),
        ]
          .filter(Boolean)
          .join(' '),
        kind: 'narrator',
      });
    }
    if (closed) tell(news, arc, lines);
    return {
      title: goal.title,
      meta: villain.epithet
        ? `${villain.name}, ${villain.epithet}`
        : villain.name,
      lines,
      ...(ending && { ending: t(endTitleKey(state, arc, ending)) }),
      ...(state.cluesFound[arc]?.length && {
        learned: state.cluesFound[arc].map((id) =>
          [
            clueText(campaign, arc, id, 'found', locale),
            // Spec 028: who or what taught it.
            clueSource(campaign, state, arc, id, locale),
          ]
            .filter(Boolean)
            .join(' '),
        ),
      }),
      ...(sideLeads(arc).length && { side: sideLeads(arc) }),
      ...(metIn(arc).length && { met: metIn(arc) }),
    };
  });
  const count = (ending: string) =>
    state.endings.filter((e) => e === ending).length;
  const deaths = state.order.filter(
    (id) => state.members[id].status === 'dead',
  );
  const recruits = state.history.filter(
    (e) => e.kind === 'recruit' && e.accepted,
  );
  // Third playtest: the foes brought down are the adversaries beaten in the end and the monsters met on the way.
  const foes =
    state.arcEnds.filter((end) =>
      end.fate
        ? foeFateOf(end.fate) === 'beaten'
        : end.ending === 'victory' || end.ending === 'bittersweet',
    ).length +
    state.history.filter((e) => {
      const scene =
        e.kind === 'situation' && e.node === 'beaten'
          ? situationById(e.situationId ?? '')
          : undefined;
      return !!scene && !isClimax(scene);
    }).length;
  const facts = [
    t('campaign.endings', {
      victories: count('victory'),
      bitter: count('bittersweet'),
      defeats: count('defeat') + count('forestalled'),
      cold: count('cold') + count('late'),
      escape: count('escape'),
    }),
    t('campaign.chronicle.days', { count: state.day }),
    t('campaign.chronicle.deaths', { count: deaths.length }),
    t('campaign.chronicle.recruits', { count: recruits.length }),
    t('campaign.chronicle.bosses', { count: foes }),
  ];
  const evening = closingAt(state);
  const last: ChronicleLine[] = [];
  if (evening >= 0) tell(state.history.slice(evening), state.arc, last);
  const epilogue = epilogueChapters(campaign, state, locale).map((chapter) => ({
    title: t(`campaign.epilogue.${chapter.id}`),
    paragraphs: chapter.paragraphs.map((p) => ({
      ...(p.member && { name: nameOf(p.member) }),
      text: p.text,
    })),
  }));
  const kindOf = (kind: string, size?: string) =>
    size
      ? t(`campaign.size.${size}` as MessageKey)
      : t(`place.${kind}` as MessageKey);
  const itinerary = itineraryOf(state).map((group) => ({
    title: t('campaign.map.arc', { arc: group.arc + 1 }),
    places: group.places.map(
      (stop) =>
        `${placeTitle(stop.place, locale)} (${kindOf(stop.place.kind, stop.size)})` +
        (stop.known ? ` (${t('campaign.map.again')})` : ''),
    ),
  }));
  const map = mapSvg(
    mapOf(campaign, state),
    (p) => placeTitle(p.place, locale),
    t('campaign.map.label'),
  );
  return {
    title: companyNameOf(campaign, locale),
    // Spec 026 stage 3: how it ended, as on the cover of the closed book.
    subtitle: state.ending
      ? t(endingWords(campaign, state), {
          villain: villainOf(campaign, state.arc, locale).name,
        })
      : t('campaign.status.playing'),
    lang: locale,
    labels: {
      company: t('campaign.chronicle.company'),
      epilogue: t('campaign.epilogue'),
      numbers: t('campaign.chronicle.numbers'),
      map: t('campaign.map'),
      itinerary: t('campaign.map.itinerary'),
      learned: t('campaign.quest.known'),
      side: t('campaign.quest.side'),
      met: t('campaign.intro.title'),
      personal: t('campaign.quest.personal'),
      relics: t('campaign.quest.relics'),
      notebook: t('campaign.quest.notebook'),
    },
    map,
    itinerary,
    company: state.order.map((id) => {
      const c = characterOf(campaign, id)!;
      return {
        id,
        name: nameOf(id),
        detail: `${label('class', c.characterClass, c.gender, locale)}, ${label('race', c.race, c.gender, locale)}`,
      };
    }),
    arcs,
    ...(state.ending && {
      ending: say(state.ending, state.arc, `${state.arc}:${state.ending}`),
    }),
    personal,
    relics,
    ...(last.length && {
      lastAct: { title: t('campaign.closing.title'), lines: last },
    }),
    epilogue,
    facts,
  };
};

const markdownLine = (line: ChronicleLine) =>
  line.kind === 'narrator'
    ? `> ${line.text}`
    : line.kind === 'act'
      ? `### ${line.text}`
      : line.kind === 'choice'
        ? `**${line.text}**`
        : line.text;

const htmlLine = (line: ChronicleLine) =>
  line.kind === 'act'
    ? `<h3 class="act">${escapeHtml(line.text)}</h3>`
    : `<p class="${line.kind}">${escapeHtml(line.text)}</p>`;

/** The chronicle in Markdown. */
export const chronicleText = (c: CampaignChronicle): string => {
  const out: string[] = [`# ${c.title}`, '', `_${c.subtitle}_`, ''];
  out.push(`## ${c.labels.company}`, '');
  for (const m of c.company) out.push(`- **${m.name}** (${m.detail})`);
  for (const arc of c.arcs) {
    out.push('', `## ${arc.title}`, '', `_${arc.meta}_`, '');
    for (const line of arc.lines) out.push(markdownLine(line), '');
    if (arc.learned) {
      out.push(
        `### ${c.labels.learned}`,
        '',
        ...arc.learned.map((l) => `- ${l}`),
        '',
      );
    }
    if (arc.side) {
      out.push(
        `### ${c.labels.side}`,
        '',
        ...arc.side.map((l) => `- ${l}`),
        '',
      );
    }
    if (arc.met) {
      out.push(`### ${c.labels.met}`, '', ...arc.met.map((l) => `- ${l}`), '');
    }
    if (arc.ending) out.push(`**${arc.ending}**`, '');
    out.pop();
  }
  if (c.lastAct) {
    out.push('', `## ${c.lastAct.title}`, '');
    for (const line of c.lastAct.lines) out.push(markdownLine(line), '');
    out.pop();
  }
  if (c.ending) out.push('', `> ${c.ending}`);
  for (const [title, list] of [
    [c.labels.personal, c.personal],
    [c.labels.relics, c.relics],
  ] as const) {
    if (!list.length) continue;
    out.push('', `## ${title}`);
    for (const p of list)
      out.push(
        '',
        `### ${p.title}`,
        '',
        p.text,
        '',
        ...p.notebook.map((l) => `- ${l}`),
      );
  }
  if (c.epilogue.length) {
    out.push('', `## ${c.labels.epilogue}`);
    for (const chapter of c.epilogue) {
      out.push('', `### ${chapter.title}`);
      for (const p of chapter.paragraphs)
        out.push('', p.name ? `**${p.name}.** ${p.text}` : p.text);
    }
  }
  if (c.itinerary.length) {
    out.push('', `## ${c.labels.itinerary}`);
    for (const group of c.itinerary) {
      out.push(
        '',
        `### ${group.title}`,
        '',
        ...group.places.map((p) => `- ${p}`),
      );
    }
  }
  out.push('', `## ${c.labels.numbers}`, '', ...c.facts.map((f) => `- ${f}`));
  return out.join('\n') + '\n';
};

/** The chronicle as a standalone page, to keep or print as PDF; `portrait` gives each member's image URL. */
export const chronicleHtml = (
  c: CampaignChronicle,
  portrait: (id: string) => string | undefined = () => undefined,
): string => {
  const e = escapeHtml;
  const company = c.company
    .map((m) => {
      const src = portrait(m.id);
      return `<li>${src ? `<img src="${e(src)}" alt="">` : ''}<span><strong>${e(m.name)}</strong><br><small>${e(m.detail)}</small></span></li>`;
    })
    .join('');
  const arcs = c.arcs
    .map(
      (arc) =>
        `<section><h2>${e(arc.title)}</h2><p class="meta">${e(arc.meta)}</p>${arc.lines.map(htmlLine).join('')}${
          arc.learned
            ? `<h3 class="act">${e(c.labels.learned)}</h3><ul>${arc.learned.map((l) => `<li>${e(l)}</li>`).join('')}</ul>`
            : ''
        }${
          arc.side
            ? `<h3 class="act">${e(c.labels.side)}</h3><ul>${arc.side.map((l) => `<li>${e(l)}</li>`).join('')}</ul>`
            : ''
        }${
          arc.met
            ? `<h3 class="act">${e(c.labels.met)}</h3><ul>${arc.met.map((l) => `<li>${e(l)}</li>`).join('')}</ul>`
            : ''
        }${arc.ending ? `<p class="ending">${e(arc.ending)}</p>` : ''}</section>`,
    )
    .join('');
  const section = (title: string, list: Section[]) =>
    list.length
      ? `<section><h2>${e(title)}</h2>${list
          .map(
            (p) =>
              `<h3 class="act">${e(p.title)}</h3><p>${e(p.text)}</p>${
                p.notebook.length
                  ? `<ul>${p.notebook.map((l) => `<li>${e(l)}</li>`).join('')}</ul>`
                  : ''
              }`,
          )
          .join('')}</section>`
      : '';
  const epilogue = c.epilogue.length
    ? `<section><h2>${e(c.labels.epilogue)}</h2>${c.epilogue
        .map(
          (chapter) =>
            `<h3 class="act">${e(chapter.title)}</h3>${chapter.paragraphs
              .map(
                (p) =>
                  `<p>${p.name ? `<strong>${e(p.name)}.</strong> ` : ''}${e(p.text)}</p>`,
              )
              .join('')}`,
        )
        .join('')}</section>`
    : '';
  const lastAct = c.lastAct
    ? `<section><h2>${e(c.lastAct.title)}</h2>${c.lastAct.lines.map(htmlLine).join('')}</section>`
    : '';
  return `<!doctype html>
<html lang="${c.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(c.title)}</title>
<style>
body { font-family: Georgia, 'Times New Roman', serif; max-width: 42rem; margin: 2rem auto; padding: 0 1rem; line-height: 1.55; color: #1f1a14; background: #fbf7ef; }
h1 { text-align: center; margin-bottom: 0.25rem; }
h3.act { font-variant: small-caps; letter-spacing: 0.05em; margin: 1.4rem 0 0.4rem; break-after: avoid; }
p { white-space: pre-line; }
.subtitle, .meta { text-align: center; font-style: italic; margin-top: 0; }
h2 { border-bottom: 1px solid #b9a882; padding-bottom: 0.2rem; margin-top: 2rem; break-after: avoid; }
.company { list-style: none; padding: 0; display: flex; flex-wrap: wrap; gap: 0.75rem; }
.company li { display: flex; gap: 0.5rem; align-items: center; flex: 1 1 12rem; }
.company img { width: 48px; height: 48px; object-fit: cover; object-position: top; border-radius: 4px; }
.narrator { font-style: italic; border-left: 3px solid #b9a882; padding-left: 0.75rem; }
.choice { font-weight: bold; margin-bottom: 0.2rem; }
.map svg { display: block; margin: 0 auto; }
.ending { font-size: 1.2rem; font-weight: bold; text-align: center; }
@media print { body { background: none; margin: 0; } section { break-inside: auto; } }
</style>
</head>
<body>
<h1>${e(c.title)}</h1>
<p class="subtitle">${e(c.subtitle)}</p>
<h2>${e(c.labels.company)}</h2>
<ul class="company">${company}</ul>
${c.itinerary.length ? `<section class="map"><h2>${e(c.labels.map)}</h2>${c.map}</section>` : ''}
${arcs}
${lastAct}
${c.ending ? `<p class="narrator">${e(c.ending)}</p>` : ''}
${section(c.labels.personal, c.personal)}
${section(c.labels.relics, c.relics)}
${epilogue}
<section>
<h2>${e(c.labels.numbers)}</h2>
<ul>${c.facts.map((f) => `<li>${e(f)}</li>`).join('')}</ul>
</section>
</body>
</html>
`;
};
