// Eigen getekende oefeningen. Een houding is een lijst punten op een veld van 100 x 100, vloer op y = 92.
// Volgorde: hoofd, nek, heup, knie/voet/teen (voor), knie/voet/teen (achter), elleboog/hand (voor), elleboog/hand (achter).
const P = (...n) => n;
const STAND = P(50,16, 50,27, 50,55, 51,73,50,90,56,91, 49,73,48,90,54,91, 53,41,52,54, 47,41,48,54);

export const EXERCISES = [
  {id: 'split-squat', kind: 'strength', title: 'Split squat', dose: '3 x 8 per been', steps: ['Zet een voet ver naar voren.', 'Zak recht omlaag tot je achterste knie bijna de vloer raakt.', 'Duw jezelf omhoog via je voorste hiel.'], poses: [
    P(50,16, 50,27, 50,55, 61,71,64,90,70,91, 42,73,30,87,35,91, 55,40,50,52, 46,40,50,52), P(50,32, 50,43, 50,70, 67,70,66,90,72,91, 45,88,26,86,31,91, 55,55,50,67, 46,55,50,67)]},
  {id: 'step-up', kind: 'strength', title: 'Step-up', dose: '3 x 8 per been', prop: {box: [58, 72, 32]}, steps: ['Zet je hele voet op een stevige verhoging.', 'Stap op door via je hiel te duwen.', 'Stap rustig en gecontroleerd terug.'], poses: [
    P(46,18, 47,29, 44,56, 60,56,64,70,70,71, 42,74,37,90,43,91, 52,42,56,50, 42,42,38,52), P(66,4, 66,14, 66,40, 67,55,66,70,72,71, 78,44,76,60,82,61, 60,27,56,36, 71,27,76,36)]},
  {id: 'calf-raise', kind: 'strength', title: 'Kuitheffen', dose: '3 x 12', steps: ['Sta rechtop, houd zo nodig een muur vast.', 'Kom rustig op je tenen.', 'Zak in drie tellen terug.'], poses: [STAND, P(50,9, 50,20, 50,48, 51,66,50,83,56,91, 49,66,48,83,54,91, 53,34,52,47, 47,34,48,47)]},
  {id: 'single-leg-hinge', kind: 'strength', title: 'Eenbenig vooroverbuigen', dose: '3 x 8 per been', steps: ['Sta op een been met een licht gebogen knie.', 'Buig vanuit je heup en strek je andere been naar achteren.', 'Houd je rug recht en je heupen gelijk.'], poses: [STAND, P(79,44, 70,48, 46,55, 50,73,48,90,54,91, 30,53,13,52,12,58, 70,60,69,72, 66,60,65,72)]},
  {id: 'glute-bridge', kind: 'strength', title: 'Heupbrug', dose: '3 x 12', steps: ['Lig op je rug met gebogen knieën.', 'Duw je heupen omhoog tot je lichaam een rechte lijn vormt.', 'Houd twee tellen vast en zak rustig.'], poses: [
    P(12,86, 22,88, 48,88, 62,66,70,90,77,91, 60,66,68,90,75,91, 32,91,43,91, 32,91,43,91), P(12,86, 22,88, 47,70, 66,62,70,90,77,91, 64,62,68,90,75,91, 32,91,43,91, 32,91,43,91)]},
  {id: 'side-plank', kind: 'strength', title: 'Zijplank', dose: '3 x 30 sec per kant', steps: ['Steun op je onderarm, elleboog onder je schouder.', 'Til je heupen op.', 'Houd een rechte lijn en blijf ademen.'], poses: [
    P(20,64, 28,69, 50,86, 68,89,86,90,88,85, 68,89,86,90,88,85, 28,90,40,91, 38,76,48,82), P(18,56, 27,61, 50,72, 68,81,86,90,88,85, 68,81,86,90,88,85, 28,90,40,91, 28,44,28,30)]},
  {id: 'dead-bug', kind: 'strength', title: 'Dead bug', dose: '3 x 8 per kant', steps: ['Lig op je rug, armen omhoog en knieën boven je heupen.', 'Strek een arm en het andere been.', 'Houd je onderrug tegen de vloer.'], poses: [
    P(16,85, 26,88, 52,88, 54,68,72,68,73,62, 53,69,71,70,72,64, 27,73,27,59, 29,73,30,59), P(16,85, 26,88, 52,88, 54,68,72,68,73,62, 70,83,89,80,91,74, 27,73,27,59, 14,76,3,68)]},
  {id: 'bird-dog', kind: 'strength', title: 'Bird dog', dose: '3 x 8 per kant', steps: ['Steun op handen en knieën.', 'Strek een arm en het andere been.', 'Houd je heupen stil en keer rustig terug.'], poses: [
    P(18,56, 28,61, 58,62, 58,89,76,90,80,91, 61,89,78,90,82,91, 28,76,28,90, 31,76,31,90), P(18,56, 28,61, 58,62, 58,89,76,90,80,91, 76,60,94,57,96,63, 31,76,31,90, 14,58,1,55)]},
  {id: 'pogo', kind: 'plyo', title: 'Enkelhuppen', dose: '3 x 15', jump: true, steps: ['Sta rechtop met bijna gestrekte knieën.', 'Veer snel op vanuit je enkels.', 'Raak de vloer zo kort mogelijk.'], poses: [P(50,18, 50,29, 50,57, 53,74,49,88,56,91, 51,74,47,88,54,91, 57,42,60,53, 43,42,40,53), P(50,3, 50,14, 50,42, 51,60,50,77,54,83, 49,60,48,77,52,83, 57,27,60,38, 43,27,40,38)]},
  {id: 'squat-jump', kind: 'plyo', title: 'Squatsprong', dose: '3 x 5', jump: true, steps: ['Zak tot een halve kniebuiging.', 'Spring krachtig recht omhoog.', 'Land zacht, met knieën boven je voeten, en herstel.'], poses: [P(58,36, 55,46, 41,67, 60,69,52,90,59,91, 58,70,50,90,57,91, 44,56,32,64, 42,57,30,66), P(50,2, 50,13, 50,40, 51,57,49,74,52,81, 49,57,47,74,50,81, 57,6,60,-4, 43,6,40,-4)]},
  {id: 'box-jump', kind: 'plyo', title: 'Sprong op een box', dose: '3 x 5', prop: {box: [58, 74, 36]}, steps: ['Kies een lage, stevige box.', 'Spring met twee voeten en land zacht op je hele voet.', 'Stap rustig terug. Spring niet terug.'], poses: [P(34,38, 32,48, 20,68, 38,71,31,90,38,91, 36,72,29,90,36,91, 22,58,11,66, 20,59,9,68), P(82,24, 79,34, 66,53, 83,54,76,72,83,73, 81,55,74,72,81,73, 88,42,97,38, 86,43,95,41)]},
  {id: 'lateral-hop', kind: 'plyo', title: 'Zijwaarts springen', dose: '3 x 8', prop: {line: 50}, jump: true, steps: ['Sta naast een lijn.', 'Spring met twee voeten over de lijn en terug.', 'Blijf laag, licht en stil.'], poses: [P(30,20, 30,31, 30,58, 36,74,33,90,36,91, 26,74,29,90,32,91, 40,43,42,54, 20,43,18,54), P(66,12, 66,23, 67,50, 72,64,64,78,67,82, 62,64,60,78,63,82, 76,35,79,46, 56,35,53,46)]},
  {id: 'skip', kind: 'plyo', title: 'Huppelpas', dose: '4 x 20 m', jump: true, steps: ['Huppel vooruit en trek steeds een knie op.', 'Zwaai je armen mee.', 'Land op je voorvoet, onder je heup.'], poses: [P(32,14, 32,25, 31,53, 45,57,40,73,46,75, 31,71,27,87,33,91, 23,37,29,46, 40,38,46,30), P(68,8, 68,19, 67,47, 81,51,76,67,82,69, 66,65,61,80,66,85, 59,31,65,40, 76,32,82,24)]},
  {id: 'bound', kind: 'plyo', title: 'Loopsprongen', dose: '3 x 20 m', jump: true, steps: ['Zet krachtig af en spring naar voren.', 'Wissel elke sprong van been.', 'Begin rustig en stop als je landing slordig wordt.'], poses: [P(26,20, 24,31, 21,58, 36,64,32,79,38,81, 15,75,5,89,11,91, 13,41,19,51, 33,44,41,38), P(68,10, 65,21, 61,48, 78,51,86,67,92,66, 48,60,35,69,34,75, 77,30,85,22, 54,31,48,42)]}
];

