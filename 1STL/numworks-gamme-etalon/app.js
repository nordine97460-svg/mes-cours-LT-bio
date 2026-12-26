"use strict";

/* =====================  Constantes  ===================== */
const GRANDEURS = {
  rho: { nom: "Concentration massique", sym: "ρ", unites: { "kg·L⁻¹": 1e3, "g·L⁻¹": 1, "mg·L⁻¹": 1e-3, "µg·L⁻¹": 1e-6, "ng·L⁻¹": 1e-9, "g·mL⁻¹": 1e3, "mg·mL⁻¹": 1, "µg·mL⁻¹": 1e-3, "ng·mL⁻¹": 1e-6, "g·dL⁻¹": 10, "mg·dL⁻¹": 1e-2, "kg·m⁻³": 1 }, defaut: "g·L⁻¹" },
  c: { nom: "Concentration molaire", sym: "c", unites: { "mol·L⁻¹": 1, "mmol·L⁻¹": 1e-3, "µmol·L⁻¹": 1e-6, "nmol·L⁻¹": 1e-9, "pmol·L⁻¹": 1e-12, "mmol·mL⁻¹": 1, "µmol·mL⁻¹": 1e-3, "mol·m⁻³": 1e-3 }, defaut: "mmol·L⁻¹" },
  n: { nom: "Quantité de matière", sym: "n", unites: { mol: 1, mmol: 1e-3, "µmol": 1e-6, nmol: 1e-9, pmol: 1e-12 }, defaut: "µmol", final: "c" },
  m: { nom: "Masse", sym: "m", unites: { kg: 1e3, g: 1, mg: 1e-3, "µg": 1e-6, ng: 1e-9 }, defaut: "mg", final: "ρ" }
};
/* quantité / mL -> [unité par litre, multiplicateur] */
const PAR_LITRE = { kg: ["kg·L⁻¹", 1000], g: ["kg·L⁻¹", 1], mg: ["g·L⁻¹", 1], "µg": ["mg·L⁻¹", 1], ng: ["µg·L⁻¹", 1],
  mol: ["mol·L⁻¹", 1000], mmol: ["mol·L⁻¹", 1], "µmol": ["mmol·L⁻¹", 1], nmol: ["µmol·L⁻¹", 1], pmol: ["nmol·L⁻¹", 1] };

const biuret = () => ({
  biuret: true, artS: "des", solute: "protéines", artM: "l’", milieu: "échantillon", lambda: "540",
  grandeur: "rho", unite: "g·L⁻¹",
  lignes: [["0", "0,0", "0,000"], ["1", "2,0", "0,104"], ["2", "4,0", "0,198"], ["3", "6,0", "0,306"], ["4", "8,0", "0,396"], ["5", "10,0", "0,502"]]
    .map(([nom, x, y]) => ({ t: "E", nom, x, y }))
    .concat([["C", "0,325"], ["E1", "0,152"], ["E2", "0,448"]].map(([nom, y]) => ({ t: "I", nom, x: "", y, fictif: true }))),
  titres: { g: "", x: "", y: "" }, modele: "lin", A: "0,325", F: "1", V: "0,50", cs: 3,
  e1: "", e2: "", sr: "", uc: "", Linf: "", Lsup: "", VC: "", metroFictif: false
});

/* =====================  Outils  ===================== */
const $ = id => document.getElementById(id);
const tous = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const lire = s => {
  s = String(s ?? "").replace(/[\s\u00a0\u202f]/g, "").replace(",", ".").replace("−", "-");
  return /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s) ? Number(s) : NaN;
};
const virg = s => String(s).replace(".", ",").replace("-", "−");
const fr = (v, d) => { let s = v.toFixed(d); if (Number(s) === 0) s = s.replace("-", ""); return virg(s); };
const expo = n => String(n).replace(/./g, c => "⁰¹²³⁴⁵⁶⁷⁸⁹"[c] || "⁻");
/* Écriture avec cs chiffres significatifs, puissance de 10 si nécessaire */
function sig(v, cs) {
  if (!isFinite(v)) return "?";
  if (v === 0) return "0";
  const [m, e] = v.toExponential(cs - 1).split("e"), n = Number(e);
  if (n >= -4 && n < cs) return virg(Number(v.toPrecision(cs)).toFixed(cs - 1 - n));
  return virg(m) + " × 10" + expo(n);
}
const nwNum = v => String(Number(v.toPrecision(7)));
const inverse = u => {
  const p = u.split("·");
  return p.length === 1 ? u + "⁻¹" : p[1].replace("⁻¹", "").replace("⁻³", "³") + "·" + p[0] + "⁻¹";
};
function toast(msg) {
  const t = $("toast"); t.textContent = msg; t.classList.add("visible");
  clearTimeout(toast.m); toast.m = setTimeout(() => t.classList.remove("visible"), 3200);
}
const memoire = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }
};
function confirmer(texte) {
  return new Promise(ok => {
    const d = $("dlgOui"); $("ouiTexte").textContent = texte;
    let rep = false;
    $("ouiOk").onclick = () => { rep = true; d.close(); };
    $("ouiNon").onclick = () => d.close();
    d.onclose = () => ok(rep);
    d.showModal();
  });
}
function telecharger(blob, nom) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nom;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
const nomFichier = s => (s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "") || "gamme").slice(0, 60);

/* =====================  État  ===================== */
/* Remet en forme un état venu du stockage : champs manquants ou inconnus remplacés */
function nettoyer(e) {
  const d = biuret();
  if (!e || !Array.isArray(e.lignes)) return d;
  const s = { ...d, ...e, titres: { ...d.titres, ...e.titres } };
  /* Anciennes sauvegardes sans le repère « fictif » : on compare aux valeurs de l'exemple */
  if (s.biuret) s.lignes.forEach(l => { if (l.t === "I" && l.fictif === undefined) l.fictif = d.lignes.some(m => m.t === "I" && m.nom === l.nom && m.y === l.y); });
  if (!GRANDEURS[s.grandeur]) s.grandeur = "rho";
  if (!(s.unite in GRANDEURS[s.grandeur].unites)) s.unite = GRANDEURS[s.grandeur].defaut;
  return s;
}
let E = nettoyer(memoire.get("etalonSTL.courant"));
let eleve = memoire.get("etalonSTL.eleve") === true;
let etapes = memoire.get("etalonSTL.etapes") || [];
const garder = () => memoire.set("etalonSTL.courant", E);

const G = () => GRANDEURS[E.grandeur];
const sol = () => E.solute.trim() || "soluté";
const mil = () => E.milieu.trim() || "milieu";
const not = (ou, sym = G().sym) => `${sym}(${sol()} ; ${ou})`;
/* Même écriture, en couleur : grandeur, analyte, matrice */
const notCoul = (ou, sym = G().sym) => `<span class="gr"><i class="g">${sym}</i>(<span class="a">${esc(sol())}</span> ; <span class="x">${esc(ou)}</span>)</span>`;
const colle = (art, mot) => art + (art.endsWith("’") ? "" : " ") + mot;
const intitule = () => `Dosage ${colle(E.artS, sol())} dans ${colle(E.artM, mil())} à λ = ${E.lambda || "…"} nm`;

/* =====================  Calculs (aucun arrondi intermédiaire)  ===================== */
function regression(pts) {
  const n = pts.length, xm = pts.reduce((s, p) => s + p.x, 0) / n, ym = pts.reduce((s, p) => s + p.y, 0) / n;
  let sxx = 0, sxy = 0, syy = 0, xx = 0, xy = 0;
  for (const p of pts) {
    sxx += (p.x - xm) ** 2; sxy += (p.x - xm) * (p.y - ym); syy += (p.y - ym) ** 2;
    xx += p.x * p.x; xy += p.x * p.y;
  }
  const a = sxy / sxx, r = sxy / Math.sqrt(sxx * syy), ap = xy / xx;
  const sc = pts.reduce((s, p) => s + (p.y - ap * p.x) ** 2, 0);
  return { n, xm, ym, lin: { a, b: ym - a * xm, r, r2: r * r }, prop: { a: ap, b: 0, r, r2: 1 - sc / syy } };
}
function analyser() {
  const pts = [], inc = [], avis = [];
  let mauvais = 0;
  for (const l of E.lignes) {
    const x = lire(l.x), y = lire(l.y);
    if (l.t === "I") { if (!isNaN(y)) inc.push({ nom: l.nom || "?", y }); else if (l.y.trim()) mauvais++; continue; }
    if (isNaN(x) || isNaN(y)) { if (l.x.trim() || l.y.trim()) mauvais++; } else pts.push({ nom: l.nom, x, y });
  }
  if (mauvais) avis.push("Au moins une ligne est incomplète ou contient une valeur non numérique : elle est ignorée.");
  if (pts.length < 3) avis.push("Il faut au moins 3 étalons complets pour tracer la droite.");
  if (pts.some((p, i) => i && p.x < pts[i - 1].x)) avis.push("Les abscisses ne sont pas croissantes : vérifier la saisie. Ne jamais inverser X1 (gamme) et Y1 (absorbance A).");
  if (pts.length > 2 && Math.max(...pts.map(p => p.y)) > 3) avis.push("Absorbance supérieure à 3 : X1 et Y1 sont peut-être inversées.");
  let reg = null;
  if (pts.length >= 3) {
    reg = regression(pts);
    if (!isFinite(reg.lin.a) || !isFinite(reg.lin.r) || reg.lin.a <= 0) {
      reg = null; avis.push("La droite doit être croissante : A augmente avec l’abscisse. Vérifier les valeurs.");
    }
  }
  const R = { pts, inc, avis, reg };
  if (reg) {
    R.mod = reg[E.modele]; R.yMin = Math.min(...pts.map(p => p.y)); R.yMax = Math.max(...pts.map(p => p.y));
    R.xMax = Math.max(...pts.map(p => p.x)); R.xMin = Math.min(...pts.map(p => p.x));
    R.dedans = A => A >= R.yMin && A <= R.yMax;
    R.lire = A => (A - R.mod.b) / R.mod.a;
  }
  return R;
}
const suggererF = (A, max) => [2, 4, 5, 10, 20, 50, 100, 200, 500, 1000].find(f => A / f <= 0.75 * max) || 1000;
/* Lecture complète pour l'absorbance choisie */
function lecture(R) {
  const A = lire(E.A), F = lire(E.F), V = lire(E.V);
  if (!R.reg) return { err: "Compléter d’abord la gamme (onglet Données)." };
  if (isNaN(A)) return { err: "Saisir une absorbance valide, par exemple 0,325." };
  if (!R.dedans(A)) {
    if (A > R.yMax) {
      const f = suggererF(A, R.yMax);
      return { A, hors: true, err: `Hors gamme : A = ${fr(A, 3)} dépasse ${fr(R.yMax, 3)}, l’absorbance de la cuve la plus concentrée. Extrapolation interdite : rien ne prouve que la droite reste valable au-delà. Diluer l’échantillon au 1/${f} (F = ${f}), refaire la mesure (A attendue vers ${fr(A / f, 3)}), puis multiplier par F.` };
    }
    return { A, hors: true, err: `Hors gamme : A = ${fr(A, 3)} est inférieure à ${fr(R.yMin, 3)}, l’absorbance de la cuve 0. Vérifier le zéro et l’échantillon ; ne pas lire la valeur.` };
  }
  if (!(F >= 1)) return { A, err: "Le facteur de dilution F doit être supérieur ou égal à 1." };
  const x = R.lire(A), q = !!G().final, o = { A, F, V, x, q };
  if (q) {
    if (!(V > 0)) return { A, err: "Saisir le volume d’échantillon introduit dans la cuve (mL)." };
    const [u, k] = PAR_LITRE[E.unite];
    o.k = k; o.xe = x / V * k; o.u = u; o.sym = G().final;
  } else { o.xe = x; o.u = E.unite; o.sym = G().sym; }
  o.fin = o.xe * F;
  return o;
}
function rediger(R, o) {
  if (o.err) return o.err;
  const { a, b } = R.mod, prop = E.modele === "prop", s = G().sym, u = E.unite, L = [];
  const ouLu = o.q ? "cuve" : o.F !== 1 ? "solution diluée" : mil();
  const signe = b < 0 ? "+" : "−", bt = fr(Math.abs(b), 6), At = fr(o.A, 3);
  L.push(intitule(), "");
  L.push(`Modèle : A = ${sig(a, 5)} × ${s}` + (prop ? "" : ` ${b < 0 ? "−" : "+"} ${bt}`) + ` ; R² = ${fr(R.mod.r2, 4)}`);
  L.push(`Vérification du domaine : ${fr(R.yMin, 3)} ≤ ${At} ≤ ${fr(R.yMax, 3)}, la lecture est permise.`, "");
  L.push("Équation aux grandeurs :", `${not(ouLu)} = ` + (prop ? "A / a" : "(A − b) / a"));
  L.push(`Équation aux unités (A${prop ? "" : " et b"} sans unité) :`, `${u} = 1 / (${inverse(u)})`);
  L.push("Application numérique :", `${not(ouLu)} = ` + (prop ? At : `(${At} ${signe} ${bt})`) + ` / ${sig(a, 5)} = ${sig(o.x, 5)} ${u}`);
  if (o.q) {
    const ou2 = o.F !== 1 ? "solution diluée" : mil();
    L.push("", "Équation aux grandeurs :", `${not(ou2, o.sym)} = ${not("cuve")} / V(échantillon ; cuve)`);
    L.push("Équation aux unités :", `${o.u} = ` + (o.k === 1 ? `${u} / mL` : `10³ × ${u} / mL`));
    L.push("Application numérique :", `${not(ou2, o.sym)} = ` + (o.k === 1 ? "" : "10³ × ") + `${sig(o.x, 5)} / ${virg(E.V.trim())} = ${sig(o.xe, 5)} ${o.u}`);
  }
  if (o.F !== 1) {
    L.push("", "Équation aux grandeurs :", `${not(mil(), o.sym)} = F × ${not("solution diluée", o.sym)}`);
    L.push("Équation aux unités (F sans unité) :", `${o.u} = ${o.u}`);
    L.push("Application numérique :", `${not(mil(), o.sym)} = ${virg(o.F)} × ${sig(o.xe, 5)} = ${sig(o.fin, 4)} ${o.u}`);
  }
  L.push("", "Résultat :", `${not(mil(), o.sym)} ≈ ${sig(o.fin, E.cs)} ${o.u}`);
  return L.join("\n");
}

