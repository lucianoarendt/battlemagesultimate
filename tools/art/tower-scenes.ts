import { type Act, BLUE, type Do, type Look, type V, adult, girl, mage, shaded, steps } from './clock-scenes.ts';
import { BRASS, LEATHER, WOOD, piece, set } from './foes.ts';
import type { PropSprite } from './props.ts';
import { type Img, type Ramp, ramp } from './raster.ts';
import { KIDS, child } from './tower.ts';

/** O elenco das cenas da Torre dos Raios: quem fala, escuta, salta e se despede em tamanho de cartaz. */
const join = (...list: readonly PropSprite[]): PropSprite => ({ ...list[0]!, frames: list.flatMap((p) => p.frames) });
const SHROUD = ramp('#08070c', '#141219', '#211e2a', '#322e3e'), NIGHT = ramp('#070a1c', '#0b102a', '#141c44', '#222e64');
/** Sentado na beira da calçada, de costas: o corpo desce até o chão, e a capa se espalha em volta. */
const SIT = 13;
function perched(cape: Ramp) {
  return (l: Img): void => {
    l.d.fill(0, Math.round((l.oy - SIT) * l.s) * l.w * 4);
    piece(l, (q) => q.poly([[-9, -SIT - 5], [9, -SIT - 5], [14, -SIT + 1], [19, -SIT + 6], [8, -SIT + 8], [-3, -SIT + 7], [-13, -SIT + 8], [-19, -SIT + 5], [-13, -SIT + 1]], shaded(cape, 0, -SIT, 12, 14)));
    for (const x of [-7, -1, 6]) l.line(x, -SIT - 3, x * 1.6, -SIT + 6, cape[0]!);
  };
}
const seat = (id: 'necromante' | 'voltaire', cape: Ramp): PropSprite => { const put = (dir: 'up' | 'rear', list: readonly Act[]): PropSprite => mage(id, dir, list.map((a) => ({ bare: true, still: true, ...a })), perched(cape)); return join(put('up', [{}, { bob: 1 }, { nod: 3 }, { nod: -3 }]), put('rear', [{}, { bob: 1, nod: 1 }, { nod: 3 }, { free: 13, lean: 1 }])); };

// ---- em casa
const DAD: Look = { coat: BLUE, legs: LEATHER, hat: 'bone', beard: 0 };
const lunchbox = (l: Img, x: number, y: number): void => piece(l, (q) => { q.rect(x - 7, y + 2, 15, 10, WOOD[2]!); q.rect(x - 7, y + 2, 15, 3, WOOD[3]!); q.rect(x - 1, y + 5, 3, 3, BRASS[2]!); });
/** 0 olha para ela, 1 se abaixa, 2 e 3 ajeitam o cabelo dela, 4 se levanta, 5 toca na aba do boné. */
function goodbye(l: Img, f: number): void {
  const d: Do = ([{ bow: 0.5, near: [6, 14] }, { squat: 0.8, lean: 4, bow: 0.5, near: [14, 8] }, { squat: 1, lean: 5, bow: 0.5, near: [19, -10] }, { squat: 1, lean: 5, bow: 0.5, near: [17, -9] }, { squat: 0.3, lean: 1, bow: 0.2, near: [8, 12] }, { near: [10, -5] }] as Do[])[f]!, far: V = [-13, 12], hip = -17 + (d.squat ?? 0) * 7, sh = hip - 18 + (d.squat ?? 0) * 2;
  lunchbox(l, (d.lean ?? 0) + 4 + far[0], sh + 3 + far[1]); adult(l, DAD, { ...d, far });
}

