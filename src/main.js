import "./style.css";
import * as THREE from "three";
import { initialState, scenarios } from "./gameData.js";
import { clearCampaignState, loadCampaignState, saveCampaignState } from "./storage.js";
import {
  getCampaignForScenario,
  getCampaignWorlds,
  getCharacterById,
  getEncounterById,
  getMetaplotWorld,
  getSpoolById,
  getSpoolForEncounter,
  getStartingEncounterId
} from "./storyworldLoader.js";

const app = document.querySelector("#app");
app.innerHTML = `
  <div class="shell">
    <canvas class="scene"></canvas>
    <div class="vignette"></div>
    <section class="hud">
      <div class="panel hero">
        <p class="eyebrow">Mounted Sandbox Prototype</p>
        <h1>Sands of Bay'ah</h1>
        <p id="scenarioGreeting"></p>
        <p id="scenarioSummary" class="summary"></p>
      </div>
      <div class="panel status">
        <div class="metric"><span>Health</span><strong id="healthValue"></strong></div>
        <div class="metric"><span>Renown</span><strong id="renownValue"></strong></div>
        <div class="metric"><span>Dinars</span><strong id="wealthValue"></strong></div>
        <div class="metric"><span>Piety</span><strong id="pietyValue"></strong></div>
        <div class="metric"><span>Caliph Favor</span><strong id="caliphFavorValue"></strong></div>
        <div class="metric"><span>Emir Favor</span><strong id="emirFavorValue"></strong></div>
        <div class="metric"><span>Victories</span><strong id="victoriesValue"></strong></div>
      </div>
      <div class="panel actions">
        <div class="section-heading">
          <p class="eyebrow">Centuries</p>
          <h2>Scenario Setting</h2>
        </div>
        <div id="scenarioList" class="scenario-list"></div>
      </div>
      <div class="panel currents">
        <div class="section-heading">
          <p class="eyebrow">Madhabs and Sects</p>
          <h2>Influence Currents</h2>
        </div>
        <div id="currentsList" class="currents-list"></div>
      </div>
      <div class="panel spirit">
        <div class="section-heading">
          <p class="eyebrow">Inner Work</p>
          <h2>Tariqa and Adab</h2>
        </div>
        <div id="spiritSummary" class="troop-summary"></div>
        <div id="tariqaList" class="tariqa-list"></div>
      </div>
      <div class="panel court">
        <div class="section-heading">
          <p class="eyebrow">Power Play</p>
          <h2>Caliph and Emir Bids</h2>
        </div>
        <p class="support-line">Current line: <strong id="supportBid"></strong></p>
        <div id="courtList" class="court-list"></div>
      </div>
      <div class="panel dialogue">
        <div class="section-heading">
          <p class="eyebrow">Court Work</p>
          <h2>Faqih, Qadi, Vizir, Emir</h2>
        </div>
        <p class="support-line">Patron rank: <strong id="patronRank"></strong></p>
        <div id="contactList" class="contact-list"></div>
      </div>
      <div class="panel storyworld">
        <div class="section-heading">
          <p class="eyebrow">Storyworld</p>
          <h2>Campaign Storyworlds</h2>
        </div>
        <div id="storyworldEncounter" class="storyworld-encounter"></div>
        <div id="storyworldPosture" class="storyworld-posture"></div>
        <ul id="storyworldSettlements" class="storyworld-settlements"></ul>
        <ul id="storyworldResolutions" class="storyworld-resolutions"></ul>
        <div id="storyworldEpilogue" class="storyworld-epilogue"></div>
        <button id="resetStoryworld" class="action-button reset-button" type="button">Reset this campaign storyworld</button>
        <ul id="storyworldMemory" class="storyworld-memory"></ul>
        <div id="storyworldList" class="storyworld-list"></div>
      </div>
      <div class="panel quests">
        <div class="section-heading">
          <p class="eyebrow">Side Quests</p>
          <h2>Field Opportunities</h2>
        </div>
        <div id="questList" class="quest-list"></div>
      </div>
      <div class="panel warband">
        <div class="section-heading">
          <p class="eyebrow">Mounted Company</p>
          <h2>Troops and Recruiting</h2>
        </div>
        <div id="troopSummary" class="troop-summary"></div>
        <div id="formationList" class="formation-list"></div>
        <div id="troopList" class="troop-list"></div>
      </div>
      <div class="panel encounter">
        <div class="section-heading">
          <p class="eyebrow">Raiders</p>
          <h2>Nearest Threat</h2>
        </div>
        <h3 id="encounterName"></h3>
        <p id="encounterStats" class="summary"></p>
        <p class="summary">Press <strong>Space</strong> to strike when a band closes to melee range.</p>
        <button id="resetSave" class="action-button reset-button" type="button">Reset campaign</button>
      </div>
      <div class="panel log">
        <div class="section-heading">
          <p class="eyebrow">Majlis Record</p>
          <h2>Court Chronicle</h2>
        </div>
        <ul id="logList"></ul>
      </div>
      <div class="panel controls">
        <p class="eyebrow">Ride</p>
        <p>WASD to move, hold Shift to gallop, drag to orbit, scroll to zoom.</p>
        <p>Space for melee, R for archer volley, Q to cycle formation.</p>
        <p>State autosaves after combat, recruiting, and court decisions.</p>
      </div>
    </section>
    <section id="dialogueModal" class="dialogue-modal hidden">
      <article class="dialogue-card">
        <div class="section-heading">
          <p class="eyebrow">Dialogue</p>
          <h2 id="dialogueTitle"></h2>
        </div>
        <p id="dialoguePrompt" class="summary"></p>
        <div id="dialogueChoices" class="dialogue-choices"></div>
        <button id="dialogueClose" class="action-button reset-button" type="button">Close audience</button>
      </article>
    </section>
  </div>
`;

function cloneInitialState() {
  return JSON.parse(JSON.stringify(initialState));
}

const state = loadCampaignState(cloneInitialState());
let activeScenario = scenarios.find((scenario) => scenario.id === state.scenarioId) || scenarios[0];
state.scenarioId = activeScenario.id;

const appState = {
  elapsedTime: 0,
  saveTimer: null,
  orbit: { yaw: 0.45, pitch: 0.55, distance: 18 },
  projectiles: [],
  dialogue: null,
  combat: {
    lastAttackAt: -10,
    lastRaidLogAt: -10,
    lastVolleyAt: -10,
    lastChargeAt: -10
  }
};

const dom = {
  scenarioGreeting: document.querySelector("#scenarioGreeting"),
  scenarioSummary: document.querySelector("#scenarioSummary"),
  scenarioList: document.querySelector("#scenarioList"),
  currentsList: document.querySelector("#currentsList"),
  spiritSummary: document.querySelector("#spiritSummary"),
  tariqaList: document.querySelector("#tariqaList"),
  courtList: document.querySelector("#courtList"),
  contactList: document.querySelector("#contactList"),
  storyworldEncounter: document.querySelector("#storyworldEncounter"),
  storyworldPosture: document.querySelector("#storyworldPosture"),
  storyworldEpilogue: document.querySelector("#storyworldEpilogue"),
  storyworldSettlements: document.querySelector("#storyworldSettlements"),
  storyworldResolutions: document.querySelector("#storyworldResolutions"),
  resetStoryworld: document.querySelector("#resetStoryworld"),
  storyworldMemory: document.querySelector("#storyworldMemory"),
  storyworldList: document.querySelector("#storyworldList"),
  questList: document.querySelector("#questList"),
  troopSummary: document.querySelector("#troopSummary"),
  formationList: document.querySelector("#formationList"),
  troopList: document.querySelector("#troopList"),
  logList: document.querySelector("#logList"),
  supportBid: document.querySelector("#supportBid"),
  healthValue: document.querySelector("#healthValue"),
  renownValue: document.querySelector("#renownValue"),
  wealthValue: document.querySelector("#wealthValue"),
  pietyValue: document.querySelector("#pietyValue"),
  caliphFavorValue: document.querySelector("#caliphFavorValue"),
  emirFavorValue: document.querySelector("#emirFavorValue"),
  victoriesValue: document.querySelector("#victoriesValue"),
  encounterName: document.querySelector("#encounterName"),
  encounterStats: document.querySelector("#encounterStats"),
  patronRank: document.querySelector("#patronRank"),
  dialogueModal: document.querySelector("#dialogueModal"),
  dialogueTitle: document.querySelector("#dialogueTitle"),
  dialoguePrompt: document.querySelector("#dialoguePrompt"),
  dialogueChoices: document.querySelector("#dialogueChoices"),
  dialogueClose: document.querySelector("#dialogueClose"),
  resetSave: document.querySelector("#resetSave")
};

const canvas = document.querySelector(".scene");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 300);
camera.position.set(0, 9, 18);

const clock = new THREE.Clock();
const keys = {};
const pointer = { isDown: false, x: 0, y: 0 };

const world = new THREE.Group();
scene.add(world);

const ambient = new THREE.HemisphereLight(0xffd6a3, 0x4f3927, 1.2);
scene.add(ambient);

const sun = new THREE.DirectionalLight(0xffe4ba, 2.4);
sun.position.set(18, 26, 10);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -40;
sun.shadow.camera.right = 40;
sun.shadow.camera.top = 40;
sun.shadow.camera.bottom = -40;
scene.add(sun);

const groundMaterial = new THREE.MeshStandardMaterial({
  color: activeScenario.palette.sand,
  roughness: 0.95,
  metalness: 0
});

const ground = new THREE.Mesh(new THREE.CircleGeometry(110, 96), groundMaterial);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
world.add(ground);

const duneMaterial = new THREE.MeshStandardMaterial({
  color: 0xc99563,
  roughness: 1
});

const settlement = new THREE.Group();
const warbandGroup = new THREE.Group();
const projectileGroup = new THREE.Group();
const followerGroup = new THREE.Group();
const structures = [];
const standards = [];
const warbands = [];
const followers = [];

world.add(settlement);
world.add(warbandGroup);
world.add(projectileGroup);
world.add(followerGroup);

const formations = [
  {
    name: "Wedge",
    meleeBonus: 1.24,
    mitigation: 0.9,
    volleyCount: 2,
    volleySpread: 0.16,
    volleyDamage: 0.9
  },
  {
    name: "Line",
    meleeBonus: 1,
    mitigation: 1,
    volleyCount: 3,
    volleySpread: 0.09,
    volleyDamage: 1
  },
  {
    name: "Loose",
    meleeBonus: 0.88,
    mitigation: 1.16,
    volleyCount: 4,
    volleySpread: 0.05,
    volleyDamage: 1.12
  }
];

function queueSave() {
  if (appState.saveTimer) {
    window.clearTimeout(appState.saveTimer);
  }

  appState.saveTimer = window.setTimeout(() => {
    saveCampaignState(state);
  }, 180);
}

function getScenarioById(id) {
  return scenarios.find((scenario) => scenario.id === id) || scenarios[0];
}

function getQuestKey(quest) {
  return `${activeScenario.id}:${quest.title}`;
}

function pushLog(message) {
  state.log = [message, ...state.log].slice(0, 8);
}

function currentReputation(id) {
  return state.reputations[id] || 0;
}

function getFormationProfile() {
  return formations.find((formation) => formation.name === state.formation) || formations[1];
}

function cycleFormation() {
  const currentIndex = formations.findIndex((formation) => formation.name === state.formation);
  const next = formations[(currentIndex + 1 + formations.length) % formations.length];
  state.formation = next.name;
  pushLog(`Your riders shift into ${next.name.toLowerCase()} formation.`);
  renderAll();
}

function getPersuasionScore() {
  const tariqaBonus = state.tariqa ? 4 : 0;
  return Math.round(state.speech + state.discipline * 0.6 + state.piety * 0.18 + tariqaBonus);
}

function getTariqasForScenario() {
  const sets = {
    rashidun: [
      { id: "zuhd", name: "Circle of Zuhd", requirement: { piety: 40 }, note: "Restraint, hunger, and adab harden your tongue against vanity." },
      { id: "khidma", name: "Companions of Khidma", requirement: { discipline: 14 }, note: "Service before prestige. Caravan labor and quiet discipline refine trust." }
    ],
    abbasid: [
      { id: "adab", name: "Path of Adab", requirement: { speech: 18 }, note: "Speech is polished by etiquette, listening, and deliberate self-command." },
      { id: "suluk", name: "House of Suluk", requirement: { piety: 42 }, note: "Disciplined remembrance and retreat turn presence into authority." }
    ],
    andalus: [
      { id: "sama", name: "People of Sama", requirement: { speech: 20 }, note: "Poetry, remembrance, and controlled presence elevate public persuasion." },
      { id: "khulwa", name: "Garden of Khulwa", requirement: { discipline: 15 }, note: "Seclusion sharpens judgment before the court hears you." }
    ],
    ottoman: [
      { id: "halveti", name: "Halveti Lodge", requirement: { piety: 44 }, note: "Retreat, order, and service build deep calm under pressure." },
      { id: "mevlevi", name: "Mevlevi Lodge", requirement: { speech: 22 }, note: "Measured speech, ceremony, and refinement open elite doors." }
    ]
  };

  return sets[activeScenario.id] || sets.rashidun;
}

