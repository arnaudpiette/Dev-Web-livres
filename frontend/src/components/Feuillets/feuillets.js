import { FEUILLES, avancement, camera } from './scenario';
import { PAPIER, SOMMETS, VIDE } from './nuanceurs';
import composer from './composer';
import TEXTES from './textes';

const COLONNES = 72;
const LIGNES = 64;
const CARTE = 1024;
const TEINTE = [1, 2, 0].map((v) => v / 255); // --encre
const PATE = [243, 241, 235].map((v) => v / 255); // --fond : à plat, la feuille se confond avec le site
const VOILE = 2; // la carte d'ombre, lue une seconde fois
const STORE = 3; // la carte d'ombre du jour
const PAGES = 4; // première unité de texture des pages imprimées
const LAMPE = [-0.3, -0.34, 0.89];
const FENETRE = [0.72, -0.3, 0.62]; // le jour, bas, à droite

function programme(gl, sommets, fragments) {
  const p = gl.createProgram();
  [[gl.VERTEX_SHADER, sommets], [gl.FRAGMENT_SHADER, fragments]].forEach(([type, source]) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(p, s);
  });
  gl.bindAttribLocation(p, 0, 'place');
  gl.linkProgram(p);
  return p;
}

/** Retrouve les réglages d'un programme compilé. */
function verifier(gl, p) {
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'nuanceur refusé');
  const lieux = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i += 1) {
    const { name } = gl.getActiveUniform(p, i);
    lieux[name] = gl.getUniformLocation(p, name);
  }
  return { p, lieux };
}

/** Rend la main au navigateur : la page reste réactive pendant la préparation. */
const souffler = (ms = 0) => new Promise((suite) => { setTimeout(suite, ms); });

/**
 * Attend que la carte graphique ait fini son travail. Lui poser une question trop tôt bloquerait la page
 * jusqu'à la réponse ; on lui demande donc seulement, de temps en temps, si elle est prête.
 */
async function patienter(gl, programmes = []) {
  const compilation = gl.getExtension('KHR_parallel_shader_compile');
  const repere = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const prete = () => gl.getSyncParameter(repere, gl.SYNC_STATUS) === gl.SIGNALED
    && (!compilation || programmes.every((p) => gl.getProgramParameter(p, compilation.COMPLETION_STATUS_KHR)));
  const limite = performance.now() + 2000;
  const attendre = async () => {
    await souffler(8);
    if (!prete() && performance.now() < limite) await attendre();
  };
  await attendre();
  gl.deleteSync(repere);
}