/* =====================  Résultat de mesure (aide-mémoire de métrologie, bac STL)  ===================== */
const K_REP = 2.8, K_U = 2;
const auPlus = (a, b) => a <= b + Math.abs(b) * 1e-9;
const symFinalCle = () => ({ n: "c", m: "rho" })[E.grandeur] || E.grandeur;
const uniteFinale = () => G().final ? PAR_LITRE[E.unite][0] : E.unite;
const symFinal = () => G().final || G().sym;
/* Décimales à garder pour U : 2 chiffres significatifs si le premier est 1 à 4, sinon 1 */
function decimalesU(U) {
  const [m, e] = U.toExponential(11).split("e");
  return (Number(m[0]) <= 4 ? 1 : 0) - Number(e);
}
const arrondi = (v, d) => Math.round(Number((v * 10 ** d).toPrecision(12))) / 10 ** d;
/* « (valeur ± U) unité », avec une puissance de 10 si les nombres sont trop petits ou trop grands */
function avecU(v, U, u) {
  const d = decimalesU(U), e = Math.floor(Math.log10(Math.max(Math.abs(v), U)));
  const n = d > 5 || e >= 5 ? e : 0, dd = Math.max(0, d + n);
  const ecrire = x => fr(arrondi(x, d) / 10 ** n, dd);
  return `(${ecrire(v)} ± ${ecrire(U)})${n ? " × 10" + expo(n) : ""} ${u}`;
}
/* Deux nombres à comparer : assez de chiffres pour que leur écart se voie */
function comparer(a, b) {
  let cs = 3; while (cs < 6 && a !== b && sig(a, cs) === sig(b, cs)) cs++;
  return [sig(a, cs), sig(b, cs)];
}
const estC = l => l.t === "I" && l.nom.trim().toUpperCase() === "C";
function essaisChoisis() {
  const l = E.lignes.filter(x => x.t === "I" && !estC(x)), par = n => l.find(x => x.nom === n);
  const un = par(E.e1) || l[0], deux = E.e2 === "—" ? null : par(E.e2) || l.find(x => x !== un);
  return { liste: l, un, deux: deux === un ? null : deux };
}
function resultat(R) {
  const o = { u: uniteFinale(), q: !!G().final, avis: [] };
  if (!R.reg) return { ...o, err: "Compléter d’abord la gamme (onglet Données)." };
  const F = lire(E.F), V = lire(E.V), VC = lire(E.VC), k = o.q ? PAR_LITRE[E.unite][1] : 1;
  const pos = c => { const v = lire(E[c]); return v > 0 ? v : null; };
  const mesurer = (l, vol, f) => {
    const A = lire(l.y);
    if (isNaN(A)) return { nom: l.nom, err: `${l.nom} : absorbance à saisir dans l’onglet Données.` };
    if (!R.dedans(A)) return { nom: l.nom, A, err: `${l.nom} : A = ${fr(A, 3)} est hors gamme, la valeur ne peut pas être lue.${A > R.yMax ? " Diluer." : ""}` };
    const lu = R.lire(A);
    if (o.q && !(vol > 0)) return { nom: l.nom, A, lu, err: `${l.nom} : saisir le volume introduit dans la cuve.` };
    return { nom: l.nom, A, lu, y: (o.q ? lu / vol * k : lu) * f };
  };
  const c = E.lignes.find(estC);
  if (c) {
    o.C = mesurer(c, VC, 1); o.Linf = lire(E.Linf); o.Lsup = lire(E.Lsup);
    if (o.C.err) o.C.avis = o.C.err;
    else if (isNaN(o.Linf) || isNaN(o.Lsup)) o.C.avis = "Saisir les limites du contrôle pour vérifier l’exactitude.";
    else if (o.Linf > o.Lsup) o.C.avis = "La limite inférieure dépasse la limite supérieure : vérifier la saisie.";
    else o.C.ok = auPlus(o.Linf, o.C.y) && auPlus(o.C.y, o.Lsup);
  }
  const ch = essaisChoisis();
  if (!ch.un) return { ...o, err: "Ajouter au moins un essai dans l’onglet Données." };
  if (!(F >= 1)) return { ...o, err: "Le facteur de dilution F doit être supérieur ou égal à 1." };
  o.F = F; o.V = V; o.k = k;
  o.essais = [ch.un, ch.deux].filter(Boolean).map(l => mesurer(l, V, F));
  const mauvais = o.essais.filter(e => e.err);
  if (mauvais.length) return { ...o, err: mauvais.map(e => e.err).join(" ") };
  const y = o.essais.map(e => e.y);
  o.retenue = y.reduce((p, v) => p + v, 0) / y.length;
  o.sr = pos("sr"); o.uc = pos("uc");
  if (y.length === 2) {
    o.ecart = Math.abs(y[0] - y[1]);
    if (o.sr) { o.r = K_REP * o.sr; o.compat = auPlus(o.ecart, o.r); }
  }
  if (o.uc) { o.U = K_U * o.uc; o.texte = avecU(o.retenue, o.U, o.u); }
  o.acceptable = !(o.C && o.C.ok === false) && o.compat !== false;
  o.complet = o.acceptable && (!o.C || o.C.ok === true) && (y.length === 1 || o.compat === true);
  return o;
}
const finale = ou => not(ou, symFinal());
function redigerResultat(o) {
  if (o.err) return o.err;
  const L = [intitule(), ""], s5 = v => sig(v, 5), u = o.u, [e1, e2] = o.essais;
  if (o.C && !o.C.avis) L.push("1. Exactitude (contrôle C)", `Condition : L(inf) ≤ ${finale("C")} ≤ L(sup)`,
    `${virg(E.Linf.trim())} ${u} ; ${s5(o.C.y)} ${u} ; ${virg(E.Lsup.trim())} ${u}`,
    o.C.ok ? "La valeur du contrôle est dans l’intervalle d’acceptabilité : la série est acceptée." : "La valeur du contrôle est hors de l’intervalle d’acceptabilité : toute la série est refusée. Rechercher la cause et recommencer.", "");
  L.push("2. Valeurs mesurées des essais", ...o.essais.map(e => `${finale(e.nom)} = ${s5(e.y)} ${u}`), "");
  if (e2) {
    L.push("3. Compatibilité des deux essais (répétabilité)");
    if (o.r) {
      const [t1, t2] = comparer(o.ecart, o.r);
      L.push("Équations aux grandeurs :", `écart = |${finale(e1.nom)} − ${finale(e2.nom)}| ; r = 2,8 × s(r)`,
        "Équation aux unités (2,8 sans unité) :", `${u} = ${u}`, "Applications numériques :",
        `écart = |${s5(e1.y)} − ${s5(e2.y)}| = ${t1} ${u}`, `r = 2,8 × ${virg(E.sr.trim())} = ${t2} ${u}`,
        o.compat ? "écart ≤ r : les deux valeurs mesurées sont compatibles. La valeur retenue est la moyenne." : "écart > r : les deux valeurs mesurées ne sont pas compatibles. Rechercher la cause et recommencer.");
      L.push(`Moyenne = (${s5(e1.y)} + ${s5(e2.y)}) / 2 = ${s5(o.retenue)} ${u}`, "");
    } else L.push("s(r) est à saisir.", "");
  }
  L.push("4. Incertitude élargie et résultat");
  if (!o.U) L.push("u(c) est à saisir.");
  else {
    L.push("Équation aux grandeurs :", "U = k × u(c), avec k = 2", "Équation aux unités (k sans unité) :", `${u} = ${u}`,
      "Application numérique :", `U = 2 × ${virg(E.uc.trim())} = ${sig(o.U, 3)} ${u}`, "", "Résultat :", `${finale(mil())} = ${o.texte} (k = 2)`);
    if (!o.acceptable) L.push("Ce résultat n’est pas acceptable au sens métrologique : au moins une vérification a échoué.");
    else if (!o.complet) L.push("Résultat provisoire : toutes les vérifications ne sont pas faites.");
  }
  return L.join("\n");
}
function rendreResultat(R) {
  const o = resultat(R), ch = essaisChoisis(), u = o.u;
  const opt = (l, v) => l.map(x => `<option value="${esc(x.nom)}">${esc(x.nom)}</option>`).join("") + v;
  $("resE1").innerHTML = opt(ch.liste, ""); $("resE2").innerHTML = opt(ch.liste.filter(x => x !== ch.un), `<option value="—">aucun (un seul essai)</option>`);
  $("resE1").value = ch.un?.nom ?? ""; $("resE2").value = ch.deux?.nom ?? "—";
  tous(".resU").forEach(e => e.textContent = `(${u})`);
  $("blocResV").hidden = !o.q; $("blocVC").hidden = !o.q || !o.C;
  tous("[data-metro=Linf],[data-metro=Lsup]").forEach(i => i.closest(".champ").hidden = !o.C);
  tous("[data-metro]").forEach(i => { if (i !== document.activeElement) i.value = E[i.dataset.metro]; i.classList.toggle("invalide", !!i.value.trim() && !(lire(i.value) >= 0)); });
  for (const [id, k] of [["resF", "F"], ["resV", "V"]]) if ($(id) !== document.activeElement) $(id).value = E[k];
  $("resFictif").textContent = E.metroFictif ? "Absorbances, s(r), u(c) et limites du contrôle : valeurs fictives pour l’exercice." : "";
  const bloc = (ok, titre, t) => `<div class="note ${ok === false ? "alerte" : ""}"><b>${titre}</b><br>${t}</div>`, H = [], yy = v => `${sig(v, 5)} ${u}`;
  if (o.C) H.push(o.C.avis ? bloc(undefined, "1. Contrôle C", esc(o.C.avis) + (o.C.y !== undefined && !eleve ? `<br>${esc(finale("C"))} = ${yy(o.C.y)}` : ""))
    : eleve ? bloc(undefined, "1. Contrôle C", "Comparer la valeur lue pour C aux deux limites : L<sub>inf</sub> ≤ valeur ≤ L<sub>sup</sub> ?")
    : bloc(o.C.ok, "1. Contrôle C : " + (o.C.ok ? "conforme" : "non conforme"), `${esc(finale("C"))} = ${yy(o.C.y)}, intervalle [${virg(E.Linf)} ; ${virg(E.Lsup)}] ${u}. ` + (o.C.ok ? "La série est acceptée." : "Toute la série est refusée : rechercher la cause et recommencer.")));
  if (o.err) H.push(bloc(false, "2. Essais", esc(o.err)));
  else {
    const vals = o.essais.map(e => `${esc(finale(e.nom))} = ${eleve ? "•••" : yy(e.y)}`).join("<br>");
    if (o.essais.length === 1) H.push(bloc(undefined, "2. Un seul essai", vals + "<br>Pas de vérification de la répétabilité : la valeur retenue est celle de l’essai."));
    else if (eleve) H.push(bloc(undefined, "2. Compatibilité", vals + "<br>Calculer l’écart et r = 2,8 × s<sub>r</sub>, puis comparer."));
    else if (!o.r) H.push(bloc(undefined, "2. Compatibilité", vals + `<br>Écart = ${sig(o.ecart, 3)} ${u}. Saisir s<sub>r</sub> pour le comparer à la limite de répétabilité r = 2,8 × s<sub>r</sub>.`));
    else { const [t1, t2] = comparer(o.ecart, o.r); H.push(bloc(o.compat, "2. Essais " + (o.compat ? "compatibles" : "non compatibles"), vals + `<br>Écart = ${t1} ${u} ${o.compat ? "≤" : ">"} r = ${t2} ${u}. ` + (o.compat ? `Valeur retenue, la moyenne : ${yy(o.retenue)}.` : "Vérifier que les deux essais portent sur le même échantillon, rechercher la cause et recommencer."))); }
    if (!o.U) H.push(bloc(undefined, "3. Résultat", "Saisir u<sub>c</sub> pour calculer l’incertitude élargie U = 2 × u<sub>c</sub>."));
    else if (eleve) H.push(bloc(undefined, "3. Résultat", "Calculer U = 2 × u<sub>c</sub>, l’arrondir, puis écrire (valeur retenue ± U) avec l’unité."));
    else H.push(`<div class="lecture"><small>${esc(finale(mil()))}</small><b id="resFinal">${o.texte}</b><small>k = 2, niveau de confiance d’environ 95 %</small></div>` +
      (!o.acceptable ? `<div class="note alerte">Résultat non acceptable au sens métrologique : au moins une vérification a échoué.</div>` : !o.complet ? `<div class="note">Résultat provisoire : toutes les vérifications ne sont pas faites.</div>` : ""));
  }
  $("resVerdicts").innerHTML = H.join("");
  $("resRedac").textContent = eleve ? "Rédaction masquée en mode Élève." : redigerResultat(o);
  $("btnCopierRes").disabled = eleve || !!o.err;
  const m = v => eleve ? "•••" : nwNum(v), et = [];
  if (!o.err) {
    const ligne = (t, f, x) => `<li>${t}<div class="touches num">${f} = ${x}</div></li>`;
    et.push(`<li>Pour chaque essai, trouver X avec « Prédiction sachant Y » (onglet NumWorks)${o.C ? ", sans oublier C" : ""}.</li>`);
    const suite = o.essais.filter(() => o.q || o.F !== 1);
    for (const e of suite) et.push(ligne(`Passer à l’échantillon : ${esc(finale(e.nom))}`, m(e.lu) + (o.q ? `/${nwNum(o.V)}` : "") + (o.k !== 1 ? `×${o.k}` : "") + (o.F !== 1 ? `×${nwNum(o.F)}` : ""), m(e.y)));
    if (o.essais.length === 2) {
      const [g, p] = o.essais.map(e => e.y).sort((a, b) => b - a);
      et.push(ligne("Écart : la plus grande valeur moins la plus petite", `${m(g)}−${m(p)}`, m(o.ecart)));
      if (o.sr) et.push(ligne("Limite de répétabilité r", `2.8×${nwNum(o.sr)}`, m(o.r)));
      et.push(ligne("Si écart ≤ r : moyenne", `(${m(g)}+${m(p)})/2`, m(o.retenue)));
    }
    if (o.uc) et.push(ligne("Incertitude élargie U", `2×${nwNum(o.uc)}`, m(o.U)));
    et.push("<li>Arrondir U, puis la valeur retenue à la même décimale.</li>");
  }
  $("resNW").innerHTML = o.err ? `<div class="note alerte">${esc(o.err)}</div>` : `<ol class="liste">${et.join("")}</ol>`;
}

/* =====================  Graphiques SVG  ===================== */
const NS = "http://www.w3.org/2000/svg";
function pinceau(svg, W, H) {
  svg.innerHTML = ""; svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("role", "img");
  svg.setAttribute("font-family", "Arial, Helvetica, sans-serif");
  return (tag, attrs, texte) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (texte !== undefined) e.textContent = texte;
    svg.appendChild(e); return e;
  };
}
function pas(max, n = 5) {
  const b = 10 ** Math.floor(Math.log10(max / n)), r = max / n / b;
  return b * (r > 5 ? 10 : r > 2 ? 5 : r > 1 ? 2 : 1);
}
const grad = (v, p) => {
  if (v === 0) return "0";
  const d = Math.max(0, -Math.floor(Math.log10(p) + 1e-9));
  return d > 4 || Math.abs(v) >= 1e5 ? sig(v, 2) : fr(v, d);
};
const ajuster = (e, max) => { const l = e.getComputedTextLength(); if (l > max) e.setAttribute("font-size", parseFloat(e.getAttribute("font-size")) * max / l); };

