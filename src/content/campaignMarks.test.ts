import { describe, expect, it } from 'vitest';
import {
  applyMark,
  emptyMarks,
  hasMarks,
  injure,
  injuryModifiers,
  limpDays,
  markFits,
  MAX_INJURIES,
  openFavours,
  sceneMarks,
  standingFactor,
  standingOf,
  withFavourSlots,
} from './campaignMarks';
import { priceOf, situationById, townDecision } from './campaign';
import { marksEpilogue } from './campaignEpilogue';
import { questOf } from './campaignQuest';
import { renderDecision, renderEntry } from './campaignText';
import { effectText } from './campaignEffects';
import { translate } from '../i18n';
import {
  barredCampaign,
  favourCampaign,
  marksCampaign,
  omenCampaign,
  playedCampaign,
  townCampaign,
} from '../../test/stubs/Campaign.stubs';

const scene = (id: string) => situationById(id)!;

describe('marks (spec 020 stage 5)', () => {
  it('starts empty, and only exists from plot rules 5', () => {
    const { campaign, state } = playedCampaign();
    expect(state.marks).toEqual(emptyMarks());
    expect(hasMarks(campaign, 0)).toBe(true);
    const older = {
      ...campaign,
      arcs: campaign.arcs.map((a) => ({ ...a, rules: 4 })),
    };
    expect(hasMarks(older, 0)).toBe(false);
    expect(
      applyMark(state, older, { injury: 'limp' }, { actor: state.order[0] }),
    ).toEqual({ applied: [] });
  });

  it('never gives the same injury twice, nor more than two (rules < 13)', () => {
    const { state } = playedCampaign();
    delete state.rules;
    const [id] = state.order;
    expect(injure(state, id, 'limp', 'x')).toBeTruthy();
    expect(injure(state, id, 'limp', 'x')).toBeUndefined();
    expect(injure(state, id, 'scar', 'x')).toBeTruthy();
    expect(injure(state, id, 'blindEye', 'x')).toBeUndefined();
    expect(state.marks.injuries[id]).toHaveLength(MAX_INJURIES);
    expect(injuryModifiers(state, id, 'athletics')).toEqual([
      { source: 'injury', value: -5 },
    ]);
    expect(injuryModifiers(state, id, 'lore')).toEqual([]);
  });

  it('lends gold, then takes it back when the debt is paid', () => {
    const { campaign, state } = playedCampaign();
    const lent = applyMark(
      state,
      campaign,
      { debt: 'small' },
      { creditor: 'creditor:hesper' },
    );
    expect(lent.gold).toBeGreaterThan(0);
    expect(markFits(state, scene('debt-collector'), { debt: true })).toBe(true);
    const paid = applyMark(
      state,
      campaign,
      { debt: 'paid' },
      { creditor: 'creditor:hesper' },
    );
    expect(paid.gold).toBeLessThanOrEqual(0);
    expect(markFits(state, scene('debt-collector'), { debt: true })).toBe(
      false,
    );
  });

  it('calls in a favour once', () => {
    const { campaign, state } = playedCampaign();
    applyMark(
      state,
      campaign,
      { favour: 'owed' },
      { creditor: 'creditor:corwen' },
    );
    expect(openFavours(state, 'owed')).toHaveLength(1);
    applyMark(state, campaign, { favour: 'called' }, {});
    expect(openFavours(state, 'owed')).toHaveLength(0);
    expect(applyMark(state, campaign, { favour: 'called' }, {})).toEqual({
      applied: [],
    });
  });

  it('shows a favour option in its partner’s place only while a favour is owed', () => {
    for (const owed of [true, false]) {
      const { state } = favourCampaign(owed);
      const node = scene('hard-flood').nodes.start;
      const favour = node.options.findIndex((o) => o.favour);
      const partner = node.options.findIndex(
        (o) => o.id === node.options[favour].replaces,
      );
      const views = state.pending!.options;
      expect(views[favour].hidden ?? false).toBe(!owed);
      expect(views[partner].hidden ?? false).toBe(owed);
      if (owed) expect(views[favour].slot).toBe(partner);
      // Same number of cards either way.
      expect(views.filter((v) => !v.hidden)).toHaveLength(
        node.options.length - 1,
      );
    }
    expect(withFavourSlots(playedCampaign().state, [], [])).toEqual([]);
  });

  it('keeps a barred town shut, and makes prices follow the town’s feelings', () => {
    const { state } = barredCampaign();
    expect(standingOf(state, state.place)).toBe('barred');
    // The buildings themselves (rules ≥ 13 add a row to slip into each one).
    const buildings = state.pending!.options.filter(
      (o) => o.building && o.service !== 'sneak',
    );
    expect(buildings.length).toBeGreaterThan(0);
    for (const b of buildings) {
      expect(b.available).toBe(false);
      expect(b.reason).toBe('barred');
    }
    const { state: town } = townCampaign();
    const base = priceOf(town, 100);
    town.marks.standing[`town:${town.place.name}`] = 1;
    expect(standingFactor(town, town.place)).toBeLessThan(1);
    expect(priceOf(town, 100)).toBeLessThan(base);
    town.marks.standing[`town:${town.place.name}`] = -1;
    expect(priceOf(town, 100)).toBeGreaterThan(base);
    expect(townDecision(town).options.every((o) => o.reason !== 'barred')).toBe(
      true,
    );
  });

  it('slows the company on wild roads while someone limps', () => {
    const { state } = marksCampaign('injury');
    expect(limpDays(state, 'forest')).toBe(1);
    expect(limpDays(state, 'road')).toBe(0);
    expect(limpDays(playedCampaign().state, 'forest')).toBe(0);
  });

  it('names a creditor and a rival in the scenes that need them, the same each time', () => {
    const { campaign, state } = playedCampaign();
    const lender = sceneMarks(state, campaign, scene('debt-lender'), undefined);
    expect(lender.creditor).toMatch(/^creditor:/);
    expect(
      sceneMarks(state, campaign, scene('debt-lender'), undefined),
    ).toEqual(lender);
    expect(
      sceneMarks(state, campaign, scene('rv-meet'), undefined).rival,
    ).toBeTruthy();
    expect(
      sceneMarks(state, campaign, scene('inj-rockfall'), undefined),
    ).toEqual({});
  });

  it('recalls an omen when its scene comes', () => {
    const { campaign, state } = omenCampaign(true);
    expect(state.marks.omens[0].fulfilled).toBe(true);
    const recalled = state.log.findLast(
      (e) => e.announce === 'omen-fulfilled',
    )!;
    expect(recalled.omen).toBe('white-stag');
    for (const locale of ['en', 'fr'] as const) {
      const view = renderEntry(recalled, state, campaign, locale, state.arc);
      expect(view).toContain(locale === 'en' ? 'white stag' : 'cerf blanc');
    }
    // Told but not come true: a shadow in the side leads, the sign in what the company knows.
    const told = omenCampaign(false);
    const quest = questOf(told.campaign, told.state, 'en');
    expect(quest.sideQuests.map((s) => s.kind)).toContain('omen');
    expect(quest.knowledge.join(' ')).toContain('white stag');
  });

  it('tells side leads, effects and the epilogue in words, in both languages', () => {
    const { campaign, state } = marksCampaign('all');
    for (const locale of ['en', 'fr'] as const) {
      const quest = questOf(campaign, state, locale);
      // Items lost on the way (spec 021 stage 3) are side leads too.
      const lost = state.lost.some((l) => !l.recovered) ? ['recover'] : [];
      expect(new Set(quest.sideQuests.map((s) => s.kind))).toEqual(
        new Set(['debt', 'favour', 'rival', 'omen', 'standing', ...lost]),
      );
      for (const side of quest.sideQuests) {
        expect(side.text).not.toMatch(/\d|\{/);
      }
      const lines = marksEpilogue(campaign, state, locale);
      expect(lines.length).toBeGreaterThanOrEqual(3);
      for (const line of lines) expect(line).not.toMatch(/\d|\{/);
      const t = (
        key: Parameters<typeof translate>[1],
        params?: Parameters<typeof translate>[2],
      ) => translate(locale, key, params);
      for (const effect of [
        {
          kind: 'injury' as const,
          member: state.order[0],
          injury: 'limp' as const,
        },
        {
          kind: 'debt' as const,
          creditor: 'creditor:hesper',
          size: 'small' as const,
          state: 'open' as const,
        },
        {
          kind: 'favour' as const,
          who: 'creditor:corwen',
          way: 'owed' as const,
        },
        { kind: 'standing' as const, town: 'town:9', value: 1, by: 1 },
        {
          kind: 'rival' as const,
          rival: 'lantern-wolves',
          fortune: 'ahead' as const,
        },
        { kind: 'omen' as const, omen: 'white-stag' },
      ]) {
        const { label } = effectText(effect, campaign, t, locale);
        expect(label, effect.kind).toBeTruthy();
        expect(label).not.toMatch(/\d|\{/);
      }
    }
  });

  it('gives creditor and rival dialogues their speakers’ names', () => {
    const { campaign, state } = favourCampaign(false, 'debt-lender');
    const view = renderDecision(state, campaign, 'en')!;
    expect(view.text).not.toMatch(/\{/);
    const names = view.dialogue?.map((l) => l.name) ?? [];
    expect(names.every(Boolean)).toBe(true);
  });
});
