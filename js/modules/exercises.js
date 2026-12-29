// Eigen getekende oefeningen. Een houding is een lijst punten op een veld van 100 x 100, vloer op y = 92.
// Volgorde: hoofd, nek, heup, knie/voet/teen (voor), knie/voet/teen (achter), elleboog/hand (voor), elleboog/hand (achter).
const P = (...n) => n;
const STAND = P(50,16, 50,27, 50,55, 51,73,50,90,56,91, 49,73,48,90,54,91, 53,41,52,54, 47,41,48,54);

export const EXERCISES = [
  {id: 'split-squat', kind: 'strength', title: 'Split squat', dose: '3 x 8 per been', steps: ['Zet een voet ver naar voren.', 'Zak recht omlaag tot je achterste knie bijna de vloer raakt.', 'Duw jezelf omhoog via je voorste hiel.'], poses: [
    P(50,16, 50,27, 50,55, 61,71,64,90,70,91, 42,73,30,87,35,91, 55,40,50,52, 46,40,50,52), P(50,32, 50,43, 50,70, 67,70,66,90,72,91, 45,88,26,86,31,91, 55,55,50,67, 46,55,50,67)]},
  {id: 'step-up', kind: 'strength', title: 'Step-up', dose: '3 x 8 per been', prop: {box: [58, 72, 32]}, steps: ['Zet je hele voet op een stevige verhoging.', 'Stap op door via je hiel te duwen.', 'Stap rustig en gecontroleerd terug.'], poses: [
    P(46,18, 47,29, 44,56, 60,56,64,70,70,71, 42,74,37,90,43,91, 52,42,56,50, 42,42,38,52), P(66,4, 66,14, 66,40, 67,55,66,70,72,71, 78,44,76,60,82,61, 60,27,56,36, 71,27,76,36)]},
  {id: 'calf-raise', kind: 'strength', title: 'Kuitheffen', alias: ['kuit'], dose: '3 x 12', steps: ['Sta rechtop, houd zo nodig een muur vast.', 'Kom rustig op je tenen.', 'Zak in drie tellen terug.'], poses: [STAND, P(50,9, 50,20, 50,48, 51,66,50,83,56,91, 49,66,48,83,54,91, 53,34,52,47, 47,34,48,47)]},
  {id: 'single-leg-hinge', kind: 'strength', title: 'Eenbenig vooroverbuigen', dose: '3 x 8 per been', steps: ['Sta op een been met een licht gebogen knie.', 'Buig vanuit je heup en strek je andere been naar achteren.', 'Houd je rug recht en je heupen gelijk.'], poses: [STAND, P(79,44, 70,48, 46,55, 50,73,48,90,54,91, 30,53,13,52,12,58, 70,60,69,72, 66,60,65,72)]},
  {id: 'glute-bridge', kind: 'strength', title: 'Heupbrug', dose: '3 x 12', steps: ['Lig op je rug met gebogen knieën.', 'Duw je heupen omhoog tot je lichaam een rechte lijn vormt.', 'Houd twee tellen vast en zak rustig.'], poses: [
    P(12,86, 22,88, 48,88, 62,66,70,90,77,91, 60,66,68,90,75,91, 32,91,43,91, 32,91,43,91), P(12,86, 22,88, 47,70, 66,62,70,90,77,91, 64,62,68,90,75,91, 32,91,43,91, 32,91,43,91)]},
  {id: 'side-plank', kind: 'strength', title: 'Zijplank', dose: '3 x 30 sec per kant', steps: ['Steun op je onderarm, elleboog onder je schouder.', 'Til je heupen op.', 'Houd een rechte lijn en blijf ademen.'], poses: [
    P(20,64, 28,69, 50,86, 68,89,86,90,88,85, 68,89,86,90,88,85, 28,90,40,91, 38,76,48,82), P(18,56, 27,61, 50,72, 68,81,86,90,88,85, 68,81,86,90,88,85, 28,90,40,91, 28,44,28,30)]},
  {id: 'dead-bug', kind: 'strength', title: 'Dead bug', dose: '3 x 8 per kant', steps: ['Lig op je rug, armen omhoog en knieën boven je heupen.', 'Strek een arm en het andere been.', 'Houd je onderrug tegen de vloer.'], poses: [
    P(16,85, 26,88, 52,88, 54,68,72,68,73,62, 53,69,71,70,72,64, 27,73,27,59, 29,73,30,59), P(16,85, 26,88, 52,88, 54,68,72,68,73,62, 70,83,89,80,91,74, 27,73,27,59, 14,76,3,68)]},
  {id: 'bird-dog', kind: 'strength', flip: true, title: 'Bird dog', dose: '3 x 8 per kant', steps: ['Steun op handen en knieën.', 'Strek een arm en het andere been.', 'Houd je heupen stil en keer rustig terug.'], poses: [
    P(18,56, 28,61, 58,62, 58,89,76,90,80,91, 61,89,78,90,82,91, 28,76,28,90, 31,76,31,90), P(18,56, 28,61, 58,62, 58,89,76,90,80,91, 76,60,94,57,96,63, 31,76,31,90, 14,58,1,55)]},
  {id: 'pogo', kind: 'plyo', title: 'Enkelhuppen', dose: '3 x 15', jump: true, steps: ['Sta rechtop met bijna gestrekte knieën.', 'Veer snel op vanuit je enkels.', 'Raak de vloer zo kort mogelijk.'], poses: [P(50,18, 50,29, 50,57, 53,74,49,88,56,91, 51,74,47,88,54,91, 57,42,60,53, 43,42,40,53), P(50,3, 50,14, 50,42, 51,60,50,77,54,83, 49,60,48,77,52,83, 57,27,60,38, 43,27,40,38)]},
  {id: 'jump-rope', kind: 'plyo', title: 'Touwtjespringen', dose: '3 x 30 sec', jump: true, prop: {rope: true}, steps: ['Houd je ellebogen dicht bij je lichaam en draai vanuit je polsen.', 'Spring laag, met twee voeten tegelijk.', 'Land zacht op je voorvoet.'], poses: [P(50,17, 50,28, 50,56, 53,73,50,89,56,91, 51,73,48,89,54,91, 54,42,65,48, 46,42,37,49), P(50,8, 50,19, 50,47, 52,65,49,80,55,85, 50,65,47,80,53,85, 54,33,65,39, 46,33,37,40)]},
  {id: 'squat-jump', kind: 'plyo', title: 'Squatsprong', dose: '3 x 5', jump: true, steps: ['Zak tot een halve kniebuiging.', 'Spring krachtig recht omhoog.', 'Land zacht, met knieën boven je voeten, en herstel.'], poses: [P(58,36, 55,46, 41,67, 60,69,52,90,59,91, 58,70,50,90,57,91, 44,56,32,64, 42,57,30,66), P(50,2, 50,13, 50,40, 51,57,49,74,52,81, 49,57,47,74,50,81, 57,6,60,-4, 43,6,40,-4)]},
  {id: 'box-jump', kind: 'plyo', title: 'Sprong op een box', alias: ['sprong op lage box', 'sprong op box'], dose: '3 x 5', prop: {box: [58, 74, 36]}, steps: ['Kies een lage, stevige box.', 'Spring met twee voeten en land zacht op je hele voet.', 'Stap rustig terug. Spring niet terug.'], poses: [P(34,38, 32,48, 20,68, 38,71,31,90,38,91, 36,72,29,90,36,91, 22,58,11,66, 20,59,9,68), P(82,24, 79,34, 66,53, 83,54,76,72,83,73, 81,55,74,72,81,73, 88,42,97,38, 86,43,95,41)]},
  {id: 'lateral-hop', kind: 'plyo', title: 'Zijwaarts springen', dose: '3 x 8', prop: {line: 50}, jump: true, steps: ['Sta naast een lijn.', 'Spring met twee voeten over de lijn en terug.', 'Blijf laag, licht en stil.'], poses: [P(30,20, 30,31, 30,58, 36,74,33,90,36,91, 26,74,29,90,32,91, 40,43,42,54, 20,43,18,54), P(66,12, 66,23, 67,50, 72,64,64,78,67,82, 62,64,60,78,63,82, 76,35,79,46, 56,35,53,46)]},
  {id: 'skip', kind: 'plyo', title: 'Huppelpas', dose: '4 x 20 m', jump: true, steps: ['Huppel vooruit en trek steeds een knie op.', 'Zwaai je armen mee.', 'Land op je voorvoet, onder je heup.'], poses: [P(32,14, 32,25, 31,53, 45,57,40,73,46,75, 31,71,27,87,33,91, 23,37,29,46, 40,38,46,30), P(68,8, 68,19, 67,47, 81,51,76,67,82,69, 66,65,61,80,66,85, 59,31,65,40, 76,32,82,24)]},
  {id: 'bound', kind: 'plyo', title: 'Loopsprongen', dose: '3 x 20 m', jump: true, steps: ['Zet krachtig af en spring naar voren.', 'Wissel elke sprong van been.', 'Begin rustig en stop als je landing slordig wordt.'], poses: [P(26,20, 24,31, 21,58, 36,64,32,79,38,81, 15,75,5,89,11,91, 13,41,19,51, 33,44,41,38), P(68,10, 65,21, 61,48, 78,51,86,67,92,66, 48,60,35,69,34,75, 77,30,85,22, 54,31,48,42)]}
];

