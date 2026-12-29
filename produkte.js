// Feste Artikelliste aus dem Dashboard (Sammlung produkte, Stand siehe unten). Nur Name, Gruppe, Bild und Soll.
// Dieser Code ist öffentlich erreichbar: hier nie Einkaufspreise, Umsätze oder Bestände eintragen.
export const STAND = '2026-12-29';
export const PRODUKTE = [
  ['american-250', 'American Glamour Bronz 250 ml', 'tuben', 'american', 6],
  ['stardust-250', 'Stardust Glowing Bronz 250 ml', 'tuben', 'stardust', 3],
  ['tanthrill-250', 'Tan Thrill 250 ml', 'tuben', 'tanthrill', 3],
  ['tandelight-250', 'Tan Delight 250 ml', 'tuben', 'tandelight', 2],
  ['codebronze-250', 'Code Bronze Men 250 ml', 'tuben', 'codebronze', 2],
  ['codeint-250', 'Code Intensifier Men 250 ml', 'tuben', 'codeint', 1],
  ['purecharm-250', 'Pure Charm Gel 250 ml', 'tuben', 'purecharm', 2],
  ['promqueen-250', 'Prom Queen Ultra Dark 250 ml', 'tuben', 'promqueen', 5],
  ['shine-75', 'Shine Face 75 ml', 'tuben', 'shine', 2],
  ['aftertan-250', 'After Tan Lotion 97 Organic 250 ml', 'tuben', 'aftertan', 2],
  ['american-15', 'American Glamour Bronz 15 ml', 'tuetchen', 'american15', 11],
  ['stardust-15', 'Stardust Glowing Bronz 15 ml', 'tuetchen', 'stardust15', 2],
  ['tanthrill-15', 'Tan Thrill 15 ml', 'tuetchen', 'tanthrill15', 4],
  ['tandelight-15', 'Tan Delight 15 ml', 'tuetchen', 'tandelight15', 9],
  ['codebronze-15', 'Code Bronze Men 15 ml', 'tuetchen', 'codebronze15', 8],
  ['codeint-15', 'Code Intensifier Men 15 ml', 'tuetchen', 'codeint15', 2],
  ['purecharm-15', 'Pure Charm Gel 15 ml', 'tuetchen', 'purecharm15', 2],
  ['promqueen-15', 'Prom Queen Ultra Dark 15 ml', 'tuetchen', 'promqueen15', 6],
  ['shine-5', 'Shine Face 5 ml', 'tuetchen', 'shine', 6],
  ['goldglow', 'Gold & Glow Dry Oil 6 ml', 'tuetchen', 'goldglow', 7],
  ['sunshot', 'SUNShot 60 ml', 'drinks', 'sunshot', 3],
].map(([id, n, gr, bild, soll]) => ({ id, n, gr, bild: `p/${bild}.jpg`, soll }));
export const GRUPPEN = { tuben: 'Tuben', tuetchen: 'Tütchen & Minis', drinks: 'Drinks', verbrauch: 'Verbrauchsmaterial', naegel: 'Nägel', fuss: 'Fußpflege', sonst: 'Sonstiges' };