function figure(p, x) {
  const at = i => `${p[i] + x},${p[i + 1] + 8}`, line = (...i) => i.map(at).join(' ');
  return `<g class="fig"><polyline class="back" points="${line(4, 12, 14, 16)}"/><polyline class="back" points="${line(2, 22, 24)}"/>
    <polyline class="trunk" points="${line(2, 4)}"/><polyline points="${line(4, 6, 8, 10)}"/><polyline points="${line(2, 18, 20)}"/>
    <circle cx="${p[0] + x}" cy="${p[1] + 8}" r="7.5"/></g>`;
}
export function drawExercise(e) {
  const prop = x => e.prop?.box ? `<rect class="prop" x="${e.prop.box[0] + x}" y="${e.prop.box[1] + 8}" width="${e.prop.box[2]}" height="${93 - e.prop.box[1]}"/>` : e.prop?.line ? `<line class="prop-line" x1="${e.prop.line + x}" x2="${e.prop.line + x}" y1="94" y2="106"/>` : '';
  return `<svg viewBox="0 0 230 112" role="img" aria-label="${e.title}: begin- en eindhouding"><path class="floor" d="M4 101H106M124 101H226"/>${prop(5)}${prop(125)}${figure(e.poses[0], 5)}${figure(e.poses[1], 125)}</svg>`;
}