function getCourtContacts() {
  const leadCurrent = activeScenario.currents[0];
  const rulerName = activeScenario.ruler === "Caliph" ? "Vizir of the Diwan" : "Vizir of the Taifa";
  return [
    {
      id: "faqih",
      title: `Faqih of ${leadCurrent.name}`,
      text: "Debate law, ethics, and precedent before students and rivals.",
      requirement: 18,
      action: () => {
        const success = getPersuasionScore() >= 18;
        if (success) {
          applyEffects({
            speech: 2,
            renown: 3,
            piety: 2,
            reputations: { [leadCurrent.id]: 3 }
          });
          pushLog(`You out-argue the faqih with composure and earn respect among ${leadCurrent.name}.`);
        } else {
          applyEffects({ speech: 1, piety: 1 });
          pushLog("The faqih checks your rhetoric, but the lesson still sharpens your speech.");
        }
      }
    },
    {
      id: "qadi",
      title: "Local Qadi",
      text: "Draft rulings, reconcile disputes, and show that your adab survives real complaints.",
      requirement: 20,
      action: () => {
        const success = getPersuasionScore() >= 20;
        if (success) {
          applyEffects({ speech: 2, wealth: 12, emirFavor: 4, piety: 2 });
          pushLog("The qadi trusts your judgment and sends more petitioners through your camp.");
        } else {
          applyEffects({ discipline: 1, emirFavor: 1 });
          pushLog("The qadi keeps you on minor cases until your judgment steadies.");
        }
      }
    },
    {
      id: "vizir",
      title: rulerName,
      text: "Carry sealed letters, negotiate rival egos, and prove your speech can survive power.",
      requirement: 26,
      action: () => {
        const success = getPersuasionScore() >= 26;
        if (success) {
          applyEffects({ speech: 2, wealth: 18, caliphFavor: 5, emirFavor: 3, renown: 4 });
          pushLog("The vizir starts using you for delicate errands that require tact and nerve.");
        } else {
          applyEffects({ speech: 1, caliphFavor: 1 });
          pushLog("The vizir sees potential, but not yet enough to risk larger intrigues on you.");
        }
      }
    },
    {
      id: "emir",
      title: "Audience with the Emir",
      text: "Press your case directly and try to shift policy, appointments, or military support.",
      requirement: 32,
      action: () => {
        const success = getPersuasionScore() >= 32;
        if (success) {
          applyEffects({ speech: 1, renown: 5, emirFavor: 7, caliphFavor: 3 });
          state.supportBid = "Direct Emir Patronage";
          pushLog("Your argument lands. The emir starts treating your counsel as something to be acted upon.");
        } else {
          applyEffects({ discipline: 1, emirFavor: 2 });
          pushLog("The emir listens, but power still moves slower than your ambition.");
        }
      }
    }
  ];
}

function resolveDialogueChallenge(threshold, successEffects, failureEffects, successLog, failureLog) {
  const success = getPersuasionScore() >= threshold;
  applyEffects(success ? successEffects : failureEffects);
  pushLog(success ? successLog : failureLog);
  renderAll();
  closeDialogue();
}

function jumpToContactEncounter(contactId) {
  const encounterId = getEncounterForContact(contactId);
  if (!encounterId) {
    return;
  }

  loadCampaignRuntime(activeScenario.id);
  state.currentEncounterId = encounterId;
  state.currentSpoolId = getSpoolForEncounter(getCampaignForScenario(activeScenario.id), encounterId)?.id || state.currentSpoolId;
  saveCampaignRuntime(activeScenario.id);
  pushLog(`A linked spool opens around ${contactId} work in ${activeScenario.title}.`);
}

function getDialogueScene(contact) {
  const leadCurrent = activeScenario.currents[0];
  const rulerLabel = activeScenario.ruler === "Caliph" ? "caliphal court" : "emir's court";
  const campaignJump = getEncounterForContact(contact.id)
    ? {
        label: "Open the related spool",
        note: "Jump into the authored spool tied to this audience",
        onSelect: () => {
          jumpToContactEncounter(contact.id);
          renderAll();
          closeDialogue();
        }
      }
    : null;

  if (contact.id === "faqih") {
    return {
      title: contact.title,
      prompt: `The faqih strokes his beard and asks whether public order is better preserved by hard precedent or by merciful judgment in ${activeScenario.title}.`,
      choices: [
        {
          label: "Argue from disciplined mercy",
          note: "Uses speech and piety",
          onSelect: () =>
            resolveDialogueChallenge(
              18,
              { speech: 2, piety: 2, renown: 2, reputations: { [leadCurrent.id]: 3 } },
              { speech: 1, piety: 1 },
              `You frame mercy as strength under law, and the faqih grants you public respect among ${leadCurrent.name}.`,
              "The faqih exposes the weak edge of your argument, though the exchange still sharpens your tongue."
            )
        },
        {
          label: "Cite precedent with restraint",
          note: "Uses discipline and adab",
          onSelect: () =>
            resolveDialogueChallenge(
              20,
              { discipline: 2, speech: 1, piety: 1, reputations: { [leadCurrent.id]: 2 } },
              { discipline: 1, piety: 1 },
              "You stay measured under pressure and the circle begins to treat you as more than a loud rider.",
              "Your citations land, but without enough force to carry the whole majlis."
            )
        }
      ].concat(campaignJump ? [campaignJump] : [])
    };
  }

  if (contact.id === "qadi") {
    return {
      title: contact.title,
      prompt: "The qadi places two petitions before you: a market fraud and a clan insult. He wants a ruling that preserves order without looking bought.",
      choices: [
        {
          label: "Broker restitution and public apology",
          note: "Builds trust with the town",
          onSelect: () =>
            resolveDialogueChallenge(
              21,
              { speech: 2, wealth: 10, emirFavor: 4, discipline: 1 },
              { discipline: 1, emirFavor: 1 },
              "Your balanced ruling calms the bazaar, and the qadi starts routing serious petitions your way.",
              "The qadi keeps you on smaller disputes until your judgment looks less fragile."
            )
        },
        {
          label: "Enforce a stern ruling with adab",
          note: "Leans on discipline and piety",
          onSelect: () =>
            resolveDialogueChallenge(
              23,
              { discipline: 2, piety: 2, emirFavor: 3, renown: 2 },
              { discipline: 1 },
              "Your firmness lands because it is wrapped in restraint, not vanity, and the qadi takes notice.",
              "The room hears your severity before it hears your wisdom."
            )
        }
      ].concat(campaignJump ? [campaignJump] : [])
    };
  }

  if (contact.id === "vizir") {
    return {
      title: contact.title,
      prompt: `The vizir wants a messenger who can cross rival egos inside the ${rulerLabel} without starting a new feud.`,
      choices: [
        {
          label: "Offer discreet service and sealed letters",
          note: "Court intrigue and tact",
          onSelect: () =>
            resolveDialogueChallenge(
              27,
              { speech: 2, wealth: 18, caliphFavor: 5, emirFavor: 3, renown: 3 },
              { speech: 1, caliphFavor: 1 },
              "The vizir begins using you in delicate errands where a rough captain would fail.",
              "The vizir hears ambition in your answer, but not yet enough polish for dangerous errands."
            )
        },
        {
          label: "Frame yourself as a bridge between camps",
          note: "Uses patronage and persuasion",
          onSelect: () =>
            resolveDialogueChallenge(
              30,
              { speech: 3, caliphFavor: 4, emirFavor: 4, reputations: { [leadCurrent.id]: 2 } },
              { speech: 1, discipline: 1 },
              "The vizir sees that you can make rivals share a room without blood or insult.",
              "You reach for too broad a role too early, and the vizir answers with polite distance."
            )
        }
      ].concat(campaignJump ? [campaignJump] : [])
    };
  }

  return {
    title: contact.title,
    prompt: "The emir studies you in silence before asking why your counsel should move men, taxes, and appointments rather than merely entertain the room.",
    choices: [
      {
        label: "Ask to advise frontier policy",
        note: "Military and practical counsel",
        onSelect: () =>
          resolveDialogueChallenge(
            32,
            { speech: 1, renown: 5, emirFavor: 7, caliphFavor: 3 },
            { discipline: 1, emirFavor: 2 },
            "Your frontier argument lands, and the emir begins treating your counsel as actionable, not ornamental.",
            "The emir listens, but your case still lacks the weight to bend policy."
          )
      },
      {
        label: "Argue for justice to win loyalty",
        note: "Adab, piety, and long-rule logic",
        onSelect: () =>
          resolveDialogueChallenge(
            35,
            { speech: 2, piety: 2, emirFavor: 6, caliphFavor: 4 },
            { speech: 1, discipline: 1, emirFavor: 2 },
            "You persuade the emir that justice buys a steadier realm than fear alone, and your access deepens sharply.",
            "The emir admires the idealism but keeps one hand on the harsher tools of rule."
          )
      }
    ].concat(campaignJump ? [campaignJump] : [])
  };
}

function openDialogue(contact) {
  appState.dialogue = getDialogueScene(contact);
  renderDialogue();
}

function closeDialogue() {
  appState.dialogue = null;
  renderDialogue();
}

function renderDialogue() {
  const sceneData = appState.dialogue;
  const isOpen = Boolean(sceneData);
  dom.dialogueModal.classList.toggle("hidden", !isOpen);

  if (!isOpen) {
    dom.dialogueChoices.replaceChildren();
    return;
  }

  dom.dialogueTitle.textContent = sceneData.title;
  dom.dialoguePrompt.textContent = sceneData.prompt;
  dom.dialogueChoices.replaceChildren(
    ...sceneData.choices.map((choice) => {
      const card = document.createElement("article");
      card.className = "quest-card";
      card.innerHTML = `
        <div class="quest-top">
          <span>Reply</span>
          <h3>${choice.label}</h3>
        </div>
        <p>${choice.note}</p>
      `;

      const button = document.createElement("button");
      button.className = "action-button";
      button.type = "button";
      button.textContent = "Speak";
      button.addEventListener("click", choice.onSelect);
      card.append(button);
      return card;
    })
  );
}

function refreshPatronRank() {
  const persuasion = getPersuasionScore();
  if (state.caliphFavor >= 42 && persuasion >= 34) {
    state.patronRank = "Vizir's Confidant";
  } else if (state.emirFavor >= 36 && persuasion >= 30) {
    state.patronRank = "Emir's Man";
  } else if (state.emirFavor >= 26 && persuasion >= 24) {
    state.patronRank = "Qadi's Advocate";
  } else if (state.speech >= 18 || state.discipline >= 16) {
    state.patronRank = "Trusted Debater";
  } else {
    state.patronRank = "Free Rider";
  }
}

function ensureCampaignRuntime(campaignId) {
  if (!state.storyCampaignState[campaignId]) {
    state.storyCampaignState[campaignId] = {
      currentEncounterId: "",
      currentSpoolId: "",
      history: []
    };
  }

  const runtime = state.storyCampaignState[campaignId];
  runtime.currentEncounterId = runtime.currentEncounterId || "";
  runtime.currentSpoolId = runtime.currentSpoolId || "";
  runtime.history = Array.isArray(runtime.history) ? runtime.history.slice(0, 6) : [];
  return runtime;
}

function saveCampaignRuntime(campaignId = state.activeCampaignId) {
  const runtime = ensureCampaignRuntime(campaignId);
  runtime.currentEncounterId = state.currentEncounterId || "";
  runtime.currentSpoolId = state.currentSpoolId || "";
  runtime.history = [...state.storyworldHistory].slice(0, 6);
}

function loadCampaignRuntime(campaignId) {
  const runtime = ensureCampaignRuntime(campaignId);
  state.activeCampaignId = campaignId;
  state.currentEncounterId = runtime.currentEncounterId;
  state.currentSpoolId = runtime.currentSpoolId;
  state.storyworldHistory = [...runtime.history];
}

function initializeCampaignForScenario(force = false) {
  const campaignId = activeScenario.id;
  const world = getCampaignForScenario(campaignId);
  const isAlreadyActive = state.activeCampaignId === campaignId;
  if (!force && isAlreadyActive && (state.currentEncounterId || state.currentSpoolId)) {
    saveCampaignRuntime(campaignId);
    return;
  }

  if (force) {
    state.storyCampaignState[campaignId] = {
      currentEncounterId: "",
      currentSpoolId: "",
      history: []
    };
  }

  loadCampaignRuntime(campaignId);

  if (!state.currentEncounterId && !state.currentSpoolId) {
    state.currentEncounterId = getStartingEncounterId(world) || "";
    state.currentSpoolId = getSpoolForEncounter(world, state.currentEncounterId)?.id || getInitialSpoolId(world);
  }

  syncCurrentStoryEncounter(world);
  saveCampaignRuntime(campaignId);
}

function getEncounterForContact(contactId) {
  const mapping = {
    rashidun: {
      faqih: "page_caravan_arbitration",
      qadi: "page_emir_pledge",
      emir: "page_spoils_division"
    },
    abbasid: {
      faqih: "page_library_theft",
      qadi: "page_qadi_docket",
      vizir: "page_vizir_commission"
    },
    andalus: {
      faqih: "page_mosque_patronage",
      emir: "page_emir_horse_review"
    },
    ottoman: {
      qadi: "page_lodge_petition",
      vizir: "page_vizir_audience",
      emir: "page_vizir_audience"
    }
  };

  return mapping[activeScenario.id]?.[contactId] || null;
}

function getCampaignCastNames(world) {
  return (world.characters || [])
    .filter((character) => character.id !== "char_player")
    .map((character) => character.name);
}

function getEncounterCastNames(world, encounter) {
  const castIds = encounter?.present_characters || [];
  return castIds.map((characterId) => getCharacterById(world, characterId)?.name).filter(Boolean);
}

function shortenStoryText(text, maxLength = 120) {
  if (!text || text.length <= maxLength) {
    return text;
  }

  return `${text.slice(0, maxLength - 3).trim()}...`;
}

function formatStoryHistoryEntry(world, spool, encounter, reaction) {
  const lead = reaction.text_script?.value || encounter?.title || "Encounter resolved.";
  return `${spool?.spool_name || "Act"} | ${encounter?.title || "Encounter"}: ${shortenStoryText(lead)}`;
}

