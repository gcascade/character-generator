import type { Locale, MessageKey, MessageParams } from '../i18n';
import type { AppliedEffect, Campaign } from '../types/campaign';
import { attitudeWord, castMember, characterOf } from './campaign';
import {
  clueText,
  direText,
  foeName,
  itemName,
  itemThe,
  lieutenantName,
  personOf,
  placeTitle,
  skillName,
} from './campaignTextPeople';
import { regardWho } from './campaignTowns';
import { CAMPAIGN, CAMPAIGN_TEXTS } from './data';

/* What a choice did, in words (chips, journal and chronicle; spec 018). */

type T = (key: MessageKey, params?: MessageParams) => string;

const signed = (value: number) => (value > 0 ? `+${value}` : `${value}`);

/** A consequence in words, and what it means. */
export const effectText = (
  effect: AppliedEffect,
  campaign: Campaign,
  t: T,
  locale: Locale,
): { label: string; hint: string } => {
  const name =
    ('member' in effect &&
      effect.member &&
      characterOf(campaign, effect.member)?.firstName) ||
    '';
  switch (effect.kind) {
    case 'gold':
    case 'supplies':
    case 'reputation':
    case 'days':
      return {
        label: t(
          // Third playtest: "-1 ration", never "-1 rations".
          Math.abs(effect.value) === 1 &&
            (effect.kind === 'gold' || effect.kind === 'supplies')
            ? `effect.${effect.kind}.one`
            : `effect.${effect.kind}`,
          { value: signed(effect.value) },
        ),
        hint: effect.kind === 'supplies' ? t('campaign.hint.supplies') : '',
      };
    case 'fatigue':
      return {
        label: t('effect.fatigue', { name, value: signed(effect.value) }),
        hint: t('campaign.hint.fatigue'),
      };
    case 'hunger':
      return {
        label: t('effect.hunger', { value: effect.value }),
        hint: t('campaign.hint.hunger'),
      };
    case 'ate':
      return { label: t('effect.ate'), hint: '' };
    case 'lost':
      return {
        label: t(`effect.lost.${effect.how}`, {
          name,
          item: itemName(effect.item, locale),
        }),
        hint: '',
      };
    case 'recovered':
      return {
        label: t('effect.recovered', {
          name,
          item: itemName(effect.item, locale),
        }),
        hint: '',
      };
    case 'loot':
      // Spec 022 stage 1: a find kept, sold on the spot, or gold.
      if (effect.item && !effect.sold) {
        return {
          label: t('effect.item', {
            name,
            item: itemName(effect.item, locale),
          }),
          hint: '',
        };
      }
      return {
        label: effect.item
          ? t('effect.loot.sold', {
              item: itemName(effect.item, locale),
              value: signed(effect.gold ?? 0),
            })
          : t('effect.gold', { value: signed(effect.gold ?? 0) }),
        hint: effect.item ? t('campaign.hint.lootSold') : '',
      };
    case 'relic':
      // Spec 027 stage 3: what became of something with a past.
      return {
        label: t(`effect.relic.${effect.change}`, {
          name,
          a: itemName(effect.relic, locale),
          the: itemThe(effect.relic, locale),
        }),
        hint: effect.change === 'told' ? t('campaign.hint.relicTold') : '',
      };
    case 'item':
    case 'loseItem':
      return {
        label: t(`effect.${effect.kind}`, {
          name,
          item: itemName(effect.item, locale),
        }),
        hint: '',
      };
    case 'wound':
      return {
        label: t('effect.wound', {
          name,
          wound: t(`arena.wound.${effect.wound}`),
        }),
        hint: t('campaign.hint.wound'),
      };
    case 'ailment':
      return {
        label: t('effect.ailment', {
          name,
          ailment: t(`arena.ailment.${effect.ailment}` as MessageKey),
        }),
        hint: t('campaign.hint.ailment'),
      };
    case 'dire': {
      const dire = direText(effect.dire, locale);
      const label = effect.escalated
        ? t('effect.escalated', { dire: dire.label })
        : name
          ? t('effect.dire', { name, dire: dire.label })
          : t('effect.companyDire', { dire: dire.label });
      return {
        label: effect.escalated && name ? `${name} — ${label}` : label,
        hint: dire.hint,
      };
    }
    case 'cure': {
      const what = effect.dire
        ? direText(effect.dire, locale).label
        : effect.wound
          ? t(`arena.wound.${effect.wound}`)
          : effect.ailment
            ? t(`arena.ailment.${effect.ailment}` as MessageKey)
            : '';
      return {
        label: name
          ? t('effect.cure', { name, what })
          : t('effect.companyCure', { what }),
        hint: '',
      };
    }
    case 'affliction': {
      const texts = CAMPAIGN_TEXTS[locale].afflictions?.[effect.affliction];
      return {
        label: t(`effect.affliction.${effect.how}`, {
          name,
          affliction: texts?.label ?? effect.affliction,
        }),
        hint: texts?.hint ?? '',
      };
    }
    case 'death':
      return { label: t('effect.death', { name }), hint: '' };
    case 'thread':
      return {
        label: t(`effect.thread.${effect.change}`, { name }),
        hint: t(`campaign.thread.kind.${effect.thread}`),
      };
    case 'captured':
    case 'rescued':
      return { label: t(`effect.${effect.kind}`, { name }), hint: '' };
    case 'saved':
      return {
        label: t('effect.saved', { name, item: itemName(effect.item, locale) }),
        hint: '',
      };
    case 'reveal':
      return { label: t('effect.reveal', { name }), hint: '' };
    case 'hand':
      return {
        label: t('effect.hand'),
        hint: t(`effect.hand.${effect.hint}`),
      };
    case 'hint':
      return effect.hint === 'lead'
        ? {
            // Rules ≥ 26: a lead heard at the tavern has nobody's name on it.
            label: effect.member
              ? t('effect.hint.lead', { name })
              : t('effect.hint.lead.heard'),
            hint: t(`effect.hint.about.${effect.clue}`),
          }
        : {
            label: t(`effect.hint.timing.${effect.advice}`, { name }),
            hint: '',
          };
    case 'bought':
    case 'sold':
    case 'forged':
      return {
        label: t(`effect.${effect.kind}`, {
          name,
          item: itemName(effect.item, locale),
        }),
        hint: '',
      };
    case 'upgraded':
      return {
        label: t('effect.upgraded', {
          name,
          item: itemName(effect.item, locale),
          level: effect.level,
        }),
        hint: t('campaign.hint.level'),
      };
    case 'flag':
      return {
        label: t(`effect.flag.${effect.flag}`),
        hint: t(`campaign.hint.flag.${effect.flag}`),
      };
    case 'rumour':
      return { label: t('effect.rumour'), hint: '' };
    case 'progress':
      return {
        label: t('effect.progress', {
          name,
          skill: skillName(effect.skill, locale),
          value: effect.value,
        }),
        hint: t('campaign.hint.progress'),
      };
    case 'offended':
      return {
        label: t('effect.offended', { name }),
        hint: t('campaign.hint.offended'),
      };
    case 'left':
    case 'betrayed':
    case 'joined':
    case 'rejoined':
      return { label: t(`effect.${effect.kind}`, { name }), hint: '' };
    case 'away':
      return {
        label: t('effect.away', { name }),
        hint: t('campaign.hint.away'),
      };
    case 'outOfFight':
      return {
        label: t('effect.outOfFight', { name }),
        hint: t('campaign.hint.outOfFight'),
      };
    case 'resisted':
      return {
        label: t('effect.resisted', {
          name,
          ailment: t(`arena.ailment.${effect.ailment}` as MessageKey),
        }),
        hint: '',
      };
    case 'bond':
      return {
        label: t(effect.value > 0 ? 'effect.bond.up' : 'effect.bond.down', {
          name,
          other: characterOf(campaign, effect.other)?.firstName ?? '',
        }),
        hint: t('campaign.hint.bond'),
      };
    case 'attitude':
      return {
        // Which way they moved, and where they stand now (one chip even when a critical failure took one more).
        label: t(
          effect.by < 0 ? 'effect.attitude.down' : 'effect.attitude.up',
          {
            name: castMember(campaign, effect.cast)?.npc.firstName ?? '',
            word: t(
              `campaign.attitude.${attitudeWord(effect.value)}`,
            ).toLowerCase(),
          },
        ),
        hint: t('campaign.hint.attitude'),
      };
    case 'clue':
      // Spec 020 stage 2: told after the choice, the fact itself as the hint.
      return {
        label: t(effect.studied ? 'effect.studied' : 'effect.clue'),
        hint: clueText(
          campaign,
          clueArc(campaign, effect.clue),
          effect.clue,
          effect.studied ? 'study' : 'found',
          locale,
        ),
      };
    case 'lieutenant':
      // Spec 020 stage 4: what became of one of the adversary's people.
      return {
        label: t(`effect.lieutenant.${effect.fate}`, {
          name: lieutenantName(effect.lieutenant, locale),
        }),
        hint: t('campaign.hint.lieutenant'),
      };
    case 'sworn':
      return {
        label: t('effect.sworn', {
          name: foeName(campaign, effect.by, locale),
        }),
        hint: t('campaign.hint.sworn'),
      };
    case 'amends':
      return {
        label: t('effect.amends', {
          name: foeName(campaign, effect.by, locale),
        }),
        hint: '',
      };
    // Spec 020 stage 5: marks, in words only.
    case 'injury':
      return {
        label: t('effect.injury', {
          name,
          injury: CAMPAIGN_TEXTS[locale].injuries[effect.injury]?.name ?? '',
        }),
        hint: t('campaign.hint.injury'),
      };
    case 'debt':
      return {
        label: t(`effect.debt.${effect.state}`, {
          name: personName(campaign, locale, effect.creditor),
        }),
        hint: t('campaign.hint.debt'),
      };
    case 'favour':
      return {
        label: t(
          effect.used ? 'effect.favour.used' : `effect.favour.${effect.way}`,
          {
            name: personName(campaign, locale, effect.who),
          },
        ),
        hint: t('campaign.hint.favour'),
      };
    case 'standing':
      return {
        label: t(
          effect.by > 0 ? 'effect.standing.up' : 'effect.standing.down',
          {
            place: townTitle(effect.town, locale),
          },
        ),
        hint: t('campaign.hint.standing'),
      };
    case 'regard':
      return {
        label: t(effect.by > 0 ? 'effect.regard.up' : 'effect.regard.down', {
          who: regardWho(campaign, effect.key, locale),
        }),
        hint: t('campaign.regard.hint'),
      };
    case 'rulerFell':
      return {
        label: t('effect.rulerFell', { town: townTitle(effect.town, locale) }),
        hint: '',
      };
    case 'sneaked':
      return {
        label: t('effect.sneaked', {
          building: t(`campaign.building.${effect.building}`),
        }),
        hint: t('campaign.hint.sneaked'),
      };
    case 'turnedBack':
    case 'caught':
    case 'slipped':
    case 'driven':
      return { label: t(`effect.${effect.kind}`), hint: '' };
    case 'jailed':
      return {
        label: t('effect.jailed', {
          days: t(
            effect.days > 3 ? 'campaign.jail.long' : 'campaign.jail.short',
          ),
        }),
        hint: '',
      };
    case 'rival':
      return {
        label: t(`effect.rival.${effect.fortune}`, {
          name: CAMPAIGN_TEXTS[locale].rivals[effect.rival]?.name ?? '',
        }),
        hint: t('campaign.hint.rival'),
      };
    case 'omen':
      return {
        label: t(effect.fulfilled ? 'effect.omen.fulfilled' : 'effect.omen'),
        hint: t('campaign.hint.omen'),
      };
    case 'rivalry':
      return {
        label: t('effect.rivalry', {
          name: castMember(campaign, effect.cast)?.npc.firstName ?? '',
        }),
        hint: t(`campaign.rivalry.${effect.why}`),
      };
    case 'castFate':
      return {
        label: t(`effect.castFate.${effect.fate}`, {
          name: castMember(campaign, effect.cast)?.npc.firstName ?? '',
        }),
        hint: '',
      };
    case 'rivalWon':
      return {
        label: t('effect.rivalWon', {
          name: castMember(campaign, effect.cast)?.npc.firstName ?? '',
        }),
        hint: t('campaign.hint.attitude'),
      };
  }
};

