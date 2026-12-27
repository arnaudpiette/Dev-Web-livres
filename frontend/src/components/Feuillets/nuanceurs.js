// Programmes de la carte graphique. Les positions sont en pixels de la page, z vers le lecteur.

export const SOMMETS = `#version 300 es
precision highp float;
in vec2 place;
uniform mat4 vue;
uniform mat4 lumiere;
uniform vec4 feuille;   // reliure, haut, largeur, hauteur
uniform vec4 tour;      // avancement, biais, courbe, épaisseur du dessous
uniform vec2 etendue;
uniform bool sol;
uniform bool ombres;
out vec3 point;
out vec3 normale;
out vec2 repere;
const float PI = 3.14159265;

// Inclinaison du papier à la distance s de la reliure (0 à 1), sur la ligne v.
// Le bord libre mène d'abord le mouvement, puis traîne derrière en retombant.
float pente(float s, float v) {
  float u = clamp(tour.x * (1. + tour.y) - tour.y * (1. - v), 0., 1.);
  float milieu = PI * (.5 - .5 * cos(PI * u));
  return clamp(milieu + tour.z * sin(2. * PI * u) * (s - .5), 0., PI);
}
vec3 poser(float s, float v) {
  vec2 p = vec2(0.);
  for (int i = 0; i < 20; i++) {
    float a = pente(s * (float(i) + .5) / 20., v);
    p += vec2(cos(a), sin(a)) * s / 20.;
  }
  return vec3(feuille.x + feuille.z * p.x, feuille.y + feuille.w * v, tour.w + feuille.z * p.y);
}
void main() {
  repere = place;
  if (sol) {
    point = vec3((place * 14. - 6.5) * etendue, 0.);
    normale = vec3(0., 0., 1.);
  } else {
    point = poser(place.x, place.y);
    float a = pente(place.x, place.y);
    normale = normalize(cross(vec3(cos(a), 0., sin(a)), poser(place.x, place.y + .01) - point));
  }
  gl_Position = ombres ? vec4((lumiere * vec4(point, 1.)).xyz * 2. - 1., 1.) : vue * vec4(point, 1.);
}`;

export const VIDE = `#version 300 es
precision mediump float;
void main() {}`;

export const PAPIER = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec3 point;
in vec3 normale;
in vec2 repere;
uniform mat4 lumiere;
uniform vec3 soleil;
uniform vec3 echelle;   // passage des pixels aux coordonnées de la carte d'ombre
uniform vec4 feuille;
uniform vec2 etendue;
uniform float vie;
uniform bool sol;
uniform bool imprimee;
uniform sampler2D carte;
uniform sampler2D encre;
out vec4 couleur;

float hasard(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
float grain(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1., 0.), vec2(127.1, 311.7)),
    dot(i + vec2(0., 1.), vec2(127.1, 311.7)), dot(i + 1., vec2(127.1, 311.7)))) * 43758.5453);
  return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y) - .5;
}
vec2 disque(int i, float n, float tourne) {
  float a = float(i) * 2.3999632 + tourne;
  return sqrt((float(i) + .5) / n) * vec2(cos(a), sin(a));
}
// Ombre nette au contact du papier, de plus en plus floue quand la feuille s'éloigne.
float eclaire(vec3 p) {
  float unite = max(etendue.x, etendue.y) / 1000.;
  vec3 q = (lumiere * vec4(p, 1.)).xyz;
  if (any(lessThan(q, vec3(0.))) || any(greaterThan(q, vec3(1.)))) return 1.;
  float tourne = hasard(gl_FragCoord.xy) * 6.2831853;
  float seuil = q.z - 5. * unite * echelle.z;
  float somme = 0., nombre = 0.;
  for (int i = 0; i < 12; i++) {
    float d = texture(carte, q.xy + disque(i, 12., tourne) * 110. * unite * echelle.xy).r;
    if (d < seuil) { somme += d; nombre += 1.; }
  }
  if (nombre < .5) return 1.;
  float flou = clamp((q.z - somme / nombre) / echelle.z * .42, 4. * unite, 150. * unite);
  float distance = (q.z - somme / nombre) / echelle.z / unite;
  float clair = 0.;
  for (int i = 0; i < 20; i++) clair += step(seuil, texture(carte, q.xy + disque(i, 20., tourne) * flou * echelle.xy).r);
  // Une feuille haut levée laisse passer la lumière de la pièce.
  return mix(clair / 20., 1., .72 * smoothstep(30., 420., distance));
}
void main() {
  bool recto = gl_FrontFacing;
  vec3 n = normalize(normale) * (recto || sol ? 1. : -1.);
  float unite = max(etendue.x, etendue.y) / 1000.;
  float face = dot(n, soleil) / soleil.z;
  float jour = eclaire(point + n * 5. * unite);
  vec3 ambiante = vec3(.77, .782, .815);
  vec3 c = ambiante * mix(.9, 1., n.z * n.z)
    + (1. - ambiante) * (clamp(face, 0., 1.3) * jour + .78 * max(-face, 0.)); // le papier est un peu translucide
  // Une lampe en haut à gauche, et le grain du papier.
  c *= 1. - .11 * smoothstep(.1, 1.5, distance(point.xy / max(etendue.x, etendue.y), vec2(.2, .05)));
  c *= 1. + .022 * grain(point.xy / unite * .9) + .012 * grain(point.xy / unite * vec2(.2, .3));
  if (!sol) {
    float bord = (1. - repere.x) * feuille.z;
    c *= 1. - .2 * (1. - smoothstep(0., 2.2 * unite, bord));
  }
  c = mix(vec3(1.), min(c, 1.), vie);
  if (sol) {
    // Posée par-dessus le vrai site : seule l'ombre est peinte.
    float bas = min(c.r, min(c.g, c.b));
    couleur = vec4(c - bas, 1. - bas);
    return;
  }
  if (imprimee) {
    vec2 uv = vec2(feuille.x + repere.x * feuille.z, feuille.y + repere.y * feuille.w) / etendue;
    if (all(greaterThan(uv, vec2(0.))) && all(lessThan(uv, vec2(1.)))) {
      vec4 e = texture(encre, uv);
      float force = recto ? 1. : .07;
      c = c * (1. - e.a * force) + e.rgb * force * mix(1., c.g, .5);
    }
  }
  couleur = vec4(c, 1.);
}`;