function getCampaignSettlementMap(campaignId) {
  const maps = {
    rashidun: [
      ["rashidun_well_shared", "Frontier well shared by witnessed allotment"],
      ["rashidun_well_reserved", "Frontier well reserved to the hardest riders"],
      ["rashidun_qurra_oath", "Qurra oath sworn"],
      ["rashidun_registry_reconciled", "Oasis ledgers reconciled"],
      ["rashidun_registry_seized", "Oasis stores seized by force"],
      ["rashidun_rolls_witnessed", "Stipend rolls witnessed in public"],
      ["rashidun_rolls_prioritized", "Captains prioritized on the stipend rolls"],
      ["rashidun_charter_written", "Frontier charter written"],
      ["rashidun_stipend_order", "Stipend order fixed without charter"],
      ["rashidun_revolt_settled", "Revolt settled by witness"],
      ["rashidun_revolt_broken", "Revolt broken by force"],
      ["rashidun_tribute_fixed", "Tribute schedule fixed"],
      ["rashidun_tribute_hostages", "Tribute secured through hostages"],
      ["rashidun_amnesty_sworn", "Border amnesty sworn before witnesses"],
      ["rashidun_amnesty_denied", "Border amnesty denied by hard decree"],
      ["rashidun_resolution_charter", "Investiture won through written order"],
      ["rashidun_resolution_sword", "Investiture won through hard command"],
      ["rashidun_campaign_resolved", "Investiture of the march secured"]
    ],
    abbasid: [
      ["abbasid_majlis_balanced", "Majlis precedence balanced"],
      ["abbasid_majlis_sharpened", "Majlis precedence sharpened for court allies"],
      ["abbasid_translation_funded", "Translation patronage secured"],
      ["abbasid_petition_hosted", "Marginal petition hosted"],
      ["abbasid_copyists_settled", "Copyists' strike settled"],
      ["abbasid_copyists_broken", "Copyists' strike broken"],
      ["abbasid_waqf_balanced", "Waqf endowment balanced across schools"],
      ["abbasid_waqf_captured", "Waqf endowment captured for court clients"],
      ["abbasid_memorial_adopted", "Chancery memorial adopted"],
      ["abbasid_brilliance_canonized", "Brilliance canonized by memorial"],
      ["abbasid_governor_bound", "Governor bound quietly"],
      ["abbasid_governor_humiliated", "Governor humiliated publicly"],
      ["abbasid_succession_delayed", "Succession fever delayed"],
      ["abbasid_claimant_signaled", "One claimant quietly signaled"],
      ["abbasid_register_harmonized", "Provincial registers harmonized"],
      ["abbasid_register_weaponized", "Provincial registers weaponized"],
      ["abbasid_resolution_balanced", "Palace order won through balance"],
      ["abbasid_resolution_sharp", "Palace order won through spectacle"],
      ["abbasid_campaign_resolved", "Palace consultation won"]
    ],
    andalus: [
      ["andalus_stallions_courtly", "Stallion gifts spread through courtly honor"],
      ["andalus_stallions_frontier", "Stallion gifts sent to frontier captains"],
      ["andalus_festival_shared", "Festival staged as civic peace"],
      ["andalus_border_marriage", "Border marriage concluded"],
      ["andalus_water_balanced", "Water rights balanced"],
      ["andalus_water_patronized", "Water rights bent through patronage"],
      ["andalus_market_measured", "Market measures regularized"],
      ["andalus_market_patronized", "Market inspection bent toward patrons"],
      ["andalus_city_chartered", "City charter issued"],
      ["andalus_city_householdized", "City charter bent toward court households"],
      ["andalus_hostages_honored", "Hostages received with honor"],
      ["andalus_embassy_sent", "Poetic embassy dispatched"],
      ["andalus_embassy_martial", "Martial embassy dispatched"],
      ["andalus_mint_harmonized", "Mint image harmonized with civic order"],
      ["andalus_mint_martial", "Mint image bent toward martial prestige"],
      ["andalus_resolution_civic", "Suzerainty claimed through civic brilliance"],
      ["andalus_resolution_frontier", "Suzerainty claimed through frontier stability"],
      ["andalus_campaign_resolved", "Taifa suzerainty claimed"]
    ],
    ottoman: [
      ["ottoman_protocol_balanced", "Courtyard protocol balanced between estates"],
      ["ottoman_protocol_barracks", "Courtyard protocol hardened toward barracks precedence"],
      ["ottoman_edict_architecture", "Edict architecture accepted"],
      ["ottoman_lodge_reformed", "Lodge reform established"],
      ["ottoman_sermon_balanced", "Friday sermon balanced"],
      ["ottoman_sermon_hardline", "Friday sermon hardened toward barracks order"],
      ["ottoman_imaret_disciplined", "Imaret ledger disciplined"],
      ["ottoman_imaret_exempted", "Imaret exemptions granted to barracks clients"],
      ["ottoman_timar_purged", "Timar frauds purged"],
      ["ottoman_timar_compacted", "Timar review settled by compact"],
      ["ottoman_lodge_mediated", "Lodge mediation achieved"],
      ["ottoman_patent_balanced", "Barracks patent balanced"],
      ["ottoman_patent_barracks", "Barracks primacy written into patent"],
      ["ottoman_fatwa_aligned", "Provincial fatwa aligned to balanced order"],
      ["ottoman_fatwa_hardened", "Provincial fatwa hardened toward barracks discipline"],
      ["ottoman_resolution_balance", "Imperial confirmation won through balance"],
      ["ottoman_resolution_reform", "Imperial confirmation won through reform"],
      ["ottoman_campaign_resolved", "Imperial confirmation received"]
    ]
  };

  return maps[campaignId] || [];
}

function getReachedSettlements(campaignId) {
  return getCampaignSettlementMap(campaignId)
    .filter(([flag]) => Boolean(state.storyFlags[flag]))
    .map(([, label]) => label);
}

function getSettlementLabel(campaignId, flag) {
  return getCampaignSettlementMap(campaignId).find(([entryFlag]) => entryFlag === flag)?.[1] || flag;
}

function getRequirementHints(world, requirement) {
  if (!requirement) {
    return [];
  }

  const hints = [];
  const statLabels = {
    speech: "speech",
    discipline: "discipline",
    piety: "piety",
    wealth: "wealth",
    renown: "renown",
    caliphFavor: "Caliph favor",
    emirFavor: "Emir favor"
  };

  if (requirement.reputation) {
    const { id, value } = requirement.reputation;
    if (currentReputation(id) < value) {
      hints.push(`${id} reputation ${value}+`);
    }
  }

  if (requirement.storyFlagsAll) {
    requirement.storyFlagsAll
      .filter((flag) => !state.storyFlags[flag])
      .forEach((flag) => hints.push(getSettlementLabel(state.activeCampaignId, flag)));
  }

  if (requirement.storyFlagsAny && !requirement.storyFlagsAny.some((flag) => Boolean(state.storyFlags[flag]))) {
    const choices = requirement.storyFlagsAny.map((flag) => getSettlementLabel(state.activeCampaignId, flag)).join(" or ");
    hints.push(`one of: ${choices}`);
  }

  if (requirement.completedEncountersAll) {
    requirement.completedEncountersAll
      .filter((encounterId) => !isEncounterCompleted(state.activeCampaignId, encounterId))
      .forEach((encounterId) => {
        hints.push(getEncounterById(world, encounterId)?.title || encounterId);
      });
  }

  if (
    requirement.completedEncountersAny &&
    !requirement.completedEncountersAny.some((encounterId) => isEncounterCompleted(state.activeCampaignId, encounterId))
  ) {
    const choices = requirement.completedEncountersAny
      .map((encounterId) => getEncounterById(world, encounterId)?.title || encounterId)
      .join(" or ");
    hints.push(`one of: ${choices}`);
  }

  if (requirement.patronRankOneOf && !requirement.patronRankOneOf.includes(state.patronRank)) {
    hints.push(`patron rank: ${requirement.patronRankOneOf.join(" or ")}`);
  }

  if (requirement.tariqaJoined === true && !state.tariqa) {
    hints.push("join a tariqa");
  }

  if (requirement.tariqaJoined === false && state.tariqa) {
    hints.push("remain outside the tariqa");
  }

  Object.entries(requirement).forEach(([key, value]) => {
    if (
      [
        "reputation",
        "storyFlagsAll",
        "storyFlagsAny",
        "completedEncountersAll",
        "completedEncountersAny",
        "patronRankOneOf",
        "tariqaJoined",
        "activeSpoolId",
        "activeSpoolOneOf"
      ].includes(key)
    ) {
      return;
    }

    if ((state[key] || 0) < value) {
      hints.push(`${statLabels[key] || key} ${value}+`);
    }
  });

  return [...new Set(hints)];
}

function getCampaignResolutionPaths(campaignId) {
  const world = getCampaignForScenario(campaignId);
  const finalSpool = world.spools?.[world.spools.length - 1];
  const finalEncounterId = finalSpool?.encounters?.[0];
  const finalEncounter = getEncounterById(world, finalEncounterId);

  if (!finalEncounter) {
    return [];
  }

  const encounterHints = getRequirementHints(world, finalEncounter.availability_script ?? finalEncounter.acceptability_script);

  return (finalEncounter.options || []).map((option) => {
    const resolutionFlag = option.reactions
      ?.flatMap((reaction) => reaction.game_effects?.storyFlagsAdd || [])
      .find((flag) => flag.includes("_resolution_"));
    const resolved = Boolean(resolutionFlag && state.storyFlags[resolutionFlag]);
    const ready = isAcceptableEncounter(finalEncounter) && meetsRequirement(option.requirements);
    const blockers = [...new Set([...encounterHints, ...getRequirementHints(world, option.requirements)])];
    const title = resolutionFlag ? getSettlementLabel(campaignId, resolutionFlag) : option.text_script?.value || "Resolution path";

    let status = "Building";
    if (resolved) {
      status = "Secured";
    } else if (state.storyFlags[`${campaignId}_campaign_resolved`]) {
      status = "Foreclosed";
    } else if (ready) {
      status = "Ready now";
    }

    return {
      title,
      status,
      blockers: status === "Building" ? blockers : []
    };
  });
}

function getCampaignPosture(campaignId) {
  if (campaignId === "rashidun") {
    if (state.storyFlags.rashidun_resolution_charter) {
      return {
        title: "Posture: Written Frontier Rule",
        text: "The march is trending toward recorded levy, witnessed judgment, and routinized obedience."
      };
    }

    if (state.storyFlags.rashidun_resolution_sword || state.storyFlags.rashidun_revolt_broken || state.storyFlags.rashidun_tribute_hostages) {
      return {
        title: "Posture: Hard Frontier Command",
        text: "Your settlement logic is coercive and fast: hostages, exemplary force, and captain-first order."
      };
    }

    if (state.storyFlags.rashidun_charter_written || state.storyFlags.rashidun_rolls_witnessed || state.storyFlags.rashidun_registry_reconciled) {
      return {
        title: "Posture: Witness and Ledger",
        text: "The campaign is leaning toward public accounting, oath, and witnessed settlement rather than raw fear."
      };
    }
  }

  if (campaignId === "abbasid") {
    if (state.storyFlags.abbasid_resolution_balanced) {
      return {
        title: "Posture: Chancery Balance",
        text: "The court is learning to value you as someone who can make doctrine, labor, and succession fit one grammar of rule."
      };
    }

    if (state.storyFlags.abbasid_resolution_sharp || state.storyFlags.abbasid_public_humiliation || state.storyFlags.abbasid_copyists_broken) {
      return {
        title: "Posture: Sharp Court Example",
        text: "The campaign is tilting toward spectacle, exemplary punishment, and carefully narrated fear."
      };
    }

    if (state.storyFlags.abbasid_memorial_adopted || state.storyFlags.abbasid_waqf_balanced || state.storyFlags.abbasid_succession_delayed) {
      return {
        title: "Posture: Administrative Patronage",
        text: "Paper, patronage, and etiquette are starting to outrun blunt coercion in the diwan."
      };
    }
  }

  if (campaignId === "andalus") {
    if (state.storyFlags.andalus_resolution_civic) {
      return {
        title: "Posture: Civic Brilliance",
        text: "The taifa is cohering around charter, elegance, urban prestige, and diplomacy backed by style."
      };
    }

    if (state.storyFlags.andalus_resolution_frontier || state.storyFlags.andalus_hostages_honored || state.storyFlags.andalus_embassy_martial) {
      return {
        title: "Posture: Frontier Supremacy",
        text: "Your coalition is reading stability through horseflesh, hostages, and households that can make threats credible."
      };
    }

    if (state.storyFlags.andalus_city_chartered || state.storyFlags.andalus_market_measured || state.storyFlags.andalus_water_balanced) {
      return {
        title: "Posture: Urban Settlement",
        text: "Law, market order, and careful prestige-sharing are doing the work of rule inside the city."
      };
    }
  }

  if (campaignId === "ottoman") {
    if (state.storyFlags.ottoman_resolution_balance) {
      return {
        title: "Posture: Managed Equilibrium",
        text: "Bench, barracks, and lodge each still see themselves in the order you are assembling."
      };
    }

    if (state.storyFlags.ottoman_resolution_reform || state.storyFlags.ottoman_sermon_hardline || state.storyFlags.ottoman_patent_barracks) {
      return {
        title: "Posture: Disciplined Reform",
        text: "Spiritual authority is being made administratively useful under visible pressure from the barracks."
      };
    }

    if (state.storyFlags.ottoman_lodge_mediated || state.storyFlags.ottoman_imaret_disciplined || state.storyFlags.ottoman_sermon_balanced) {
      return {
        title: "Posture: Legal-Spiritual Brokerage",
        text: "The campaign is leaning toward written restraint, mediated discipline, and negotiated institutional balance."
      };
    }
  }

  return {
    title: "Posture: Unsettled",
    text: "This campaign is still gathering its governing style. Early encounters have not yet hardened into a recognizable political shape."
  };
}