function creerGrille(gl) {
  const points = [];
  const faces = [];
  for (let y = 0; y <= LIGNES; y += 1) {
    for (let x = 0; x <= COLONNES; x += 1) {
      points.push(x / COLONNES, y / LIGNES);
      if (x < COLONNES && y < LIGNES) {
        const a = y * (COLONNES + 1) + x;
        const b = a + COLONNES + 1;
        faces.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(faces), gl.STATIC_DRAW);
  return faces.length;
}

/** Projection sans perspective, vue depuis la lampe, qui contient toutes les positions possibles du papier. */
function depuisLampe(source, L, H) {
  const n = Math.hypot(...source);
  const z = source.map((v) => v / n);
  const r = Math.hypot(z[2], z[0]);
  const x = [z[2] / r, 0, -z[0] / r];
  const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  const bornes = [x, y, z].map((axe) => {
    const valeurs = [];
    [-1.4 * L, 1.4 * L].forEach((a) => [-0.35 * H, 1.35 * H].forEach((b) => [-20, 1.3 * L].forEach((c) => {
      valeurs.push(a * axe[0] + b * axe[1] + c * axe[2]);
    })));
    return [Math.min(...valeurs), Math.max(...valeurs)];
  });
  const e = bornes.map(([a, b]) => 1 / (b - a));
  return {
    soleil: z,
    echelle: e,
    matrice: new Float32Array([
      x[0] * e[0], y[0] * e[1], -z[0] * e[2], 0,
      x[1] * e[0], y[1] * e[1], -z[1] * e[2], 0,
      x[2] * e[0], y[2] * e[1], -z[2] * e[2], 0,
      -bornes[0][0] * e[0], -bornes[1][0] * e[1], bornes[2][1] * e[2], 1,
    ]),
  };
}

/**
 * Des pages de livre qui tournent devant le site. La première est blanche, comme lui.
 * `encre` : ce qui est imprimé sur elle, dessiné à la taille de l'écran.
 * Rend `null` si l'appareil ne sait pas le faire. Le travail est découpé pour ne pas bloquer la page.
 */
export default async function creerFeuillets({ largeur: W, hauteur: H, encre }) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'high-performance' });
  if (!gl) return null;

  const programmes = [programme(gl, SOMMETS, PAPIER), programme(gl, SOMMETS, VIDE)];
  const nombre = creerGrille(gl);
  const lampe = depuisLampe(LAMPE, W, H);
  const fenetre = depuisLampe(FENETRE, W, H);
  const recul = 2.1 * Math.max(W, H * 0.8);
  // La reliure est juste hors de l'écran, à gauche ; les autres bords dépassent aussi.
  const feuille = [-0.1 * W, -0.3 * H, 1.24 * W, 1.6 * H];

  const texture = (unite, filtre) => {
    gl.activeTexture(gl.TEXTURE0 + unite);
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtre);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtre);
    return t;
  };
  texture(1, gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, encre);
  const nettete = gl.getExtension('EXT_texture_filter_anisotropic');
  await TEXTES.reduce(async (avant, texte, i) => {
    await avant;
    await souffler();
    texture(PAGES + i, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, composer(texte, feuille));
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (nettete) gl.texParameterf(gl.TEXTURE_2D, nettete.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  }, null);
  await patienter(gl, programmes);
  const [papier, ombre] = programmes.map((p) => verifier(gl, p));
  // Ce que voit chaque source de lumière : une carte de profondeur, et le cadre où la dessiner.
  const cadrer = (unite) => {
    const carte = texture(unite, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, CARTE, CARTE, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    const cadre = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, cadre);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, carte, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    return { carte, cadre };
  };
  const { carte, cadre } = cadrer(0);
  const cadreFenetre = cadrer(STORE).cadre;
  gl.activeTexture(gl.TEXTURE0 + VOILE);
  gl.bindTexture(gl.TEXTURE_2D, carte);
  const compare = gl.createSampler();
  [
    [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL],
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ].forEach(([reglage, valeur]) => gl.samplerParameteri(compare, reglage, valeur));
  gl.bindSampler(VOILE, compare);
  gl.bindSampler(STORE, compare);

  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.frontFace(gl.CW); // l'axe vertical de la page descend

  const regler = (finesse) => {
    canvas.width = Math.round(W * finesse);
    canvas.height = Math.round(H * finesse);
  };

  /** La même caméra sert aux feuilles et au vrai site, qui est la dernière page. */
  const placer = (t) => {
    const c = camera(t);
    const perspective = new DOMMatrix();
    perspective.m34 = -1 / recul;
    return perspective
      .scale(c.zoom, c.zoom, c.zoom)
      .translate(c.glisse * W, 0)
      .rotateAxisAngle(0, 0, 1, c.roulis)
      .rotateAxisAngle(1, 0, 0, c.bascule)
      .rotateAxisAngle(0, 1, 0, c.lacet);
  };

  const poserFeuilles = ({ lieux }, t) => {
    gl.uniform4fv(lieux.feuille, feuille);
    gl.uniform1i(lieux.sol, 0);
    const enAttente = FEUILLES.findIndex((f) => avancement(f, t) === 0);
    FEUILLES.forEach((f, i) => {
      const u = avancement(f, t);
      // Ni les pages déjà sorties de l'écran, ni celles cachées sous une page à plat.
      if (u === 1 || (enAttente >= 0 && i > enAttente)) return;
      const dessous = 1.5 * (u < 0.5 ? FEUILLES.length - i : i + 1);
      if (lieux.imprimee) {
        gl.uniform1i(lieux.imprimee, i === 0 ? 1 : 0);
        gl.uniform1i(lieux.pageRecto, PAGES + ((2 * i + TEXTES.length - 1) % TEXTES.length));
        gl.uniform1i(lieux.pageVerso, PAGES + ((2 * i) % TEXTES.length));
      }
      gl.uniform4f(lieux.tour, u, f.biais, f.courbe, dessous);
      gl.drawElements(gl.TRIANGLES, nombre, gl.UNSIGNED_SHORT, 0);
    });
  };

  return {
    canvas,
    regler,
    prete: () => patienter(gl),
    rendre(t) {
      const ecran = new DOMMatrix();
      ecran.m11 = 2 / W;
      ecran.m22 = -2 / H;
      ecran.m33 = -1 / (6 * Math.max(W, H));
      const vue = ecran.multiply(placer(t)).translate(-W / 2, -H / 2).toFloat32Array();

      gl.useProgram(ombre.p);
      gl.uniform1i(ombre.lieux.ombres, 1);
      gl.viewport(0, 0, CARTE, CARTE);
      [[cadre, lampe], [cadreFenetre, fenetre]].forEach(([destination, source]) => {
        gl.uniformMatrix4fv(ombre.lieux.lumiere, false, source.matrice);
        gl.bindFramebuffer(gl.FRAMEBUFFER, destination);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        poserFeuilles(ombre, t);
      });

      const { p, lieux } = papier;
      gl.useProgram(p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      // eslint-disable-next-line no-bitwise
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(lieux.vue, false, vue);
      gl.uniformMatrix4fv(lieux.lumiere, false, lampe.matrice);
      gl.uniform3fv(lieux.soleil, lampe.soleil);
      gl.uniform3fv(lieux.echelle, lampe.echelle);
      gl.uniform2f(lieux.etendue, W, H);
      gl.uniform1f(lieux.vie, camera(t).lumiere);
      gl.uniformMatrix4fv(lieux.fenetre, false, fenetre.matrice);
      gl.uniform3fv(lieux.rayon, fenetre.soleil);
      gl.uniform1f(lieux.derive, 0.03 * t);
      gl.uniform1i(lieux.store, STORE);
      gl.uniform1i(lieux.carte, 0);
      gl.uniform1i(lieux.voile, VOILE);
      gl.uniform1i(lieux.encre, 1);
      gl.uniform1i(lieux.pageRecto, PAGES);
      gl.uniform1i(lieux.pageVerso, PAGES);
      gl.uniform3fv(lieux.teinte, TEINTE);
      gl.uniform3fv(lieux.pate, PATE);
      poserFeuilles(papier, t);
      // Le site en dernier : seul ce qui reste découvert est calculé.
      gl.uniform1i(lieux.sol, 1);
      gl.drawElements(gl.TRIANGLES, nombre, gl.UNSIGNED_SHORT, 0);
    },
    /** Place un morceau du site, dont le coin est en (x, y), sur la dernière page. */
    transformer(t, x, y) {
      return new DOMMatrix().translate(W / 2 - x, H / 2 - y)
        .multiply(placer(t)).translate(x - W / 2, y - H / 2)
        .toString();
    },
    detruire() { gl.getExtension('WEBGL_lose_context')?.loseContext(); canvas.remove(); },
  };
}
