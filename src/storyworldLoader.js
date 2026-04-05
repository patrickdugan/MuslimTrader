import metaplot from "../storyworlds/sands_of_bayah_metaplot.json";
import rashidun from "../storyworlds/campaign_rashidun_frontier.json";
import abbasid from "../storyworlds/campaign_abbasid_majlis.json";
import andalus from "../storyworlds/campaign_andalus_taifa.json";
import ottoman from "../storyworlds/campaign_ottoman_qadi_tariqa.json";

const campaigns = {
  rashidun,
  abbasid,
  andalus,
  ottoman
};

export function getMetaplotWorld() {
  return metaplot;
}

export function getCampaignWorlds() {
  return Object.entries(campaigns).map(([id, world]) => ({
    id,
    world
  }));
}

export function getCampaignForScenario(scenarioId) {
  return campaigns[scenarioId] || campaigns.rashidun;
}

export function getEncounterById(world, encounterId) {
  return world.encounters.find((encounter) => encounter.id === encounterId) || null;
}

export function getCharacterById(world, characterId) {
  return world.characters?.find((character) => character.id === characterId) || null;
}

export function getSpoolForEncounter(world, encounterId) {
  return world.spools?.find((spool) => spool.encounters?.includes(encounterId)) || null;
}

export function getSpoolById(world, spoolId) {
  return world.spools?.find((spool) => spool.id === spoolId) || null;
}

export function getStartingEncounterId(world) {
  if (world.starting_encounter) {
    return world.starting_encounter;
  }

  return world.spools?.[0]?.encounters?.[0] || null;
}
