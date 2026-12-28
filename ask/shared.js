const HBF_BUILDING_ID = "DEHHALKAJ0000zKy";
const GEOID_OFFSET_M = 39.944;
const LEVEL_ORDER = ["1", "0", "-0.5", "-1", "-2", "-3"];
const LEVEL_NAMES = { "1": "1", "0": "0", "-0.5": "−0,5", "-1": "−1", "-2": "−2", "-3": "−3" };
const LEVEL_COLORS = { "1": "#A9BC72", "0": "#45A6A0", "-0.5": "#D9A441", "-1": "#638AC3",
                       "-2": "#8172B3", "-3": "#B85C8A" };
const indoor = { index: null, levels: {}, connectors: null };
let visibleLevels = new Set();
let aedInfo = null;
const ASK = { ids: new Set(), hot: new Set(), featureOf: {}, saved: null, seq: 0, marks: [], map: false, failed: false, moved: false, stage: () => Promise.resolve() };
const fetchJson = async url => (await fetch(url, { cache: "no-store" })).json();