function getCampaignEpilogue(campaignId) {
  if (campaignId === "rashidun") {
    if (state.storyFlags.rashidun_resolution_charter) {
      const moralTone = state.storyFlags.rashidun_qurra_oath
        ? "Qurra witness and frontier record now reinforce one another."
        : "The settlement relies more on ledgers than on pious consensus.";
      const amnestyTone = state.storyFlags.rashidun_amnesty_sworn
        ? "Even former debtors have been folded back into the march through witnessed return rather than permanent exclusion."
        : "Mercy remains secondary to durable form; what the record saves, it still expects to discipline.";
      return `The march settles into written levy, witnessed judgment, and escorted tribute. Authority now moves through record as much as through steel. ${moralTone} ${amnestyTone}`;
    }

    if (state.storyFlags.rashidun_resolution_sword) {
      const administrativeTone = state.storyFlags.rashidun_registry_seized
        ? "Even grain and shortage were folded into the same hard lesson."
        : "The camp still remembers that delay, not only disobedience, now carries a cost.";
      const hostageTone = state.storyFlags.rashidun_tribute_hostages
        ? "Tribute itself now arrives under living guarantees, which keeps obedience personal as well as fiscal."
        : "The riders still prefer schedule to trust, and that preference shapes every meeting at the frontier edge.";
      const amnestyTone = state.storyFlags.rashidun_amnesty_denied
        ? "The refusal of amnesty taught the border that lateness itself can become guilt."
        : "Hard command remains effective partly because men still hope severity may occasionally stop short of annihilation.";
      return `The march obeys because punishment has been made legible and swift. Order holds, but it is the order of fear disciplined into routine. ${administrativeTone} ${hostageTone} ${amnestyTone}`;
    }
  }

  if (campaignId === "abbasid") {
    if (state.storyFlags.abbasid_resolution_balanced) {
      const chanceryTone = state.storyFlags.abbasid_copyists_settled
        ? "Even the copyists' quarter has been taught to associate order with patronage rather than threat."
        : "The chancery remains strong enough to keep labor, doctrine, and office within one grammar of rule.";
      const registerTone = state.storyFlags.abbasid_register_harmonized
        ? "Provincial records now support that same equilibrium, turning paperwork into quiet reach rather than sudden theater."
        : "The palace still balances by personality as much as by paper, which leaves order elegant but somewhat fragile.";
      return `The palace absorbs you into its architecture: scholarship patronized, governors bound quietly, succession delayed by etiquette rather than panic. ${chanceryTone} ${registerTone}`;
    }

    if (state.storyFlags.abbasid_resolution_sharp) {
      const courtTone = state.storyFlags.abbasid_copyists_broken
        ? "From the copyists' quarter to the governor's hall, example has replaced trust as the faster instrument."
        : "The court keeps its files in order by reminding men how quickly spectacle can become judgment.";
      const brillianceTone = state.storyFlags.abbasid_brilliance_canonized
        ? "Even brilliance has been pressed into the same sharp aesthetic of rule."
        : "Court intelligence survives, but only so long as it remembers who frames its public meaning.";
      const registerTone = state.storyFlags.abbasid_register_weaponized
        ? "The registers themselves have learned how to accuse."
        : "Even where no file is openly weaponized, everyone now reads the archive as a place from which danger may emerge.";
      return `The court keeps you near when spectacle is needed. Fear, example, and selective humiliation become part of how order is narrated. ${courtTone} ${brillianceTone} ${registerTone}`;
    }
  }

  if (campaignId === "andalus") {
    if (state.storyFlags.andalus_resolution_civic) {
      const civicTone = state.storyFlags.andalus_water_balanced
        ? "Urban law and public elegance now make each other believable."
        : "Even where patronage bent the channels, the city has learned to call that bend refinement.";
      const mintTone = state.storyFlags.andalus_mint_harmonized
        ? "Its coinage now spends the same message its jurists and poets speak."
        : "Even without a fully civic mint image, the court keeps trying to make prestige feel identical with order.";
      return `The taifa rises through charter, embassy, and polished intimidation. Civic brilliance becomes the form in which power now travels. ${civicTone} ${mintTone}`;
    }

    if (state.storyFlags.andalus_resolution_frontier) {
      const frontierTone = state.storyFlags.andalus_hostages_honored
        ? "Honor at the border has become a weapon as useful as cavalry."
        : "Stability arrives not as poetry, but as a series of disciplined bargains no clan wishes to break first.";
      const embassyTone = state.storyFlags.andalus_embassy_martial
        ? "Even diplomacy now carries an unmistakable cavalry shadow."
        : "Court polish remains useful, but only when it can still borrow force from the marches.";
      const mintTone = state.storyFlags.andalus_mint_martial
        ? "The mint itself now tells the same harder story as the border."
        : "Even where the coin remains more urbane than the march, men still know which horsemen guarantee its value.";
      return `The taifa rises because its marches hold. Border marriage, honored hostages, and disciplined quiet create a harder kind of elegance. ${frontierTone} ${embassyTone} ${mintTone}`;
    }
  }

  if (campaignId === "ottoman") {
    if (state.storyFlags.ottoman_resolution_balance) {
      const balanceTone = state.storyFlags.ottoman_sermon_balanced
        ? "Even the khutbah now speaks in the grammar of managed equilibrium."
        : "What the sermon could not reconcile, the patent and edict now hold together by structure.";
      const timarTone = state.storyFlags.ottoman_timar_compacted
        ? "The mounted households remain inside the settlement, but on tighter written terms."
        : "Registers, purges, and measured compromise now describe the same imperial discipline.";
      const fatwaTone = state.storyFlags.ottoman_fatwa_aligned
        ? "The province can now quote its balance as well as administer it."
        : "The settlement still depends slightly more on men and offices than on a durable public language of order.";
      return `The province is confirmed through carefully balanced ambiguity: court, barracks, and lodge each see themselves in the order you shaped. ${balanceTone} ${timarTone} ${fatwaTone}`;
    }

    if (state.storyFlags.ottoman_resolution_reform) {
      const reformTone = state.storyFlags.ottoman_sermon_hardline
        ? "The reform remains edged by barracks suspicion, which is precisely why its discipline matters."
        : "Lodge reform and mediation have made inward authority legible to imperial administration.";
      const patentTone = state.storyFlags.ottoman_patent_barracks
        ? "The barracks still read the settlement as partly their victory, which is why it can survive them."
        : "Administrative usefulness has not entirely erased the older inward claim behind your authority.";
      const fatwaTone = state.storyFlags.ottoman_fatwa_hardened
        ? "Juristic language now carries the same stern edge as the barracks."
        : "Even when the law speaks more softly than the soldiers, it has been drawn decisively into their orbit.";
      return `Your authority is confirmed as disciplined piety made administratively useful. The empire accepts reform because it now serves order. ${reformTone} ${patentTone} ${fatwaTone}`;
    }
  }

  return "";
}

function resetActiveCampaignStoryworld() {
  const campaignId = state.activeCampaignId;
  const prefix = `${campaignId}_`;
  state.storyFlags = Object.fromEntries(Object.entries(state.storyFlags).filter(([flag]) => !flag.startsWith(prefix)));
  state.storyCompletedEncounters = state.storyCompletedEncounters.filter((entry) => !entry.startsWith(`${campaignId}:`));
  state.storyCampaignState[campaignId] = {
    currentEncounterId: "",
    currentSpoolId: "",
    history: []
  };
  state.storyworldHistory = [];
  state.currentEncounterId = "";
  state.currentSpoolId = "";
  initializeCampaignForScenario(true);
  pushLog(`The ${getCampaignForScenario(campaignId).campaign_name || campaignId} storyworld is reset for a fresh run.`);
  renderAll();
}

function applyGameEffects(effects = {}) {
  if (effects.supportBid !== undefined) {
    state.supportBid = "Spool Patronage";
  }

  const { supportBid, storyFlagsAdd, ...rest } = effects;
  if (Array.isArray(storyFlagsAdd)) {
    storyFlagsAdd.forEach((flag) => {
      state.storyFlags[flag] = true;
    });
  }
  applyEffects(rest);
}

function getValidReaction(reactions = []) {
  return reactions.find((reaction) => meetsRequirement(reaction.requirements)) || reactions[0] || null;
}

function getStoryEncounterKey(campaignId, encounterId) {
  return `${campaignId}:${encounterId}`;
}

function isEncounterCompleted(campaignId, encounterId) {
  return state.storyCompletedEncounters.includes(getStoryEncounterKey(campaignId, encounterId));
}

function markEncounterCompleted(campaignId, encounterId) {
  const key = getStoryEncounterKey(campaignId, encounterId);
  if (!state.storyCompletedEncounters.includes(key)) {
    state.storyCompletedEncounters.push(key);
  }
}

function getInitialSpoolId(world) {
  const activeSpool = [...(world.spools || [])]
    .sort((left, right) => (left.creation_index ?? 0) - (right.creation_index ?? 0))
    .find((spool) => spool.starts_active);

  return activeSpool?.id || world.spools?.[0]?.id || "";
}

function isAcceptableEncounter(encounter) {
  const script = encounter.availability_script ?? encounter.acceptability_script;

  if (script === false) {
    return false;
  }

  if (script === true || !script) {
    return true;
  }

  return meetsRequirement(script);
}

function getEncounterDesirability(encounter) {
  const script = encounter.desirability_script;
  if (!script) {
    return 1;
  }

  if (typeof script === "number") {
    return script;
  }

  let score = script.base ?? 1;
  (script.modifiers || []).forEach((modifier) => {
    if (meetsRequirement(modifier.requirements)) {
      score += modifier.add;
    }
  });

  return Math.max(0, score);
}

function pickEncounterByDesirability(world, spoolId) {
  const spool = getSpoolById(world, spoolId);
  if (!spool) {
    return null;
  }

  const candidates = (spool.encounters || [])
    .map((encounterId) => getEncounterById(world, encounterId))
    .filter((encounter) => encounter)
    .filter((encounter) => !isEncounterCompleted(state.activeCampaignId, encounter.id))
    .filter((encounter) => isAcceptableEncounter(encounter))
    .map((encounter) => ({
      encounter,
      weight: getEncounterDesirability(encounter)
    }))
    .filter((entry) => entry.weight > 0);

  if (candidates.length === 0) {
    if (spool.next_spool_id) {
      state.currentSpoolId = spool.next_spool_id;
      return pickEncounterByDesirability(world, spool.next_spool_id);
    }

    return null;
  }

  const total = candidates.reduce((sum, entry) => sum + entry.weight, 0);
  let roll = Math.random() * total;
  for (const entry of candidates) {
    roll -= entry.weight;
    if (roll <= 0) {
      return entry.encounter;
    }
  }

  return candidates[candidates.length - 1].encounter;
}

function syncCurrentStoryEncounter(world) {
  if (state.currentEncounterId) {
    const currentEncounter = getEncounterById(world, state.currentEncounterId);
    if (currentEncounter && !isEncounterCompleted(state.activeCampaignId, currentEncounter.id) && isAcceptableEncounter(currentEncounter)) {
      saveCampaignRuntime(state.activeCampaignId);
      return;
    }

    state.currentEncounterId = "";
  }

  if (!state.currentSpoolId) {
    state.currentSpoolId = getInitialSpoolId(world);
  }

  const nextEncounter = pickEncounterByDesirability(world, state.currentSpoolId);
  state.currentEncounterId = nextEncounter?.id || "";
  state.currentSpoolId = getSpoolForEncounter(world, state.currentEncounterId)?.id || state.currentSpoolId;
  saveCampaignRuntime(state.activeCampaignId);
}

function advanceStoryworld(option) {
  const world = getCampaignForScenario(state.activeCampaignId);
  const previousEncounterId = state.currentEncounterId;
  const previousEncounter = getEncounterById(world, previousEncounterId);
  const resolvedSpool = getSpoolForEncounter(world, previousEncounterId) || getSpoolById(world, state.currentSpoolId);
  const reaction = getValidReaction(option.reactions);
  if (!reaction) {
    return;
  }

  if (previousEncounterId) {
    markEncounterCompleted(state.activeCampaignId, previousEncounterId);
  }
  applyGameEffects(reaction.game_effects);
  pushLog(reaction.text_script?.value || "The encounter leaves its mark on your campaign.");
  const historyEntry = formatStoryHistoryEntry(world, resolvedSpool, previousEncounter, reaction);
  state.storyworldHistory = [historyEntry, ...state.storyworldHistory].slice(0, 6);
  state.currentEncounterId = reaction.consequence_id || "";
  state.currentSpoolId = getSpoolForEncounter(world, state.currentEncounterId)?.id || "";

  syncCurrentStoryEncounter(world);

  if (!state.currentEncounterId) {
    pushLog(`${resolvedSpool?.spool_name || "The current spool"} is complete in ${world.title}.`);
    state.storyworldHistory = [`Act complete: ${resolvedSpool?.spool_name || "Current act"}`, ...state.storyworldHistory].slice(0, 6);
  }

  saveCampaignRuntime(state.activeCampaignId);
  renderAll();
}

