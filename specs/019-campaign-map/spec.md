# Feature Specification: Campaign Map

**Feature Branch**: `019-campaign-map`

**Created**: 2026-12-08

**Status**: Draft

**Input**: User description: "Campaign map (spec 019): in campaign mode, a map of the places the company has travelled through (roads, towns, named places of each kind: forest, mountain, marsh, river, coast, ruins, road), drawn as the arcs go on. Each place visited appears once with its kind and name; roads taken between places link them; the current place and the arc where each place was first reached are shown; towns show their size. The map is derived from the campaign state (replayed, never stored), deterministic from the seed (same campaign, same map layout), works without AI, in English and French, in light and dark mode, on phone and desktop. It is also shown in the shared arc view (read-only, up to that arc) and included in the exported illustrated chronicle. No real-world or existing-setting geography."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See where the company has been (Priority: P1)

While playing a campaign, the user opens the map. It shows every place the company has reached so far, each drawn
once with a symbol for its kind (forest, mountain, marsh, river, coast, ruins, road, town) and its name in the
current language. Roads the company took link the places in the order they were travelled. The place where the
company stands is marked. Towns show their size (village, town, city). The map looks like a hand-drawn chart of an
invented land, not a real one.

**Why this priority**: it is the feature itself; every other story reuses this map.

**Independent Test**: play a campaign through a few crossroads and a town in both languages, open the map, and check
every place visited appears once, linked in travel order, with the current place marked.

**Acceptance Scenarios**:

1. **Given** a campaign that has just started, **When** the user opens the map, **Then** it shows the starting place
   alone, marked as the current place.
2. **Given** a company that chose a destination at a crossroads, **When** the map is opened, **Then** the new place
   appears linked to the previous one by a road and becomes the current place.
3. **Given** a company that comes back to a place it already visited, **When** the map is opened, **Then** the place
   is drawn once, with a road to it from where the company came, and no duplicate.
4. **Given** a town, **When** it is on the map, **Then** its size is visible (a different symbol or label for village,
   town and city) and its name matches the one in the story.
5. **Given** the language is switched, **When** the map is shown again, **Then** every name and label is in the new
   language and the layout does not move.
6. **Given** destinations offered at a crossroads but not taken, **When** the map is opened, **Then** they do not
   appear (the map shows only where the company went).

---

### User Story 2 - Watch the map grow arc by arc (Priority: P2)

The map keeps the whole campaign: places reached in earlier arcs stay drawn, and each place shows (on demand) the arc
in which it was first reached. A new arc that begins elsewhere is joined to the previous arc's last place by a
dashed "journey" line, since the company travelled off-screen between arcs. Places of the current arc stand out;
older ones are drawn more softly.

**Why this priority**: it turns the map into a record of the whole campaign, but a single arc's map is already
useful.

**Independent Test**: play a campaign over two arcs and check older places stay, the arc where each was reached is
shown on hover, focus or tap, and the link between arcs is dashed.

**Acceptance Scenarios**:

1. **Given** a campaign in its second arc, **When** the map is opened, **Then** places from both arcs are shown and
   the places of the current arc stand out from older ones.
2. **Given** a place on the map, **When** the user hovers, focuses or taps it, **Then** its name, kind (and size for a
   town) and the arc where it was first reached are shown, without a chapter number or an arc length.
3. **Given** an arc that started somewhere else than where the previous one ended, **When** the map is shown,
   **Then** a dashed line joins the two, distinct from the roads taken during an arc.
4. **Given** the same campaign opened twice, or replayed from its seed and choices, **When** the map is drawn,
   **Then** every place is at the same position.
5. **Given** a new place is reached, **When** the map is shown again, **Then** places already drawn keep their
   positions (the map grows, it does not reshuffle).

---

### User Story 3 - The map in shared arcs and in the chronicle (Priority: P3)

Someone who opens a shared arc link sees the map as it stood at the end of that arc, read-only. The exported chronicle
page (the illustrated one, to print as PDF) contains the map at the end of the campaign or arc exported; the text
chronicle lists the itinerary (places in travel order, grouped by arc).

**Why this priority**: it extends the map to places that already exist, but the in-game map stands on its own.

**Independent Test**: share an arc, open the link in a fresh browser and compare its map with the player's map at
that point; export the chronicle page and the text, and check the map and the itinerary.

**Acceptance Scenarios**:

1. **Given** a shared arc link, **When** it is opened, **Then** the map shows exactly the places and roads the company
   had reached by the end of that arc, at the same positions as on the player's page.
2. **Given** a finished arc or campaign, **When** the illustrated chronicle is exported, **Then** it contains the map,
   readable when printed in black and white, and opens without network access.
