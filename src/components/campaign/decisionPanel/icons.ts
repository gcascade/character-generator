import {
  AccountBalance as GuildHallIcon,
  AutoFixHigh as MageTowerIcon,
  Church as TempleIcon,
  Hardware as BlacksmithIcon,
  LocalHospital as HealerIcon,
  LocalLibrary as LibraryIcon,
  Pets as StablesIcon,
  Spa as ShrineIcon,
  SportsBar as TavernIcon,
  SportsMma as ArenaIcon,
  Storefront as MerchantIcon,
  Fort as RuinsIcon,
  Forest as ForestIcon,
  Grass as MarshIcon,
  LocationCity as TownIcon,
  Sailing as CoastIcon,
  Signpost as RoadIcon,
  Terrain as MountainIcon,
  Water as RiverIcon,
} from '@mui/icons-material';
import type { BuildingKind, PlaceKind } from '../../../types/campaign';

/** One icon per kind of place (crossroads, header). */
export const PLACE_ICONS: Record<PlaceKind, typeof RoadIcon> = {
  road: RoadIcon,
  forest: ForestIcon,
  mountain: MountainIcon,
  marsh: MarshIcon,
  river: RiverIcon,
  coast: CoastIcon,
  town: TownIcon,
  ruins: RuinsIcon,
};

/** One icon per building (town decisions, header). */
export const BUILDING_ICONS: Record<BuildingKind, typeof RoadIcon> = {
  merchant: MerchantIcon,
  blacksmith: BlacksmithIcon,
  healer: HealerIcon,
  temple: TempleIcon,
  tavern: TavernIcon,
  library: LibraryIcon,
  mageTower: MageTowerIcon,
  guildHall: GuildHallIcon,
  stables: StablesIcon,
  arena: ArenaIcon,
  shrine: ShrineIcon,
};