function tracer(svg, R) {
  const W = 360, H = 300, g = 52, d = 14, h = 46, bas = 46, el = pinceau(svg, W, H);
  svg.setAttribute("aria-label", "Droite d’étalonnage : " + intitule());
  /* Sans droite calculable : axes, titres et points déjà saisis */
  const xMax = Math.max(0, ...R.pts.map(p => p.x)) || 10, yMax = Math.max(0, ...R.pts.map(p => p.y)) || 1;
  const xT = xMax * 1.1, yT = yMax * 1.1;
  const X = v => g + v / xT * (W - g - d), Y = v => H - bas - v / yT * (H - bas - h);
  const id = "h-" + svg.id;
  el("defs", {}).innerHTML = `<pattern id="${id}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#D96B27" stroke-width="1.2" opacity=".35"/></pattern>`;
  if (R.reg) el("rect", { x: X(0), y: Y(yT), width: X(R.xMax) - X(0), height: Y(0) - Y(yT), fill: "#1D7874", opacity: .05 });
  if (R.reg) el("rect", { x: X(R.xMax), y: Y(yT), width: X(xT) - X(R.xMax), height: Y(0) - Y(yT), fill: `url(#${id})` });
  const px = pas(xMax), py = pas(yMax, 6);
  for (let v = 0; v <= xT + px * 1e-6; v += px) {
    el("line", { x1: X(v), y1: Y(0), x2: X(v), y2: Y(yT), stroke: "#E3EAED" });
    el("text", { x: X(v), y: Y(0) + 15, "text-anchor": "middle", "font-size": 10, fill: "#5B6B72" }, grad(v, px));
  }
  for (let v = 0; v <= yT + py * 1e-6; v += py) {
    el("line", { x1: X(0), y1: Y(v), x2: X(xT), y2: Y(v), stroke: "#E3EAED" });
    el("text", { x: X(0) - 6, y: Y(v) + 3, "text-anchor": "end", "font-size": 10, fill: "#5B6B72" }, grad(v, py));
  }
  el("path", { d: `M${X(0)} ${Y(yT)}V${Y(0)}H${X(xT)}`, stroke: "#5B6B72", fill: "none" });
  const xh = (X(xMax) + X(xT)) / 2 + 3, yh = (Y(0) + Y(yT)) / 2;
  if (R.reg) el("text", { x: xh, y: yh, "text-anchor": "middle", "font-size": 8.5, fill: "#A84C12", "font-weight": 700, transform: `rotate(-90 ${xh} ${yh})` }, "Hors gamme — extrapolation interdite");
  titrer(el, W, H, Y(0), Y(yT));
  if (!R.reg) {
    el("text", { x: (X(0) + X(xT)) / 2, y: Y(yT) + 16, "text-anchor": "middle", "font-size": 10.5, fill: "#A84C12" }, R.pts.length < 3 ? "3 étalons au moins pour tracer la droite" : "Droite non tracée : vérifier les valeurs");
  } else el("line", { x1: X(R.xMin), y1: Y(R.mod.a * R.xMin + R.mod.b), x2: X(R.xMax), y2: Y(R.mod.a * R.xMax + R.mod.b), stroke: "#0F4C5C", "stroke-width": 2 });
  const lus = eleve || !R.reg ? [] : R.inc.filter(i => R.dedans(i.y)).map(i => ({ ...i, x: R.lire(i.y) }));
  let der = -99;
  for (const e of [...lus].sort((p, q) => p.x - q.x)) {
    el("polyline", { points: `${X(0)},${Y(e.y)} ${X(e.x)},${Y(e.y)} ${X(e.x)},${Y(0)}`, fill: "none", stroke: "#D96B27", "stroke-width": 1.3, "stroke-dasharray": "5 4" });
    if (X(e.x) - der > 30) { el("text", { x: X(e.x) + 3, y: Y(0) - 5, "font-size": 9, fill: "#A84C12", "font-weight": 700 }, sig(e.x, 3)); der = X(e.x); }
  }
  for (const p of R.pts) {
    const res = !R.reg ? 0 : p.y - (R.mod.a * p.x + R.mod.b);
    el("circle", { cx: X(p.x), cy: Y(p.y), r: 4.5, fill: "#1D7874", stroke: "#fff", "stroke-width": 1.5, "data-bulle": `Cuve ${p.nom} : ${G().sym} = ${virg(p.x)} ${E.unite} ; A = ${fr(p.y, 3)}` + (eleve || !R.reg ? "" : ` ; résidu = ${res >= 0 ? "+" : ""}${fr(res, 4)}`) });
    el("text", { x: X(p.x) - 4, y: Y(p.y) - 8, "text-anchor": "end", "font-size": 9, fill: "#1D7874", stroke: "#fff", "stroke-width": 2.5, "paint-order": "stroke" }, p.nom);
  }
  for (const e of lus) {
    el("circle", { cx: X(e.x), cy: Y(e.y), r: 5, fill: "#D96B27", stroke: "#fff", "stroke-width": 1.5, "data-bulle": `${e.nom} : A = ${fr(e.y, 3)} ; ${not(e.nom)} = ${sig(e.x, 3)} ${E.unite}` });
    el("text", { x: X(e.x) + 7, y: Y(e.y) + 14, "font-size": 9.5, fill: "#A84C12", "font-weight": 700 }, e.nom);
  }
}
/* Titres saisis par l'élève */
function titrer(el, W, H, y0, y1, suffixe = "") {
  const T = E.titres, st = v => v ? { fill: "#1B2A30", "font-weight": 700 } : { fill: "#7C8B92", "font-style": "italic" };
  const lignes = [""];
  for (const m of ((T.g.trim() || "Titre du graphique ?") + suffixe).split(/\s+/)) {
    const der = lignes[lignes.length - 1];
    if (der && (der + " " + m).length > 48 && lignes.length < 2) lignes.push(m); else lignes[lignes.length - 1] = der ? der + " " + m : m;
  }
  lignes.forEach((l, i) => ajuster(el("text", { x: W / 2, y: 15 + i * 14, "text-anchor": "middle", "font-size": 12, ...st(T.g.trim()) }, l), W - 8));
  ajuster(el("text", { x: W / 2, y: H - 8, "text-anchor": "middle", "font-size": 10.5, ...st(T.x.trim()) }, T.x.trim() || "Titre de l’axe des abscisses ?"), W - 8);
  if (suffixe) return;
  const yc = (y0 + y1) / 2;
  ajuster(el("text", { x: 13, y: yc, "text-anchor": "middle", "font-size": 10.5, transform: `rotate(-90 13 ${yc})`, ...st(T.y.trim()) }, T.y.trim() || "Titre de l’axe des ordonnées ?"), y0 - y1 + 40);
}
function tracerResidus(svg, R) {
  const W = 360, H = 210, el = pinceau(svg, W, H);
  if (!R.reg || eleve) { el("text", { x: W / 2, y: 100, "text-anchor": "middle", "font-size": 12, fill: "#5B6B72" }, eleve ? "Masqué en mode Élève" : "Gamme à compléter"); return; }
  const res = R.pts.map(p => ({ ...p, e: p.y - R.mod.a * p.x - R.mod.b }));
  const m = Math.max(1e-6, ...res.map(p => Math.abs(p.e))) * 1.35, xT = R.xMax * 1.1;
  const X = v => 52 + v / xT * 294, Y = v => 105 - v / m * 62;
  svg.setAttribute("aria-label", "Graphique des résidus");
  titrer(el, W, H, 0, 0, " — résidus");
  for (const v of [-m / 1.35, 0, m / 1.35]) {
    el("line", { x1: 52, x2: 346, y1: Y(v), y2: Y(v), stroke: v ? "#E3EAED" : "#0F4C5C", "stroke-width": v ? 1 : 1.6 });
    el("text", { x: 47, y: Y(v) + 3, "text-anchor": "end", "font-size": 9, fill: "#5B6B72" }, v ? fr(v, 4) : "0");
  }
  const px = pas(R.xMax);
  for (let v = 0; v <= xT; v += px) el("text", { x: X(v), y: 184, "text-anchor": "middle", "font-size": 9, fill: "#5B6B72" }, grad(v, px));
  for (const p of res) {
    el("line", { x1: X(p.x), x2: X(p.x), y1: Y(0), y2: Y(p.e), stroke: "#1D7874", "stroke-width": 1.4 });
    el("circle", { cx: X(p.x), cy: Y(p.e), r: 4.5, fill: "#1D7874", stroke: "#fff", "stroke-width": 1.5, "data-bulle": `Cuve ${p.nom} : résidu = ${p.e >= 0 ? "+" : ""}${fr(p.e, 4)}` });
  }
}
async function exporterImage() {
  const R = analyser();
  if (!R.reg) return toast("Compléter d’abord la gamme.");
  try {
    const blob = await enBlob(await imageGraphe(R), "image/png"), vides = Object.values(E.titres).some(t => !t.trim());
    await livrer(blob, nomFichier("graphique " + sol() + " " + E.lambda + "nm") + ".png", vides ? "Image enregistrée. Attention : un titre est encore vide." : "Image enregistrée.");
  } catch { toast("L’image n’a pas pu être créée."); }
}

/* =====================  Export des résultats : PDF, Word ou Excel  ===================== */
/* Contenu commun aux deux formats. Dans g, n, d et s, *x* met un symbole de grandeur en italique. */
function compteRendu(R, nom, classe) {
  const u = E.unite, s = G().sym, D = [], qui = [nom && "Nom : " + nom, classe && "Classe : " + classe, "Date : " + new Date().toLocaleDateString("fr-FR")].filter(Boolean);
  const h = t => D.push({ t: "h2", x: t }), h3 = t => D.push({ t: "h3", x: t }), p = x => D.push({ t: "p", x, suivi: / :$/.test(x) });
  const f = (g, n, d, s = "") => D.push({ t: "frac", g, n, d, s });
  const it = t => t.replace(/\*/g, "").replace(/^./, "*$&*");
  D.push({ t: "h1", x: intitule() }, { t: "p", x: qui.join("     ") });
  h("1. Tableau des valeurs de mesure");
  D.push({ t: "table", tete: ["Cuve", `${not("cuve")} (${u})`, "Absorbance A"], lignes: E.lignes.filter(l => l.x.trim() || l.y.trim()).map(l => {
    const A = lire(l.y), lu = l.t === "I" && R.reg && !isNaN(A) && R.dedans(A);
    return [l.nom, l.t === "E" ? virg(l.x) : eleve || isNaN(A) || !R.reg ? "à déterminer" : lu ? sig(R.lire(A), 5) : "hors gamme", virg(l.y)];
  }) });
  if (mentionFictive()) p(mentionFictive());
  h("2. Droite d’étalonnage"); D.push({ t: "img" });
  if (R.reg && !eleve) p(`Modèle ${E.modele === "prop" ? "proportionnel" : "linéaire"} : ${equation(R)} ; R² = ${fr(R.mod.r2, 4)}`);
  R.avis.forEach(p);
  const o = resultat(R);
  h("3. Lecture des valeurs");
  if (eleve) { p("Équations et calculs à compléter :"); D.push({ t: "vide", n: 7 }); }
  else if (!R.reg) p(o.err);
  else {
    const { a, b } = R.mod, prop = E.modele === "prop", tout = [o.C, ...(o.essais || [])].filter(Boolean), lus = tout.filter(e => e.lu !== undefined);
    p(`Domaine : la lecture est permise si ${fr(R.yMin, 3)} ≤ A ≤ ${fr(R.yMax, 3)}.`);
    p("Équation aux grandeurs :"); f(it(not("cuve")) + " = ", prop ? "*A*" : "*A* − *b*", "*a*");
    p(`Équation aux unités (A${prop ? "" : " et b"} sans unité) :`); f(u + " = ", "1", inverse(u));
    if (lus.length) p(lus.length > 1 ? "Applications numériques :" : "Application numérique :");
    for (const e of lus) f(`${e.nom} : ${it(not("cuve"))} = `, fr(e.A, 3) + (prop ? "" : ` ${b < 0 ? "+" : "−"} ${fr(Math.abs(b), 6)}`), sig(a, 5), ` = ${sig(e.lu, 5)} ${u}`);
    tout.filter(e => e.lu === undefined).forEach(e => p(e.err));
    const vus = lus.filter(e => e.y !== undefined), avecF = o.F !== undefined && o.F !== 1;
    if (vus.length && (o.q || avecF)) {
      const dix = o.q && o.k !== 1 ? "10³ × " : "", par = avecF ? " × *F*" : "", v = e => e === o.C ? E.VC : E.V;
      h3("Passage de la cuve à l’échantillon");
      p("Équation aux grandeurs :");
      if (o.q) f(it(finale(mil())) + " = ", it(not("cuve")), "*V*(échantillon ; cuve)", par);
      else p(`${finale(mil())} = ${not("cuve")} × F`);
      p(`Équation aux unités${avecF ? " (F sans unité)" : ""} :`);
      if (o.q) f(`${o.u} = ${dix}`, u, "mL"); else p(`${o.u} = ${u}`);
      p("Applications numériques :");
      for (const e of vus) {
        if (e === o.C && !o.q) continue;
        const x = e !== o.C && avecF ? ` × ${virg(o.F)}` : "", fin = ` = ${sig(e.y, 5)} ${o.u}`;
        if (o.q) f(`${it(finale(e.nom))} = ${dix}`, sig(e.lu, 5), virg(v(e).trim()), x + fin); else p(`${finale(e.nom)} = ${sig(e.lu, 5)}${x}${fin}`);
      }
    }
  }
  h("4. Résultat de mesure");
  if (E.metroFictif) p("Absorbances, s(r), u(c) et limites du contrôle : valeurs fictives pour l’exercice.");
  if (eleve) { p("Vérifications, incertitude élargie et résultat à compléter :"); D.push({ t: "vide", n: 9 }); }
  else if (o.err) p(o.err);
  else {
    let fin = false;
    for (const l of redigerResultat(o).split("\n").slice(2)) {
      const m = l.match(/^(Moyenne = )\((.+)\) \/ 2( = .+)$/);
      if (m) f(m[1], m[2], "2", m[3]);
      else if (/^\d\. /.test(l)) h3(l.slice(3));
      else if (l === "Résultat :") { fin = true; D[D.length - 1].suivi = true; }
      else if (fin) { D.push({ t: "res", x: l }); fin = false; }
      else if (l) p(l);
    }
    if (o.C?.avis) p("Contrôle C : " + o.C.avis);
  }
  return D;
}
const morceaux = x => x.split("*").map((t, i) => ({ t, i: i % 2 === 1 })).filter(m => m.t);

/* Graphe seul, dessiné hors de l'écran : les titres s'ajustent même si l'onglet Courbe est fermé */
async function imageGraphe(R) {
  const W = 360, H = 300, k = 4, svg = document.createElementNS(NS, "svg");
  svg.id = "gExport"; svg.setAttribute("style", `position:absolute;left:-9999px;top:0;width:${W}px;height:${H}px`);
  document.body.append(svg);
  try { tracer(svg, R); } finally { svg.remove(); }
  svg.removeAttribute("style"); svg.setAttribute("xmlns", NS); svg.setAttribute("width", W * k); svg.setAttribute("height", H * k);
  const img = new Image();
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(svg));
  await img.decode();
  const cv = document.createElement("canvas"); cv.width = W * k; cv.height = H * k;
  const cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0, cv.width, cv.height);
  return cv;
}
const enBlob = (cv, type, q) => new Promise((ok, non) => cv.toBlob(b => b ? ok(b) : non(new Error("image")), type, q));
/* Téléphone : feuille de partage (Fichiers, mail…). Ordinateur : téléchargement. */
async function livrer(blob, nom, msg) {
  const f = new File([blob], nom, { type: blob.type });
  if (matchMedia("(pointer:coarse)").matches && navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === "AbortError") return; }
  }
  telecharger(blob, nom); toast(msg);
}

