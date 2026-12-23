/**
 * Spec 026 stage 1: campaigns played with random choices, then ended by choice. Measures that a last act is always
 * played and its choices told (SC-001), that no line contradicts the campaign nor reveals a secret (SC-003), what the
 * epilogue tells about (SC-004) and how many lines two epilogues share (SC-006).
 */
import type { Campaign, CampaignState } from '../types/campaign';
import { choose, replay, retire, startCampaign, startState } from './campaign';
import { castMet, closingAt } from './campaignClosing';
import { epilogueChapters } from './campaignEpilogue';
import { factsOf } from './campaignFacts';
import { CAMPAIGN_TEXTS } from './data';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';

const CAMPAIGNS = 100;
const ARCS = 3;

/** Every sentence of the texts an epilogue draws from, with its placeholders as holes. */
const templates = (() => {
  const { closing, epilogues, hand } = CAMPAIGN_TEXTS.en;
  const lines: string[] = [];
  const walk = (v: unknown): void => {
    if (typeof v === 'string') lines.push(v);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  [closing.facts, closing.aftermath, epilogues, hand?.epilogue].forEach(walk);
  return lines.map((line) => ({
    line,
    re: new RegExp(
      line
        .split(/\{\{[^}]*\}\}|\{\w+\}/)
        .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        .join('.+?'),
    ),
  }));
})();

const linesIn = (text: string) =>
  templates.filter((t) => t.re.test(text)).map((t) => t.line);

const play = (i: number) => {
  const random = createRandom(`closing:${i}`);
  const company = withSeededRandom(`closing:company:${i}`, () =>
    Array.from({ length: 2 + random.int(5) }, () => generateRandomCharacter()),
  );
  let campaign: Campaign = startCampaign(company, `closing:seed:${i}`);
  let state: CampaignState = startState(campaign);
  for (let n = 0; n < 1500 && !state.ending && state.pending; n++) {
    if (state.pending.kind === 'arcEnd' && state.arc + 1 >= ARCS) break;
    if (state.pending.kind === 'arcEnd') {
      ({ campaign, state } = choose(campaign, state, 0));
      continue;
    }
    const open = state.pending.options.filter((o) => o.available);
    const leave = open.find(
      (o) => o.service === 'leave' || o.service === 'back',
    );
    const picked = leave && random.next() < 0.4 ? leave : random.pick(open);
    ({ campaign, state } = choose(campaign, state, picked.index));
  }
  const over = !!state.ending;
  if (!over) {
    ({ campaign, state } = retire(campaign, state));
    while (state.pending)
      ({ campaign, state } = choose(
        campaign,
        state,
        random.pick(state.pending.options).index,
      ));
  }
  return { campaign, state, over };
};

describe('campaigns ended by choice (spec 026 stage 1)', () => {
  const played = Array.from({ length: CAMPAIGNS }, (_, i) => play(i));
  const retired = played.filter((p) => !p.over);

  it('always plays a last act, and tells what was chosen (SC-001)', () => {
    expect(retired.length).toBeGreaterThan(CAMPAIGNS / 2);
    for (const { campaign, state } of retired) {
      expect(state.ending).toBe('retired');
      expect(closingAt(state)).toBeGreaterThan(0);
      const closing = state.closing!;
      const company = epilogueChapters(campaign, state, 'en').find(
        (c) => c.id === 'company',
      )!;
      // Spec 027 stage 3: the relics' ends are told in the same chapter.
      const facts = company.paragraphs
        .map((p) => p.fact ?? '')
        .filter((f) => !f.startsWith('relic.'));
      expect(facts.length).toBe(
        [closing.pair, closing.holdings, closing.future].filter(Boolean).length,
      );
      if (closing.pair)
        expect(facts.some((f) => f.startsWith('farewell.'))).toBe(true);
    }
  });

  it('tells the campaign as it was, in both languages, without a secret (SC-003)', () => {
    for (const { campaign, state } of played) {
      const masked = castMet(campaign, state).filter(
        (c) => c.role === 'traitor' && !state.revealed.includes(`cast:${c.id}`),
      );
      const facts = factsOf(campaign, state);
      for (const c of masked)
        expect(
          facts.filter(
            (f) => f.cast === c.id && /^(traitor|rival)/.test(f.kind),
          ),
        ).toEqual([]);
      for (const f of facts)
        if (f.cast)
          expect(state.lastSeen[f.cast], `${f.kind} ${f.cast}`).toBeDefined();
      const en = epilogueChapters(campaign, state, 'en');
      const fr = epilogueChapters(campaign, state, 'fr');
      expect(fr.map((c) => c.paragraphs.length)).toEqual(
        en.map((c) => c.paragraphs.length),
      );
      for (const chapters of [en, fr]) {
        const texts = chapters.flatMap((c) => c.paragraphs.map((p) => p.text));
        for (const text of texts) expect(text).not.toMatch(/[{}\d]|undefined/);
        expect(new Set(texts).size).toBe(texts.length);
      }
      expect(en.at(-1)!.paragraphs.map((p) => p.member)).toEqual(state.order);
    }
  });

  it('tells about places, people and adversaries in nine campaigns out of ten (SC-004)', () => {
    const full = retired.filter(({ campaign, state }) => {
      const ids = epilogueChapters(campaign, state, 'en').map((c) => c.id);
      return (['places', 'people', 'adversaries'] as const).every((c) =>
        ids.includes(c),
      );
    });
    expect(full.length / retired.length).toBeGreaterThanOrEqual(0.9);
  });

  it('shares few lines from one campaign to the next (SC-006)', () => {
    const told = retired.map(({ campaign, state }) =>
      epilogueChapters(campaign, state, 'en').flatMap((c) =>
        c.paragraphs.flatMap((p) => linesIn(p.text)),
      ),
    );
    let shared = 0;
    let all = 0;
    for (let i = 1; i < told.length; i++) {
      expect(told[i].length).toBeGreaterThan(5);
      all += told[i].length;
      shared += told[i].filter((l) => told[i - 1].includes(l)).length;
    }
    expect(shared / all).toBeLessThan(0.1);
  });

  it('replays exactly', () => {
    for (const { campaign, state } of retired.slice(0, 20))
      expect(replay(campaign)).toEqual(state);
  });
});