function meetsRequirement(requirement) {
  if (!requirement) {
    return true;
  }

  if (requirement.reputation) {
    const { id, value } = requirement.reputation;
    if (currentReputation(id) < value) {
      return false;
    }
  }

  return Object.entries(requirement).every(([key, value]) => {
    if (key === "reputation") {
      return true;
    }

    if (key === "patronRankOneOf") {
      return value.includes(state.patronRank);
    }

    if (key === "activeSpoolId") {
      return state.currentSpoolId === value;
    }

    if (key === "activeSpoolOneOf") {
      return value.includes(state.currentSpoolId);
    }

    if (key === "tariqaJoined") {
      return value ? Boolean(state.tariqa) : !state.tariqa;
    }

    if (key === "storyFlagsAll") {
      return value.every((flag) => Boolean(state.storyFlags[flag]));
    }

    if (key === "storyFlagsAny") {
      return value.some((flag) => Boolean(state.storyFlags[flag]));
    }

    if (key === "completedEncountersAll") {
      return value.every((encounterId) => isEncounterCompleted(state.activeCampaignId, encounterId));
    }

    if (key === "completedEncountersAny") {
      return value.some((encounterId) => isEncounterCompleted(state.activeCampaignId, encounterId));
    }

    return (state[key] || 0) >= value;
  });
}

function applyEffects(effects) {
  Object.entries(effects).forEach(([key, value]) => {
    if (key === "troops") {
      Object.entries(value).forEach(([troopKey, troopDelta]) => {
        state.troops[troopKey] = Math.max(0, (state.troops[troopKey] || 0) + troopDelta);
      });
      return;
    }

    if (key === "reputations") {
      Object.entries(value).forEach(([repKey, repDelta]) => {
        state.reputations[repKey] = Math.max(0, (state.reputations[repKey] || 0) + repDelta);
      });
      return;
    }

    state[key] = (state[key] || 0) + value;
  });

  state.wealth = Math.max(0, state.wealth);
  state.health = THREE.MathUtils.clamp(state.health, 0, state.maxHealth);
  refreshPatronRank();
}

function replaceState(nextState) {
  Object.keys(state).forEach((key) => {
    delete state[key];
  });
  Object.assign(state, nextState);
}

function createDune(x, z, radius, height) {
  const dune = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 16), duneMaterial);
  dune.scale.y = height;
  dune.position.set(x, radius * height * 0.38, z);
  dune.castShadow = true;
  dune.receiveShadow = true;
  world.add(dune);
}

function buildStructure(x, z, width, depth, height, color) {
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    new THREE.MeshStandardMaterial({ color, roughness: 0.92 })
  );
  base.position.set(x, height / 2, z);
  base.castShadow = true;
  base.receiveShadow = true;
  settlement.add(base);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(Math.min(width, depth) * 0.42, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xd8c8aa, roughness: 0.85 })
  );
  dome.position.set(x, height + 0.05, z);
  dome.castShadow = true;
  settlement.add(dome);

  structures.push({ dome, domeBaseY: dome.position.y });
}

function createPalm(x, z, height) {
  const palm = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.35, height, 8),
    new THREE.MeshStandardMaterial({ color: 0x775032, roughness: 1 })
  );
  trunk.position.y = height / 2;
  trunk.castShadow = true;
  palm.add(trunk);

  for (let index = 0; index < 6; index += 1) {
    const frond = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.05, 3.4),
      new THREE.MeshStandardMaterial({ color: 0x4f7440, roughness: 1 })
    );
    frond.rotation.y = (Math.PI * 2 * index) / 6;
    frond.rotation.x = 0.45;
    frond.position.set(
      Math.cos(frond.rotation.y) * 0.65,
      height - 0.35,
      Math.sin(frond.rotation.y) * 0.65
    );
    frond.castShadow = true;
    palm.add(frond);
  }

  palm.position.set(x, 0, z);
  settlement.add(palm);
}

function createStandard(x, z, clothColor) {
  const standard = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 5.4, 8),
    new THREE.MeshStandardMaterial({ color: 0x553b29, roughness: 1 })
  );
  pole.position.y = 2.7;
  standard.add(pole);

  const cloth = new THREE.Mesh(
    new THREE.PlaneGeometry(1.8, 1.1, 6, 4),
    new THREE.MeshStandardMaterial({
      color: clothColor,
      roughness: 0.8,
      metalness: 0.05,
      side: THREE.DoubleSide
    })
  );
  cloth.position.set(0.95, 4.1, 0);
  cloth.geometry.translate(0.9, 0, 0);
  standard.add(cloth);

  standard.position.set(x, 0, z);
  settlement.add(standard);
  standards.push(cloth);
}

function createRider() {
  const rider = new THREE.Group();
  const horseMaterial = new THREE.MeshStandardMaterial({ color: 0x4d372b, roughness: 0.95 });
  const clothMaterial = new THREE.MeshStandardMaterial({ color: 0xb33d2e, roughness: 0.9 });
  const skinMaterial = new THREE.MeshStandardMaterial({ color: 0xbc835d, roughness: 0.95 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, 1), horseMaterial);
  body.position.y = 1.7;
  body.castShadow = true;
  rider.add(body);

  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.2, 0.55), horseMaterial);
  neck.position.set(1.2, 2.2, 0);
  neck.rotation.z = -0.45;
  neck.castShadow = true;
  rider.add(neck);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.65, 0.55), horseMaterial);
  head.position.set(1.82, 2.72, 0);
  head.castShadow = true;
  rider.add(head);

  [-0.78, -0.26, 0.26, 0.78].forEach((z, index) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.55, 0.22), horseMaterial);
    leg.position.set(index < 2 ? -0.68 : 0.72, 0.78, z);
    leg.castShadow = true;
    rider.add(leg);
  });

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1, 8), horseMaterial);
  tail.position.set(-1.3, 1.9, 0);
  tail.rotation.z = Math.PI / 2.8;
  tail.castShadow = true;
  rider.add(tail);

  const saddle = new THREE.Mesh(new THREE.BoxGeometry(1, 0.2, 0.9), clothMaterial);
  saddle.position.set(-0.05, 2.18, 0);
  saddle.castShadow = true;
  rider.add(saddle);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.9, 0.5), clothMaterial);
  torso.position.set(-0.15, 2.95, 0);
  torso.castShadow = true;
  rider.add(torso);

  const headWrap = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 18), skinMaterial);
  headWrap.position.set(-0.12, 3.63, 0);
  headWrap.castShadow = true;
  rider.add(headWrap);

  const turban = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.08, 10, 18),
    new THREE.MeshStandardMaterial({ color: 0xe4d8b7 })
  );
  turban.position.set(-0.12, 3.72, 0);
  turban.rotation.x = Math.PI / 2;
  turban.castShadow = true;
  rider.add(turban);

  const lance = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 4.4, 8),
    new THREE.MeshStandardMaterial({ color: 0x6a4c30, roughness: 1 })
  );
  lance.position.set(0.18, 4.15, -0.65);
  lance.rotation.z = -0.92;
  lance.rotation.x = 0.15;
  lance.castShadow = true;
  rider.add(lance);

  const pennant = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 0.6, 4, 2),
    new THREE.MeshStandardMaterial({ color: 0xe3c06b, side: THREE.DoubleSide, roughness: 0.9 })
  );
  pennant.position.set(1.2, 4.95, -0.62);
  pennant.geometry.translate(0.7, 0, 0);
  rider.add(pennant);

  rider.position.set(0, 0, 8);
  rider.rotation.y = Math.PI;
  return { rider, pennant };
}

function createWarbandMesh(colorHex) {
  const group = new THREE.Group();
  const horseMaterial = new THREE.MeshStandardMaterial({ color: 0x3e2a22, roughness: 0.95 });
  const clothMaterial = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.9 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.8, 0.8), horseMaterial);
  body.position.y = 1.15;
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 0.45), horseMaterial);
  head.position.set(1.08, 1.7, 0);
  head.castShadow = true;
  group.add(head);

  [-0.3, 0.3].forEach((z) => {
    const frontLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.1, 0.16), horseMaterial);
    frontLeg.position.set(0.6, 0.48, z);
    frontLeg.castShadow = true;
    group.add(frontLeg);

    const backLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.1, 0.16), horseMaterial);
    backLeg.position.set(-0.55, 0.48, z);
    backLeg.castShadow = true;
    group.add(backLeg);
  });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.7, 0.4), clothMaterial);
  torso.position.set(-0.05, 2, 0);
  torso.castShadow = true;
  group.add(torso);

  const bannerPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 2.9, 8),
    new THREE.MeshStandardMaterial({ color: 0x5c422e, roughness: 1 })
  );
  bannerPole.position.set(-0.2, 2.65, -0.35);
  bannerPole.rotation.z = -0.08;
  bannerPole.castShadow = true;
  group.add(bannerPole);

  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(1.05, 0.42, 4, 2),
    new THREE.MeshStandardMaterial({ color: colorHex, side: THREE.DoubleSide, roughness: 0.9 })
  );
  banner.position.set(0.38, 3.35, -0.35);
  banner.geometry.translate(0.52, 0, 0);
  group.add(banner);

  return { mesh: group, banner };
}

function createCompanionMesh(type) {
  const group = new THREE.Group();
  const palette = {
    lancers: { cloth: 0xc59b54, horse: 0x49342a },
    archers: { cloth: 0x4b6a4f, horse: 0x5a4031 },
    guards: { cloth: 0x6e3c6f, horse: 0x3d2c23 }
  }[type];

  const horseMaterial = new THREE.MeshStandardMaterial({ color: palette.horse, roughness: 0.96 });
  const clothMaterial = new THREE.MeshStandardMaterial({ color: palette.cloth, roughness: 0.9 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.6, 0.55), horseMaterial);
  body.position.y = 0.82;
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.3), horseMaterial);
  head.position.set(0.74, 1.2, 0);
  head.castShadow = true;
  group.add(head);

  [-0.16, 0.16].forEach((z) => {
    const frontLeg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.8, 0.11), horseMaterial);
    frontLeg.position.set(0.38, 0.32, z);
    frontLeg.castShadow = true;
    group.add(frontLeg);

    const backLeg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.8, 0.11), horseMaterial);
    backLeg.position.set(-0.36, 0.32, z);
    backLeg.castShadow = true;
    group.add(backLeg);
  });

  const riderTorso = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.52, 0.24), clothMaterial);
  riderTorso.position.set(-0.02, 1.45, 0);
  riderTorso.castShadow = true;
  group.add(riderTorso);

  const headWrap = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xd2b08d, roughness: 0.92 })
  );
  headWrap.position.set(-0.02, 1.84, 0);
  headWrap.castShadow = true;
  group.add(headWrap);

  if (type === "lancers") {
    const lance = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 2.3, 8),
      new THREE.MeshStandardMaterial({ color: 0x6a4c30, roughness: 1 })
    );
    lance.position.set(0.22, 2.12, -0.16);
    lance.rotation.z = -1.02;
    lance.castShadow = true;
    group.add(lance);
  } else if (type === "archers") {
    const bow = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.02, 8, 16, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xb78558, roughness: 1 })
    );
    bow.position.set(0.14, 1.48, -0.18);
    bow.rotation.y = Math.PI / 2;
    bow.castShadow = true;
    group.add(bow);
  } else {
    const shield = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.05, 12),
      new THREE.MeshStandardMaterial({ color: 0x907257, roughness: 0.95 })
    );
    shield.position.set(0.18, 1.45, -0.18);
    shield.rotation.z = Math.PI / 2;
    shield.castShadow = true;
    group.add(shield);
  }

  return group;
}

[
  [-26, -8, 10, 0.42],
  [20, 18, 12, 0.38],
  [12, -26, 8, 0.3],
  [-16, 28, 9, 0.34]
].forEach((dune) => createDune(...dune));

buildStructure(-12, -18, 5.5, 5.5, 3.8, 0x9c6c49);
buildStructure(-4, -20, 4.5, 4.5, 3.2, 0xb2825b);
buildStructure(6, -17, 6.2, 5, 4.4, 0x82553c);
buildStructure(13, -12, 4, 4, 2.8, 0xa67958);
createPalm(-18, -12, 4.8);
createPalm(-15, -16, 5.4);
createPalm(18, -16, 5);
createStandard(-8, -10, 0x8a2f2f);
createStandard(3, -9, 0x2f5b66);
createStandard(15, -8, 0x6d5b20);

const riderParts = createRider();
const rider = riderParts.rider;
world.add(rider);

const player = {
  target: new THREE.Vector3(0, 0, 8),
  velocity: new THREE.Vector3(),
  speed: 6.5
};

function randomArenaPosition() {
  const angle = Math.random() * Math.PI * 2;
  const radius = 16 + Math.random() * 18;
  return new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
}

function setWarbandDestination(warband) {
  warband.wanderTarget.copy(randomArenaPosition());
}

function resetWarband(warband) {
  const position = randomArenaPosition();
  warband.mesh.visible = true;
  warband.active = true;
  warband.hp = warband.maxHp;
  warband.mesh.position.set(position.x, 0, position.z);
  warband.mesh.scale.setScalar(1);
  warband.velocity.set(0, 0, 0);
  warband.attackAt = appState.elapsedTime + 1 + Math.random() * 0.8;
  setWarbandDestination(warband);
}

