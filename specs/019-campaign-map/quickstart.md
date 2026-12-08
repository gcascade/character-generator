# Quickstart: Campaign Map

1. `npm start`, open `/campaign/new`, compose a party and start a campaign.
2. Open the "Map" section under the company: the starting place is alone and marked.
3. Play to a crossroads and pick a destination: the new place appears, linked by a road, and is now marked.
4. Visit a town: its size shows; buildings and services add no road.
5. Switch to French and dark mode: names change, positions do not; contrast is fine.
6. Finish the arc and play into the next: older places stay (softer), a dashed line joins the arcs if the new one
   starts elsewhere; hover, focus or tap a place to see the arc where it was reached.
7. "Share this arc", open the link in a private window: the map matches the player's at the end of that arc.
8. Export the chronicle page (offline, print preview in black and white) and the text: map and itinerary are there.
9. Phone width (375 px): no page scroll sideways; the map scrolls inside its frame to the current place.

Checks: `npm run test:run`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run build-storybook`.
