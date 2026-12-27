import type { Locale } from '../i18n';
import type {
  Campaign,
  CampaignState,
  CastRole,
  Trace,
} from '../types/campaign';
import type { Character, CharacterRace, Gender } from '../types/character';
import { castMember } from './campaign';
import { CAMPAIGN, CAMPAIGN_TEXTS } from './data';
import { handOf, handSign } from './campaignHand';
import { lieutenantArt, lieutenantFace, villainArt } from './campaignArt';
import { roleOf } from './campaignRivals';
import { traceOf } from './campaignLegacy';
import { lieutenantName, oldCompanyName } from './campaignTextPeople';
import { withDepth } from './depth';
import { label } from './labels';
import { renderNpc } from './npc';
import { createRandom } from './random';
import { storyTextsOf } from './campaignTextStory';

/**
 * Spec 024 stage 2: introduction cards. Each person the story names gets one card, once per campaign, at their first
 * meeting: the arc's adversary, its lieutenants, the side characters met, the mastermind once named. Rendering only:
 * derived from the history, never stored.
 */
export type MeetingKind =
  | 'villain'
  | 'lieutenant'
  | 'cast'
  | 'hand'
  /** Spec 026 stage 2: a former member of an earlier company (`id`: their trace). */
  | 'veteran';

export type Meeting = {
  /** `villain:<id>`, `lt:<id>`, `cast:<id>`, `hand`, `veteran:<trace>`. */
  key: string;
  kind: MeetingKind;
  id: string;
  arc: number;
  /** Index in `state.history` of the entry that first names them (`history.length`: the scene now on the table). */
  at: number;
};

/** A finale's adversary (spec 029) is met as any other: its story knows who it is. */
const isHand = (villainId: string) =>
  CAMPAIGN.villains.some((v) => v.id === villainId && v.hand && !v.finale);