function spawnWarbands() {
  warbands.forEach((warband) => {
    warbandGroup.remove(warband.mesh);
  });
  warbands.length = 0;

  for (let index = 0; index < 5; index += 1) {
    const faction = activeScenario.currents[index % activeScenario.currents.length];
    const color = new THREE.Color(activeScenario.palette.warband);
    color.offsetHSL((index - 2) * 0.03, 0.02, 0.03);

    const warbandParts = createWarbandMesh(color.getHex());
    const warband = {
      ...warbandParts,
      faction,
      maxHp: 48 + index * 10,
      hp: 48 + index * 10,
      strength: 7 + index,
      speed: 3.4 + index * 0.18,
      ranged: index % 2 === 0,
      velocity: new THREE.Vector3(),
      wanderTarget: new THREE.Vector3(),
      active: true,
      respawnAt: 0,
      attackAt: 0,
      shotAt: 0,
      bobOffset: Math.random() * Math.PI * 2
    };

    warband.mesh.castShadow = true;
    warbandGroup.add(warband.mesh);
    resetWarband(warband);
    warbands.push(warband);
  }
}

function spawnProjectile({ position, direction, speed, damage, owner, color = 0xe0c07a, target = null }) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.85, 6),
    new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0.1 })
  );
  mesh.rotation.z = Math.PI / 2;
  mesh.castShadow = true;
  mesh.position.copy(position);
  projectileGroup.add(mesh);

  appState.projectiles.push({
    mesh,
    velocity: direction.clone().normalize().multiplyScalar(speed),
    damage,
    owner,
    target,
    life: 2.6
  });
}

function clearProjectile(projectile) {
  projectileGroup.remove(projectile.mesh);
}

function clearAllProjectiles() {
  appState.projectiles.forEach((projectile) => clearProjectile(projectile));
  appState.projectiles.length = 0;
}

function getVisualTroopTypes() {
  const order = ["lancers", "archers", "guards"];
  const total = order.reduce((sum, type) => sum + state.troops[type], 0);
  const visualCount = Math.min(9, total);
  const types = [];

  order.forEach((type) => {
    const share = total === 0 ? 0 : Math.round((state.troops[type] / total) * visualCount);
    for (let index = 0; index < share; index += 1) {
      types.push(type);
    }
  });

  while (types.length < visualCount) {
    const fallback = order.reduce((best, type) => {
      return state.troops[type] > state.troops[best] ? type : best;
    }, "lancers");
    types.push(fallback);
  }

  return types.slice(0, visualCount);
}

function getFormationOffsets() {
  if (state.formation === "Wedge") {
    return [
      new THREE.Vector3(-1.8, 0, -2.7),
      new THREE.Vector3(1.8, 0, -2.7),
      new THREE.Vector3(-3.4, 0, -5.1),
      new THREE.Vector3(3.4, 0, -5.1),
      new THREE.Vector3(0, 0, -4.1),
      new THREE.Vector3(-5.1, 0, -7.2),
      new THREE.Vector3(5.1, 0, -7.2),
      new THREE.Vector3(-1.6, 0, -6.7),
      new THREE.Vector3(1.6, 0, -6.7)
    ];
  }

  if (state.formation === "Loose") {
    return [
      new THREE.Vector3(-4.5, 0, -3.1),
      new THREE.Vector3(0, 0, -3.8),
      new THREE.Vector3(4.5, 0, -3.1),
      new THREE.Vector3(-6.5, 0, -6.4),
      new THREE.Vector3(-2.1, 0, -6),
      new THREE.Vector3(2.1, 0, -6),
      new THREE.Vector3(6.5, 0, -6.4),
      new THREE.Vector3(-4, 0, -9),
      new THREE.Vector3(4, 0, -9)
    ];
  }

  return [
    new THREE.Vector3(-4.2, 0, -3.2),
    new THREE.Vector3(-2.1, 0, -3.2),
    new THREE.Vector3(0, 0, -3.2),
    new THREE.Vector3(2.1, 0, -3.2),
    new THREE.Vector3(4.2, 0, -3.2),
    new THREE.Vector3(-3.2, 0, -6.3),
    new THREE.Vector3(-1.1, 0, -6.3),
    new THREE.Vector3(1.1, 0, -6.3),
    new THREE.Vector3(3.2, 0, -6.3)
  ];
}

function syncFollowers() {
  const types = getVisualTroopTypes();

  while (followers.length < types.length) {
    const follower = {
      type: "lancers",
      mesh: createCompanionMesh("lancers"),
      targetOffset: new THREE.Vector3(),
      attackAt: 0,
      bobOffset: Math.random() * Math.PI * 2
    };
    followerGroup.add(follower.mesh);
    followers.push(follower);
  }

  followers.forEach((follower, index) => {
    const type = types[index];
    if (!type) {
      follower.mesh.visible = false;
      return;
    }

    if (follower.type !== type) {
      followerGroup.remove(follower.mesh);
      follower.mesh = createCompanionMesh(type);
      follower.type = type;
      follower.attackAt = 0;
      follower.bobOffset = Math.random() * Math.PI * 2;
      followerGroup.add(follower.mesh);
    }

    follower.mesh.visible = true;
  });
}

function updateFollowers() {
  const offsets = getFormationOffsets();
  const yaw = rider.rotation.y;
  const forward = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const right = new THREE.Vector3(forward.z, 0, -forward.x);
  const formation = getFormationProfile();

  followers.forEach((follower, index) => {
    if (!follower.mesh.visible) {
      return;
    }

    const offset = offsets[index] || new THREE.Vector3(0, 0, -5 - index);
    const target = rider.position
      .clone()
      .add(right.clone().multiplyScalar(offset.x))
      .add(forward.clone().multiplyScalar(offset.z));

    follower.mesh.position.lerp(target, 0.08);
    follower.mesh.position.y = Math.sin(appState.elapsedTime * 7 + follower.bobOffset) * 0.05;
    follower.mesh.rotation.y = THREE.MathUtils.lerp(follower.mesh.rotation.y, yaw, 0.12);

    const nearest = getNearestWarbandFromPosition(follower.mesh.position, follower.type === "archers" ? 18 : 3.1);
    if (!nearest || appState.elapsedTime < follower.attackAt) {
      return;
    }

    if (follower.type === "archers") {
      const origin = follower.mesh.position.clone().add(new THREE.Vector3(0, 1.7, 0));
      const direction = nearest.warband.mesh.position.clone().add(new THREE.Vector3(0, 1.6, 0)).sub(origin);
      direction.x += (Math.random() - 0.5) * formation.volleySpread;
      direction.y += 0.06;
      spawnProjectile({
        position: origin,
        direction,
        speed: 16,
        damage: Math.max(2, Math.round(2.2 * formation.volleyDamage)),
        owner: "player",
        color: 0xd8bf85,
        target: nearest.warband
      });
      follower.attackAt = appState.elapsedTime + 1.8 + Math.random() * 0.6;
      return;
    }

    const meleeDamage = follower.type === "lancers"
      ? Math.round(4.6 * formation.meleeBonus)
      : Math.round(3.3 * formation.mitigation);
    nearest.warband.hp -= meleeDamage;
    nearest.warband.mesh.scale.setScalar(1.08);
    nearest.warband.velocity.add(
      nearest.warband.mesh.position.clone().sub(follower.mesh.position).setY(0).normalize().multiplyScalar(1.5)
    );
    follower.attackAt = appState.elapsedTime + (follower.type === "lancers" ? 1.2 : 1.45);

    if (nearest.warband.hp <= 0) {
      defeatWarband(nearest.warband);
    }
  });
}

function getNearestWarband(maxDistance = Infinity) {
  let nearest = null;
  let distance = maxDistance;

  warbands.forEach((warband) => {
    if (!warband.active) {
      return;
    }

    const currentDistance = warband.mesh.position.distanceTo(player.target);
    if (currentDistance < distance) {
      distance = currentDistance;
      nearest = warband;
    }
  });

  return nearest ? { warband: nearest, distance } : null;
}

function getNearestWarbandFromPosition(position, maxDistance = Infinity) {
  let nearest = null;
  let distance = maxDistance;

  warbands.forEach((warband) => {
    if (!warband.active) {
      return;
    }

    const currentDistance = warband.mesh.position.distanceTo(position);
    if (currentDistance < distance) {
      distance = currentDistance;
      nearest = warband;
    }
  });

  return nearest ? { warband: nearest, distance } : null;
}

function getPlayerDamage() {
  const formation = getFormationProfile();
  return Math.round(
    (10 +
      state.troops.lancers * 0.9 +
      state.troops.archers * 0.45 +
      state.troops.guards * 0.65 +
      state.renown * 0.08) *
      formation.meleeBonus
  );
}

function applyChargeImpact() {
  const galloping = (keys.ShiftLeft || keys.ShiftRight) && player.velocity.length() > 8.4;
  if (!galloping || appState.elapsedTime - appState.combat.lastChargeAt < 0.9) {
    return;
  }

  const nearest = getNearestWarband(2.6);
  if (!nearest) {
    return;
  }

  const forward = new THREE.Vector3(Math.sin(rider.rotation.y), 0, Math.cos(rider.rotation.y)).normalize();
  const toTarget = nearest.warband.mesh.position.clone().sub(rider.position).setY(0).normalize();
  if (forward.dot(toTarget) < 0.45) {
    return;
  }

  appState.combat.lastChargeAt = appState.elapsedTime;
  const formation = getFormationProfile();
  const chargeDamage = Math.round((state.troops.lancers * 1.4 + state.renown * 0.16 + 12) * formation.meleeBonus);
  nearest.warband.hp -= chargeDamage;
  nearest.warband.mesh.scale.setScalar(1.18);
  nearest.warband.velocity.add(forward.clone().multiplyScalar(4.2));

  if (nearest.warband.hp <= 0) {
    defeatWarband(nearest.warband);
  } else {
    pushLog("Your company hits in full charge, splintering the front of the raider band.");
    renderLivePanels();
    queueSave();
  }
}

function handlePlayerDefeat() {
  if (state.health > 0) {
    return;
  }

  const troopOrder = ["guards", "archers", "lancers"];
  const lostTroop = troopOrder.find((troop) => state.troops[troop] > 0);

  if (lostTroop) {
    state.troops[lostTroop] -= 1;
  }

  state.health = state.maxHealth;
  state.wealth = Math.max(0, state.wealth - 18);
  state.renown = Math.max(0, state.renown - 5);
  rider.position.set(0, 0, 8);
  player.target.set(0, 0, 8);
  player.velocity.set(0, 0, 0);
  pushLog("A raider band scatters your line. You regroup after salat and count the cost in men and dinars.");
  renderAll();
}

function defeatWarband(warband) {
  warband.active = false;
  warband.mesh.visible = false;
  warband.respawnAt = appState.elapsedTime + 7 + Math.random() * 4;
  state.defeatedWarbands += 1;
  applyEffects({
    wealth: 12 + warband.strength * 2,
    renown: 4,
    emirFavor: activeScenario.ruler === "Emir" ? 2 : 1,
    caliphFavor: activeScenario.ruler === "Caliph" ? 1 : 0,
    reputations: {
      [warband.faction.id]: 2
    }
  });
  pushLog(`You break a ${warband.faction.name} raiding band and seize fresh dinars for the war chest.`);
  renderAll();
}

function playerAttack() {
  if (appState.elapsedTime - appState.combat.lastAttackAt < 0.55) {
    return;
  }

  appState.combat.lastAttackAt = appState.elapsedTime;
  const nearest = getNearestWarband(4.5);
  if (!nearest) {
    return;
  }

  const forward = new THREE.Vector3(Math.sin(rider.rotation.y), 0, Math.cos(rider.rotation.y)).normalize();
  const toTarget = nearest.warband.mesh.position.clone().sub(rider.position).setY(0).normalize();
  if (forward.dot(toTarget) < 0.2) {
    pushLog("Your lance passes wide. The band was outside your charge arc.");
    renderLivePanels();
    return;
  }

  nearest.warband.hp -= getPlayerDamage();
  nearest.warband.mesh.scale.setScalar(1.09);

  if (nearest.warband.hp <= 0) {
    defeatWarband(nearest.warband);
    return;
  }

  queueSave();
}

function orderVolley() {
  if (appState.elapsedTime - appState.combat.lastVolleyAt < 1.4 || state.troops.archers <= 0) {
    return;
  }

  const nearest = getNearestWarband(24);
  if (!nearest) {
    return;
  }

  appState.combat.lastVolleyAt = appState.elapsedTime;
  const formation = getFormationProfile();
  const volleyCount = Math.min(formation.volleyCount, Math.max(1, Math.ceil(state.troops.archers / 2)));
  const origin = rider.position.clone().add(new THREE.Vector3(0, 3.1, 0));

  for (let index = 0; index < volleyCount; index += 1) {
    const direction = nearest.warband.mesh.position.clone().add(new THREE.Vector3(0, 1.8, 0)).sub(origin);
    direction.x += (index - (volleyCount - 1) / 2) * formation.volleySpread;
    direction.y += 0.08 + Math.random() * 0.05;
    spawnProjectile({
      position: origin.clone().add(new THREE.Vector3((index - 1) * 0.15, 0, 0)),
      direction,
      speed: 17,
      damage: Math.round((3.5 + state.troops.archers * 0.32) * formation.volleyDamage),
      owner: "player",
      color: 0xe5c27b
    });
  }

  pushLog(`Your archers loose a ${state.formation.toLowerCase()} volley with cries of Allahu akbar.`);
  renderLivePanels();
  queueSave();
}

