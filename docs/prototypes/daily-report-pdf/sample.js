// Transcribed from DMR-SAVA-011 for visual comparison during the prototype.
const mudProperties = [
  ["Sample from", "", "Active", "Active", "Active"],
  ["Time", "", "8:00", "16:00", "0:00"],
  ["FlowLine Temp", "°F", "P.CH", "P.CH", "P.CH"],
  ["Depth / TVD", "m", "2263 /", "2263 /", "2263 /"],
  ["Mud Weight / Temp", "PCF / °F", "130 /", "130 /", "130 /"],
  ["Funnel Viscosity", "sec/qt", 41, 42, 42],
  ["Rheology Temp", "°F", 120, 120, 120],
  ["R600 / R300", "", "89 / 51", "85 / 49", "85 / 49"],
  ["R200 / R100", "", "36 / 21", "36 / 22", "36 / 22"],
  ["R6 / R3", "", "3 / 2", "3 / 2", "3 / 2"],
  ["PV", "cP", 38, 36, 36],
  ["YP", "lb/100ft²", 13, 13, 13],
  ["10s / 10m / 30m", "Gel lb/100ft²", "3 / 4 /", "3 / 4 /", "3 / 4 /"],
  ["API Fluid Loss", "cc/30min", 3.2, 3.2, 3.2],
  ["HTHP Fluid Loss / Press", "cc/30min – psi"],
  ["Cake API / HTHP", "1/32″", "1 /", "1 /", "1 /"],
  ["Oil / Water", "%Vol", 63, 63, 63],
  ["Solids", "%Vol", 37, 37, 37],
  ["Sand", "%Vol"],
  ["MBT", "lb/bbl", 2.5, 2.5, 2.5],
  ["pH / Temp", "°F", "9.6 /", "9.7 /", "9.6 /"],
  ["Alkal Mud (Pm)", "ml", 0.5, 0.5, 0.5],
  ["Pf / Mf", "", "0.4 / 1.2", "0.4 / 1.2", "0.4 / 1.2"],
  ["Chlorides", "mg/L", "181,000", "183,000", "183,000"],
  ["NaCl ☑", "%Wt / lb/bbl", "25.1 / 104.4", "25.3 / 105.6", "25.3 / 105.6"],
  [
    "Total Hardness / Calcium",
    "mg/L",
    "1120 / 1080",
    "1120 / 1080",
    "1120 / 1080",
  ],
  ["PV / YP", "cP, gr/100cm²", "38 / 7", "36 / 7", "36 / 7"],
  ["10s / 10m / 30m", "Gel gr/100cm²", "2 / 2 /", "2 / 2 /", "2 / 2 /"],
  ["KCl ☐", "%Wt / lb/bbl"],
  ["Glycol (CPG)", "%Vol"],
];

const accounting = [
  ["Start Volume", 1256],
  ["Water Added", "", 897, 897],
  ["Chemical Vol.", "", 517, 517],
  ["Diesel Added"],
  ["Received", "", 541, 541],
  ["Return"],
  ["Built", "", 1414, 1414],
  ["Dumped", "", 569, 569],
  ["Shakers", "", 17, 17],
  ["Evaporation", 5, 16, 16],
  ["Super Clone"],
  ["Trip Loss", "", 21, 21],
  ["Desander & Desilter"],
  ["Pit Cleaning"],
  ["Other", "", 77, 77],
  ["Formation"],
  ["Left in Hole", "", 4, 4],
  ["Total Losses", "5.0", 704, 704],
  ["End Volume", 1251],
];

// Name, package, initial, daily received, section used, monthly received,
// monthly used, final. The cumulative columns match the monthly values in this sample.
const inventory = [
  ["Barite", "1.5 MT", 108, 45, 157, 310, 157, 153],
  ["Bio Cide", "55 Gal", 4, "", "", 4, "", 4],
  ["Caustic Soda", "25 kg", 72, "", 8, 80, 8, 72],
  ["Citric Acid", "25 kg", 13, "", "", 13, "", 13],
  ["Defomer", "55 Gal", 5, "", "", 5, "", 5],
  ["Drilling Detergent", "55 Gal", 4, "", "", 4, "", 4],
  ["Hematite", "1.5 MT", 18, "", "", 18, "", 18],
  ["H2S Scav (Zinc Carbonate)", "25 kg", 40, "", "", 40, "", 40],
  ["Kwick seal F", "25 kg", 40, "", "", 40, "", 40],
  ["Kwick seal M", "25 kg", 40, "", "", 40, "", 40],
  ["Kwick seal C", "25 kg", 40, "", "", 40, "", 40],
  ["Lime", "25 kg", 150, "", 69, 219, 69, 150],
  ["Lignosulfonate", "25 kg", 40, "", "", 40, "", 40],
  ["Mica F", "25 kg", 40, "", "", 40, "", 40],
  ["Mica M", "25 kg", 40, "", "", 40, "", 40],
  ["Mica C", "25 kg", 40, "", "", 40, "", 40],
  ["Nut Plug F", "25 kg", 40, "", "", 40, "", 40],
  ["Nut Plug M", "25 kg", 40, "", "", 40, "", 40],
  ["Nut Plug C", "25 kg", 40, "", "", 40, "", 40],
  ["Pipe LAX NW", "55 Gal", 4, "", "", 4, "", 4],
  ["Soda Ash", "50 kg", 40, "", "", 40, "", 40],
  ["Sodium Bicarbonate", "25 kg", 52, "", "", 52, "", 52],
  ["Starch HT", "25 kg", 49, "", 151, 200, 151, 49],
  ["Sodium Chloride (Salt)", "1 MT", 27, "", 61, 88, 61, 27],
  ["Xanthan Gum", "25 kg", 27, "", 13, 40, 13, 27],
  ["Mud Skid", "", 4, 2, "", 6, "", 6],
  ["Tarpaulin", "10×10", 5, "", "", 5, "", 5],
  ["Tarpaulin", "10×15", 6, "", 1, 7, 1, 6],
];