/* ---- PDF : pages A4 dessinées puis assemblées ---- */
function pagesA4(D, graphe) {
  const W = 794, H = 1123, M = 60, L = W - 2 * M, k = 2.5, pages = [], P = "Arial, Helvetica, sans-serif";
  let c, y;
  const page = () => {
    const cv = document.createElement("canvas"); cv.width = W * k; cv.height = H * k; pages.push(cv);
    c = cv.getContext("2d"); c.scale(k, k); c.fillStyle = "#fff"; c.fillRect(0, 0, W, H); c.textBaseline = "alphabetic"; y = M;
  };
  const S = { h1: [20, 700, "#0F4C5C", 26, 0, 8], h2: [16, 700, "#0F4C5C", 21, 14, 6], h3: [14, 700, "#1D7874", 19, 8, 3], p: [14, 400, "#1B2A30", 19, 0, 4], res: [16, 700, "#1B2A30", 22, 8, 8] };
  const police = (t, w, i) => c.font = `${i ? "italic " : ""}${w} ${t}px ${P}`;
  const couper = (x, max) => {
    const r = [""];
    for (let m of x.split(" ")) {
      const n = r.length - 1, essai = r[n] ? r[n] + " " + m : r[n] === "" && !m ? " " : m;
      if (c.measureText(essai).width <= max) { r[n] = essai; continue; }
      if (r[n]) r.push("");
      for (const l of m) { if (c.measureText(r[r.length - 1] + l).width > max) r.push(""); r[r.length - 1] += l; }
    }
    return r;
  };
  const large = (x, t) => morceaux(x).reduce((s, m) => { police(t, 400, m.i); return s + c.measureText(m.t).width; }, 0);
  const ecrire = (x, X, Y, t) => { for (const m of morceaux(x)) { police(t, 400, m.i); c.fillText(m.t, X, Y); X += c.measureText(m.t).width; } return X; };
  /* Fraction trop large : police réduite pour tenir sur la ligne */
  const taille = b => { const l = t => large(b.g, t) + Math.max(large(b.n, t), large(b.d, t)) + 8 + large(b.s, t); return Math.max(7, Math.min(14, Math.floor(140 * (L - 20) / l(14)) / 10)); };
  const col = [.18, .47, .35].map(v => v * L), rang = 22;
  const haut = b => {
    if (S[b.t]) { const [t, w, , i, av, ap] = S[b.t]; police(t, w); return av + couper(b.x, L - (b.t === "res" ? 24 : 0)).length * i + ap + (b.t === "res" ? 12 : 0); }
    return b.t === "frac" ? 44 : b.t === "img" ? 375 : b.t === "vide" ? b.n * 26 + 8 : (b.lignes.length + 1) * rang + 10;
  };
  page();
  D.forEach((b, i) => {
    let besoin = haut(b);
    for (let j = i; D[j + 1] && (/^h/.test(D[j].t) || D[j].suivi); j++) besoin += D[j + 1].t === "table" ? rang * 3 : haut(D[j + 1]);
    if (b.t === "table") besoin = Math.min(besoin, rang * 3);
    if (y > M && y + besoin > H - M) page();
    const h = haut(b), y0 = y;
    if (S[b.t]) {
      const [t, w, coul, inter, av] = S[b.t], res = b.t === "res"; police(t, w);
      const l = couper(b.x, L - (res ? 24 : 0)); y += av;
      if (res) { c.fillStyle = "#EAF4F3"; c.fillRect(M, y, L, l.length * inter + 12); y += 6; }
      c.fillStyle = coul; l.forEach((x, n) => c.fillText(x, M + (res ? 12 : 0), y + (n + .78) * inter));
    } else if (b.t === "frac") {
      const t = taille(b), m = y + 21; c.fillStyle = c.strokeStyle = "#1B2A30";
      let X = ecrire(b.g, M + 20, m + t * .35, t); const ln = large(b.n, t), ld = large(b.d, t), l = Math.max(ln, ld) + 8;
      ecrire(b.n, X + (l - ln) / 2, m - 6, t); ecrire(b.d, X + (l - ld) / 2, m + t + 2, t);
      c.lineWidth = 1; c.beginPath(); c.moveTo(X, m); c.lineTo(X + l, m); c.stroke();
      ecrire(b.s, X + l, m + t * .35, t);
    } else if (b.t === "img") c.drawImage(graphe, (W - 438) / 2, y + 2, 438, 365);
    else if (b.t === "vide") {
      c.strokeStyle = "#7C8B92"; c.lineWidth = 1; c.setLineDash([1, 3]);
      for (let n = 1; n <= b.n; n++) { c.beginPath(); c.moveTo(M, y + n * 26); c.lineTo(W - M, y + n * 26); c.stroke(); }
      c.setLineDash([]);
    } else {
      const ligne = (r, tete) => {
        let X = M;
        r.forEach((x, n) => {
          c.fillStyle = tete ? "#E3EEF0" : "#fff"; c.fillRect(X, y, col[n], rang); c.strokeStyle = "#7C8B92"; c.lineWidth = .8; c.strokeRect(X, y, col[n], rang);
          c.fillStyle = "#1B2A30"; let t = 13; police(t, tete ? 700 : 400); while (t > 7 && c.measureText(x).width > col[n] - 10) police(--t, tete ? 700 : 400);
          c.textAlign = "center"; c.fillText(x, X + col[n] / 2, y + 15.5); c.textAlign = "left"; X += col[n];
        });
        y += rang;
      };
      ligne(b.tete, true);
      for (const r of b.lignes) { if (y + rang > H - M) { page(); ligne(b.tete, true); } ligne(r); }
      y += 10; return;
    }
    y = y0 + h;
  });
  pages.forEach((cv, i) => { c = cv.getContext("2d"); police(11, 400); c.fillStyle = "#5B6B72"; c.textAlign = "right"; c.fillText(`Page ${i + 1} / ${pages.length}`, W - M, H - 28); });
  return pages;
}
async function versPDF(D, graphe, titre) {
  const T = new TextEncoder(), bouts = [], pos = []; let n = 0;
  const ajout = x => { const o = typeof x === "string" ? T.encode(x) : x; bouts.push(o); n += o.length; };
  const objet = (i, ...x) => { pos[i] = n; ajout(`${i} 0 obj\n`); x.forEach(ajout); ajout("\nendobj\n"); };
  const pages = pagesA4(D, graphe), hex = "FEFF" + [...Array(titre.length).keys()].map(i => titre.charCodeAt(i).toString(16).padStart(4, "0")).join("");
  ajout("%PDF-1.4\n"); ajout(new Uint8Array([37, 226, 227, 207, 211, 10]));
  objet(1, "<</Type/Catalog/Pages 2 0 R/Lang(fr-FR)>>");
  objet(2, `<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${4 + i * 3} 0 R`).join(" ")}]>>`);
  objet(3, `<</Title<${hex}>>>`);
  for (const [i, cv] of pages.entries()) {
    const jpg = new Uint8Array(await (await enBlob(cv, "image/jpeg", .9)).arrayBuffer()), k = 4 + i * 3, dessin = "q 595.28 0 0 841.89 0 0 cm /I Do Q";
    objet(k, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I ${k + 2} 0 R>>>>/Contents ${k + 1} 0 R>>`);
    objet(k + 1, `<</Length ${dessin.length}>>stream\n${dessin}\nendstream`);
    objet(k + 2, `<</Type/XObject/Subtype/Image/Width ${cv.width}/Height ${cv.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>stream\n`, jpg, "\nendstream");
    cv.width = cv.height = 0; /* libère la mémoire sur téléphone */
  }
  const x = n;
  ajout(`xref\n0 ${pos.length}\n0000000000 65535 f \n${pos.slice(1).map(p => String(p).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<</Size ${pos.length}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${x}\n%%EOF\n`);
  return new Blob(bouts, { type: "application/pdf" });
}