function updateProjectiles(delta) {
  for (let index = appState.projectiles.length - 1; index >= 0; index -= 1) {
    const projectile = appState.projectiles[index];
    projectile.mesh.position.addScaledVector(projectile.velocity, delta);
    projectile.mesh.rotation.z = Math.atan2(projectile.velocity.y, projectile.velocity.x) + Math.PI / 2;
    projectile.life -= delta;

    if (projectile.owner === "player") {
      const targetHit = warbands.find((warband) => {
        return warband.active && warband.mesh.position.distanceTo(projectile.mesh.position) < 1.15;
      });

      if (targetHit) {
        targetHit.hp -= projectile.damage;
        targetHit.mesh.scale.setScalar(1.05);
        clearProjectile(projectile);
        appState.projectiles.splice(index, 1);

        if (targetHit.hp <= 0) {
          defeatWarband(targetHit);
        }
        continue;
      }
    } else if (player.target.distanceTo(projectile.mesh.position) < 1.2) {
      const formation = getFormationProfile();
      const damage = Math.max(2, Math.round(projectile.damage / formation.mitigation));
      applyEffects({ health: -damage });
      clearProjectile(projectile);
      appState.projectiles.splice(index, 1);

      if (state.health <= 0) {
        handlePlayerDefeat();
      } else {
        renderLivePanels();
        queueSave();
      }
      continue;
    }

    if (projectile.life <= 0) {
      clearProjectile(projectile);
      appState.projectiles.splice(index, 1);
    }
  }
}

function updateWarbands(delta) {
  warbands.forEach((warband) => {
    if (!warband.active) {
      if (appState.elapsedTime >= warband.respawnAt) {
        resetWarband(warband);
      }
      return;
    }

    const targetPosition = player.target.distanceTo(warband.mesh.position) < 18 ? player.target : warband.wanderTarget;
    if (targetPosition === warband.wanderTarget && warband.mesh.position.distanceTo(warband.wanderTarget) < 1.5) {
      setWarbandDestination(warband);
    }

    const direction = targetPosition.clone().sub(warband.mesh.position);
    direction.y = 0;

    if (direction.lengthSq() > 0.001) {
      direction.normalize();
      warband.velocity.lerp(direction.multiplyScalar(warband.speed), 0.06);
    }

    warband.mesh.position.addScaledVector(warband.velocity, delta);
    warband.mesh.position.x = THREE.MathUtils.clamp(warband.mesh.position.x, -38, 38);
    warband.mesh.position.z = THREE.MathUtils.clamp(warband.mesh.position.z, -38, 38);
    warband.mesh.position.y = Math.sin(appState.elapsedTime * 6 + warband.bobOffset) * 0.05;
    warband.mesh.rotation.y = Math.atan2(warband.velocity.x, warband.velocity.z);
    warband.mesh.scale.lerp(new THREE.Vector3(1, 1, 1), 0.15);
    warband.banner.rotation.y = Math.sin(appState.elapsedTime * 3.2 + warband.bobOffset) * 0.2;

    const distance = warband.mesh.position.distanceTo(player.target);
    if (warband.ranged && distance < 18 && appState.elapsedTime >= warband.shotAt) {
      const origin = warband.mesh.position.clone().add(new THREE.Vector3(0, 2.4, 0));
      const direction = player.target.clone().add(new THREE.Vector3(0, 2.2, 0)).sub(origin);
      direction.x += (Math.random() - 0.5) * 0.15;
      direction.y += 0.05;
      spawnProjectile({
        position: origin,
        direction,
        speed: 15,
        damage: Math.max(3, Math.round(warband.strength * 0.75)),
        owner: "enemy",
        color: activeScenario.palette.warband
      });
      warband.shotAt = appState.elapsedTime + 2 + Math.random() * 1.2;
    }

    if (distance < 3.1 && appState.elapsedTime >= warband.attackAt) {
      const formation = getFormationProfile();
      const mitigation = Math.floor((state.troops.guards / 3) * formation.mitigation);
      const damage = Math.max(4, Math.round(warband.strength - mitigation));
      applyEffects({ health: -damage });
      warband.attackAt = appState.elapsedTime + 1.2 + Math.random() * 0.8;

      if (appState.elapsedTime - appState.combat.lastRaidLogAt > 2.2) {
        pushLog(`${warband.faction.name} riders crash into your flank. You answer with takbir and hold the line.`);
        appState.combat.lastRaidLogAt = appState.elapsedTime;
      }

      if (state.health <= 0) {
        handlePlayerDefeat();
      } else {
        renderLivePanels();
        queueSave();
      }
    }
  });
}

function renderStatus() {
  dom.healthValue.textContent = `${state.health}/${state.maxHealth}`;
  dom.renownValue.textContent = state.renown;
  dom.wealthValue.textContent = state.wealth;
  dom.pietyValue.textContent = state.piety;
  dom.caliphFavorValue.textContent = state.caliphFavor;
  dom.emirFavorValue.textContent = state.emirFavor;
  dom.victoriesValue.textContent = state.defeatedWarbands;
  dom.supportBid.textContent = state.supportBid;
}

function renderScenarios() {
  dom.scenarioList.replaceChildren(
    ...scenarios.map((scenario) => {
      const button = document.createElement("button");
      button.className = `scenario-card${scenario.id === state.scenarioId ? " active" : ""}`;
      button.type = "button";
      button.innerHTML = `
        <span>${scenario.century}</span>
        <strong>${scenario.title}</strong>
        <small>${scenario.subtitle}</small>
      `;
      button.addEventListener("click", () => selectScenario(scenario.id));
      return button;
    })
  );
}

function renderCurrents() {
  dom.currentsList.replaceChildren(
    ...activeScenario.currents.map((current) => {
      const card = document.createElement("article");
      card.className = "info-card";
      const reputation = currentReputation(current.id);
      const width = Math.min(100, reputation * 6);

      card.innerHTML = `
        <div class="card-top">
          <h3>${current.name}</h3>
          <span class="tag">${current.type}</span>
        </div>
        <p class="phrase">${current.phrase}</p>
        <p>${current.note}</p>
        <div class="rep-meter"><span style="width: ${width}%"></span></div>
        <p class="rep-value">Influence ${reputation}</p>
      `;
      return card;
    })
  );
}

function renderSpirit() {
  dom.spiritSummary.innerHTML = `
    <div class="troop-chip"><span>Speech</span><strong>${state.speech}</strong></div>
    <div class="troop-chip"><span>Discipline</span><strong>${state.discipline}</strong></div>
    <div class="troop-chip"><span>Persuasion</span><strong>${getPersuasionScore()}</strong></div>
    <div class="troop-chip"><span>Tariqa</span><strong>${state.tariqa || "None"}</strong></div>
  `;

  const practice = document.createElement("article");
  practice.className = "quest-card";
  practice.innerHTML = `
    <div class="quest-top">
      <span>Practice</span>
      <h3>Dhikr and Muhasaba</h3>
    </div>
    <p>Withdraw from noise, remember Allah, and check the nafs before you speak in public again.</p>
  `;
  const practiceButton = document.createElement("button");
  practiceButton.className = "action-button";
  practiceButton.type = "button";
  practiceButton.textContent = "Keep remembrance";
  practiceButton.addEventListener("click", () => {
    applyEffects({
      piety: 3,
      discipline: 2,
      health: 4,
      speech: state.tariqa ? 1 : 0
    });
    pushLog("You keep dhikr at the edge of camp until your speech grows slower, calmer, and sharper.");
    renderAll();
  });
  practice.append(practiceButton);

  const tariqaCards = getTariqasForScenario().map((tariqa) => {
    const card = document.createElement("article");
    card.className = "quest-card";
    const joined = state.tariqa === tariqa.name;
    const unlocked = Object.entries(tariqa.requirement).every(([key, value]) => (state[key] || 0) >= value);
    card.innerHTML = `
      <div class="quest-top">
        <span>Tariqa</span>
        <h3>${tariqa.name}</h3>
      </div>
      <p>${tariqa.note}</p>
    `;

    const button = document.createElement("button");
    button.className = "action-button";
    button.type = "button";
    button.textContent = joined ? "Joined" : unlocked ? "Seek initiation" : "Not ready";
    button.disabled = joined || !unlocked;
    button.addEventListener("click", () => {
      state.tariqa = tariqa.name;
      applyEffects({ piety: 3, discipline: 2, speech: 2 });
      pushLog(`You take initiation into ${tariqa.name} and begin shaping presence before ambition.`);
      renderAll();
    });

    card.append(button);
    return card;
  });

  dom.tariqaList.replaceChildren(practice, ...tariqaCards);
}

function renderCourts() {
  dom.courtList.replaceChildren(
    ...activeScenario.courts.map((court) => {
      const wrapper = document.createElement("article");
      wrapper.className = "court-card";
      wrapper.innerHTML = `
        <div class="court-head">
          <h3>${court.title}</h3>
          <p>${court.subtitle}</p>
        </div>
      `;

      court.actions.forEach((action) => {
        const button = document.createElement("button");
        button.className = "action-button";
        button.type = "button";
        button.textContent = action.label;
        button.addEventListener("click", () => {
          applyEffects(action.effects);
          state.supportBid = court.title;
          pushLog(action.log);
          renderAll();
        });
        wrapper.append(button);
      });

      return wrapper;
    })
  );
}

function renderContacts() {
  refreshPatronRank();
  dom.patronRank.textContent = state.patronRank;

  dom.contactList.replaceChildren(
    ...getCourtContacts().map((contact) => {
      const card = document.createElement("article");
      card.className = "quest-card";
      const unlocked = getPersuasionScore() >= contact.requirement - 6 || contact.id === "faqih";
      card.innerHTML = `
        <div class="quest-top">
          <span>${contact.id}</span>
          <h3>${contact.title}</h3>
        </div>
        <p>${contact.text}</p>
        <p class="quest-meta">Recommended persuasion ${contact.requirement}</p>
      `;

      const button = document.createElement("button");
      button.className = "action-button";
      button.type = "button";
      button.textContent = unlocked ? "Enter majlis" : "Need presence";
      button.disabled = !unlocked;
      button.addEventListener("click", () => {
        openDialogue(contact);
      });

      card.append(button);
      return card;
    })
  );
}

function renderStoryworlds() {
  initializeCampaignForScenario();
  const metaplot = getMetaplotWorld();
  const activeWorld = getCampaignForScenario(state.activeCampaignId);
  const reachedSettlements = getReachedSettlements(state.activeCampaignId);
  const resolutionPaths = getCampaignResolutionPaths(state.activeCampaignId);
  const posture = getCampaignPosture(state.activeCampaignId);
  const epilogue = getCampaignEpilogue(state.activeCampaignId);
  dom.resetStoryworld.textContent = `Reset ${activeWorld.campaign_name || activeWorld.title}`;
  syncCurrentStoryEncounter(activeWorld);
  const encounter = getEncounterById(activeWorld, state.currentEncounterId);
  const activeSpool = getSpoolForEncounter(activeWorld, state.currentEncounterId) || getSpoolById(activeWorld, state.currentSpoolId);

  if (encounter) {
    const encounterCast = getEncounterCastNames(activeWorld, encounter);
    const fallbackCast = getCampaignCastNames(activeWorld);
    const encounterCard = document.createElement("article");
    encounterCard.className = "quest-card";
    encounterCard.innerHTML = `
      <div class="quest-top">
        <span>Encounter</span>
        <h3>${encounter.title}</h3>
      </div>
      <p>${encounter.text_script?.value || ""}</p>
      <p class="quest-meta">Campaign: ${activeWorld.campaign_name || activeWorld.title} | Act: ${activeSpool?.spool_name || "Unassigned"}</p>
      <p class="quest-meta">Cast: ${(encounterCast.length ? encounterCast : fallbackCast).join(", ")}</p>
    `;

    encounter.options?.forEach((option) => {
      const button = document.createElement("button");
      button.className = "action-button";
      button.type = "button";
      button.textContent = option.text_script?.value || "Choose";
      const unlocked = meetsRequirement(option.requirements);
      button.disabled = !unlocked;
      if (!unlocked) {
        button.textContent = `${option.text_script?.value || "Choose"} (Locked)`;
      }
      button.addEventListener("click", () => advanceStoryworld(option));
      encounterCard.append(button);
    });

    dom.storyworldEncounter.replaceChildren(encounterCard);
  } else {
    const resolvedCard = document.createElement("article");
    resolvedCard.className = "quest-card";
    resolvedCard.innerHTML = `
      <div class="quest-top">
        <span>Encounter</span>
        <h3>Arc resolved</h3>
      </div>
      <p>${activeWorld.campaign_name || activeWorld.title}: ${activeSpool?.spool_name || "This act"} is currently complete. Shift centuries or continue building wider court and battlefield power.</p>
    `;
    dom.storyworldEncounter.replaceChildren(resolvedCard);
  }

  const metaplotCard = document.createElement("article");
  metaplotCard.className = "quest-card";
  metaplotCard.innerHTML = `
    <div class="quest-top">
      <span>Interweave Frame</span>
      <h3>${metaplot.title}</h3>
    </div>
    <p>${metaplot.about_text}</p>
  `;

  const campaignCards = getCampaignWorlds().map(({ id, world }) => {
    const runtime = ensureCampaignRuntime(id);
    const currentAct =
      getSpoolForEncounter(world, runtime.currentEncounterId)?.spool_name ||
      getSpoolById(world, runtime.currentSpoolId)?.spool_name ||
      world.spools?.[0]?.spool_name ||
      "No active act";
    const completedCount = state.storyCompletedEncounters.filter((entry) => entry.startsWith(`${id}:`)).length;
    const card = document.createElement("article");
    card.className = "quest-card";
    const npcNames = getCampaignCastNames(world);
    const actNames = (world.spools || []).map((spool) => spool.spool_name).join(" -> ") || "No acts authored";
    card.innerHTML = `
      <div class="quest-top">
        <span>${id === state.activeCampaignId ? "Active Campaign" : "Campaign"}</span>
        <h3>${world.campaign_name || world.title}</h3>
      </div>
      <p>${world.about_text}</p>
      <p class="quest-meta">${actNames} | NPCs: ${npcNames.join(", ")}</p>
      <p class="quest-meta">Current Act: ${currentAct} | Cleared encounters: ${completedCount} | Chronicle entries: ${runtime.history.length}</p>
    `;

    const button = document.createElement("button");
    button.className = "action-button";
    button.type = "button";
    button.textContent = id === state.activeCampaignId ? "Loaded" : "Shift century";
    button.disabled = id === state.activeCampaignId;
    button.addEventListener("click", () => selectScenario(id));
    card.append(button);
    return card;
  });

  dom.storyworldSettlements.replaceChildren(
    ...(
      reachedSettlements.length > 0
        ? reachedSettlements
        : ["No durable settlement has been secured in this campaign yet."]
    ).map((entry) => {
      const item = document.createElement("li");
      item.textContent = entry;
      return item;
    })
  );

  const postureCard = document.createElement("article");
  postureCard.className = "quest-card";
  postureCard.innerHTML = `
    <div class="quest-top">
      <span>Campaign Posture</span>
      <h3>${posture.title}</h3>
    </div>
    <p>${posture.text}</p>
  `;
  dom.storyworldPosture.replaceChildren(postureCard);

  dom.storyworldResolutions.replaceChildren(
    ...resolutionPaths.map((path) => {
      const item = document.createElement("li");
      item.className = `storyworld-resolution-item ${path.status.toLowerCase().replace(/\s+/g, "-")}`;
      item.innerHTML = `
        <strong>${path.title}</strong>
        <span>${path.status}${path.blockers.length ? `: ${path.blockers.join(", ")}` : ""}</span>
      `;
      return item;
    })
  );

  if (epilogue) {
    const epilogueCard = document.createElement("article");
    epilogueCard.className = "quest-card";
    epilogueCard.innerHTML = `
      <div class="quest-top">
        <span>Epilogue</span>
        <h3>Political Settlement</h3>
      </div>
      <p>${epilogue}</p>
    `;
    dom.storyworldEpilogue.replaceChildren(epilogueCard);
  } else {
    dom.storyworldEpilogue.replaceChildren();
  }

  dom.storyworldMemory.replaceChildren(
    ...state.storyworldHistory.map((entry) => {
      const item = document.createElement("li");
      item.textContent = entry;
      return item;
    })
  );

  dom.storyworldList.replaceChildren(metaplotCard, ...campaignCards);
}