/** Every first meeting so far, in the order of the tale. */
export const meetingsOf = (
  campaign: Campaign,
  state: CampaignState,
): Meeting[] => {
  const seen = new Set<string>();
  const out: Meeting[] = [];
  const meet = (kind: MeetingKind, id: string, arc: number, at: number) => {
    const key =
      kind === 'hand' ? 'hand' : `${kind === 'lieutenant' ? 'lt' : kind}:${id}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ key, kind, id, arc, at });
  };
  const opening = (arc: number, at: number) => {
    const villainId = campaign.arcs[arc]?.villainId;
    if (!villainId) return;
    if (isHand(villainId)) meet('hand', handOf(campaign).id, arc, at);
    else meet('villain', villainId, arc, at);
  };
  const remember = (id: string | undefined, arc: number, at: number) => {
    if (id && traceOf(campaign, id)?.kind === 'veteran')
      meet('veteran', id, arc, at);
  };
  let arc = 0;
  opening(0, 0);
  state.history.forEach((entry, at) => {
    if (entry.kind === 'arcEnd') {
      // Spec 026: the last act follows the last arc's end, and opens no other.
      if (arc === state.arc) return;
      arc += 1;
      opening(arc, at + 1);
      return;
    }
    if (entry.lieutenant) meet('lieutenant', entry.lieutenant, arc, at);
    if (entry.cast && castMember(campaign, entry.cast))
      meet('cast', entry.cast, arc, at);
    // Spec 028: the others a story's scene brought together.
    for (const id of entry.people ?? []) meet('cast', id, arc, at);
    remember(entry.trace, arc, at);
    if (entry.announce === 'hand-named')
      meet('hand', handOf(campaign).id, arc, at);
  });
  const now = state.situation;
  const at = state.history.length;
  if (now?.lieutenant) meet('lieutenant', now.lieutenant, state.arc, at);
  if (now?.cast && castMember(campaign, now.cast))
    meet('cast', now.cast, state.arc, at);
  remember(now?.trace, state.arc, at);
  return out;
};

/** The meetings told since history index `from` (the page shows those after the last choice). */
export const meetingsSince = (
  campaign: Campaign,
  state: CampaignState,
  from: number,
) => meetingsOf(campaign, state).filter((m) => m.at >= from);

export type Intro = {
  key: string;
  kind: MeetingKind;
  name: string;
  /** The epithet, or the trade and role in words. */
  title: string;
  look: string;
  manner?: string;
  known: string;
  rumoured?: string;
  /** A painted portrait (villains, lieutenants), else the card shows the race or a plain emblem. */
  art?: string;
  race?: CharacterRace;
  gender?: Gender;
  /** A former member of an earlier company: the character the player knew, and the trace. */
  member?: Character;
  trace?: Trace;
  /** Side characters: the role as the company sees it now (a traitor passes for an ally until unmasked). */
  role?: CastRole;
};

const pick = (list: string[] | undefined, seed: string) =>
  list?.length ? list[createRandom(seed).int(list.length)] : undefined;

const fillIntro = (text: string, values: Record<string, string>) =>
  text.replace(/\{(\w+)\}/g, (all, key: string) => values[key] ?? all);

/** A card's content, in words only (never a number nor a hidden role). */
export const introOf = (
  campaign: Campaign,
  state: CampaignState,
  meeting: Meeting,
  locale: Locale,
): Intro | undefined => {
  const texts = CAMPAIGN_TEXTS[locale];
  const intros = texts.intros;
  if (!intros) return undefined;
  const seed = `${campaign.seed}:intro:${meeting.key}`;
  const { key, kind, id } = meeting;
  // Spec 028: a written story knows its people.
  const own = storyTextsOf(campaign, meeting.arc, locale)?.intros[
    kind === 'villain' ? 'villain' : id
  ];
  if (kind === 'villain' || kind === 'hand') {
    const villain = texts.villains[id];
    if (!villain) return undefined;
    if (own && kind === 'villain')
      return {
        key,
        kind,
        name: villain.name,
        title: villain.epithet,
        ...own,
        // Only the manner names the adversary.
        manner: own.manner?.replaceAll('{villain}', villain.name),
        art: villainArt(id),
      };
    const sign = kind === 'hand' ? handSign(campaign, locale) : '';
    const values = { name: villain.name, epithet: villain.epithet, sign };
    return {
      key,
      kind,
      name: villain.name,
      title: villain.epithet,
      look: intros.villains[id] ?? '',
      manner: pick(intros.manner[kind], `${seed}:manner`),
      known: fillIntro(intros.known[kind], values),
      rumoured: fillIntro(
        pick(intros.rumoured[kind], `${seed}:rumour`) ?? '',
        values,
      ),
      art: villainArt(id),
    };
  }
  if (kind === 'lieutenant') {
    const lt = texts.lieutenants?.[id];
    if (!lt) return undefined;
    const art = lieutenantArt(id);
    if (own)
      return { key, kind, name: lt.name, title: lt.epithet, ...own, art };
    const values = { name: lt.name, epithet: lt.epithet };
    return {
      key,
      kind,
      name: lt.name,
      title: lt.epithet,
      look: intros.faces[lieutenantFace(id)] ?? '',
      manner: pick(intros.manner.lieutenant, `${seed}:manner`),
      known: fillIntro(intros.known.lieutenant, {
        ...values,
        name: lieutenantName(id, locale),
      }),
      rumoured: fillIntro(
        pick(intros.rumoured.lieutenant, `${seed}:rumour`) ?? '',
        values,
      ),
      art,
    };
  }
  if (kind === 'veteran') {
    const trace = traceOf(campaign, id);
    const member = trace?.member;
    if (!member) return undefined;
    const depth = member.content && withDepth(member, member.content);
    const name = member.firstName;
    const manner = pick(
      depth?.traitId ? texts.beats?.trait[depth.traitId] : undefined,
      `${seed}:manner`,
    );
    return {
      key,
      kind,
      name: `${name} ${member.lastName}`.trim(),
      title: `${label('race', member.race, member.gender, locale)}, ${label(
        'class',
        member.characterClass,
        member.gender,
        locale,
      ).toLocaleLowerCase(locale)}`,
      look: manner ? fillIntro(manner, { name }) : '',
      known: fillIntro(intros.known[`veteran-${trace.tone}`], {
        name,
        company: oldCompanyName(trace, locale),
        villain: texts.villains[trace.villainId]?.name ?? '',
      }),
      race: member.race,
      gender: member.gender,
      member,
      trace,
    };
  }
  const c = castMember(campaign, id);
  if (!c) return undefined;
  const role = castRoleShown(state, c);
  const world = texts.world.people[id.replace(/^w-/, '')];
  if (id.startsWith('w-') && world)
    return {
      key,
      kind,
      name: `${c.npc.firstName} ${c.npc.lastName}`.trim(),
      title:
        world.trade ??
        label('occupation', c.npc.occupation, c.npc.gender, locale),
      look: world.look,
      known: world.known,
      ...(world.rumoured && { rumoured: world.rumoured }),
      race: c.npc.race,
      gender: c.npc.gender,
      role,
    };
  const npc = renderNpc(c.npc, locale);
  const occupation = label(
    'occupation',
    c.npc.occupation,
    c.npc.gender,
    locale,
  );
  const known =
    role === 'ally' || role === 'rival'
      ? intros.known[role]
      : intros.known.cast;
  return {
    key,
    kind,
    name: c.npc.firstName,
    title: occupation,
    look: npc.look,
    known: fillIntro(known, { Occupation: occupation }),
    rumoured: npc.rumour,
    race: c.npc.race,
    gender: c.npc.gender,
    role,
  };
};

/** The role a side character shows: a traitor passes for an ally until unmasked (`cast:<id>` in `revealed`). */
export const castRoleShown = (
  state: CampaignState,
  c: Parameters<typeof roleOf>[1],
): CastRole => {
  const role = roleOf(state, c);
  return role === 'traitor' && !state.revealed.includes(`cast:${c.id}`)
    ? 'ally'
    : role;
};