3. **Given** the text chronicle, **When** it is exported, **Then** it lists the places in the order they were reached,
   grouped by arc, with kind and name, in the chosen language.

---

### Edge Cases

- A campaign with a single place (no crossroads yet): the map shows that place alone, centred, still readable.
- A long campaign with many places (up to the most a campaign can hold, about 20 arcs): the map stays readable on a
  phone (labels never overlap a symbol; the user can see every place without horizontal page scroll).
- The same place reached in several arcs: drawn once; its first arc is the one shown.
- Two places with the same name in different kinds: drawn as two places.
- A company that splits (some members away): the map follows the company, not the members away.
- A town visit (buildings, services, errands) does not move the company: no new road.
- A campaign saved before this feature: the map is rebuilt from its seed and choices, with nothing to migrate.
- A game over or retired company: the map is still shown, with the last place marked as where the tale ended.
- Reduced motion: the map does not animate the drawing of new roads.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The campaign play page MUST offer a map of the places the company has reached, available at any
  decision and after the campaign ends.
- **FR-002**: Each place reached MUST appear exactly once, with a symbol for its kind and its localized name; towns
  MUST also show their size.
- **FR-003**: Roads taken MUST link places in the order the company travelled them; a return to a known place MUST add
  a road, not a second copy of the place.
- **FR-004**: The current place MUST be marked; after the end of a campaign, the last place MUST be marked as where
  the tale ended.
- **FR-005**: Each place MUST be able to show the arc in which it was first reached (on hover, focus or tap); the map
  MUST never show chapter numbers, arc lengths or anything the story hides (untaken destinations, hidden gauges,
  upcoming situations).
- **FR-006**: Consecutive arcs MUST be joined by a line visibly different from roads when the new arc starts elsewhere.
- **FR-007**: The map MUST be computed from the campaign's replayed state alone (nothing new is stored), and its
  layout MUST be deterministic: the same campaign gives the same positions, and a place keeps its position once
  drawn.
- **FR-008**: The layout MUST place symbols and labels without overlap and fit the available width on phone and
  desktop without horizontal page scroll.
- **FR-009**: The map MUST work in English and French, in light and dark mode, with colours from the app's theme and
  sufficient contrast (WCAG AA) for symbols and labels.
- **FR-010**: The map MUST be accessible to screen readers: a text alternative lists the places in travel order with
  kind, name, arc and which one is current.
- **FR-011**: The shared arc view MUST show the map as it stood at the end of the shared arc, read-only.
- **FR-012**: The illustrated chronicle MUST include the map as a self-contained image (no network access needed) and
  the text chronicle MUST include the itinerary grouped by arc.
- **FR-013**: The map MUST not use real-world or existing-setting geography: the land is invented, and terrain
  decoration (if any) is generated from the seed.
- **FR-014**: Opening or closing the map MUST not change the campaign (no choice recorded, no dice rolled).

### Key Entities

- **Map place**: a place the company reached: kind, name, town size (towns only), arc first reached, whether it is the
  current one, its position on the map.
- **Road**: a link between two places travelled one after the other in the same arc; a return trip is the same road.
- **Arc link**: a line from the last place of one arc to the first place of the next, when they differ.
- **Itinerary**: the ordered list of places reached, grouped by arc, used for the text alternative and the text
  chronicle.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Over 1,000 simulated campaigns, every place in the company's travels appears exactly once on the map and
  every consecutive move within an arc is a road.
- **SC-002**: Over the same simulations, no two place symbols overlap and no label overlaps a symbol.
- **SC-003**: The same campaign replayed gives identical maps (positions included) every time, and positions of places
  already drawn never change when a new place is reached.
- **SC-004**: The map opens in under half a second for a campaign of 20 arcs on a mid-range phone.
- **SC-005**: A user can tell, from the map alone, where the company stands and which town is a city, in both
  languages and both colour modes.
- **SC-006**: The exported illustrated chronicle shows the map when opened offline and printed in black and white.

## Assumptions

- "Places" are those of the campaign engine (kinds road, forest, mountain, marsh, river, coast, ruins, town, each with
  a localized name); no new kinds of place are added.
- The travel order is what the story tells: the starting place of each arc, then each crossroads destination taken.
  Town visits, errands and members sent away do not move the company on the map.
- Positions are generated from the campaign seed and the order of discovery, near the previous place, nudged away from
  places already drawn; no geography is stored or shared, so shared links do not change format.
- The map is a section of the play page (folded or in a dialog, decided in the plan) rather than a new route.
- Terrain decoration is optional and purely visual; if present it is drawn from the seed and never hints at places not
  yet reached.
- The map is always available without AI; AI-written texts do not change place names.
