/**
 * Painted art for the campaign (maintainer feedback): items, scene banners, buildings, outcome seals, adversaries,
 * lieutenants and camps. Paths only; every image is decorative (the words say the same) and painted once with
 * Cloudflare Workers AI, like the map icons. Variants are drawn from the seed, so a scene keeps its picture.
 */
import type { Outcome, Place } from '../types/campaign';
import ART from '../data/content/artFiles.json';
import { createRandom } from './random';

const BASE = () => `${import.meta.env.BASE_URL}images/`;

type Folder = keyof typeof ART;

/** The picture `images/<folder>/<name>.webp` if it was painted (`artFiles.json`), else undefined. */
const art = (folder: Folder, name: string) =>
  (ART[folder] as string[]).includes(name)
    ? `${BASE()}${folder}/${name}.webp`
    : undefined;

/** How many banners each kind of place has (`scenes/<kind>-<n>.webp`). */
export const SCENE_VARIANTS = 2;

/** An arena item's picture (`item-sword` → `items/sword.webp`). */
export const itemArt = (item: string) =>
  art('items', item.replace(/^item-/, ''));

/** The banner over a scene at a place: one of its kind's, drawn per place. */
export const sceneArt = (seed: string, place: Place) => {
  const n =
    createRandom(`${seed}:art:${place.kind}:${place.name}`).int(
      SCENE_VARIANTS,
    ) + 1;
  return (
    art('scenes', `${place.kind}-${n}`) ?? art('scenes', `${place.kind}-1`)
  );
};

/** The banner over a night's camp (vigils), drawn per arc and act. */
export const campArt = (seed: string, arc: number, act?: string) =>
  art(
    'camp',
    `camp-${createRandom(`${seed}:art:camp:${arc}:${act ?? ''}`).int(2) + 1}`,
  );

/** A town building's vignette. */
export const buildingArt = (building: string) => art('buildings', building);

const ROLLED = ['critical-success', 'success', 'failure', 'critical-failure'];

/** The painted wax seal of an outcome, once all four are painted (automatic outcomes have none). */
export const sealArt = (outcome: Outcome) =>
  outcome !== 'auto' && ROLLED.every((o) => ART.seals.includes(o))
    ? art('seals', outcome)
    : undefined;

/** An adversary's portrait (`villain-lantern-widow` → `villains/lantern-widow.webp`). */
export const villainArt = (villainId: string) =>
  art('villains', villainId.replace(/^villain-/, ''));

/** The six faces lieutenants wear; each lieutenant keeps one (drawn from its id). */
export const LIEUTENANT_FACES = [
  'captain',
  'spy',
  'knight',
  'courtier',
  'cultist',
  'brute',
] as const;

/** The face a lieutenant wears, the same in every campaign. */
export const lieutenantFace = (lieutenantId: string) =>
  LIEUTENANT_FACES[
    createRandom(`art:${lieutenantId}`).int(LIEUTENANT_FACES.length)
  ];

/** A lieutenant's portrait, the same for that lieutenant in every campaign. */
export const lieutenantArt = (lieutenantId: string) =>
  art('lieutenants', lieutenantFace(lieutenantId));
