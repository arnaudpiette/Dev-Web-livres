import{a as e,i as t,n}from"./index-zuIZ9236.js";var r=`#version 300 es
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

// Inclinaison du papier : x au milieu de la feuille, y sa variation de la reliure au bord, sur la ligne v.
// Le bord libre mène d'abord le mouvement, puis traîne derrière en retombant.
vec2 pente(float v) {
  float u = clamp(tour.x * (1. + tour.y) - tour.y * (1. - v), 0., 1.);
  return vec2(PI * (.5 - .5 * cos(PI * u)), tour.z * sin(2. * PI * u));
}
// Somme exacte des pentes de la reliure à la distance s (0 à 1) : la forme de la feuille.
vec3 poser(float s, float v) {
  vec2 a = pente(v);
  float k = a.y, a0 = a.x - .5 * k;
  vec2 p;
  if (abs(k) < .02) {
    p = s * vec2(cos(a.x), sin(a.x));
  } else {
    // Entre ces deux distances le papier se courbe ; avant et après, il est à plat.
    vec2 limites = vec2(-a0, PI - a0) / k;
    float debut = clamp(min(limites.x, limites.y), 0., s);
    float fin = clamp(max(limites.x, limites.y), 0., s);
    float b = a0 + k * debut, c = a0 + k * fin;
    p = vec2(sin(c) - sin(b), cos(b) - cos(c)) / k;
    p.x += sign(k) * (debut - (s - fin));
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
    vec2 plan = pente(place.y);
    float a = clamp(plan.x + plan.y * (place.x - .5), 0., PI);
    normale = normalize(cross(vec3(cos(a), 0., sin(a)), poser(place.x, place.y + .01) - point));
  }
  gl_Position = ombres ? vec4((lumiere * vec4(point, 1.)).xyz * 2. - 1., 1.) : vue * vec4(point, 1.);
}`,i=`#version 300 es
precision mediump float;
void main() {}`,a=`#version 300 es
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
uniform highp sampler2DShadow voile; // la même, lue avec comparaison adoucie
uniform mat4 fenetre;
uniform vec3 rayon;     // vers la fenêtre, à droite
uniform float derive;
uniform highp sampler2DShadow store; // ce que les feuilles cachent à la fenêtre
uniform sampler2D encre;
uniform sampler2D pageRecto;
uniform sampler2D pageVerso;
uniform vec3 teinte;
uniform vec3 pate;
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
  for (int i = 0; i < 8; i++) {
    float d = texture(carte, q.xy + disque(i, 8., tourne) * 110. * unite * echelle.xy).r;
    if (d < seuil) { somme += d; nombre += 1.; }
  }
  if (nombre < .5) return 1.;
  float flou = clamp((q.z - somme / nombre) / echelle.z * .42, 4. * unite, 150. * unite);
  float distance = (q.z - somme / nombre) / echelle.z / unite;
  float clair = 0.;
  for (int i = 0; i < 12; i++) clair += texture(voile, vec3(q.xy + disque(i, 12., tourne) * flou * echelle.xy, seuil));
  // Une feuille haut levée laisse passer la lumière de la pièce.
  return mix(clair / 12., 1., .72 * smoothstep(30., 420., distance));
}
float bande(float x, float debut, float fin, float flou) {
  return smoothstep(debut - flou, debut + flou, x) * (1. - smoothstep(fin - flou, fin + flou, x));
}
// Le jour par deux grandes fenêtres, à droite : leurs reflets glissent sur le papier quand il se courbe.
float fenetres(vec3 p) {
  vec2 q = (p.xy - p.z * rayon.xy / rayon.z) / max(etendue.x, etendue.y);
  q = vec2(q.x * .94 - q.y * .34, q.x * .34 + q.y * .94) + vec2(-derive, derive * .35);
  float flou = mix(.03, .012, clamp(p.x / etendue.x, 0., 1.)); // plus net près des fenêtres
  return bande(q.x, .02, .84, flou) * (bande(q.y, .13, .35, flou) + bande(q.y, .47, .69, flou));
}
float visible(vec3 p) {
  vec3 q = (fenetre * vec4(p, 1.)).xyz;
  if (any(lessThan(q, vec3(0.))) || any(greaterThan(q, vec3(1.)))) return 1.;
  float tourne = hasard(gl_FragCoord.xy) * 6.2831853, clair = 0.;
  for (int i = 0; i < 4; i++) clair += texture(store, vec3(q.xy + disque(i, 4., tourne) * .004, q.z - .004));
  return clair / 4.;
}
void main() {
  bool recto = gl_FrontFacing;
  vec3 n = normalize(normale) * (recto || sol ? 1. : -1.);
  float unite = max(etendue.x, etendue.y) / 1000.;
  float face = dot(n, soleil) / soleil.z;
  float jour = eclaire(point + n * 5. * unite);
  vec3 ambiante = vec3(.835, .83, .81);
  vec3 c = ambiante * mix(.9, 1., n.z * n.z)
    + (1. - ambiante) * (clamp(face, 0., 1.3) * jour + .78 * max(-face, 0.)); // le papier est un peu translucide
  // La pièce est dans la pénombre, sauf là où le jour entre.
  float incidence = dot(n, rayon) / rayon.z;
  float direct = fenetres(point) * (clamp(incidence, 0., 1.35) + .5 * clamp(-incidence, 0., 1.));
  if (direct > .01) direct *= visible(point + n * 6. * unite);
  c = c * vec3(.85, .85, .855) + direct * .24;
  // Une lampe en haut à gauche, et le grain du papier.
  c *= 1. - .11 * smoothstep(.1, 1.5, distance(point.xy / max(etendue.x, etendue.y), vec2(.2, .05)));
  c *= 1. + .022 * grain(point.xy / unite * .9) + .012 * grain(point.xy / unite * vec2(.2, .3));
  if (!sol) {
    float bord = (1. - repere.x) * feuille.z;
    c *= 1. - .2 * (1. - smoothstep(0., 2.2 * unite, bord));
  }
  c = mix(vec3(1.), min(c, sol ? 1. : 1.05), vie);
  float blancheur = min(direct, 1.) * vie; // la lumière est blanche, le papier crème
  if (sol) {
    // Posée par-dessus le vrai site : seules l'ombre et la lumière sont peintes.
    float bas = min(c.r, min(c.g, c.b));
    couleur = vec4(c - bas + blancheur * (1. - pate), 1. - bas);
    return;
  }
  c *= mix(pate, vec3(1.), blancheur);
  // Le texte de ce côté, et celui de l'autre côté qui transparaît à peine.
  float devant = imprimee ? 0. : texture(pageRecto, repere, -.6).r;
  float derriere = texture(pageVerso, vec2(1. - repere.x, repere.y), -.6).r;
  float depot = recto ? devant + .05 * derriere * (imprimee ? vie : 1.) : derriere + .05 * devant;
  depot = min(depot, 1.) * (.9 + .16 * grain(repere * feuille.zw / unite * .7));
  c = mix(c, teinte + .1 * c, depot);
  if (imprimee) {
    vec2 uv = vec2(feuille.x + repere.x * feuille.z, feuille.y + repere.y * feuille.w) / etendue;
    if (all(greaterThan(uv, vec2(0.))) && all(lessThan(uv, vec2(1.)))) {
      vec4 e = texture(encre, uv);
      float force = recto ? 1. : .07;
      c = c * (1. - e.a * force) + e.rgb * force * mix(1., c.g, .5);
    }
  }
  couleur = vec4(c, 1.);
}`,o=2048,s=`"Young Serif", Georgia, serif`;function c({auteur:e,livre:t,titre:n,page:r,texte:i},[,,a,c]){let l=document.createElement(`canvas`);l.width=o,l.height=Math.round(o*c/a);let u=l.getContext(`2d`,{alpha:!1});u.scale(o/a,o/a),u.fillStyle=`#fff`,u.textBaseline=`alphabetic`;let d=a*.12,f=a-2*d,p=f/(a>700?36:21),m=p*(a>700?1.62:1.85),h=(e,t,n,r=0)=>{u.font=`400 ${n}px ${s}`,u.letterSpacing=`${r}px`,u.fillText(e,(a-u.measureText(e).width+r)/2,t),u.letterSpacing=`0px`},g=n?c*.29:c*.13;return n?(h(n,g,p*1.7),g+=m*2.6):(h(`${e}, ${t}`,c*.075,p*.62,p*.03),h(String(r),c*.955,p*.7)),i.forEach((e,t)=>{let r=!!n&&t===0,i=p*4.45,a=0;r&&(u.font=`400 ${i}px ${s}`,u.fillText(e[0],d,g+2*m),a=u.measureText(e[0]).width+p*.3),u.font=`400 ${p}px ${s}`;let o=e=>{let t=0;return r?t=e<3?a:0:e===0&&(t=p*1.4),{x:d+t,largeur:f-t}},l=e=>u.measureText(e).width,h=function(e,t,n){let r=[],i=[];return e.replace(/ ([;:!?»])/g,`\xA0$1`).replace(/([«—]) /g,`$1\xA0`).split(` `).forEach(e=>{i.length&&n([...i,e].join(` `))>t(r.length).largeur&&(r.push(i),i=[]),i.push(e)}),[...r,i]}(r?e.slice(1):e,o,l);h.forEach((e,t)=>{if(g>c*.91)return;let{x:n,largeur:r}=o(t),i=t===h.length-1,a=r-e.reduce((e,t)=>e+l(t),0),s=l(` `),d=i||e.length<2?s:Math.min(a/(e.length-1),2.6*s);e.reduce((e,t)=>(u.fillText(t,e,g),e+l(t)+d),n),g+=m})}),l}var l=[{auteur:`Marcel Proust`,livre:`Du côté de chez Swann`,titre:`Combray`,texte:[`Longtemps, je me suis couché de bonne heure. Parfois, à peine ma bougie éteinte, mes yeux se fermaient si vite que je n’avais pas le temps de me dire : « Je m’endors. » Et, une demi-heure après, la pensée qu’il était temps de chercher le sommeil m’éveillait ; je voulais poser le volume que je croyais avoir encore dans les mains et souffler ma lumière ; je n’avais pas cessé en dormant de faire des réflexions sur ce que je venais de lire, mais ces réflexions avaient pris un tour un peu particulier ; il me semblait que j’étais moi-même ce dont parlait l’ouvrage : une église, un quatuor, la rivalité de François Ier et de Charles-Quint.`]},{auteur:`Voltaire`,livre:`Candide`,page:8,texte:[`Il y avait en Westphalie, dans le château de M. le baron de Thunder-ten-tronckh, un jeune garçon à qui la nature avait donné les mœurs les plus douces. Sa physionomie annonçait son âme. Il avait le jugement assez droit, avec l’esprit le plus simple ; c’est, je crois, pour cette raison qu’on le nommait Candide. Les anciens domestiques de la maison soupçonnaient qu’il était fils de la sœur de monsieur le baron et d’un bon et honnête gentilhomme du voisinage, que cette demoiselle ne voulut jamais épouser parce qu’il n’avait pu prouver que soixante et onze quartiers, et que le reste de son arbre généalogique avait été perdu par l’injure du temps.`,`Monsieur le baron était un des plus puissants seigneurs de la Westphalie, car son château avait une porte et des fenêtres. Sa grande salle même était ornée d’une tapisserie. Tous les chiens de ses basses-cours composaient une meute dans le besoin ; ses palefreniers étaient ses piqueurs ; le vicaire du village était son grand aumônier. Ils l’appelaient tous Monseigneur, et ils riaient quand il faisait des contes.`]},{auteur:`Gustave Flaubert`,livre:`Madame Bovary`,titre:`I`,texte:[`Nous étions à l’étude, quand le Proviseur entra, suivi d’un nouveau habillé en bourgeois et d’un garçon de classe qui portait un grand pupitre. Ceux qui dormaient se réveillèrent, et chacun se leva comme surpris dans son travail.`,`Le Proviseur nous fit signe de nous rasseoir ; puis, se tournant vers le maître d’études :`,`— Monsieur Roger, lui dit-il à demi-voix, voici un élève que je vous recommande, il entre en cinquième. Si son travail et sa conduite sont méritoires, il passera dans les grands, où l’appelle son âge.`]},{auteur:`Jules Verne`,livre:`Vingt mille lieues sous les mers`,page:13,texte:[`L’année 1866 fut marquée par un événement bizarre, un phénomène inexpliqué et inexplicable que personne n’a sans doute oublié. Sans parler des rumeurs qui agitaient les populations des ports et surexcitaient l’esprit public à l’intérieur des continents, les gens de mer furent particulièrement émus.`,`En effet, depuis quelque temps, plusieurs navires s’étaient rencontrés sur mer avec « une chose énorme », un objet long, fusiforme, parfois phosphorescent, infiniment plus vaste et plus rapide qu’une baleine.`,`Les faits relatifs à cette apparition, consignés aux divers livres de bord, s’accordaient assez exactement sur la structure de l’objet ou de l’être en question, la vitesse inouïe de ses mouvements, la puissance surprenante de sa locomotion, la vie particulière dont il semblait doué. Si c’était un cétacé, il surpassait en volume tous ceux que la science avait classés jusqu’alors.`]},{auteur:`Émile Zola`,livre:`Germinal`,titre:`Première partie`,texte:[`Dans la plaine rase, sous la nuit sans étoiles, d’une obscurité et d’une épaisseur d’encre, un homme suivait seul la grande route de Marchiennes à Montsou, dix kilomètres de pavé coupant tout droit, à travers les champs de betteraves. Devant lui, il ne voyait même pas le sol noir, et il n’avait la sensation de l’immense horizon plat que par les souffles du vent de mars, des rafales larges comme sur une mer, glacées d’avoir balayé des lieues de marais et de terres nues.`]}],u=72,d=64,f=1024,p=[1,2,0].map(e=>e/255),m=[243,241,235].map(e=>e/255),h=2,g=3,_=4,v=[-.3,-.34,.89],y=[.72,-.3,.62];function b(e,t,n){let r=e.createProgram();return[[e.VERTEX_SHADER,t],[e.FRAGMENT_SHADER,n]].forEach(([t,n])=>{let i=e.createShader(t);e.shaderSource(i,n),e.compileShader(i),e.attachShader(r,i)}),e.bindAttribLocation(r,0,`place`),e.linkProgram(r),r}var x=(e=0)=>new Promise(t=>{setTimeout(t,e)});async function S(e,t=[]){let n=e.getExtension(`KHR_parallel_shader_compile`),r=e.fenceSync(e.SYNC_GPU_COMMANDS_COMPLETE,0);e.flush();let i=performance.now()+2e3,a=async()=>{await x(8),(e.getSyncParameter(r,e.SYNC_STATUS)!==e.SIGNALED||n&&!t.every(t=>e.getProgramParameter(t,n.COMPLETION_STATUS_KHR)))&&performance.now()<i&&await a()};await a(),e.deleteSync(r)}function C(e,t,n){let r=Math.hypot(...e),i=e.map(e=>e/r),a=Math.hypot(i[2],i[0]),o=[i[2]/a,0,-i[0]/a],s=[i[1]*o[2]-i[2]*o[1],i[2]*o[0]-i[0]*o[2],i[0]*o[1]-i[1]*o[0]],c=[o,s,i].map(e=>{let r=[];return[-1.4*t,1.4*t].forEach(i=>[-.35*n,1.35*n].forEach(n=>[-20,1.3*t].forEach(t=>{r.push(i*e[0]+n*e[1]+t*e[2])}))),[Math.min(...r),Math.max(...r)]}),l=c.map(([e,t])=>1/(t-e));return{soleil:i,echelle:l,matrice:new Float32Array([o[0]*l[0],s[0]*l[1],-i[0]*l[2],0,o[1]*l[0],s[1]*l[1],-i[1]*l[2],0,o[2]*l[0],s[2]*l[1],-i[2]*l[2],0,-c[0][0]*l[0],-c[1][0]*l[1],c[2][1]*l[2],1])}}async function w({largeur:o,hauteur:s,encre:w}){let T=document.createElement(`canvas`),E=T.getContext(`webgl2`,{alpha:!0,antialias:!0,powerPreference:`high-performance`});if(!E)return null;let D=[b(E,r,a),b(E,r,i)],O=function(e){let t=[],n=[];for(let e=0;e<=d;e+=1)for(let r=0;r<=u;r+=1)if(t.push(r/u,e/d),r<u&&e<d){let t=e*73+r,i=t+u+1;n.push(t,t+1,i,t+1,i+1,i)}return e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array(t),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ELEMENT_ARRAY_BUFFER,new Uint16Array(n),e.STATIC_DRAW),n.length}(E),k=C(v,o,s),A=C(y,o,s),j=2.1*Math.max(o,s*.8),M=[-.1*o,-.3*s,1.24*o,1.6*s],N=(e,t)=>{E.activeTexture(E.TEXTURE0+e);let n=E.createTexture();return E.bindTexture(E.TEXTURE_2D,n),E.texParameteri(E.TEXTURE_2D,E.TEXTURE_WRAP_S,E.CLAMP_TO_EDGE),E.texParameteri(E.TEXTURE_2D,E.TEXTURE_WRAP_T,E.CLAMP_TO_EDGE),E.texParameteri(E.TEXTURE_2D,E.TEXTURE_MAG_FILTER,t),E.texParameteri(E.TEXTURE_2D,E.TEXTURE_MIN_FILTER,t),n};N(1,E.LINEAR),E.pixelStorei(E.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),E.texImage2D(E.TEXTURE_2D,0,E.RGBA,E.RGBA,E.UNSIGNED_BYTE,w);let P=E.getExtension(`EXT_texture_filter_anisotropic`);await l.reduce(async(e,t,n)=>{await e,await x(),N(_+n,E.LINEAR),E.texImage2D(E.TEXTURE_2D,0,E.R8,E.RED,E.UNSIGNED_BYTE,c(t,M)),E.generateMipmap(E.TEXTURE_2D),E.texParameteri(E.TEXTURE_2D,E.TEXTURE_MIN_FILTER,E.LINEAR_MIPMAP_LINEAR),P&&E.texParameterf(E.TEXTURE_2D,P.TEXTURE_MAX_ANISOTROPY_EXT,8)},null),await S(E,D);let[F,I]=D.map(e=>function(e,t){if(!e.getProgramParameter(t,e.LINK_STATUS))throw Error(e.getProgramInfoLog(t)||`nuanceur refusé`);let n={};for(let r=0;r<e.getProgramParameter(t,e.ACTIVE_UNIFORMS);r+=1){let{name:i}=e.getActiveUniform(t,r);n[i]=e.getUniformLocation(t,i)}return{p:t,lieux:n}}(E,e)),L=e=>{let t=N(e,E.NEAREST);E.texImage2D(E.TEXTURE_2D,0,E.DEPTH_COMPONENT24,f,f,0,E.DEPTH_COMPONENT,E.UNSIGNED_INT,null);let n=E.createFramebuffer();return E.bindFramebuffer(E.FRAMEBUFFER,n),E.framebufferTexture2D(E.FRAMEBUFFER,E.DEPTH_ATTACHMENT,E.TEXTURE_2D,t,0),E.drawBuffers([E.NONE]),E.readBuffer(E.NONE),{carte:t,cadre:n}},{carte:R,cadre:z}=L(0),B=L(g).cadre;E.activeTexture(E.TEXTURE0+h),E.bindTexture(E.TEXTURE_2D,R);let V=E.createSampler();[[E.TEXTURE_COMPARE_MODE,E.COMPARE_REF_TO_TEXTURE],[E.TEXTURE_COMPARE_FUNC,E.LEQUAL],[E.TEXTURE_MIN_FILTER,E.LINEAR],[E.TEXTURE_MAG_FILTER,E.LINEAR],[E.TEXTURE_WRAP_S,E.CLAMP_TO_EDGE],[E.TEXTURE_WRAP_T,E.CLAMP_TO_EDGE]].forEach(([e,t])=>E.samplerParameteri(V,e,t)),E.bindSampler(h,V),E.bindSampler(g,V),E.enable(E.DEPTH_TEST),E.depthFunc(E.LEQUAL),E.frontFace(E.CW);let H=e=>{T.width=Math.round(o*e),T.height=Math.round(s*e)},U=t=>{let n=e(t),r=new DOMMatrix;return r.m34=-1/j,r.scale(n.zoom,n.zoom,n.zoom).translate(n.glisse*o,0).rotateAxisAngle(0,0,1,n.roulis).rotateAxisAngle(1,0,0,n.bascule).rotateAxisAngle(0,1,0,n.lacet)},W=({lieux:e},r)=>{E.uniform4fv(e.feuille,M),E.uniform1i(e.sol,0);let i=n.findIndex(e=>t(e,r)===0);n.forEach((a,o)=>{let s=t(a,r);if(s===1||i>=0&&o>i)return;let c=1.5*(s<.5?n.length-o:o+1);e.imprimee&&(E.uniform1i(e.imprimee,+(o===0)),E.uniform1i(e.pageRecto,_+(2*o+l.length-1)%l.length),E.uniform1i(e.pageVerso,_+2*o%l.length)),E.uniform4f(e.tour,s,a.biais,a.courbe,c),E.drawElements(E.TRIANGLES,O,E.UNSIGNED_SHORT,0)})};return{canvas:T,regler:H,prete:()=>S(E),rendre(t){let n=new DOMMatrix;n.m11=2/o,n.m22=-2/s,n.m33=-1/(6*Math.max(o,s));let r=n.multiply(U(t)).translate(-o/2,-s/2).toFloat32Array();E.useProgram(I.p),E.uniform1i(I.lieux.ombres,1),E.viewport(0,0,f,f),[[z,k],[B,A]].forEach(([e,n])=>{E.uniformMatrix4fv(I.lieux.lumiere,!1,n.matrice),E.bindFramebuffer(E.FRAMEBUFFER,e),E.clear(E.DEPTH_BUFFER_BIT),W(I,t)});let{p:i,lieux:a}=F;E.useProgram(i),E.bindFramebuffer(E.FRAMEBUFFER,null),E.viewport(0,0,T.width,T.height),E.clearColor(0,0,0,0),E.clear(E.COLOR_BUFFER_BIT|E.DEPTH_BUFFER_BIT),E.uniformMatrix4fv(a.vue,!1,r),E.uniformMatrix4fv(a.lumiere,!1,k.matrice),E.uniform3fv(a.soleil,k.soleil),E.uniform3fv(a.echelle,k.echelle),E.uniform2f(a.etendue,o,s),E.uniform1f(a.vie,e(t).lumiere),E.uniformMatrix4fv(a.fenetre,!1,A.matrice),E.uniform3fv(a.rayon,A.soleil),E.uniform1f(a.derive,.03*t),E.uniform1i(a.store,g),E.uniform1i(a.carte,0),E.uniform1i(a.voile,h),E.uniform1i(a.encre,1),E.uniform1i(a.pageRecto,_),E.uniform1i(a.pageVerso,_),E.uniform3fv(a.teinte,p),E.uniform3fv(a.pate,m),W(F,t),E.uniform1i(a.sol,1),E.drawElements(E.TRIANGLES,O,E.UNSIGNED_SHORT,0)},transformer(e,t,n){return new DOMMatrix().translate(o/2-t,s/2-n).multiply(U(e)).translate(t-o/2,n-s/2).toString()},detruire(){E.getExtension(`WEBGL_lose_context`)?.loseContext(),T.remove()}}}var T=()=>Math.min(window.devicePixelRatio||1,1.5),E=()=>[document.documentElement.clientWidth,window.innerHeight];function D({feuillets:e,largeur:t,hauteur:n,site:r,rythme:i}){let a=document.documentElement,{canvas:o}=e;o.setAttribute(`aria-hidden`,`true`),o.dataset.feuillets=``,o.style.width=`${t}px`,o.style.height=`${n}px`;let s=r.map(e=>{let{left:t,top:n}=e.getBoundingClientRect();return{style:e.style,left:t,top:n}}),c=0,l=0,u=0,d=1,f=0,p=T(),m=new AbortController,h=()=>{d=6},g=()=>{cancelAnimationFrame(c),m.abort(),a.classList.remove(`feuilletage`,`penombre`),s.forEach(({style:e})=>Object.assign(e,{transform:``,transformOrigin:``})),e.detruire()},_=()=>{e.rendre(u),s.forEach(({style:t,left:n,top:r})=>Object.assign(t,{transform:e.transformer(u,n,r),transformOrigin:`0 0`}))},v=t=>{let n=l?t-l:0;l=t,(u+=Math.min(n,100)/1e3*d)>=4.2?g():(u>=3.1&&a.classList.remove(`penombre`),(f+=+(u>.25&&n>1.6*i&&n<400))>=5&&p>1&&(f=0,p=Math.max(1,p*.75),e.regler(p)),_(),c=requestAnimationFrame(v))};return a.classList.add(`feuilletage`,`penombre`),[`pointerdown`,`wheel`,`touchmove`,`keydown`].forEach(e=>{window.addEventListener(e,h,{passive:!0,signal:m.signal})}),window.addEventListener(`resize`,g,{signal:m.signal}),_(),document.body.append(o),c=requestAnimationFrame(v),g}async function O(e){let[t,n]=E(),r=await w({largeur:t,hauteur:n,encre:function(e,t,n){let r=Math.min(window.devicePixelRatio||1,2),i=document.createElement(`canvas`);i.width=Math.round(e*r),i.height=Math.round(t*r);let a=i.getContext(`2d`);return a.scale(r,r),n.forEach(e=>{let t=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);for(;t.nextNode();){let e=getComputedStyle(t.currentNode.parentElement),n=document.createRange();n.selectNodeContents(t.currentNode);let{left:r,top:i}=n.getBoundingClientRect();a.font=`${e.fontWeight} ${e.fontSize} ${e.fontFamily}`,a.fillStyle=e.color;let o=a.measureText(t.currentNode.data);a.fillText(t.currentNode.data,r,i+o.fontBoundingBoxAscent)}}),i}(t,n,e)});return r?(r.regler(T()),r.rendre(0),await r.prete(),{detruire:r.detruire,valable:()=>E().join()===[t,n].join(),jouer:e=>D({feuillets:r,largeur:t,hauteur:n,...e})}):null}export{O as default};