export const TOWER_CAST: Record<string, PropSprite> = {
  /** 0 ergue o cajado, 1 crava no chão, 2 se encolhe para saltar, 3 no ar, 4 cai agachado. */
  volt_gesto: mage('voltaire', 'side', [{ up: 15, reach: 3, nod: -3, bob: -1 }, { bob: 3, lean: 3, nod: 2, reach: 8, up: -2 }, { bob: 8, lean: 6, nod: 1, reach: 5, free: 4 }, { bob: -3, lean: 8, free: 16, up: 10, reach: 6, staff: 0.5, foot: 0.9 }, { bob: 10, lean: 7, nod: 3, free: 9, reach: 6 }]),
  /** Aponta com o cajado: 0 para a frente, 1 para baixo. */
  volt_ponta: mage('voltaire', 'side', [{ staff: 0.95, reach: 8, up: 7, lean: 3, nod: -1 }, { staff: 1.9, reach: 9, up: 4, lean: 4, nod: 3 }], undefined, 34), necro_ponta: mage('necromante', 'side', [{ staff: 1, reach: 8, up: 6, lean: 3 }, { staff: 1.8, reach: 8, up: 5, lean: 3, nod: 1.6 }], undefined, 34), niv_ponta: mage('nivea', 'side', [{ staff: 0.95, reach: 7, up: 6, lean: 2 }], undefined, 34),
  /** De costas: 0 e 1 respira, 2 olha para o alto. Meio de costas: 3 vira o rosto, 4 baixa o rosto, 5 abre a mão. */
  volt_costas: join(mage('voltaire', 'up', [{}, { bob: 1, f: 2 }, { nod: -3, up: 4 }]), mage('voltaire', 'rear', [{}, { nod: 3 }, { free: 13, nod: -1 }])),
  /** De frente: 0 e 1 ri, 2 se inclina com a mão aberta, 3 pensa, recuado, 4 ergue o cajado, 5 e 6 conta nos dedos. */
  volt_conta: mage('voltaire', 'front', [{ nod: -3, free: 10 }, { nod: -2, free: 11, bob: 1.6 }, { lean: 4, nod: 2, free: 14 }, { lean: -3, nod: 1.4, free: 4 }, { up: 14, nod: -2.4, bob: -1 }, { free: 13, nod: 1.6 }, { free: 16, nod: 1.2, bob: 0.6 }]),
  /** Sentado na calçada, de costas: 0 e 1 respira, 2 olha para baixo, 3 para o céu, 4 e 5 de rosto virado, 6 baixa o rosto virado, 7 mostra a mão. */
  volt_degrau: seat('voltaire', NIGHT), necro_degrau: seat('necromante', SHROUD),
  /** 0 ergue o cajado, 1 dá um passo duro à frente, 2 recua, 3 bate o cajado, 4 abaixa a cabeça. */
  necro_gesto: mage('necromante', 'side', [{ up: 14, reach: 5, nod: -3 }, { lean: 5, reach: 9, nod: -1, foot: 0.7 }, { lean: -4, reach: 3, nod: 1, free: 4 }, { bob: 2, lean: 2, nod: 1, reach: 8, up: -3 }, { nod: 3, lean: -1, free: 5, reach: 5 }]),
  /** 0 e 1 respira, 2 olha para baixo, 3 olha para o alto, 4 ergue o cajado, 5 crava no chão, 6 estende a mão. */
  niv_lado: mage('nivea', 'side', [{}, { bob: 1, f: 2 }, { nod: 3 }, { nod: -2.6 }, { up: 14, reach: 3, nod: -2, bob: -1, glow: 0.8 }, { bob: 5, lean: 4, nod: 2, reach: 8, up: -3, glow: 1 }, { free: 11, lean: 2 }]),
  /** De frente: 0 e 1 respira, 2 olha para baixo, 3 mostra a mão, 4 olha para o alto. */
  niv_frente: mage('nivea', 'front', [{}, { bob: 1, f: 2 }, { nod: 3 }, { free: 12, nod: 1 }, { nod: -2.6 }]),
  niv_anda: mage('nivea', 'side', steps()), niv_tras: mage('nivea', 'up', [{}, { bob: 1, f: 2 }]),
  pai_despede: set(72, 72, 30, 62, 6, goodbye, 3),
  /** Com a linha no punho erguido: 0 e 1 segura, 2 puxa. */
  menina_linha: set(52, 60, 24, 54, 3, (l, f) => girl(l, 0, f < 2 ? 'alcanca' : 'estende', f < 2 ? f : 1), 3),
  ...Object.fromEntries(KIDS.map((k, i) => [`luz_${i}`, set(52, 52, 24, 46, 4, (l, f) => child(l, k, 'olha', f, true), 3)])),
};