const personName = (campaign: Campaign, locale: Locale, who: string) =>
  personOf(campaign, locale, who)?.name ?? '';

/** A town's key (`town:<n>`) as a title. */
const townTitle = (key: string, locale: Locale) =>
  placeTitle({ kind: 'town', name: Number(key.split(':')[1]) }, locale);

/** The arc whose adversary a clue is about. */
export const clueArc = (campaign: Campaign, id: string) =>
  Math.max(
    0,
    campaign.arcs.findIndex((a) =>
      CAMPAIGN.villains
        .find((v) => v.id === a.villainId)
        ?.clues?.some((c) => c.id === id),
    ),
  );

/** A consequence the company would rather avoid (red chips). */
export const isBad = (effect: AppliedEffect) => {
  switch (effect.kind) {
    case 'gold':
    case 'supplies':
    case 'reputation':
      return effect.value < 0;
    case 'fatigue':
      return effect.value > 0;
    case 'hunger':
    case 'wound':
    case 'ailment':
    case 'dire':
    case 'death':
    case 'captured':
    case 'loseItem':
    case 'lost':
    case 'offended':
    case 'left':
    case 'betrayed':
    case 'outOfFight':
    case 'sworn':
      return true;
    case 'lieutenant':
      return effect.fate === 'escaped';
    case 'bond':
      return effect.value < 0;
    case 'attitude':
      return effect.by < 0;
    case 'injury':
      return true;
    case 'debt':
      return effect.state !== 'paid';
    case 'favour':
      return effect.way === 'owing' && !effect.used;
    case 'standing':
      return effect.by < 0;
    case 'regard':
      return effect.by < 0;
    case 'caught':
    case 'turnedBack':
    case 'jailed':
    case 'driven':
      return true;
    case 'rival':
      return effect.fortune === 'ahead';
    case 'rivalry':
      return true;
    default:
      return false;
  }
};