function fillRows(id, values, columnCount, minimumRows = values.length) {
  const body = document.getElementById(id);
  const rowCount = Math.max(values.length, minimumRows);

  for (let rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
    const row = body.insertRow();
    for (let column = 0; column < columnCount; column += 1) {
      row.insertCell().textContent = values[rowIndex]?.[column] ?? "";
    }
  }
}

function inventoryCells(product, index) {
  const [
    name,
    pack,
    initial,
    received,
    sectionUsed,
    monthReceived,
    monthUsed,
    final,
  ] = product;
  return [
    index + 1,
    name,
    pack,
    "",
    initial,
    received,
    "",
    sectionUsed,
    monthReceived,
    monthUsed,
    monthReceived,
    monthUsed,
    "",
    final,
    "",
  ];
}

fillRows(
  "drill-string",
  [
    ["1940.14 m, 5-in DP"],
    ["288 m, 5-in HWDP"],
    ["3.04 m, 6.5-in PONY NMDC"],
    ["9.3 m, 0-in NMDP"],
    ["9.22 m, 6.75-in Motor"],
    ["0.3 m, 8.38-in PDC Bit"],
  ],
  1,
  8,
);

fillRows(
  "well-profile",
  [["Casing 9.625-in @ 2283 m."], ["Open Hole 8.375-in @ 2263 m."]],
  1,
  8,
);

fillRows("mud-properties", mudProperties, 5, 33);
fillRows(
  "pit-volumes",
  [
    ["Suction 1      Act", 130, 305, "Salt Saturate M"],
    ["Suction 2      Res", 75, 230, "NaCl Brine"],
    ["Reserve 1      Res", 130, 12, "Salt Saturate M"],
    ["Reserve 2      Res", 75, 100, "Solution"],
    ["Middle         Res", 130, 20, "Salt Saturate M"],
    ["Desander       Res", 102, 106, "Salt Mud"],
  ],
  8,
  7,
);

fillRows(
  "activities",
  [
    ["make enough 5″ DP as stand", 11],
    ["RIH", 12],
    ["Work on change-over panel.", 1],
  ],
  2,
  8,
);

fillRows("selected-stock", [], 4, 5);
fillRows("accounting", accounting, 4);
fillRows("products-used", [], 5, 13);
fillRows(
  "solids-equipment",
  [
    ["Swaco Shaker #1", "140/140/140/140", "4×140"],
    ["Swaco Shaker #2", "170/170/170/170", "4×170", "", 29],
    ["Swaco Shaker #3", "120/120/120/120", "4×120", "", 29],
  ],
  5,
  10,
);

fillRows(
  "solids-analysis",
  [
    ["NaCl", "25.3 / 105.6"],
    ["KCl", "0 / 0"],
    ["Salt water S.G.", 1.19],
    ["Solids Avg SG", 4.16],
    ["Corrected Solids", 30.07],
    ["Bentonite", "0.3 / 2.5"],
    ["Low Gravity", "0.3 / 1.5"],
    ["High Gravity", "29.8 / 436"],
  ],
  2,
  9,
);

fillRows(
  "hydraulics",
  [
    ["np / na", "0.79 / 0.68"],
    ["Kp / Ka", "1.8 / 3.4"],
    ["Bit Press Loss (psi / %)", ""],
    ["Bit HHP / HSI (hp)", ""],
    ["hhp system (hp)", ""],
    ["IF / IF per in² (lb / psi)", ""],
    ["Jet / Slip Velocity (m/min)", ""],
    ["Va BHA / DP (m/min)", ""],
    ["ECD @ Shoe / TD (PCF)", ""],
  ],
  2,
);

fillRows(
  "hole-cleaning",
  [
    ["Cutting Trans. (m/min)"],
    ["Transport Eff. (%)"],
    ["Cutting Conc. (%Vol)"],
    ["Trans. Ratio (%)"],
    ["Hole Cleaning"],
  ],
  5,
);

fillRows("footer-costs", [], 5, 2);
fillRows("inventory-rows", inventory.map(inventoryCells), 15, 65);
