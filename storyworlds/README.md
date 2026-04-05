# Sands of Bay'ah Storyworlds

These files are experiments inspired by the `GPTStoryworld` JSON format guide in
`C:\projects\GPTStoryworld\storyworld_format_guide.md`.

They are wired into the prototype as separate storyworld campaign layers. The intended structure is:

- each century is its own local campaign graph
- each campaign has a campaign name and a cast specific to that century
- each campaign is split into `Act I -> Act N` spools
- the interweave file is only a background frame, not the main authored runtime unit

Their role is to:

- structure a wider metaplot across multiple centuries
- provide self-contained campaign storyworlds with distinct NPC casts
- give the game a stable authoring format for branching court, legal, spiritual, and military arcs

Current runtime conventions:

- Encounters can use `acceptability_script` or `availability_script` as a hard gate.
- Encounters can use `desirability_script` to weight selection from the active spool's grab bag.
- Encounter gating can look at player variables, reputation, patron rank, tariqa membership, story flags, active spool, and completed encounters.
- When one spool is exhausted, the runtime can advance into `next_spool_id`.

Files:

- `sands_of_bayah_metaplot.json`
  Wider interweave connecting legitimacy, trade, law, and tasawwuf across eras.
- `campaign_rashidun_frontier.json`
  Frontier campaign focused on succession, service, and early legitimacy.
- `campaign_abbasid_majlis.json`
  Court campaign focused on jurists, viziers, libraries, and sectarian pressure.
- `campaign_andalus_taifa.json`
  Taifa campaign focused on poets, mosque patronage, cavalry review, and urban prestige.
- `campaign_ottoman_qadi_tariqa.json`
  Campaign focused on tariqas, qadis, vizirs, barracks politics, and Ottoman reform tensions.