function renderQuests() {
  dom.questList.replaceChildren(
    ...activeScenario.quests.map((quest) => {
      const card = document.createElement("article");
      card.className = "quest-card";
      const completed = state.completedQuests.includes(getQuestKey(quest));
      const unlocked = meetsRequirement(quest.requirement);
      const requirementText = quest.requirement?.reputation
        ? `${quest.requirement.reputation.id.replace("_", " ")} ${quest.requirement.reputation.value}+`
        : "Open contract";

      card.innerHTML = `
        <div class="quest-top">
          <span>${quest.tag}</span>
          <h3>${quest.title}</h3>
        </div>
        <p>${quest.text}</p>
        <p class="quest-meta">Circle: ${quest.factionId} | Access: ${requirementText}</p>
      `;

      const button = document.createElement("button");
      button.className = "action-button";
      button.type = "button";
      button.textContent = completed ? "Completed" : unlocked ? "Take mission" : "Locked";
      button.disabled = completed || !unlocked;
      button.addEventListener("click", () => {
        applyEffects(quest.effects);
        state.completedQuests.push(getQuestKey(quest));
        pushLog(`You complete "${quest.title}" and return with stronger ties to ${quest.factionId}.`);
        renderAll();
      });

      card.append(button);
      return card;
    })
  );
}

function renderTroops() {
  dom.troopSummary.innerHTML = `
    <div class="troop-chip"><span>Lancers</span><strong>${state.troops.lancers}</strong></div>
    <div class="troop-chip"><span>Archers</span><strong>${state.troops.archers}</strong></div>
    <div class="troop-chip"><span>Guards</span><strong>${state.troops.guards}</strong></div>
    <div class="troop-chip"><span>Formation</span><strong>${state.formation}</strong></div>
    <div class="troop-chip"><span>Melee</span><strong>${getPlayerDamage()}</strong></div>
  `;

  dom.formationList.replaceChildren(
    ...formations.map((formation) => {
      const button = document.createElement("button");
      button.className = `action-button formation-button${formation.name === state.formation ? " active" : ""}`;
      button.type = "button";
      button.textContent = formation.name;
      button.addEventListener("click", () => {
        state.formation = formation.name;
        pushLog(`Your riders settle into ${formation.name.toLowerCase()} formation.`);
        renderAll();
      });
      return button;
    })
  );

  dom.troopList.replaceChildren(
    ...activeScenario.recruitOptions.map((option) => {
      const card = document.createElement("article");
      card.className = "quest-card";
      const unlocked = meetsRequirement(option.requirement);
      const affordable = state.wealth >= option.cost;

      card.innerHTML = `
        <div class="quest-top">
          <span>${option.troop}</span>
          <h3>${option.label}</h3>
        </div>
        <p>${option.note}</p>
        <p class="quest-meta">Adds ${option.count} | Cost ${option.cost} dinars</p>
      `;

      const button = document.createElement("button");
      button.className = "action-button";
      button.type = "button";
      button.textContent = unlocked ? (affordable ? "Recruit" : "Need dinars") : "Need influence";
      button.disabled = !unlocked || !affordable;
      button.addEventListener("click", () => {
        applyEffects({
          wealth: -option.cost,
          troops: {
            [option.troop]: option.count
          }
        });
        pushLog(`${option.label} answer your call and join the mounted company.`);
        renderAll();
      });

      card.append(button);
      return card;
    })
  );
}

function renderLog() {
  dom.logList.replaceChildren(
    ...state.log.map((entry) => {
      const item = document.createElement("li");
      item.textContent = entry;
      return item;
    })
  );
}

function renderEncounter() {
  const nearest = getNearestWarband(99);
  const activeCount = warbands.filter((warband) => warband.active).length;

  if (!nearest) {
    dom.encounterName.textContent = "No raiders in range";
    dom.encounterStats.textContent = `${activeCount} bands are still roaming the horizon.`;
    return;
  }

  dom.encounterName.textContent = `${nearest.warband.faction.name} riders`;
  dom.encounterStats.textContent = `HP ${Math.max(0, Math.ceil(nearest.warband.hp))}/${nearest.warband.maxHp} | Strength ${nearest.warband.strength} | ${nearest.warband.ranged ? "Archery band" : "Melee band"} | Distance ${nearest.distance.toFixed(1)} | Active bands ${activeCount}`;
}

function updateWorldPalette() {
  scene.fog = new THREE.FogExp2(activeScenario.palette.sand, 0.028);
  scene.background = new THREE.Color(activeScenario.palette.skyTop);
  groundMaterial.color.setHex(activeScenario.palette.sand);

  const duneColor = new THREE.Color(activeScenario.palette.sand);
  duneColor.offsetHSL(0, 0, 0.06);
  duneMaterial.color.copy(duneColor);

  riderParts.pennant.material.color.set(activeScenario.palette.accent);
  standards.forEach((cloth, index) => {
    cloth.material.color.set(index % 2 === 0 ? activeScenario.palette.warband : activeScenario.palette.accent);
  });
  document.documentElement.style.setProperty("--accent", activeScenario.palette.accent);
}

function renderLivePanels() {
  renderStatus();
  renderEncounter();
}

function renderAll() {
  dom.scenarioGreeting.textContent = activeScenario.greeting;
  dom.scenarioSummary.textContent = `${activeScenario.summary} ${activeScenario.locale}`;
  syncFollowers();
  renderStatus();
  renderScenarios();
  renderCurrents();
  renderSpirit();
  renderCourts();
  renderContacts();
  renderStoryworlds();
  renderQuests();
  renderTroops();
  renderEncounter();
  renderLog();
  updateWorldPalette();
  renderDialogue();
  queueSave();
}

function selectScenario(id) {
  const nextScenario = getScenarioById(id);
  if (nextScenario.id === state.scenarioId) {
    return;
  }

  saveCampaignRuntime(state.activeCampaignId);
  state.scenarioId = nextScenario.id;
  activeScenario = nextScenario;
  state.supportBid = `Seek ${nextScenario.ruler}`;
  initializeCampaignForScenario();
  pushLog(`The camp shifts to the ${activeScenario.century} setting of ${activeScenario.title}.`);
  clearAllProjectiles();
  spawnWarbands();
  renderAll();
}

function resetCampaign() {
  clearCampaignState();
  replaceState(cloneInitialState());
  activeScenario = getScenarioById(state.scenarioId);
  rider.position.set(0, 0, 8);
  player.target.set(0, 0, 8);
  player.velocity.set(0, 0, 0);
  followers.forEach((follower) => {
    follower.mesh.position.set(0, 0, 8);
  });
  clearAllProjectiles();
  pushLog("The campaign ledger is wiped clean. You begin again with bismillah and a lighter history.");
  spawnWarbands();
  renderAll();
}

dom.resetStoryworld.addEventListener("click", resetActiveCampaignStoryworld);

function updateMovement(delta) {
  const input = new THREE.Vector3(
    Number(keys.KeyD) - Number(keys.KeyA),
    0,
    Number(keys.KeyS) - Number(keys.KeyW)
  );

  if (input.lengthSq() > 0) {
    input.normalize();
    const forward = new THREE.Vector3(Math.sin(appState.orbit.yaw), 0, Math.cos(appState.orbit.yaw));
    const right = new THREE.Vector3(forward.z, 0, -forward.x);
    const desired = forward.multiplyScalar(-input.z).add(right.multiplyScalar(input.x));
    const speed = keys.ShiftLeft || keys.ShiftRight ? 11 : player.speed;
    player.velocity.lerp(desired.multiplyScalar(speed), 0.08);
    player.target.addScaledVector(player.velocity, delta);
    player.target.x = THREE.MathUtils.clamp(player.target.x, -35, 35);
    player.target.z = THREE.MathUtils.clamp(player.target.z, -35, 35);

    if (player.velocity.lengthSq() > 0.01) {
      rider.rotation.y = Math.atan2(player.velocity.x, player.velocity.z);
    }
  } else {
    player.velocity.lerp(new THREE.Vector3(), 0.1);
  }

  rider.position.x = THREE.MathUtils.lerp(rider.position.x, player.target.x, 0.14);
  rider.position.z = THREE.MathUtils.lerp(rider.position.z, player.target.z, 0.14);
}

function updateCamera() {
  const pitch = THREE.MathUtils.clamp(appState.orbit.pitch, 0.25, 1.1);
  const offset = new THREE.Vector3(
    Math.sin(appState.orbit.yaw) * Math.cos(pitch),
    Math.sin(pitch),
    Math.cos(appState.orbit.yaw) * Math.cos(pitch)
  ).multiplyScalar(appState.orbit.distance);

  const cameraTarget = rider.position.clone().add(new THREE.Vector3(0, 3.2, 0));
  camera.position.lerp(cameraTarget.clone().add(offset), 0.1);
  camera.lookAt(cameraTarget);
}

function animateScene() {
  rider.position.y = Math.sin(appState.elapsedTime * 8) * 0.08;
  riderParts.pennant.rotation.y = Math.sin(appState.elapsedTime * 4.2) * 0.08;

  standards.forEach((cloth, index) => {
    cloth.rotation.y = Math.sin(appState.elapsedTime * 2.2 + index * 0.8) * 0.18;
    cloth.position.z = Math.sin(appState.elapsedTime * 3 + index) * 0.08;
  });

  structures.forEach(({ dome, domeBaseY }, index) => {
    dome.position.y = domeBaseY + Math.sin(appState.elapsedTime * 0.8 + index) * 0.03;
  });
}

function tick() {
  requestAnimationFrame(tick);
  const delta = Math.min(clock.getDelta(), 0.03);
  appState.elapsedTime = clock.elapsedTime;
  updateMovement(delta);
  updateFollowers();
  updateWarbands(delta);
  updateProjectiles(delta);
  applyChargeImpact();
  updateCamera();
  animateScene();
  renderLivePanels();
  renderer.render(scene, camera);
}

window.addEventListener("keydown", (event) => {
  keys[event.code] = true;
  if (event.code === "Space") {
    event.preventDefault();
    playerAttack();
  } else if (event.code === "KeyR") {
    event.preventDefault();
    orderVolley();
  } else if (event.code === "KeyQ") {
    event.preventDefault();
    cycleFormation();
  }
});

window.addEventListener("keyup", (event) => {
  keys[event.code] = false;
});

window.addEventListener("keydown", (event) => {
  if (event.code === "Escape" && appState.dialogue) {
    closeDialogue();
  }
});

canvas.addEventListener("pointerdown", (event) => {
  pointer.isDown = true;
  pointer.x = event.clientX;
  pointer.y = event.clientY;
});

window.addEventListener("pointerup", () => {
  pointer.isDown = false;
});

window.addEventListener("pointermove", (event) => {
  if (!pointer.isDown) {
    return;
  }

  const dx = event.clientX - pointer.x;
  const dy = event.clientY - pointer.y;
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  appState.orbit.yaw -= dx * 0.004;
  appState.orbit.pitch = THREE.MathUtils.clamp(appState.orbit.pitch - dy * 0.004, 0.25, 1.1);
});

window.addEventListener(
  "wheel",
  (event) => {
    appState.orbit.distance = THREE.MathUtils.clamp(appState.orbit.distance + event.deltaY * 0.01, 10, 28);
  },
  { passive: true }
);

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

dom.resetSave.addEventListener("click", resetCampaign);
dom.dialogueClose.addEventListener("click", closeDialogue);

spawnWarbands();
renderAll();
tick();