// Atletische vrouw in sportkleding, opgebouwd uit de gewrichtspunten van een houding.
const COLORS = {skin: '#DFA27E', skinBack: '#BF805E', neck: '#CE8F6C', hair: '#54301F', hairLight: '#7A4A32', top: '#D9483F', topShade: '#B93830', leg: '#17547F', legBack: '#0C3553', seam: '#5FA3CC', shoe: '#F08A6E', shoeBack: '#C86A52', sole: '#7A2E28'};
const n1 = n => Math.round(n * 10) / 10;
/** Taps toelopend deel van een lichaam, met ronde uiteinden. */
function limb([x1, y1], r1, [x2, y2], r2, fill) {
  const d = Math.hypot(x2 - x1, y2 - y1) || .01, a = Math.atan2(y2 - y1, x2 - x1), b = Math.acos(Math.max(-1, Math.min(1, (r1 - r2) / d)));
  const at = (x, y, r, angle) => `${n1(x + r * Math.cos(angle))} ${n1(y + r * Math.sin(angle))}`;
  return `<path fill="${fill}" d="M${at(x1, y1, r1, a + b)}A${r1} ${r1} 0 1 1 ${at(x1, y1, r1, a - b)}L${at(x2, y2, r2, a - b)}A${r2} ${r2} 0 0 1 ${at(x2, y2, r2, a + b)}Z"/>`;
}
const mid = (a, b, t = .5) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const move = (p, v, d) => [p[0] + v[0] * d, p[1] + v[1] * d];
const unit = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };

