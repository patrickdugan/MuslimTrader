export const scenarios = [
  {
    id: "rashidun",
    title: "Rashidun Frontier",
    century: "7th century",
    subtitle: "Bay'ah and swift campaigns",
    ruler: "Caliph",
    locale: "Desert marches between oasis towns and garrison roads",
    greeting: "Assalamu alaikum, rider. Enter with aman and keep your word.",
    summary:
      "Clan alliances, early garrison towns, and the first great debates over succession shape every campaign.",
    palette: {
      skyTop: 0x12243a,
      sand: 0xba8d58,
      accent: "#d9a15b",
      warband: 0x8a2f2f
    },
    currents: [
      {
        id: "qurra",
        name: "Qurra circles",
        type: "Piety network",
        phrase: "Bismillah before the charge",
        note: "Veterans and reciters value discipline, honesty in spoils, and reliable reports."
      },
      {
        id: "medina",
        name: "Medinan jurists",
        type: "Madhhab precursor",
        phrase: "Adl over impulse",
        note: "Settlement law and communal order matter as much as battlefield daring."
      },
      {
        id: "kufa",
        name: "Kufan councils",
        type: "Frontier bloc",
        phrase: "Shura before bloodshed",
        note: "Sharp negotiators who reward grit, mobile cavalry, and practical command."
      }
    ],
    courts: [
      {
        title: "Caliph's Camp",
        subtitle: "Offer bay'ah, tribute, and proven command",
        actions: [
          {
            label: "Present captured banners",
            effects: { renown: 8, caliphFavor: 12, wealth: -10, reputations: { kufa: 3 } },
            log: "You present captured banners before the Caliph's guard and your name spreads through the camp."
          },
          {
            label: "Fund a supply caravan",
            effects: { wealth: -25, caliphFavor: 8, piety: 4, reputations: { medina: 4 } },
            log: "A caravan departs bismillah, and the Caliph's scribes mark you as dependable."
          }
        ]
      },
      {
        title: "Emir of the March",
        subtitle: "Win backing from a battle-tested frontier commander",
        actions: [
          {
            label: "Ride patrol with the emir",
            effects: { renown: 6, emirFavor: 14, reputations: { kufa: 4 } },
            log: "You share the saddle line with the emir and prove you can survive the frontier."
          },
          {
            label: "Broker tribal truce",
            effects: { emirFavor: 10, piety: 5, wealth: -5, reputations: { medina: 3, qurra: 2 } },
            log: "Your truce keeps blood off the sand and earns the emir's respect."
          }
        ]
      }
    ],
    recruitOptions: [
      {
        label: "Raise frontier lancers",
        troop: "lancers",
        count: 3,
        cost: 24,
        requirement: { emirFavor: 24, reputation: { id: "kufa", value: 12 } },
        note: "Hard-riding cavalry trusted by the emir's captains."
      },
      {
        label: "Hire Qurra archers",
        troop: "archers",
        count: 2,
        cost: 18,
        requirement: { piety: 40, reputation: { id: "qurra", value: 10 } },
        note: "Disciplined bowmen who reward piety and fair command."
      }
    ],
    quests: [
      {
        title: "Escort the zakat caravan",
        text: "Guard a tax caravan through a disputed pass while keeping harsh collectors in check.",
        effects: { wealth: 35, renown: 6, piety: 5, caliphFavor: 4, reputations: { medina: 3 } },
        tag: "Trade",
        factionId: "medina"
      },
      {
        title: "Settle a succession dispute",
        text: "Two clan heads want recognition. Use shura to avoid a raid that would weaken the frontier.",
        effects: { emirFavor: 8, renown: 4, piety: 6, reputations: { kufa: 4 } },
        tag: "Diplomacy",
        factionId: "kufa",
        requirement: { reputation: { id: "kufa", value: 10 } }
      },
      {
        title: "Recruit mounted archers",
        text: "Promising horsemen will only ride for a leader known for adl and spoils kept honest.",
        effects: { renown: 10, wealth: -15, emirFavor: 6, troops: { archers: 2 }, reputations: { qurra: 3 } },
        tag: "Warband",
        factionId: "qurra",
        requirement: { reputation: { id: "qurra", value: 8 } }
      }
    ]
  },
  {
    id: "abbasid",
    title: "Abbasid Court",
    century: "9th century",
    subtitle: "Paper, patronage, and palace intrigue",
    ruler: "Caliph",
    locale: "A river city of scholars, guilds, and velvet courts",
    greeting: "Bismillah. A sharp tongue opens doors, but a sealed ledger keeps them open.",
    summary:
      "Merchant houses, scholarly circles, and provincial emirs compete for the attention of an imperial court.",
    palette: {
      skyTop: 0x19192f,
      sand: 0x9f7b59,
      accent: "#e1ba72",
      warband: 0x2f5b66
    },
    currents: [
      {
        id: "hanafi",
        name: "Hanafi chamber",
        type: "Madhhab",
        phrase: "Fiqh in service of empire",
        note: "Administrators and judges prize adaptable legal reasoning and orderly tax practice."
      },
      {
        id: "shafii",
        name: "Shafi'i salons",
        type: "Madhhab",
        phrase: "Text, proof, etiquette",
        note: "Debate circles reward precision, polished speech, and scholarly legitimacy."
      },
      {
        id: "jafari",
        name: "Ja'fari scholars",
        type: "Sectarian network",
        phrase: "Loyalty with principle",
        note: "Families of learning and dissent watch who honors promises when pressure rises."
      }
    ],
    courts: [
      {
        title: "Caliphal Diwan",
        subtitle: "Buy access with gifts, service, and visible competence",
        actions: [
          {
            label: "Sponsor a paper mill",
            effects: { wealth: -30, caliphFavor: 14, renown: 5, reputations: { hanafi: 4 } },
            log: "The diwan praises your patronage as scribes and jurists alike benefit from your investment."
          },
          {
            label: "Deliver rare horses",
            effects: { wealth: -15, caliphFavor: 10, emirFavor: 4, renown: 4, reputations: { shafii: 2 } },
            log: "The palace stablemaster speaks for you and your name reaches the inner court."
          }
        ]
      },
      {
        title: "Provincial Emir",
        subtitle: "Secure a military patron before your rivals do",
        actions: [
          {
            label: "Finance river patrols",
            effects: { wealth: -20, emirFavor: 12, renown: 5, reputations: { hanafi: 2 } },
            log: "Merchants cheer safer waters, and the emir begins treating you as an ally."
          },
          {
            label: "Expose corrupt tax agents",
            effects: { emirFavor: 8, caliphFavor: 6, piety: 3, reputations: { jafari: 3 } },
            log: "You embarrass powerful men, but the emir values your nerve and the Caliph's men notice."
          }
        ]
      }
    ],
    recruitOptions: [
      {
        label: "Contract river guard horsemen",
        troop: "guards",
        count: 2,
        cost: 26,
        requirement: { emirFavor: 24, reputation: { id: "hanafi", value: 10 } },
        note: "Steady lancers drilled for escort and urban security."
      },
      {
        label: "Retain court archers",
        troop: "archers",
        count: 3,
        cost: 22,
        requirement: { caliphFavor: 24, reputation: { id: "shafii", value: 10 } },
        note: "Prestige guards who value court standing."
      }
    ],
    quests: [
      {
        title: "Recover the stolen codex",
        text: "A commentary bound for the court library has vanished into the market quarter.",
        effects: { renown: 7, caliphFavor: 8, wealth: 10, reputations: { shafii: 3 } },
        tag: "Scholarship",
        factionId: "shafii"
      },
      {
        title: "Negotiate guild dues",
        text: "Silk merchants threaten to back another emir unless their caravan taxes are eased.",
        effects: { wealth: 20, emirFavor: 7, piety: 2, reputations: { hanafi: 4 } },
        tag: "Trade",
        factionId: "hanafi"
      },
      {
        title: "Protect a Ja'fari majlis",
        text: "A household gathering may be raided by rivals unless you secure discreet passage and armed loyalty.",
        effects: { renown: 9, piety: 4, reputations: { jafari: 6 }, troops: { guards: 1 } },
        tag: "Sect",
        factionId: "jafari",
        requirement: { reputation: { id: "jafari", value: 8 } }
      }
    ]
  },
  {
    id: "andalus",
    title: "Andalusian Taifas",
    century: "11th century",
    subtitle: "Poets, cavalry, and fractured crowns",
    ruler: "Emir",
    locale: "Hill forts, irrigated estates, and glittering city courts",
    greeting: "Peace and barakah on your road. In al-Andalus, eloquence buys time and lances settle the rest.",
    summary:
      "Competing taifa rulers seek traders, cavalry captains, and cultured fixers who can hold fragile alliances together.",
    palette: {
      skyTop: 0x1d3142,
      sand: 0xa6784f,
      accent: "#a7d1bf",
      warband: 0x6d5b20
    },
    currents: [
      {
        id: "maliki",
        name: "Maliki jurists",
        type: "Madhhab",
        phrase: "Order gives cities breath",
        note: "Civic legitimacy, endowments, and public calm matter to these urban scholars."
      },
      {
        id: "literati",
        name: "Court literati",
        type: "Court faction",
        phrase: "A qasidah opens a gate",
        note: "Poets and secretaries can make or break an emir's prestige."
      },
      {
        id: "ghuzat",
        name: "Frontier ghuzat",
        type: "Warband bloc",
        phrase: "Steel before sunset",
        note: "Raid leaders want payment, arms, and a commander who shares risk."
      }
    ],
    courts: [
      {
        title: "Taifa Emir",
        subtitle: "Back a ruler who can actually keep his gates open",
        actions: [
          {
            label: "Commission a palace guard",
            effects: { wealth: -20, emirFavor: 14, renown: 6, reputations: { ghuzat: 3 } },
            log: "The emir relies on your riders and grants you a place in formal receptions."
          },
          {
            label: "Endow a fountain court",
            effects: { wealth: -25, piety: 5, emirFavor: 9, caliphFavor: 3, reputations: { maliki: 4 } },
            log: "Your endowment wins urban admiration and soft power across the court."
          }
        ]
      },
      {
        title: "Claimant to broader rule",
        subtitle: "Back an ambitious patron with dreams beyond one city",
        actions: [
          {
            label: "Fund letters of allegiance",
            effects: { wealth: -15, renown: 7, caliphFavor: 10, reputations: { literati: 4 } },
            log: "Your letters move quietly among qadis and garrison captains, strengthening a larger bid."
          },
          {
            label: "Host a military review",
            effects: { emirFavor: 7, caliphFavor: 8, renown: 6, reputations: { ghuzat: 3 } },
            log: "A display of horse and steel convinces rivals that your patron is no mere poet-prince."
          }
        ]
      }
    ],
    recruitOptions: [
      {
        label: "Hire ghazi lancers",
        troop: "lancers",
        count: 2,
        cost: 20,
        requirement: { emirFavor: 22, reputation: { id: "ghuzat", value: 10 } },
        note: "Aggressive cavalry suited to fast strikes."
      },
      {
        label: "Attach literati retainers",
        troop: "guards",
        count: 2,
        cost: 16,
        requirement: { caliphFavor: 20, reputation: { id: "literati", value: 10 } },
        note: "Court retainers who improve influence and protect envoys."
      }
    ],
    quests: [
      {
        title: "Protect the olive caravans",
        text: "Bandits target estates supplying oil to the city and the emir wants quick reprisals.",
        effects: { wealth: 25, emirFavor: 8, renown: 5, reputations: { ghuzat: 4 } },
        tag: "Trade",
        factionId: "ghuzat"
      },
      {
        title: "Quiet a factional sermon war",
        text: "A dispute between mosque patrons risks turning into street violence after Friday prayer.",
        effects: { piety: 8, renown: 4, caliphFavor: 5, reputations: { maliki: 5 } },
        tag: "Faith",
        factionId: "maliki"
      },
      {
        title: "Stage a qasidah night",
        text: "A poet's gathering can swing urban prestige toward your favored claimant if it stays elegant and paid for.",
        effects: { wealth: -10, renown: 8, reputations: { literati: 6 }, caliphFavor: 4 },
        tag: "Court",
        factionId: "literati",
        requirement: { reputation: { id: "literati", value: 8 } }
      }
    ]
  },
  {
    id: "ottoman",
    title: "Ottoman Frontier Beylik",
    century: "16th century",
    subtitle: "Timar politics and imperial ambition",
    ruler: "Caliph",
    locale: "Border fortresses, caravanserais, and disciplined cavalry routes",
    greeting: "Ride with niyyah and order. Every grant of land binds another blade to the throne.",
    summary:
      "Imperial administrators, frontier beys, and rival households turn military service into land, rank, and dynastic leverage.",
    palette: {
      skyTop: 0x101824,
      sand: 0x8f6544,
      accent: "#cfbf92",
      warband: 0x7e2020
    },
    currents: [
      {
        id: "ottoman_hanafi",
        name: "Hanafi judges",
        type: "Madhhab",
        phrase: "Order is a weapon",
        note: "Official law, tax discipline, and legitimate service shape your access to office."
      },
      {
        id: "sufi",
        name: "Sufi lodges",
        type: "Tariqa network",
        phrase: "Barakah follows hospitality",
        note: "Lodges recruit hearts, shelter roads, and watch the moral character of commanders."
      },
      {
        id: "janissary",
        name: "Janissary patrons",
        type: "Imperial bloc",
        phrase: "Discipline before glory",
        note: "Centralized power, barracks politics, and court maneuvering turn service into leverage."
      }
    ],
    courts: [
      {
        title: "Imperial Court",
        subtitle: "Chase rank through service, tribute, and disciplined logistics",
        actions: [
          {
            label: "Equip a sipahi troop",
            effects: { wealth: -35, caliphFavor: 15, renown: 7, troops: { lancers: 2 }, reputations: { ottoman_hanafi: 3 } },
            log: "Your troop rides in imperial colors and your standing in the capital rises sharply."
          },
          {
            label: "Restore a caravanserai",
            effects: { wealth: -20, piety: 5, caliphFavor: 9, emirFavor: 5, reputations: { sufi: 5 } },
            log: "Travelers bless your name and the imperial court sees a patron worth keeping close."
          }
        ]
      },
      {
        title: "Border Emir",
        subtitle: "Secure frontier muscle when the court is far away",
        actions: [
          {
            label: "Share gunpowder stores",
            effects: { wealth: -15, emirFavor: 12, renown: 4, reputations: { janissary: 3 } },
            log: "The emir marks you as practical and generous when it matters most."
          },
          {
            label: "Lead a winter raid",
            effects: { emirFavor: 10, renown: 9, piety: -2, reputations: { janissary: 4 } },
            log: "Your hard ride wins frontier prestige, though some scholars question the cost."
          }
        ]
      }
    ],
    recruitOptions: [
      {
        label: "Enroll sipahi riders",
        troop: "lancers",
        count: 3,
        cost: 28,
        requirement: { caliphFavor: 26, reputation: { id: "ottoman_hanafi", value: 10 } },
        note: "Land-bound cavalry for a disciplined frontier host."
      },
      {
        label: "Retain lodge scouts",
        troop: "archers",
        count: 2,
        cost: 18,
        requirement: { piety: 44, reputation: { id: "sufi", value: 10 } },
        note: "Mobile scouts tied to lodge hospitality networks."
      }
    ],
    quests: [
      {
        title: "Audit the timar rolls",
        text: "A land grant list has been padded by men who want pay without service.",
        effects: { caliphFavor: 7, emirFavor: 4, renown: 5, wealth: 15, reputations: { ottoman_hanafi: 5 } },
        tag: "Administration",
        factionId: "ottoman_hanafi"
      },
      {
        title: "Escort a lodge shaykh",
        text: "A respected Sufi teacher travels a dangerous road and hostile notables watch every move.",
        effects: { piety: 8, renown: 5, emirFavor: 6, reputations: { sufi: 6 } },
        tag: "Faith",
        factionId: "sufi"
      },
      {
        title: "Negotiate with barracks patrons",
        text: "A Janissary household will support your wider bid only if you prove you can pay, protect, and keep order.",
        effects: { wealth: -10, renown: 7, caliphFavor: 8, reputations: { janissary: 6 }, troops: { guards: 1 } },
        tag: "Intrigue",
        factionId: "janissary",
        requirement: { reputation: { id: "janissary", value: 8 } }
      }
    ]
  }
];

export const initialState = {
  scenarioId: scenarios[0].id,
  renown: 24,
  wealth: 120,
  piety: 38,
  speech: 16,
  discipline: 12,
  caliphFavor: 18,
  emirFavor: 22,
  health: 100,
  maxHealth: 100,
  supportBid: "Seek Shura",
  formation: "Wedge",
  tariqa: "",
  patronRank: "Free Rider",
  activeCampaignId: "rashidun",
  currentEncounterId: "",
  currentSpoolId: "",
  storyFlags: {},
  storyCompletedEncounters: [],
  storyCampaignState: {},
  storyworldHistory: [],
  troops: {
    lancers: 8,
    archers: 6,
    guards: 4
  },
  completedQuests: [],
  reputations: {
    qurra: 7,
    medina: 9,
    kufa: 9,
    hanafi: 8,
    shafii: 7,
    jafari: 5,
    maliki: 8,
    literati: 6,
    ghuzat: 8,
    ottoman_hanafi: 8,
    sufi: 7,
    janissary: 5
  },
  defeatedWarbands: 0,
  log: [
    "Your caravan-warband enters the frontier at dawn, reciting bismillah before the first banners rise."
  ]
};