/* ---- Word : fichier .docx (compatible Word 2007), modifiable, équations natives ---- */
const TABLE_CRC = Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
function zipper(fichiers, type) {
  const T = new TextEncoder(), bouts = [], index = []; let pos = 0;
  const bloc = (...v) => { const b = new DataView(new ArrayBuffer(v.reduce((s, [t]) => s + t, 0))); let i = 0; for (const [t, x] of v) { t === 2 ? b.setUint16(i, x, true) : b.setUint32(i, x, true); i += t; } return new Uint8Array(b.buffer); };
  for (const [nom, contenu] of fichiers) {
    const n = T.encode(nom), d = typeof contenu === "string" ? T.encode(contenu) : contenu;
    let crc = 0xFFFFFFFF; for (const o of d) crc = TABLE_CRC[(crc ^ o) & 255] ^ crc >>> 8; crc = (crc ^ 0xFFFFFFFF) >>> 0;
    const commun = [[2, 20], [2, 0], [2, 0], [2, 0], [2, 0x5C21], [4, crc], [4, d.length], [4, d.length], [2, n.length], [2, 0]];
    index.push(bloc([4, 0x02014B50], [2, 20], ...commun, [2, 0], [2, 0], [2, 0], [4, 0], [4, pos]), n);
    const tete = bloc([4, 0x04034B50], ...commun);
    bouts.push(tete, n, d); pos += tete.length + n.length + d.length;
  }
  const t = index.reduce((s, x) => s + x.length, 0);
  return new Blob([...bouts, ...index, bloc([4, 0x06054B50], [2, 0], [2, 0], [2, fichiers.length], [2, fichiers.length], [4, t], [4, pos], [2, 0])], { type });
}
async function versDOCX(D, graphe, titre) {
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', O = "http://schemas.openxmlformats.org/", W = `xmlns:w="${O}wordprocessingml/2006/main"`, R = O + "officeDocument/2006/relationships", CT = "application/vnd.openxmlformats-officedocument.wordprocessingml.";
  const x = s => esc(s).replace(/&#39;/g, "'"), run = (t, pr = "") => `<w:r>${pr && `<w:rPr>${pr}</w:rPr>`}<w:t xml:space="preserve">${x(t)}</w:t></w:r>`;
  const par = (t, st, pr = "") => `<w:p><w:pPr>${st ? `<w:pStyle w:val="${st}"/>` : ""}${pr}</w:pPr>${t}</w:p>`;
  const mr = (t, i) => t && `<m:r>${i ? "" : "<m:rPr><m:nor/></m:rPr>"}<w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/>${i ? "<w:i/>" : ""}</w:rPr><m:t xml:space="preserve">${x(t)}</m:t></m:r>`;
  /* Parenthèses natives : LibreOffice affiche « \( » si elles sont dans le texte */
  const math = s => morceaux(s).map(m => m.i ? mr(m.t, true) : m.t.split(/\(([^()]*)\)/).map((t, n) => n % 2 ? `<m:d><m:dPr><m:begChr m:val="("/><m:endChr m:val=")"/></m:dPr><m:e>${mr(t)}</m:e></m:d>` : mr(t)).join("")).join("");
  const col = [1700, 4500, 3438], cel = (t, i, tete) => `<w:tc><w:tcPr><w:tcW w:w="${col[i]}" w:type="dxa"/>${tete ? '<w:shd w:val="clear" w:color="auto" w:fill="E3EEF0"/>' : ""}<w:vAlign w:val="center"/></w:tcPr>${par(run(t, tete ? "<w:b/>" : ""), "", '<w:spacing w:before="40" w:after="40"/><w:jc w:val="center"/>')}</w:tc>`;
  const rang = (r, tete) => `<w:tr><w:trPr><w:cantSplit/>${tete ? "<w:tblHeader/>" : ""}</w:trPr>${r.map((t, i) => cel(t, i, tete)).join("")}</w:tr>`;
  const bord = ["top", "left", "bottom", "right", "insideH", "insideV"].map(b => `<w:${b} w:val="single" w:sz="4" w:space="0" w:color="7C8B92"/>`).join("");
  const cx = 4104000, cy = 3420000, faire = {
    h1: b => par(run(b.x), "Titre"), h2: b => par(run(b.x), "Heading1"), h3: b => par(run(b.x), "Heading2"), res: b => par(run(b.x), "Resultat"),
    p: b => par(run(b.x), "", b.suivi ? "<w:keepNext/>" : ""),
    frac: b => par(`<m:oMathPara><m:oMathParaPr><m:jc m:val="left"/></m:oMathParaPr><m:oMath>${math(b.g)}<m:f><m:num>${math(b.n)}</m:num><m:den>${math(b.d)}</m:den></m:f>${math(b.s)}</m:oMath></m:oMathPara>`, "", '<w:ind w:left="284"/>'),
    vide: b => par('<w:r><w:tab/></w:r>', "", '<w:tabs><w:tab w:val="right" w:leader="dot" w:pos="9638"/></w:tabs><w:spacing w:before="120" w:after="120"/>').repeat(b.n),
    table: b => `<w:tbl><w:tblPr><w:tblW w:w="9638" w:type="dxa"/><w:tblBorders>${bord}</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${col.map(v => `<w:gridCol w:w="${v}"/>`).join("")}</w:tblGrid>${rang(b.tete, true)}${b.lignes.map(r => rang(r)).join("")}</w:tbl>` + par("", "", '<w:spacing w:before="0" w:after="60"/>'),
    img: () => par(`<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="1" name="Graphe" descr="${esc("Droite d’étalonnage : " + intitule())}"/><a:graphic><a:graphicData uri="${O}drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="1" name="graphe.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId3"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`, "", '<w:jc w:val="center"/>')
  };
  const doc = `${X}<w:document ${W} xmlns:r="${R}" xmlns:m="${O}officeDocument/2006/math" xmlns:wp="${O}drawingml/2006/wordprocessingDrawing" xmlns:a="${O}drawingml/2006/main" xmlns:pic="${O}drawingml/2006/picture"><w:body>${D.map(b => faire[b.t](b)).join("")}<w:sectPr><w:footerReference w:type="default" r:id="rId2"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="907" w:right="1134" w:bottom="964" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const st = (id, nom, ppr, rpr, def = "") => `<w:style w:type="paragraph"${def} w:styleId="${id}"><w:name w:val="${nom}"/>${def ? "" : '<w:basedOn w:val="Normal"/><w:next w:val="Normal"/>'}<w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
  const gras = (t, c) => `<w:b/><w:color w:val="${c}"/><w:sz w:val="${t}"/><w:szCs w:val="${t}"/>`;
  const styles = `${X}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="fr-FR"/></w:rPr></w:rPrDefault></w:docDefaults>`
    + st("Normal", "Normal", '<w:spacing w:before="0" w:after="60"/>', "", ' w:default="1"') + st("Titre", "Title", '<w:keepNext/><w:spacing w:before="0" w:after="120"/>', gras(32, "0F4C5C"))
    + st("Heading1", "heading 1", '<w:keepNext/><w:spacing w:before="240" w:after="100"/><w:outlineLvl w:val="0"/>', gras(26, "0F4C5C")) + st("Heading2", "heading 2", '<w:keepNext/><w:spacing w:before="140" w:after="60"/><w:outlineLvl w:val="1"/>', gras(22, "1D7874"))
    + st("Resultat", "Resultat", '<w:shd w:val="clear" w:color="auto" w:fill="EAF4F3"/><w:spacing w:before="120" w:after="120"/>', gras(26, "1B2A30")) + "</w:styles>";
  const champ = i => `<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> ${i} </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>`;
  const rel = l => `${X}<Relationships xmlns="${O}package/2006/relationships">${l.map(([t, c], i) => `<Relationship Id="rId${i + 1}" Type="${t}" Target="${c}"/>`).join("")}</Relationships>`;
  return zipper([
    ["[Content_Types].xml", `${X}<Types xmlns="${O}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="${CT}document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${CT}styles+xml"/><Override PartName="/word/footer1.xml" ContentType="${CT}footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`],
    ["_rels/.rels", rel([[R + "/officeDocument", "word/document.xml"], [O + "package/2006/relationships/metadata/core-properties", "docProps/core.xml"]])],
    ["word/document.xml", doc],
    ["word/_rels/document.xml.rels", rel([[R + "/styles", "styles.xml"], [R + "/footer", "footer1.xml"], [R + "/image", "media/graphe.png"]])],
    ["word/styles.xml", styles],
    ["word/footer1.xml", `${X}<w:ftr ${W}>${par(run("Page ") + champ("PAGE") + run(" / ") + champ("NUMPAGES"), "", '<w:jc w:val="right"/>')}</w:ftr>`],
    ["word/media/graphe.png", new Uint8Array(await (await enBlob(graphe, "image/png")).arrayBuffer())],
    ["docProps/core.xml", `${X}<cp:coreProperties xmlns:cp="${O}package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${x(titre)}</dc:title></cp:coreProperties>`]
  ], CT + "document");
}
/* ---- Excel : tableau, régression par formules et graphe natif avec sa courbe de tendance ---- */
function versXLSX(R, nom, classe) {
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', O = "http://schemas.openxmlformats.org/", RL = O + "officeDocument/2006/relationships", CT = "application/vnd.openxmlformats-officedocument.", SM = O + "spreadsheetml/2006/main", F = "'Gamme'!";
  const x = s => esc(s).replace(/&#39;/g, "'"), reg = R.reg && !eleve ? R.mod : null, prop = E.modele === "prop", formats = [];
  /* Styles 0 à 4 : normal, titre, intitulé, en-tête, texte encadré ; ensuite, un par format de nombre */
  const nb = f => { let i = formats.indexOf(f); if (i < 0) i = formats.push(f) - 1; return 5 + i; };
  const dec = n => n > 0 ? "0." + "0".repeat(Math.min(n, 15)) : "0", chiffres = v => v ? (Math.abs(v) < 1e-4 ? "0.0000E+00" : dec(4 - Math.floor(Math.log10(Math.abs(v))))) : "0";
  const saisi = l => { const s = String(l).trim(); return /e/i.test(s) ? "General" : dec((s.split(/[.,]/)[1] || "").length); };
  const cases = {}, met = (ref, s, xml = "", t = "") => { const r = Number(ref.slice(1)); (cases[r] ??= []).push([ref[0], `<c r="${ref}" s="${s}"${t}>${xml}</c>`]); };
  const texte = (ref, v, s = 0) => met(ref, s, `<is><t>${x(v)}</t></is>`, ' t="inlineStr"');
  const nombre = (ref, v, s) => met(ref, s, `<v>${v}</v>`), formule = (ref, f, v, s) => met(ref, s, `<f>${x(f)}</f><v>${typeof v === "string" ? x(v) : v}</v>`, typeof v === "string" ? ' t="str"' : "");
  texte("A1", intitule(), 1);
  [["Nom et prénom", nom], ["Classe", classe], ["Date", new Date().toLocaleDateString("fr-FR")]].forEach(([a, b], i) => { texte("A" + (3 + i), a, 2); texte("B" + (3 + i), b); });
  ["Cuve", `${not("cuve")} (${E.unite})`, "Absorbance A"].forEach((t, i) => texte("ABC"[i] + 7, t, 3));
  const complet = l => !isNaN(lire(l.x)) && !isNaN(lire(l.y)), etalons = E.lignes.filter(l => l.t === "E");
  const lignes = [...etalons.filter(complet), ...etalons.filter(l => !complet(l) && (l.x.trim() || l.y.trim())), ...E.lignes.filter(l => l.t === "I" && l.y.trim())];
  const n = R.pts.length, d = 8, f = 7 + n, plage = c => `$${c}$${d}:$${c}$${f}`, px = plage("B"), py = plage("C"), inconnus = [];
  lignes.forEach((l, i) => {
    const r = d + i, A = lire(l.y), v = lire(l.x);
    texte("A" + r, l.nom, 4);
    if (l.t === "E") isNaN(v) ? texte("B" + r, l.x, 4) : nombre("B" + r, v, nb(saisi(l.x)));
    else if (!reg || isNaN(A)) texte("B" + r, "à déterminer", 4);
    else if (!R.dedans(A)) texte("B" + r, "hors gamme", 4);
    else { formule("B" + r, `(C${r}-$F$9)/$F$8`, R.lire(A), nb(chiffres(R.lire(A)))); inconnus.push([r, l.nom, R.lire(A), A]); }
    isNaN(A) ? texte("C" + r, l.y, 4) : nombre("C" + r, A, nb("0.000"));
  });
  let bas = d + lignes.length + 1;
  for (const t of [mentionFictive(), ...R.avis].filter(Boolean)) texte("A" + bas++, t);
  texte("E7", "Droite d’étalonnage", 3); texte("F7", prop ? "Modèle proportionnel" : "Modèle linéaire", 3);
  ["Coefficient directeur a", "Ordonnée à l’origine b", "R²", "Équation de la droite"].forEach((t, i) => texte("E" + (8 + i), t, 4));
  if (reg) {
    formule("F8", prop ? `SUMPRODUCT(${px},${py})/SUMSQ(${px})` : `SLOPE(${py},${px})`, reg.a, nb(chiffres(reg.a)));
    prop ? nombre("F9", 0, nb("0")) : formule("F9", `INTERCEPT(${py},${px})`, reg.b, nb("0.000000"));
    formule("F10", prop ? `1-SUMPRODUCT((${py}-F8*${px})^2)/DEVSQ(${py})` : `RSQ(${py},${px})`, reg.r2, nb("0.0000"));
    formule("F11", `"A = "&ROUND(F8,4-INT(LOG10(F8)))&" × ${G().sym}"` + (prop ? "" : `&IF(F9<0," − "," + ")&ABS(ROUND(F9,6))`), equation(R), 4);
  } else for (let r = 8; r < 12; r++) texte("F" + r, eleve ? "" : "—", 4);
  const rangs = Object.keys(cases).map(Number).sort((a, b) => a - b).map(r => `<row r="${r}"${r === 1 ? ' ht="24" customHeight="1"' : ""}>${cases[r].sort((a, b) => a[0] < b[0] ? -1 : 1).map(c => c[1]).join("")}</row>`).join("");
  const feuille = `${X}<worksheet xmlns="${SM}" xmlns:r="${RL}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="18" customHeight="1"/><cols>${[16, 30, 16, 4, 26, 42].map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${rangs}</sheetData><pageMargins left="0.5" right="0.5" top="0.5" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="1"/><headerFooter><oddFooter>&amp;RPage &amp;P / &amp;N</oddFooter></headerFooter><drawing r:id="rId1"/></worksheet>`;
  const cotes = ["left", "right", "top", "bottom"].map(c => `<${c} style="thin"><color rgb="FF7C8B92"/></${c}>`).join(""), police = (t, c, g) => `<font>${g ? "<b/>" : ""}<sz val="${t}"/><color rgb="FF${c}"/><name val="Calibri"/><family val="2"/></font>`;
  const xf = (num, font, fond, bord, centre) => `<xf numFmtId="${num}" fontId="${font}" fillId="${fond}" borderId="${bord}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"${centre ? ' applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' : "/>"}`;
  const styles = `${X}<styleSheet xmlns="${SM}">${formats.length ? `<numFmts count="${formats.length}">${formats.map((v, i) => `<numFmt numFmtId="${164 + i}" formatCode="${v}"/>`).join("")}</numFmts>` : ""}<fonts count="3">${police(11, "1B2A30")}${police(15, "0F4C5C", 1)}${police(11, "0F4C5C", 1)}</fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE3EEF0"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>${cotes}<diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${5 + formats.length}">${xf(0, 0, 0, 0)}${xf(0, 1, 0, 0)}${xf(0, 2, 0, 0)}${xf(0, 2, 2, 1, 1)}${xf(0, 0, 0, 1, 1)}${formats.map((_, i) => xf(164 + i, 0, 0, 1, 1)).join("")}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  /* Graphe */
  const plein = c => `<a:solidFill><a:srgbClr val="${c}"/></a:solidFill>`, trait = (c, w) => `<a:ln w="${w}">${plein(c)}</a:ln>`;
  const cache_ = (ref, v) => `<c:numRef><c:f>${F}${ref}</c:f><c:numCache><c:formatCode>General</c:formatCode><c:ptCount val="${v.length}"/>${v.map((y, i) => `<c:pt idx="${i}"><c:v>${y}</c:v></c:pt>`).join("")}</c:numCache></c:numRef>`;
  const nomSerie = (ref, v) => ref ? `<c:tx><c:strRef><c:f>${F}${ref}</c:f><c:strCache><c:ptCount val="1"/><c:pt idx="0"><c:v>${x(v)}</c:v></c:pt></c:strCache></c:strRef></c:tx>` : `<c:tx><c:v>${x(v)}</c:v></c:tx>`;
  const serie = (i, tx, coul, forme, tendance, xs, ys) => `<c:ser><c:idx val="${i}"/><c:order val="${i}"/>${tx}<c:spPr><a:ln w="28575"><a:noFill/></a:ln></c:spPr><c:marker><c:symbol val="${forme}"/><c:size val="8"/><c:spPr>${plein(coul)}${trait("FFFFFF", 9525)}</c:spPr></c:marker>${tendance}<c:xVal>${xs}</c:xVal><c:yVal>${ys}</c:yVal><c:smooth val="0"/></c:ser>`;
  const tendance = R.reg ? `<c:trendline><c:name>Droite d’étalonnage</c:name><c:spPr>${trait("0F4C5C", 22225)}</c:spPr><c:trendlineType val="linear"/>${prop ? '<c:intercept val="0"/>' : ""}<c:dispRSqr val="${reg && !prop ? 1 : 0}"/><c:dispEq val="${reg ? 1 : 0}"/>${reg ? `<c:trendlineLbl><c:layout><c:manualLayout><c:xMode val="edge"/><c:yMode val="edge"/><c:x val="0.16"/><c:y val="0.18"/></c:manualLayout></c:layout><c:numFmt formatCode="${reg.a < .001 ? "0.0000E+00" : "0.000000"}" sourceLinked="0"/></c:trendlineLbl>` : ""}</c:trendline>` : "";
  const series = [n ? serie(0, nomSerie("", "Étalons"), "1D7874", "circle", tendance, cache_(px, R.pts.map(p => p.x)), cache_(py, R.pts.map(p => p.y))) : "",
    ...inconnus.map(([r, l, v, A], i) => serie(i + 1, nomSerie(`$A$${r}`, l), ["D96B27", "7A3E9D", "C2185B", "8A6D00"][i % 4], ["diamond", "triangle", "square"][i % 3], "", cache_(`$B$${r}`, [v]), cache_(`$C$${r}`, [A])))].join("");
  const titre = (t, taille, rot = "") => t.trim() ? `<c:title><c:tx><c:rich><a:bodyPr${rot}/><a:p><a:pPr><a:defRPr sz="${taille}" b="1"/></a:pPr><a:r><a:rPr lang="fr-FR" sz="${taille}" b="1"/><a:t>${x(t.trim())}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title>` : "";
  const axe = (id, autre, pos, t, rot) => `<c:valAx><c:axId val="${id}"/><c:scaling><c:orientation val="minMax"/><c:min val="0"/></c:scaling><c:delete val="0"/><c:axPos val="${pos}"/><c:majorGridlines><c:spPr>${trait("E3EAED", 9525)}</c:spPr></c:majorGridlines>${titre(t, 1100, rot)}<c:numFmt formatCode="General" sourceLinked="0"/><c:majorTickMark val="out"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:spPr>${trait("5B6B72", 9525)}</c:spPr><c:crossAx val="${autre}"/><c:crosses val="autoZero"/><c:crossBetween val="midCat"/></c:valAx>`;
  const T = E.titres, graphe = `${X}<c:chartSpace xmlns:c="${O}drawingml/2006/chart" xmlns:a="${O}drawingml/2006/main" xmlns:r="${RL}"><c:roundedCorners val="0"/><c:chart>${titre(T.g, 1400)}<c:autoTitleDeleted val="${T.g.trim() ? 0 : 1}"/><c:plotArea><c:layout/><c:scatterChart><c:scatterStyle val="lineMarker"/><c:varyColors val="0"/>${series}<c:axId val="111"/><c:axId val="222"/></c:scatterChart>${axe(111, 222, "b", T.x)}${axe(222, 111, "l", T.y, ' rot="-5400000" vert="horz"')}</c:plotArea><c:legend><c:legendPos val="b"/><c:overlay val="0"/></c:legend><c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart></c:chartSpace>`;
  const coin = (b, c, l) => `<xdr:${b}><xdr:col>${c}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${l}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:${b}>`;
  const dessin = `${X}<xdr:wsDr xmlns:xdr="${O}drawingml/2006/spreadsheetDrawing" xmlns:a="${O}drawingml/2006/main"><xdr:twoCellAnchor>${coin("from", 4, 12)}${coin("to", 6, 32)}<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="2" name="Graphe" descr="${esc("Droite d’étalonnage : " + intitule())}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="${O}drawingml/2006/chart"><c:chart xmlns:c="${O}drawingml/2006/chart" xmlns:r="${RL}" r:id="rId1"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor></xdr:wsDr>`;
  const rel = (...l) => `${X}<Relationships xmlns="${O}package/2006/relationships">${l.map(([t, c], i) => `<Relationship Id="rId${i + 1}" Type="${RL}/${t}" Target="${c}"/>`).join("")}</Relationships>`;
  const part = (p, t) => `<Override PartName="/${p}" ContentType="${CT}${t}+xml"/>`;
  return zipper([
    ["[Content_Types].xml", `${X}<Types xmlns="${O}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${part("xl/workbook.xml", "spreadsheetml.sheet.main")}${part("xl/worksheets/sheet1.xml", "spreadsheetml.worksheet")}${part("xl/styles.xml", "spreadsheetml.styles")}${part("xl/drawings/drawing1.xml", "drawing")}${part("xl/charts/chart1.xml", "drawingml.chart")}</Types>`],
    ["_rels/.rels", rel(["officeDocument", "xl/workbook.xml"])],
    ["xl/workbook.xml", `${X}<workbook xmlns="${SM}" xmlns:r="${RL}"><sheets><sheet name="Gamme" sheetId="1" r:id="rId1"/></sheets><calcPr calcId="124519" fullCalcOnLoad="1"/></workbook>`],
    ["xl/_rels/workbook.xml.rels", rel(["worksheet", "worksheets/sheet1.xml"], ["styles", "styles.xml"])],
    ["xl/worksheets/sheet1.xml", feuille], ["xl/worksheets/_rels/sheet1.xml.rels", rel(["drawing", "../drawings/drawing1.xml"])],
    ["xl/styles.xml", styles],
    ["xl/drawings/drawing1.xml", dessin], ["xl/drawings/_rels/drawing1.xml.rels", rel(["chart", "../charts/chart1.xml"])],
    ["xl/charts/chart1.xml", graphe]
  ], CT + "spreadsheetml.sheet");
}
async function exporterResultats(format) {
  const nom = $("expNom").value.trim(), classe = $("expClasse").value.trim();
  $("dlgExport").close();
  try {
    const R = analyser(); let blob;
    if (format === "xlsx") blob = versXLSX(R, nom, classe);
    else blob = await (format === "pdf" ? versPDF : versDOCX)(compteRendu(R, nom, classe), await imageGraphe(R), intitule());
    await livrer(blob, nomFichier(["resultats", sol(), nom].join(" ")) + "." + format, { pdf: "PDF enregistré.", docx: "Document Word enregistré.", xlsx: "Classeur Excel enregistré." }[format]);
  } catch (e) { console.error(e); toast("Le fichier n’a pas pu être créé."); }
}

/* =====================  Affichage  ===================== */
const carteRes = (v, l, c = "") => `<div class="res ${c}"><b>${v}</b><small>${esc(l)}</small></div>`;
const cache = v => eleve ? "•••" : v;
const equation = R => {
  const { a, b } = R.mod;
  return `A = ${sig(a, 5)} × ${G().sym}` + (E.modele === "prop" ? "" : ` ${b < 0 ? "−" : "+"} ${fr(Math.abs(b), 6)}`);
};
/* Ne cite que les cuves dont l'absorbance n'a pas été modifiée par l'élève */
const mentionFictive = () => {
  const n = E.lignes.filter(l => l.t === "I" && l.fictif && l.y.trim()).map(l => l.nom);
  if (!n.length) return "";
  return n.length === 1 ? `Absorbance de ${n[0]} : valeur fictive.` : `Absorbances de ${n.slice(0, -1).join(", ")} et ${n[n.length - 1]} : valeurs fictives.`;
};

function rendre() {
  garder();
  const R = analyser(), u = E.unite, s = G().sym;
  $("nomDosage").textContent = intitule();
  const leg = E.lignes.filter(l => l.t === "I").map(l => l.nom).join(", ");
  tous(".legInc").forEach(e => e.textContent = leg || "Essais");
  tous(".hero .equation").forEach(e => e.innerHTML = "<i>A</i> = <i>a</i> × mesurande + <i>b</i>");
  $("heroIci").innerHTML = `Dosage en cours : mesurande de la gamme = <b>${esc(not("cuve"))}</b>, en ${u}`;

  /* Accueil */
  $("rapX").textContent = `X1 = ${s}, Y1 = A`;
  $("accSous").textContent = E.biuret ? "Méthode du biuret · cuves ℓ = 1,0 cm · SAB · zéro sur la cuve 0 (blanc réactif)" : intitule();
  $("accTete").innerHTML = `<tr><th>Cuves</th><th>${esc(not("cuve"))} (${u})</th><th>A</th></tr>`;
  const y3 = v => { const y = lire(v); return isNaN(y) ? "" : fr(y, 3); };
  $("accCorps").innerHTML = E.lignes.map(l => `<tr class="${l.t === "I" ? "inconnue" : ""}"><td>${esc(l.nom)}</td><td>${l.t === "I" ? "?" : esc(virg(l.x))}</td><td>${y3(l.y)}</td></tr>`).join("");
  $("accFictif").textContent = $("tabFictif").textContent = mentionFictive();
  $("accEq").textContent = R.reg ? (eleve ? "Valeurs masquées (mode Élève)" : `Modèle ${E.modele === "lin" ? "linéaire" : "proportionnel"} : ${equation(R)}`) : "Gamme à compléter.";
  $("accRes").innerHTML = R.reg ? carteRes(cache(sig(R.mod.a, 5)), `a (${inverse(u)})`) + carteRes(cache(fr(R.mod.b, 6)), "b") +
    carteRes(cache(fr(R.mod.r2, 4)), eleve ? "R²" : R.mod.r2 >= .995 ? "R² ≥ 0,995 ✓" : "R² < 0,995", R.mod.r2 >= .995 ? "ok" : "inc") +
    R.inc.map(i => carteRes(cache(R.dedans(i.y) ? sig(R.lire(i.y), 3) : "hors gamme"), `${not(i.nom)} (${u})`, "inc")).join("") : "";

  /* Données */
  const f = G().final;
  $("notation").innerHTML = `X1 = ${notCoul("cuve")} en ${u} ; Y1 = A (sans unité).<br>Résultat du dosage : ${notCoul(mil(), f || s)}.`;
  $("tabTete").innerHTML = `<tr><th>Cuves</th><th>X1 : ${esc(not("cuve"))} (${u})</th><th>Y1 : A</th><th></th></tr>`;
  $("controles").innerHTML = R.avis.map(a => `<div class="note alerte">${a}</div>`).join("") || `<div class="note">Saisie correcte : ${R.pts.length} étalons.</div>`;

  /* Courbe */
  tous("[data-modele]").forEach(b => b.setAttribute("aria-pressed", b.dataset.modele === E.modele));
  tous(".modeEleve").forEach(c => c.checked = eleve);
  const hors = R.reg ? R.inc.filter(i => !R.dedans(i.y)) : [];
  $("horsGamme").innerHTML = hors.length ? `<div class="note alerte">Hors gamme, non lu : ${hors.map(i => `${esc(i.nom)} (A = ${fr(i.y, 3)})`).join(", ")}. Extrapolation interdite.</div>` : "";
  $("regCartes").innerHTML = R.reg ? `<p class="nomDosage">${eleve ? "Équation à trouver avec la NumWorks" : equation(R)}</p><div class="resultats num">` +
    carteRes(cache(sig(R.mod.a, 5)), `a (${inverse(u)})`) + carteRes(cache(E.modele === "lin" ? fr(R.mod.b, 6) : "0"), "b (sans unité)") +
    carteRes(cache(fr(R.mod.r, 4)), "r") + carteRes(cache(fr(R.mod.r2, 4)), "R²") +
    carteRes(cache(R.reg.xm >= .01 && R.reg.xm < 1e5 ? fr(R.reg.xm, R.reg.xm < 1 ? 3 : 1) : sig(R.reg.xm, 3)), `x̄ (${u})`) + carteRes(cache(fr(R.reg.ym, 3)), "ȳ") + "</div>" +
    (eleve ? "" : R.mod.r2 >= .995 ? `<div class="note">Droite validée : R² ≥ 0,995.</div>` : `<div class="note alerte">R² < 0,995 : droite non validée. Rechercher une erreur de saisie ou de pipetage.</div>`)
    : `<div class="note alerte">Gamme à compléter dans l’onglet Données.</div>`;
  $("chipsA").innerHTML = E.lignes.filter(l => l.t === "I" && !isNaN(lire(l.y))).map(l => `<button class="chip" data-a="${esc(l.y)}" aria-pressed="${lire(l.y) === lire(E.A)}">${esc(l.nom)}</button>`).join("");
  $("curseurA").max = R.reg ? Math.max(1, Math.ceil(R.yMax * 15) / 10) : 1;
  $("curseurA").value = lire(E.A) || 0;
  $("blocV").hidden = !f; $("libV").textContent = "V(échantillon ; cuve) (mL)";
  const o = lecture(R), nomA = E.lignes.find(l => l.t === "I" && lire(l.y) === lire(E.A))?.nom || "cuve";
  $("lecture").innerHTML = o.err ? `<div class="note alerte">${esc(o.err)}</div>` :
    `<div class="lecture"><small>Valeur lue, non arrondie</small><div>${esc(not(nomA))} = ${cache(sig(o.x, 5))} ${u}</div>` +
    (o.q ? `<div>÷ V(échantillon ; cuve) : ${cache(sig(o.xe, 5))} ${o.u}</div>` : "") + (o.F !== 1 ? `<div>× F (${virg(o.F)}) : ${cache(sig(o.fin, 4))} ${o.u}</div>` : "") +
    `<b>${cache(sig(o.fin, E.cs))} ${o.u}</b><small>${esc(not(mil(), o.sym))}, ${E.cs} chiffres significatifs</small></div>`;
  $("redac").textContent = eleve ? "Rédaction masquée en mode Élève." : rediger(R, o);
  $("btnCopier").disabled = eleve || !!o.err;

  /* Résidus et comparaison */
  if (R.reg && !eleve) {
    const res = R.pts.map(p => p.y - R.mod.a * p.x - R.mod.b), som = res.reduce((p, q) => p + q, 0);
    $("tabResidus").innerHTML = `<tr><th>Cuve</th><th>A mesurée</th><th>A modèle</th><th>e</th></tr>` + R.pts.map((p, i) =>
      `<tr><td>${esc(p.nom)}</td><td>${fr(p.y, 3)}</td><td>${fr(p.y - res[i], 4)}</td><td>${res[i] >= 0 ? "+" : ""}${fr(res[i], 4)}</td></tr>`).join("") + `<tr><td colspan="3">Somme</td><td>${fr(som, 4)}</td></tr>`;
    const l = R.reg.lin, p = R.reg.prop, ok = !isNaN(o.A) && !o.hors, xl = (o.A - l.b) / l.a, xp = o.A / p.a;
    $("tabComp").innerHTML = `<tr><th></th><th>A = a·${s} + b</th><th>A = a·${s}</th></tr><tr><td>a (${inverse(u)})</td><td>${sig(l.a, 5)}</td><td>${sig(p.a, 4)}</td></tr><tr><td>b</td><td>${fr(l.b, 6)}</td><td>0</td></tr><tr><td>R²</td><td>${fr(l.r2, 4)}</td><td>${fr(p.r2, 4)}</td></tr>` +
      (ok ? `<tr><td>Valeur lue pour A = ${fr(o.A, 3)} (${u})</td><td>${sig(xl, 5)}</td><td>${sig(xp, 5)}</td></tr><tr><td>Écart relatif</td><td colspan="2">${xl ? fr(Math.abs((xp - xl) / xl) * 100, 2) + " %" : "—"}</td></tr>` : "");
    $("noteComp").innerHTML = `<div class="note">${E.modele === "lin" ? "Résidus répartis au hasard autour de 0 : le modèle linéaire convient. Une forme en arc indiquerait une courbe." : "Avec le modèle proportionnel, la somme des résidus n’est pas forcément nulle."}</div>`;
  } else { $("tabResidus").innerHTML = $("tabComp").innerHTML = ""; $("noteComp").innerHTML = eleve ? `<div class="note">Masqué en mode Élève.</div>` : ""; }

  tous(".titres input").forEach(i => { if (i !== document.activeElement) i.value = E.titres[i.dataset.titre]; });
  tracer($("gAccueil"), R); tracer($("gDonnees"), R);
  $("donEq").innerHTML = !R.reg ? "La droite, son équation et R² s’affichent dès que la gamme est complète." : eleve ? "Équation et R² à trouver avec la NumWorks (mode Élève)." : `Droite : <b>${equation(R)}</b><br>R² = <b>${fr(R.mod.r2, 4)}</b>`; tracer($("gCourbe"), R); tracerResidus($("gResidus"), R);
  rendreNW(R, o);
  rendreResultat(R);
  $("memoNotation").innerHTML = `<ul class="liste"><li>Préciser l’analyte, puis la matrice : ${notCoul(mil(), f || s)}.</li><li>ρ : concentration massique (g·L⁻¹) ; c : concentration molaire (mol·L⁻¹) ; n : quantité de matière (mol) ; m : masse (g).</li><li>Ici, X1 = ${esc(not("cuve"))} en ${u}, donc le résultat X est en ${u} et a est en ${inverse(u)}.</li></ul>`;
  $("vocNotation").innerHTML = `<b>Votre dosage</b><br>Dans la cuve : ${notCoul("cuve")}, en ${u}<br>Dans la matrice : ${notCoul(mil(), f || s)}, en ${uniteFinale()}`;
}
/* Remplit les champs (après un chargement ou un changement de structure) */
function remplirChamps() {
  for (const k of ["solute", "milieu", "lambda", "artS", "artM"]) $("d" + k).value = E[k];
  options($("dgrandeur"), $("dunite"), E.grandeur, E.unite);
  $("saisieA").value = E.A; $("saisieV").value = E.V; $("choixCs").value = E.cs;
  const std = ["1", "2", "4", "5", "10", "20"].includes(E.F);
  $("choixF").value = std ? E.F : "p"; $("saisieF").value = E.F; $("blocFp").hidden = std;
  $("tabCorps").innerHTML = E.lignes.map((l, i) => `<tr class="${l.t === "I" ? "inconnue" : ""}" data-i="${i}"><td><input data-k="nom" value="${esc(l.nom)}" aria-label="Nom de la cuve"></td><td>${l.t === "I" ? "?" : `<input data-k="x" inputmode="decimal" value="${esc(l.x)}" aria-label="X1, cuve ${esc(l.nom)}">`}</td><td><input data-k="y" inputmode="decimal" value="${esc(l.y)}" aria-label="A, cuve ${esc(l.nom)}"></td><td><button class="suppr" aria-label="Supprimer la cuve ${esc(l.nom)}">✕</button></td></tr>`).join("");
  tous("#tabCorps input").forEach(marquer);
}
const marquer = i => { if (i.dataset.k !== "nom") i.classList.toggle("invalide", !!i.value.trim() && isNaN(lire(i.value))); };
function options(selG, selU, g, u) {
  selG.innerHTML = Object.entries(GRANDEURS).map(([k, v]) => `<option value="${k}">${v.sym} : ${v.nom.toLowerCase()}</option>`).join(""); selG.value = g;
  selU.innerHTML = Object.keys(GRANDEURS[g].unites).map(x => `<option>${x}</option>`).join(""); selU.value = u;
}
function charger(e) { E = nettoyer(e); $("avisUnite").innerHTML = ""; if (!E.biuret) E.titres = { ...E.titres }; remplirChamps(); rendre(); }

/* =====================  NumWorks  ===================== */
function listeEtapes(o) {
  const s = esc(not("cuve")), u = E.unite, A = isNaN(lire(E.A)) ? "0.325" : lire(E.A).toFixed(3);
  const fin = G().final ? `Diviser ensuite par V(échantillon ; cuve) pour obtenir ${esc(not(mil(), G().final))}` : `X est directement ${esc(not(mil()))}`;
  return [
    ["Ouvrir et vider", "Home → <b>Régressions</b> → ok. Se placer sur l’en-tête X1 → ok → <b>Effacer la colonne</b>. Idem pour Y1.", "Données", "vide"],
    ["Saisir la gamme", `<b>X1</b> = ${s} en ${u} ; <b>Y1</b> = A. Décimales avec la touche point. Ne pas saisir C ni les essais.`, "Données", "tableau"],
    ["Afficher le graphique", "Onglet <b>Graphique</b> → <b>Auto</b> pour cadrer les points.", "Graphique", "points"],
    ["Choisir la régression", "Menu <b>Régression</b>, sous les onglets → <b>Linéaire (ax + b)</b>. Relever a, b, r et R².", "Stats", "stats"],
    ["Contrôler la droite", "R² ≥ 0,995, b proche de 0,000, puis ouvrir le <b>graphique des résidus</b>. Vérifier aussi que A est dans le domaine de la gamme.", "Graphique", "residus"],
    ["Prédiction sachant Y", o.hors ? `A = ${fr(o.A, 3)} est hors gamme : <b>ne pas lire</b>, diluer l’échantillon.` : `Menu Régression → <b>Prédiction sachant Y</b> → taper <b>${A}</b> → valider. X s’affiche en <b>${u}</b>. ${fin}, puis × F si dilution. Arrondir seulement à la fin.`, "Graphique", "prediction"]
  ];
}
/* Un écran simulé sous chaque étape, dessiné avec les données de l’élève */
function rendreNW(R, o) {
  const L = listeEtapes(o), u = E.unite, f = G().final;
  $("etapes").innerHTML = L.map((l, i) => `<li data-e="${i}"><label><input type="checkbox">${i + 1}. ${l[0]}</label><p>${l[1]}</p><div class="nw"><div class="haut">RÉGRESSIONS</div><div class="ong">${["Données", "Graphique", "Stats"].map(t => `<span class="${t === l[2] ? "actif" : ""}">${t}</span>`).join("")}</div><div class="ecran num"></div><div class="bas num"></div></div></li>`).join("");
  tous("#etapes li").forEach((li, i) => ecranNW(li.querySelector(".ecran"), li.querySelector(".bas"), L[i][3], R, o));
  marquerEtapes();
  $("nwNote").innerHTML = `Le résultat X est dans l’unité de X1 : <b>${u}</b>.` + (f ? " Il reste à diviser par V(échantillon ; cuve)." : "") + (E.modele === "prop" ? " La calculatrice simulée utilise le modèle linéaire." : "");

  const cas = { rho: ["ρ", "ρ(soluté ; échantillon) directement"], c: ["c", "c(soluté ; échantillon) directement"], m: ["m", "÷ V(échantillon ; cuve) → ρ(soluté ; échantillon)"], n: ["n", "÷ V(échantillon ; cuve) → c(soluté ; échantillon)"] };
  $("nwGrandeur").innerHTML = `<table><tr><th>X1</th><th style="text-align:left">Après « Prédiction sachant Y »</th></tr>${Object.entries(cas).map(([k, c]) => `<tr class="${k === E.grandeur ? "inconnue" : ""}"><td>${c[0]}</td><td style="text-align:left">${c[1]}</td></tr>`).join("")}</table>
    <div class="note">Votre gamme : X en ${u}. Dans tous les cas, × F si l’échantillon a été dilué, et arrondi à la toute fin.</div>`;
  const l = R.reg?.lin, ok = l && o.A !== undefined && !o.hors;
  $("nwSci").innerHTML = `<ol class="liste"><li>Dans <b>Statistiques</b> ou avec la fonction de régression, obtenir a et b.</li><li>Vérifier que A est dans le domaine de la gamme.</li><li>Dans <b>Calculs</b>, taper (A − b) / a avec les valeurs <b>non arrondies</b> de a et b.</li></ol>` +
    (o.hors ? `<div class="note alerte">A = ${fr(o.A, 3)} est hors gamme : diluer.</div>` : ok ? `<div class="note num">${eleve ? `(${o.A.toFixed(3)} − b) / a = ••• ${u}` : `(${o.A.toFixed(3)} ${l.b < 0 ? "+" : "−"} ${nwNum(Math.abs(l.b))}) / ${nwNum(l.a)}<br>= ${nwNum((o.A - l.b) / l.a)} (en ${u})`}</div>` : "");
}

function marquerEtapes() {
  const suivante = [0, 1, 2, 3, 4, 5].find(i => !etapes[i]);
  tous("#etapes li").forEach((li, i) => { li.classList.toggle("cours", i === suivante); li.querySelector("input").checked = !!etapes[i]; });
  $("jauge").style.width = [0, 1, 2, 3, 4, 5].filter(i => etapes[i]).length / 6 * 100 + "%";
}
function ecranNW(ec, bas, vue, R, o) {
  const u = E.unite, tableau = l => `<table><tr><th>X1</th><th>Y1</th></tr>${l.map(p => `<tr><td>${p[0]}</td><td>${p[1]}</td></tr>`).join("")}</table>`;
  if (vue === "vide") { ec.innerHTML = tableau(Array(5).fill(["&nbsp;", "&nbsp;"])); bas.textContent = "X1 et Y1 sont vides"; return; }
  if (!R.reg) { ec.innerHTML = `<p style="padding:12px">Gamme à compléter dans l’onglet Données.</p>`; return; }
  const l = R.reg.lin, r2 = `R² = ${eleve ? "•••" : nwNum(Number(l.r2.toFixed(4)))}`;
  if (vue === "tableau") { ec.innerHTML = tableau(R.pts.map(p => [nwNum(p.x), nwNum(p.y)])); bas.textContent = `X1 en ${u} ; Y1 = A`; return; }
  if (vue === "stats") {
    ec.innerHTML = `<table>${[["x̄", R.reg.xm], ["ȳ", R.reg.ym], ["N", R.reg.n], ["a", l.a], ["b", l.b], ["r", l.r], ["R²", l.r2]].map(([k, v]) => `<tr><td>${k}</td><td>${"abrR²".includes(k) && eleve ? "•••" : nwNum(v)}</td></tr>`).join("")}</table>`;
    bas.textContent = "y = a·x + b"; return;
  }
  ec.innerHTML = "<svg></svg>";
  const svg = ec.firstChild, el = pinceau(svg, 320, 200), T = E.titres, xT = R.xMax * 1.12, X = v => 24 + v / xT * 286;
  const titres = (g, y) => {
    ajuster(el("text", { x: 160, y: 13, "text-anchor": "middle", "font-size": 10, fill: "#1B2A30" }, g), 300);
    ajuster(el("text", { x: 165, y: 190, "text-anchor": "middle", "font-size": 9, fill: "#1B2A30" }, T.x.trim() || "Titre de l’axe des abscisses ?"), 290);
    ajuster(el("text", { x: 12, y: 97, "text-anchor": "middle", "font-size": 9, fill: "#1B2A30", transform: "rotate(-90 12 97)" }, y), 150);
  };
  if (vue === "residus") {
    svg.setAttribute("aria-label", "Écran simulé : graphique des résidus");
    if (eleve) { el("text", { x: 160, y: 100, "text-anchor": "middle", "font-size": 12, fill: "#5B6B72" }, "Résidus masqués en mode Élève"); bas.textContent = r2; return; }
    const res = R.pts.map(p => ({ x: p.x, e: p.y - l.a * p.x - l.b })), m = Math.max(1e-6, ...res.map(p => Math.abs(p.e))) * 1.35, Y = v => 97 - v / m * 70;
    el("path", { d: "M24 22V172M24 97H310", stroke: "#5B6B72", fill: "none" });
    res.forEach(p => el("circle", { cx: X(p.x), cy: Y(p.e), r: 3.4, fill: "#C0392B" }));
    titres("Graphique des résidus", "Résidus");
    bas.innerHTML = `<span>${r2}</span><span>b = ${nwNum(l.b)}</span>`; return;
  }
  const yT = R.yMax * 1.35, Y = v => 172 - v / yT * 150, prediction = vue === "prediction";
  svg.setAttribute("aria-label", "Écran simulé : " + (prediction ? "droite et prédiction de X" : "points de la gamme"));
  el("path", { d: `M24 22V172H310`, stroke: "#5B6B72", fill: "none" });
  if (prediction) el("line", { x1: X(0), y1: Y(l.b), x2: X(xT), y2: Y(l.a * xT + l.b), stroke: "#C0392B", "stroke-width": 1.6 });
  R.pts.forEach(p => el("circle", { cx: X(p.x), cy: Y(p.y), r: 3.4, fill: "#C0392B" }));
  titres(T.g.trim() || "Titre du graphique ?", T.y.trim() || "Titre de l’axe des ordonnées ?");
  if (!prediction) { bas.textContent = `${R.pts.length} points de la gamme`; return; }
  if (o.A === undefined || isNaN(o.A)) { bas.textContent = "Saisir A dans l’onglet Courbe"; return; }
  if (o.hors) { bas.textContent = "Hors gamme : ne pas lire X"; return; }
  const x = (o.A - l.b) / l.a;
  if (!eleve) el("path", { d: `M${X(x)} ${Y(o.A) - 9}V${Y(o.A) + 9}M${X(x) - 9} ${Y(o.A)}H${X(x) + 9}`, stroke: "#1B2A30", "stroke-width": 1.6 });
  bas.innerHTML = `<span>X = ${eleve ? "•••" : nwNum(x)}</span><span>Y = ${nwNum(o.A)}</span><span>${r2}</span>`;
}

/* =====================  Entraînement (gamme Biuret)  ===================== */
const EX_PTS = biuret().lignes.filter(l => l.t === "E").map(l => ({ nom: l.nom, x: lire(l.x), y: lire(l.y) }));
const EX_REG = regression(EX_PTS).lin, EX_MAX = 0.502;
let exos = [{ A: .152, F: 1 }, { A: .448, F: 1 }, { A: .680, F: 1 }];
const ACTIONS = ["Prolonger la droite et lire la valeur", "Diluer l’échantillon, refaire la mesure, puis multiplier par F", "Garder l’absorbance de la cuve 5", "Changer l’arrondi du résultat"];
function rendreExos() {
  $("exGamme").innerHTML = `<tr><th>Cuves</th><th>ρ(protéines ; cuve) (g·L⁻¹)</th><th>A</th></tr>` + EX_PTS.map(p => `<tr><td>${p.nom}</td><td>${fr(p.x, 1)}</td><td>${fr(p.y, 3)}</td></tr>`).join("");
  exos.forEach((e, i) => $("ex" + i).innerHTML = `<h3>Échantillon E${i + 1}</h3><p class="sous">A = <b>${fr(e.A, 3)}</b> à 540 nm${e.F > 1 ? ` · échantillon dilué au 1/${e.F} avant la mesure (F = ${e.F})` : ""}</p>
    <b>Dans le domaine de la gamme ?</b><div class="oui-non"><button class="chip" data-dom="1" aria-pressed="false">Oui</button><button class="chip" data-dom="0" aria-pressed="false">Non</button></div>
    <label class="champ" data-si="1" hidden>ρ(protéines ; échantillon E${i + 1}) en g·L⁻¹<input inputmode="decimal" autocomplete="off"></label>
    <label class="champ" data-si="0" hidden>Que faire ?<select><option value="">Choisir…</option>${ACTIONS.map((a, j) => `<option value="${j}">${a}</option>`).join("")}</select></label>
    <div class="barre"><button class="b plein" data-verif>Vérifier</button></div><div class="retour" aria-live="polite"></div>`);
}
function verifier(i) {
  const e = exos[i], c = $("ex" + i), choix = c.querySelector('[data-dom][aria-pressed="true"]');
  const dire = (ok, t) => c.querySelector(".retour").innerHTML = `<div class="note ${ok ? "" : "alerte"}"><b>${ok ? "Exact." : "À revoir."}</b> ${t}</div>`;
  if (!choix) return dire(false, "Répondre d’abord : dans le domaine, oui ou non ?");
  const dedans = e.A <= EX_MAX, oui = choix.dataset.dom === "1";
  if (oui !== dedans) return dire(false, `Comparer A = ${fr(e.A, 3)} avec l’absorbance de la cuve 0 (0,000) et celle de la cuve 5 (0,502).`);
  if (!dedans) {
    const v = c.querySelector("select").value;
    if (v === "") return dire(false, "Choisir maintenant l’action à mener.");
    const f = suggererF(e.A, EX_MAX);
    return v === "1" ? dire(true, `${fr(e.A, 3)} > 0,502 : extrapolation interdite. Dilution au 1/${f} (F = ${f}), A attendue vers ${fr(e.A / f, 3)}, puis résultat multiplié par ${f}.`)
      : dire(false, "La droite n’est validée qu’entre la cuve 0 et la cuve 5. Il faut ramener l’absorbance dans ce domaine.");
  }
  const v = lire(c.querySelector("input").value), x1 = (e.A - EX_REG.b) / EX_REG.a, x = x1 * e.F;
  if (isNaN(v)) return dire(false, "Saisir une valeur numérique, par exemple 6,48.");
  const egal = (p, q) => Math.abs(p - q) <= Math.abs(q) * 1e-9;
  if (egal(v, Number(x.toPrecision(2))) || Math.abs(v - x) <= Math.abs(Number(x.toPrecision(3)) - x) + x * .0006)
    return dire(true, `(${fr(e.A, 3)} − ${fr(EX_REG.b, 6)}) / ${sig(EX_REG.a, 5)} = ${sig(x1, 5)} g·L⁻¹` + (e.F > 1 ? `, puis × ${e.F} = ${sig(x, 5)} g·L⁻¹` : "") + `. Soit ${sig(x, 3)} g·L⁻¹ (3 c.s.) ou ${sig(x, 2)} g·L⁻¹ (2 c.s.).`);
  if (egal(v, Number(Number(x.toPrecision(3)).toPrecision(2))) || Math.abs(v - x) < x * .012) return dire(false, "Très proche : c’est un problème d’arrondi. Arrondir une seule fois, à partir de la valeur non arrondie.");
  if (e.F > 1 && Math.abs(v - x1) < x1 * .02) return dire(false, `Le facteur de dilution est oublié : multiplier par F = ${e.F}.`);
  dire(false, "Refaire « Prédiction sachant Y » avec cette absorbance, en vérifiant X1 (ρ) et Y1 (A).");
}
function generer() {
  const f = $("exF").checked, al = (a, b) => Math.round((a + Math.random() * (b - a)) * 1000) / 1000;
  const F = () => f ? [2, 5, 10][Math.floor(Math.random() * 3)] : 1;
  exos = [{ A: al(.06, .24), F: F() }, { A: al(.26, .48), F: F() }, { A: al(.56, .95), F: 1 }];
  for (let i = 2; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [exos[i], exos[j]] = [exos[j], exos[i]]; }
  rendreExos(); toast("Nouveaux échantillons prêts (valeurs fictives).");
}

/* =====================  Gammes enregistrées et CSV  ===================== */
const gammes = () => memoire.get("etalonSTL.gammes") || {};
function listerGammes() {
  const g = gammes(), n = Object.keys(g);
  $("listeGammes").innerHTML = n.length ? n.map(k => `<li data-nom="${esc(k)}"><span>${esc(k)}</span><button class="b" data-charge>Charger</button><button class="suppr" aria-label="Supprimer ${esc(k)}">✕</button></li>`).join("") : `<li><span>Aucune gamme enregistrée.</span></li>`;
}
const cel = v => /[;"\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : v;
function versCSV() {
  const l = [["# article soluté", E.artS], ["# soluté", E.solute], ["# article milieu", E.artM], ["# milieu", E.milieu], ["# lambda (nm)", E.lambda], ["# grandeur", E.grandeur], ["# unité", E.unite],
    ["Cuve", `${not("cuve")} (${E.unite})`, "A"], ...E.lignes.map(r => [r.nom, r.t === "I" ? "?" : virg(r.x), virg(r.y)])];
  return "\ufeff" + l.map(r => r.map(cel).join(";")).join("\r\n");
}
function depuisCSV(txt) {
  const n = { ...biuret(), biuret: false, artS: E.artS, solute: E.solute, artM: E.artM, milieu: E.milieu, lambda: E.lambda, grandeur: E.grandeur, unite: E.unite, lignes: [] };
  const cles = { "article soluté": "artS", "soluté": "solute", "article milieu": "artM", milieu: "milieu", "lambda (nm)": "lambda", grandeur: "grandeur", "unité": "unite" };
  for (const brut of txt.replace(/^\ufeff/, "").split(/\r?\n/)) {
    if (!brut.trim()) continue;
    const c = (brut.match(/("([^"]|"")*"|[^;]*)(;|$)/g) || []).map(x => x.replace(/;$/, "").trim().replace(/^"([\s\S]*)"$/, "$1").replace(/""/g, '"'));
    if (c[0].startsWith("#")) { const k = cles[c[0].slice(1).trim()]; if (k && c[1]) n[k] = c[1]; continue; }
    const cols = c.length > 3 ? c.slice(0, 3) : c;
    let [nom, x, y] = cols;
    if (y === undefined || (cols.length === 3 && y === "" && !isNaN(lire(nom)) && !isNaN(lire(x)))) [nom, x, y] = [String(n.lignes.length), nom, x];
    if (y === undefined || isNaN(lire(y))) continue;
    const inc = x === "" || x === "?";
    if (!inc && isNaN(lire(x))) continue;
    n.lignes.push({ t: inc ? "I" : "E", nom, x: inc ? "" : x, y });
  }
  const i = n.lignes.find(l => l.t === "I"); if (i) n.A = i.y;
  return n;
}

/* =====================  Navigation  ===================== */
const pages = {};
function montrer(v, p = pages[v] || 0) {
  const vue = $("v-" + v); if (!vue) return;
  const ps = tous(":scope > .page", vue);
  p = Math.max(0, Math.min(ps.length - 1, p)); pages[v] = p;
  tous(".vue").forEach(x => x.classList.toggle("active", x === vue));
  ps.forEach((x, i) => x.classList.toggle("active", i === p));
  const [a, b] = tous(".pager button", vue); a.disabled = p === 0; b.disabled = p === ps.length - 1;
  vue.querySelector(".pager span").textContent = `${p + 1} / ${ps.length}`;
  vue.querySelector(".pager").hidden = ps.length < 2;
  tous(".nav button").forEach(n => n.dataset.onglet === (v === "vocabulaire" ? "memo" : v) ? n.setAttribute("aria-current", "page") : n.removeAttribute("aria-current"));
  $("nomDosage").hidden = v === "entrainement" || v === "vocabulaire" || (v === "accueil" && p !== 1);
  rendre(); window.scrollTo(0, 0);
}

/* =====================  Événements  ===================== */
document.addEventListener("click", async ev => {
  const b = ev.target.closest("button"); if (!b) return;
  if (b.dataset.onglet) return montrer(b.dataset.onglet, 0);
  if (b.dataset.mesurande) return nouveauDosage(b.dataset.mesurande);
  if (b.dataset.pas) { const v = b.closest(".vue").id.slice(2); return montrer(v, pages[v] + Number(b.dataset.pas)); }
  if (b.dataset.aller) return montrer("donnees", Number(b.dataset.aller));
  if (b.dataset.modele) { E.modele = b.dataset.modele; return rendre(); }
  if (b.dataset.a !== undefined) { E.A = b.dataset.a; $("saisieA").value = E.A; return rendre(); }
  if (b.dataset.dom) {
    const c = b.closest(".carte");
    tous("[data-dom]", c).forEach(x => x.setAttribute("aria-pressed", x === b));
    tous("[data-si]", c).forEach(x => x.hidden = x.dataset.si !== b.dataset.dom);
    c.querySelector(".retour").innerHTML = ""; return;
  }
  if ("verif" in b.dataset) return verifier(Number(b.closest(".carte").id.slice(2)));
  const tr = b.closest("#tabCorps tr");
  if (tr) { E.lignes.splice(Number(tr.dataset.i), 1); E.biuret = false; remplirChamps(); return rendre(); }
  const li = b.closest("#listeGammes li");
  if (li) {
    const g = gammes(), n = li.dataset.nom;
    if ("charge" in b.dataset) { charger(g[n]); return toast(`Gamme « ${n} » chargée.`); }
    if (await confirmer(`Supprimer la gamme « ${n} » de cet appareil ?`)) { delete g[n]; memoire.set("etalonSTL.gammes", g); listerGammes(); }
  }
});
/* Cuve dont l'absorbance est affichée dans « Lire l'abscisse » : la lecture suit sa correction */
const memeA = (p, q) => lire(p) === lire(q) || p.trim() === q.trim();
let ligneLue = null;
$("tabCorps").addEventListener("focusin", () => { ligneLue = E.lignes.find(l => l.t === "I" && memeA(l.y, E.A)) || null; });
$("tabCorps").addEventListener("input", ev => {
  const i = ev.target, l = E.lignes[i.closest("tr").dataset.i]; l[i.dataset.k] = i.value; marquer(i);
  if (i.dataset.k === "y" && l.t === "I") {
    l.fictif = false;
    if (l === ligneLue) { E.A = i.value; $("saisieA").value = E.A; }
  }
  if (i.dataset.k === "x") E.biuret = false;
  rendre();
});
tous(".titres input").forEach(i => i.addEventListener("input", () => { E.titres[i.dataset.titre] = i.value; rendre(); }));
for (const k of ["solute", "milieu", "lambda", "artS", "artM"]) $("d" + k).addEventListener("input", ev => {
  E[k] = ev.target.value;
  if (k === "lambda") ev.target.classList.toggle("invalide", !lambdaOk(E.lambda)); else E.biuret = false;
  rendre();
});
const lambdaOk = v => { const l = lire(v); return l >= 190 && l <= 1100; };
const METRO = ["sr", "uc", "Linf", "Lsup"];
const viderMetro = () => { for (const k of [...METRO, "VC"]) E[k] = ""; E.metroFictif = false; };
$("dgrandeur").addEventListener("change", ev => {
  E.grandeur = ev.target.value; E.unite = G().defaut; E.biuret = false; viderMetro(); if (G().final) { E.V = ""; $("saisieV").value = ""; } options($("dgrandeur"), $("dunite"), E.grandeur, E.unite);
  $("avisUnite").innerHTML = `<div class="note alerte">Vérifier les valeurs de X1 : elles doivent maintenant être des ${G().sym} en ${E.unite}. Elles n’ont pas été converties.</div>`; rendre();
});
$("dunite").addEventListener("change", ev => {
  const avant = E.unite, finAvant = uniteFinale(); E.unite = ev.target.value; E.biuret = false;
  $("avisUnite").innerHTML = `<div class="note">Les valeurs de X1, s(r), u(c) et les limites du contrôle n’ont pas été converties.<div class="barre"><button class="b" id="btnConv">Convertir de ${avant} en ${E.unite}</button></div></div>`;
  $("btnConv").onclick = () => {
    const k = G().unites[avant] / G().unites[E.unite];
    E.lignes.forEach(l => { const x = lire(l.x); if (!isNaN(x)) l.x = String(Number((x * k).toPrecision(10))).replace(".", ","); });
    const uf = GRANDEURS[symFinalCle()].unites, kf = uf[finAvant] / uf[uniteFinale()];
    METRO.forEach(c => { const x = lire(E[c]); if (!isNaN(x)) E[c] = String(Number((x * kf).toPrecision(10))).replace(".", ","); });
    $("avisUnite").innerHTML = ""; remplirChamps(); rendre(); toast("Valeurs converties.");
  };
  rendre();
});
$("btnEtalon").onclick = () => { const n = E.lignes.filter(l => l.t === "E").length; E.lignes.splice(n ? E.lignes.findLastIndex(l => l.t === "E") + 1 : 0, 0, { t: "E", nom: String(n), x: "", y: "" }); E.biuret = false; remplirChamps(); rendre(); };
$("btnEssai").onclick = () => { let n = 1; while (E.lignes.some(l => l.nom === "E" + n)) n++; E.lignes.push({ t: "I", nom: "E" + n, x: "", y: "" }); remplirChamps(); rendre(); };
$("btnBiuret").onclick = async () => { if (await confirmer("Remplacer la saisie en cours par l’exemple Biuret ? Pour la garder, la sauvegarder d’abord.")) { charger(biuret()); toast("Exemple Biuret rétabli."); } };

/* Nouveau dosage */
function nouveauDosage(k = "rho") {
  for (const k of ["solute", "milieu", "lambda"]) { $("n" + k).value = ""; $("n" + k).classList.remove("invalide"); }
  options($("ngrandeur"), $("nunite"), k, GRANDEURS[k].defaut); $("nErreur").innerHTML = ""; $("dlgNouveau").showModal();
}
$("btnNouveau").onclick = () => nouveauDosage();
$("ngrandeur").onchange = ev => options($("ngrandeur"), $("nunite"), ev.target.value, GRANDEURS[ev.target.value].defaut);
$("nAnnuler").onclick = () => $("dlgNouveau").close();
$("dlgNouveau").querySelector("form").onsubmit = ev => { ev.preventDefault(); $("nCreer").click(); };
$("nCreer").onclick = async () => {
  const v = k => $("n" + k).value.trim(), vide = ["solute", "milieu"].filter(k => !v(k));
  ["solute", "milieu"].forEach(k => $("n" + k).classList.toggle("invalide", !v(k)));
  $("nlambda").classList.toggle("invalide", !lambdaOk(v("lambda")));
  if (vide.length || !lambdaOk(v("lambda"))) { $("nErreur").innerHTML = `<div class="note alerte">${vide.length ? "Compléter le soluté et le milieu. " : ""}${lambdaOk(v("lambda")) ? "" : "La longueur d’onde doit être comprise entre 190 et 1 100 nm."}</div>`; return; }
  if (!await confirmer("Vider le tableau et commencer ce nouveau dosage ? L’exemple Biuret reste récupérable.")) return;
  $("dlgNouveau").close();
  const n = biuret();
  charger({ ...n, biuret: false, artS: $("nartS").value, artM: $("nartM").value, solute: v("solute"), milieu: v("milieu"), lambda: v("lambda"), grandeur: $("ngrandeur").value, unite: $("nunite").value, A: "", V: "", lignes: n.lignes.map(l => ({ ...l, x: "", y: "", fictif: false })) });
  montrer("donnees", 0); toast("Nouveau dosage créé : saisir la gamme.");
};

/* Lecture */
$("saisieA").oninput = ev => { E.A = ev.target.value; rendre(); };
$("curseurA").oninput = ev => { E.A = Number(ev.target.value).toFixed(3).replace(".", ","); $("saisieA").value = E.A; rendre(); };
$("saisieV").oninput = ev => { E.V = ev.target.value; rendre(); };
$("choixF").onchange = ev => { const p = ev.target.value === "p"; $("blocFp").hidden = !p; if (!p) E.F = ev.target.value; $("saisieF").value = E.F; rendre(); };
$("saisieF").oninput = ev => { E.F = ev.target.value; rendre(); };
$("choixCs").onchange = ev => { E.cs = Number(ev.target.value); rendre(); };
tous(".modeEleve").forEach(c => c.onchange = () => { eleve = c.checked; memoire.set("etalonSTL.eleve", eleve); rendre(); });
$("btnImage").onclick = exporterImage;
$("btnCopier").onclick = () => copier($("redac").textContent);
async function copier(t) {
  try { await navigator.clipboard.writeText(t); }
  catch { const a = document.createElement("textarea"); a.value = t; document.body.append(a); a.select(); const ok = document.execCommand("copy"); a.remove(); if (!ok) return toast("Copie impossible : sélectionner le texte à la main."); }
  toast("Rédaction copiée.");
}

/* Résultat de mesure */
$("resE1").onchange = ev => { const ch = essaisChoisis(); if (ch.deux?.nom === ev.target.value) E.e2 = ch.un.nom; E.e1 = ev.target.value; rendre(); };
$("resE2").onchange = ev => { E.e2 = ev.target.value; rendre(); };
$("resF").oninput = ev => { E.F = ev.target.value; remplirChamps(); rendre(); };
$("resV").oninput = ev => { E.V = ev.target.value; $("saisieV").value = E.V; rendre(); };
tous("[data-metro]").forEach(i => i.oninput = () => { E[i.dataset.metro] = i.value; E.metroFictif = false; rendre(); });
$("btnExempleRes").onclick = async () => {
  if (!await confirmer("Remplacer la saisie en cours par un exemple Biuret complet, avec des valeurs fictives ? Pour garder la saisie, la sauvegarder d’abord.")) return;
  const n = biuret(), y = { E1: "0,322", E2: "0,328" };
  n.lignes.forEach(l => { if (y[l.nom]) l.y = y[l.nom]; });
  charger({ ...n, titres: E.titres, sr: "0,06", uc: "0,08", Linf: "6,20", Lsup: "6,80", metroFictif: true });
  toast("Exemple complet chargé (valeurs fictives).");
};
$("btnCopierRes").onclick = () => copier($("resRedac").textContent);
tous(".exporter").forEach(b => b.onclick = () => {
  if (!E.lignes.some(l => l.y.trim())) return toast("Saisir d’abord les absorbances dans l’onglet Données.");
  const avis = [];
  if (Object.values(E.titres).some(t => !t.trim())) avis.push("Un titre du graphe est encore vide.");
  if (eleve) avis.push("Mode Élève : les calculs seront remplacés par des lignes à compléter.");
  $("expAvis").textContent = avis.join(" "); $("expAvis").hidden = !avis.length;
  $("dlgExport").showModal();
});
$("expPdf").onclick = () => exporterResultats("pdf");
$("expDocx").onclick = () => exporterResultats("docx");
$("expXlsx").onclick = () => exporterResultats("xlsx");
$("expAnnuler").onclick = () => $("dlgExport").close();

/* NumWorks */
$("etapes").addEventListener("change", ev => {
  etapes[Number(ev.target.closest("li").dataset.e)] = ev.target.checked; memoire.set("etalonSTL.etapes", etapes); marquerEtapes();
  if (ev.target.checked && [0, 1, 2, 3, 4, 5].every(i => etapes[i])) toast("Les 6 étapes sont faites.");
});

/* Gammes, CSV, entraînement */
$("btnSauver").onclick = async () => {
  const n = $("nomGamme").value.trim() || intitule(), g = gammes();
  if (Object.hasOwn(g, n) && !await confirmer(`Remplacer la gamme « ${n} » ?`)) return;
  g[n] = E; toast(memoire.set("etalonSTL.gammes", g) ? `Gamme « ${n} » enregistrée.` : "Enregistrement impossible sur cet appareil."); $("nomGamme").value = ""; listerGammes();
};
$("btnCsvOut").onclick = () => telecharger(new Blob([versCSV()], { type: "text/csv;charset=utf-8" }), nomFichier("gamme " + sol() + " " + E.lambda + "nm") + ".csv");
$("btnCsvIn").onclick = () => $("fichierCsv").click();
$("fichierCsv").onchange = async ev => {
  const f = ev.target.files[0]; ev.target.value = ""; if (!f) return;
  const n = depuisCSV(await f.text());
  if (n.lignes.length < 3) return toast("Fichier non reconnu : colonnes attendues cuve ; abscisse ; A.");
  if (await confirmer(`Remplacer la saisie en cours par les ${n.lignes.length} lignes du fichier ?`)) { charger(n); montrer("donnees", 0); toast("Gamme importée."); }
};
$("btnGenerer").onclick = generer;

/* Info-bulles (survol et toucher) */
const bulle = $("bulle");
for (const t of ["pointerover", "pointerdown"]) document.addEventListener(t, ev => {
  const m = ev.target.dataset?.bulle; bulle.hidden = !m; if (!m) return;
  bulle.textContent = m; const r = ev.target.getBoundingClientRect();
  bulle.style.left = Math.max(8, Math.min(innerWidth - 240, r.left - 60)) + "px";
  bulle.style.top = Math.max(8, r.top - bulle.offsetHeight - 8) + "px";
});
addEventListener("scroll", () => bulle.hidden = true, { passive: true });

/* =====================  Hors ligne et installation  ===================== */
const badge = $("badgeOffline");
let pret = false;
const majBadge = () => { badge.classList.toggle("pret", pret); $("badgeTexte").textContent = pret ? "Prêt hors ligne" : location.protocol === "file:" ? "Fichier local" : navigator.onLine ? "En ligne" : "Hors ligne"; };
majBadge(); addEventListener("online", majBadge); addEventListener("offline", majBadge);
if ("serviceWorker" in navigator && location.protocol.startsWith("http") && document.querySelector('script[src="app.js"]')) {
  const dejaActif = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register("sw.js").then(reg => {
    const proposer = sw => { $("maj").hidden = false; $("btnMaj").onclick = () => sw.postMessage("SKIP_WAITING"); };
    if (reg.waiting && dejaActif) proposer(reg.waiting);
    reg.addEventListener("updatefound", () => { const sw = reg.installing; sw.addEventListener("statechange", () => { if (sw.state === "installed" && navigator.serviceWorker.controller) proposer(sw); }); });
    return navigator.serviceWorker.ready;
  }).then(() => { pret = true; majBadge(); }).catch(majBadge);
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (dejaActif) location.reload(); });
}
let invitation = null;
const btnI = $("btnInstaller"), installee = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const iOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
addEventListener("beforeinstallprompt", e => { e.preventDefault(); invitation = e; btnI.hidden = false; });
addEventListener("appinstalled", () => { btnI.hidden = true; toast("Application installée."); });
if (iOS && !installee && location.protocol.startsWith("http")) btnI.hidden = false;
btnI.onclick = async () => {
  if (invitation) { invitation.prompt(); await invitation.userChoice; invitation = null; btnI.hidden = true; }
  else if (iOS) $("aideIos").hidden = false;
};
$("fermerAideIos").onclick = () => $("aideIos").hidden = true;

/* =====================  Lancement  ===================== */
remplirChamps(); listerGammes(); rendreExos(); montrer("accueil", 0);