/**
 * The effects as told: several attitude changes of one side character in a single outcome (a critical failure takes
 * one more) read as one change, from where they were to where they stand; so does a member's fatigue. Third playtest:
 * gold, rations or reputation lost twice are lost once, and an ailment caught twice is told once.
 */
export const shownEffects = (effects: AppliedEffect[]): AppliedEffect[] => {
  const shown: AppliedEffect[] = [];
  for (const applied of effects) {
    // Fourth playtest: gold found adds up with the rest of the gold.
    const effect: AppliedEffect =
      applied.kind === 'loot' && !applied.item && applied.gold
        ? { kind: 'gold', value: applied.gold }
        : applied;
    if (effect.kind === 'attitude') {
      const at = shown.findIndex(
        (e) => e.kind === 'attitude' && e.cast === effect.cast,
      );
      if (at >= 0) {
        const before = shown[at] as typeof effect;
        shown[at] = { ...effect, by: before.by + effect.by };
        continue;
      }
    }
    if (effect.kind === 'fatigue') {
      const at = shown.findIndex(
        (e) => e.kind === 'fatigue' && e.member === effect.member,
      );
      if (at >= 0) {
        const before = shown[at] as typeof effect;
        shown[at] = { ...effect, value: before.value + effect.value };
        continue;
      }
    }
    if (
      effect.kind === 'gold' ||
      effect.kind === 'supplies' ||
      effect.kind === 'reputation'
    ) {
      const at = shown.findIndex(
        (e) =>
          e.kind === effect.kind &&
          Math.sign((e as typeof effect).value) === Math.sign(effect.value),
      );
      if (at >= 0) {
        const before = shown[at] as typeof effect;
        shown[at] = { ...effect, value: before.value + effect.value };
        continue;
      }
    }
    if (
      effect.kind === 'ailment' &&
      shown.some(
        (e) =>
          e.kind === 'ailment' &&
          e.member === effect.member &&
          e.ailment === effect.ailment,
      )
    )
      continue;
    shown.push(effect);
  }
  return shown.filter((e) => e.kind !== 'fatigue' || e.value !== 0);
};