function figure(p, x, {flip = false, air = false} = {}) {
  const at = i => [p[i] + x, p[i + 1] + 8];
  const [headAt, neck, hip, kneeF, footF, toeF, kneeB, footB, toeB, elbowF, handF, elbowB, handB] = Array.from({length: 13}, (_, i) => at(i * 2));
  const up = unit(neck, headAt), head = move(headAt, up, -1.8), s = flip ? -1 : 1, face = [-up[1] * s, up[0] * s];
  const spine = unit(hip, neck), front = [-spine[1] * s, spine[0] * s];
  const C = COLORS;
  const leg = (knee, foot, toe, fill, shoe) => {
    const calf = mid(knee, foot, .3), shin = unit(knee, foot), side = [-shin[1], shin[0]], back = move(calf, side, .9);
    const heel = move(foot, unit(foot, toe), -1.2), tip = move(toe, unit(foot, toe), 1), lift = [-shin[0], -shin[1]];
    return limb(hip, 6, knee, 3.9, fill) + limb(knee, 3.9, back, 3.9, fill) + limb(back, 3.9, foot, 2.1, fill)
      + limb(heel, 2.6, tip, 1.9, C.sole) + limb(move(heel, lift, 1), 2.5, move(tip, lift, .9), 1.8, shoe)
      + limb(move(foot, lift, 1.6), 2.4, move(foot, lift, .6), 2.3, shoe);
  };
  const shoulder = move(neck, spine, -2.5);
  const arm = (elbow, hand, fill) => limb(shoulder, 2.9, elbow, 2.1, fill) + limb(elbow, 2.1, hand, 1.5, fill) + limb(hand, 1.7, move(hand, unit(elbow, hand), 2), 1.2, fill);
  const waist = mid(neck, hip, .62), chest = move(mid(neck, hip, .27), front, .9), seat = move(hip, front, -1);
  // Haar: kapje met staart, die meebeweegt bij een sprong
  const crown = move(move(head, up, 2.4), face, -4), fall = head[1] > 86 ? [up[0], .12] : face[1] > .5 ? [-up[0] * .8, .75] : air ? [-face[0] * .9, -face[1] * .9 - .5] : [-face[0] * .55, -face[1] * .55 + .85];
  const tip = move(crown, fall, 15), bend = move(move(crown, face, -6), up, air ? 3 : 1), side = [-fall[1], fall[0]];
  const q = ([a, b]) => `${n1(a)} ${n1(b)}`;
  const tail = `<path fill="${C.hair}" d="M${q(move(crown, up, 2.4))}Q${q(move(bend, side, -4))} ${q(tip)}Q${q(move(bend, side, 4))} ${q(move(crown, up, -2.2))}Z"/>`;
  const angle = Math.atan2(face[1], face[0]) * 180 / Math.PI, mirror = up[0] * face[1] - up[1] * face[0] > 0 ? 1 : -1;
  // Hoofd in eigen assen: x naar voren, y naar beneden
  const portrait = `<g transform="translate(${q(head)}) rotate(${n1(angle)}) scale(1 ${mirror})">
    <path fill="${C.skin}" d="M-4.6 -3.5C-3 -6.4 3.2 -6.6 4.7 -3.2C5.2 -1.9 5 -1.2 5.2 -.5L6.3 1.1C6.5 1.6 5.9 1.8 5.5 1.9L5.5 3.1C5.7 3.8 5.2 4 5.1 4.4C5 6 3.6 6.5 2.2 6.2L-1.5 5.4C-4 4 -5.6 .5 -4.6 -3.5Z"/>
    <path fill="${C.hair}" d="M4.9 -3.4C3.6 -8.2 -4.4 -8.4 -6.3 -3C-7.2 .2 -5.8 3.6 -3.4 5C-3.4 3 -2.9 1.7 -1.6 1C-.9 -1.4 1.6 -3.2 4.9 -3.4Z"/>
    <path fill="none" stroke="${C.hairLight}" stroke-width=".7" stroke-linecap="round" d="M-5 -2.6C-3.6 -5.6 .4 -6.6 3 -5.2"/>
    <ellipse cx="-1.3" cy="1.4" rx=".9" ry="1.3" fill="${C.skinBack}"/>
    <path fill="none" stroke="#3B241B" stroke-width=".8" stroke-linecap="round" d="M2.5 -2.2Q3.4 -2.9 4.5 -2.3"/>
    <ellipse cx="3.6" cy="-.5" rx=".65" ry=".9" fill="#3B241B"/><path fill="none" stroke="#3B241B" stroke-width=".6" stroke-linecap="round" d="M2.6 -1.1Q3.5 -1.8 4.6 -1.2"/>
    <path fill="none" stroke="#B4483F" stroke-width=".8" stroke-linecap="round" d="M3.8 3.9Q4.6 4.1 5.1 3.5"/></g>`;
  const seam = `<path fill="none" stroke="${C.seam}" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round" d="M${q(mid(hip, kneeF, .12))}L${q(kneeF)}L${q(mid(kneeF, footF, .8))}"/>`;
  return `<g>${arm(elbowB, handB, C.skinBack)}${leg(kneeB, footB, toeB, C.legBack, C.shoeBack)}${tail}
    ${limb(move(neck, up, -1.5), 2.9, move(head, up, -2), 2.4, C.neck)}
    ${leg(kneeF, footF, toeF, C.leg, C.shoe)}${limb(seat, 6.3, waist, 4.4, C.leg)}${seam}
    ${limb(mid(waist, hip, .3), 4.9, waist, 4.4, C.top)}${limb(waist, 4.4, chest, 5.6, C.top)}${limb(chest, 5.4, shoulder, 3.4, C.top)}
    ${limb(move(chest, front, -3), 1.3, move(waist, front, -2.6), .9, C.topShade)}
    ${portrait}${arm(elbowF, handF, C.skin)}</g>`;
}
const rope = (p, x, over) => {
  const at = i => [p[i] + x, p[i + 1] + 8], [ax, ay] = at(20), [bx, by] = at(24), y = over ? -4 : 103, mx = (ax + bx) / 2;
  return `<path fill="none" stroke="${COLORS.topShade}" stroke-width="1.4" d="M${ax} ${ay}C${ax + 26} ${y} ${mx + 14} ${y} ${mx} ${y}C${mx - 14} ${y} ${bx - 26} ${y} ${bx} ${by}"/>`;
};
export function drawExercise(e) {
  const box = e.prop?.box, prop = x => box ? `<rect class="prop" x="${box[0] + x}" y="${box[1] + 8}" width="${box[2]}" height="${93 - box[1]}" rx="1.5"/><path class="prop-top" d="M${box[0] + x} ${box[1] + 9}h${box[2]}"/>` : e.prop?.line ? `<line class="prop-line" x1="${e.prop.line + x}" x2="${e.prop.line + x}" y1="96" y2="106"/>` : '';
  const pose = (i, x) => (e.prop?.rope ? rope(e.poses[i], x, i === 0) : '') + figure(e.poses[i], x, {flip: e.flip, air: e.jump && i === 1});
  return `<svg viewBox="0 -6 236 116" role="img" aria-label="${e.title}: begin- en eindhouding"><path class="floor" d="M4 102H108M128 102H232"/>${prop(6)}${prop(130)}${pose(0, 6)}${pose(1, 130)}</svg>`;
}

const plain = t => String(t || '').toLowerCase();
/** Oefeningen die bij een training horen, met de herhalingen zoals ze in die training staan. */
export function exercisesFor(ids, details = '') {
  const text = plain(details), names = e => [e.title, ...(e.alias || [])].map(plain);
  const list = ids?.length ? ids.map(id => EXERCISES.find(e => e.id === id)).filter(Boolean) : EXERCISES.filter(e => names(e).some(n => text.includes(n)));
  return list.map(e => {
    const name = names(e).find(n => text.includes(n)), rest = name === undefined ? '' : text.slice(text.indexOf(name) + name.length);
    return {...e, dose: rest.match(/^\s+(\d[^,.(]*)/)?.[1].trim() || ''};
  });
}
export const exerciseCards = list => `<div class="exercise-cards">${list.map(e => `<article class="exercise"><div class="exercise-pic">${drawExercise(e)}</div><h4>${e.title}${e.dose ? `<span>${e.dose.replace(/[<>&]/g, '')}</span>` : ''}</h4><ol>${e.steps.map(s => `<li>${s}</li>`).join('')}</ol></article>`).join('')}</div>`;
