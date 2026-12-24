/**
 * Sombreadores del galeón. La luz del casco viene calculada desde Blender; aquí se suman
 * las telas al viento, los reflejos, el mar, el cielo, la bruma y la curva de color de la foto.
 */

const COMUN = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler3D;
precision highp sampler2DArray;
#define PI 3.14159265
layout(std140) uniform Escena {
  mat4 uVP;      // mundo → pantalla
  mat4 uBarco;   // barco → mundo (balanceo)
  vec4 uOjo;     // cámara, w = segundos
  vec4 uDer;     // rayo de cada píxel = uFre + x·uDer + y·uArr
  vec4 uArr;
  vec4 uFre;
  vec4 uSol;     // dirección del sol
  vec4 uSolE;    // sol directo sobre una superficie de frente
  vec4 uVista;   // x alto en píxeles, y-z tramo vertical del encuadre, w píxeles por metro a un metro
  vec4 uAclara;  // claridad de la parte baja: desde, hasta, ganancia, velo
  vec4 uVuelta;  // elevaciones que cubre el panorama
  vec4 uShC[9];  // luz del cielo
  vec4 uShS[9];  // luz del sol
};
float rango(float v, float a, float b, float c, float d) {
  float t = clamp((v - a) / (b - a), 0., 1.);
  return mix(c, d, t * t * (3. - 2. * t));
}
#define SH(c, n) (c[0] + c[1] * n.y + c[2] * n.z + c[3] * n.x + c[4] * n.x * n.y + c[5] * n.y * n.z + c[6] * (3. * n.z * n.z - 1.) + c[7] * n.x * n.z + c[8] * (n.x * n.x - n.y * n.y)).rgb
vec3 luzCielo(vec3 n) { return max(SH(uShC, n), .02); }
vec3 luzTotal(vec3 n) { return max(SH(uShC, n) + SH(uShS, n), .02); }
vec3 octa(vec2 p) {
  vec3 n = vec3(p, 1. - abs(p.x) - abs(p.y));
  if (n.z < 0.) n.xy = (1. - abs(n.yx)) * vec2(n.x < 0. ? -1. : 1., n.y < 0. ? -1. : 1.);
  return normalize(n);
}
vec3 lineal(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
`

/** Exposición, contraste y velo de la foto, más un grano mínimo contra las bandas. */
const GRADO = /* glsl */ `
vec4 grado(vec3 L, float a) {
  L = mix(L, .88 + .12 * (1. - exp(-(L - .88) / .12)), step(.88, L));
  vec3 o = mix(12.92 * L, 1.055 * pow(max(L, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, L));
  vec3 s = sin(PI * clamp(o / .62, 0., 1.));
  o -= .030 * s * s;
  float y = uVista.y + uVista.z * (1. - gl_FragCoord.y / uVista.x);
  float k = rango(y, uAclara.x, uAclara.y, 0., 1.);
  o *= 1. + (uAclara.z * vec3(1.02, .965, .91) - 1.) * k;
  o += (vec3(.93, .85, .78) - o) * uAclara.w * k;
  o += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.;
  return vec4(o, a);
}
`

const NEBLINA = /* glsl */ `
uniform sampler3D tRuido;
uniform sampler2D tBruma;
float ruido(vec3 p) { return texture(tRuido, p / 8.).r; }
float ciclo(vec3 p, vec3 a, vec3 b, float v) {
  float t = uOjo.w * .1 * v;
  return .62 * ruido(p * a + vec3(.35, .5, -.25) * t) + .38 * ruido(p * b + vec3(-.6, .9, .4) * t) - .5;
}
/** Color de la bruma en esa dirección y cuánto tapa. */
vec4 neblina(vec3 P) {
  vec3 q = P - uOjo.xyz;
  float n = clamp(3.4 * ciclo(P, vec3(.030, .030, .085), vec3(.11, .11, .24), 1.) + .5, 0., 1.3);
  float zp = max(P.z, 0.);
  float tau = pow(length(q) / 250., 2.2) * (.22 + exp(-zp / 11.) * (1.15 * n + .35));
  float roc = rango(length(P.xy / vec2(20.5, 11.)), 2., .55, 0., 1.) * exp(-zp / 2.6) * rango(n, .10, 1.05, .35, .95) * rango(P.z, 1.5, .3, 1., 2.4) * .5;
  vec3 c = texture(tBruma, vec2(.5 - atan(q.y, q.x) / (2. * PI), .5)).rgb;
  c = mix(c, vec3(.72, .58, .50), .62 * roc / (tau + roc + 1e-4));
  return vec4(c, 1. - exp(-tau - roc));
}
`

const CIELO = /* glsl */ `
uniform sampler2D tCielo;
vec2 lugar(vec3 d) { return vec2(.5 - atan(d.y, d.x) / (2. * PI), (asin(clamp(d.z, -1., 1.)) - uVuelta.x) / (uVuelta.y - uVuelta.x)); }
/** Lectura suave (B-spline): el panorama se agranda unas tres veces en pantalla. */
vec3 suave(vec2 uv) {
  vec2 n = vec2(textureSize(tCielo, 0)), p = uv * n - .5, f = fract(p);
  p -= f;
  vec2 a = (1. - f) * (1. - f) * (1. - f) / 6., b = (4. - 6. * f * f + 3. * f * f * f) / 6., d = f * f * f / 6., c = 1. - a - b - d;
  vec2 g0 = a + b, g1 = c + d, h0 = (p - .5 + b / g0) / n, h1 = (p + 1.5 + d / g1) / n;
  #define LEE(u, v) textureLod(tCielo, vec2(u, v), 0.).rgb
  vec3 r = g0.y * (g0.x * LEE(h0.x, h0.y) + g1.x * LEE(h1.x, h0.y)) + g1.y * (g0.x * LEE(h0.x, h1.y) + g1.x * LEE(h1.x, h1.y));
  return r * r;
}
vec3 halo(vec3 L, vec3 d) {
  float g = degrees(acos(clamp(dot(d, uSol.xyz), -1., 1.)));
  float cerca = exp(-pow(g / 1.9, 1.3));
  L = L * (1. - cerca * vec3(0., 0., .42)) + cerca * vec3(.10, .17, 0.);
  return L + (.30 * exp(-pow(g / 1.7, 1.2)) + .075 * exp(-g / 7.)) * vec3(1., .60, .16);
}
`

const ENTORNO = /* glsl */ `
uniform sampler2D tEntorno;
vec3 entorno(vec3 d, float nivel) {
  return textureLod(tEntorno, vec2(.5 - atan(d.y, d.x) / (2. * PI), asin(clamp(d.z, -1., 1.)) / PI + .5), nivel).rgb;
}
`

/** Triángulo que cubre la pantalla, al fondo de todo. */
export const PANTALLA = /* glsl */ `
out vec2 vUV;
void main() {
  vUV = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.);
  gl_Position = vec4(vUV * 2. - 1., 1., 1.);
}
`

export const FONDO = /* glsl */ `${COMUN}${GRADO}${CIELO}
in vec2 vUV;
out vec4 o;
void main() {
  vec3 d = normalize(uFre.xyz + (vUV.x * 2. - 1.) * uDer.xyz + (vUV.y * 2. - 1.) * uArr.xyz);
  vec3 L = suave(lugar(d));
  float g = degrees(acos(clamp(dot(d, uSol.xyz), -1., 1.)));
  L = halo(L, d);
  float baja = degrees(asin(d.z) - asin(uSol.z)), jiron = (baja + .27) / .07; // un jirón cruza el tercio inferior del sol
  float disco = rango(g, .60, .42, 0., 1.) * (1. - .55 * exp(-jiron * jiron) - .35 * rango(baja, -.36, -.48, 0., 1.));
  o = grado(mix(L, vec3(1.45, 1.05, .40), disco), 1.);
}
`

/**
 * El panorama llega comprimido y en lo liso deja escalones de uno o dos tonos. Cada punto se promedia con pares
 * opuestos de su vecindad que casi no se apartan de él. Guarda la raíz del color; se dibuja una sola vez.
 */
export const LISO = /* glsl */ `${COMUN}
uniform sampler2D tCielo;
out vec4 o;
ivec2 n;
vec3 lee(ivec2 q) { return sqrt(texelFetch(tCielo, ivec2((q.x + n.x) % n.x, clamp(q.y, 0, n.y - 1)), 0).rgb); }
void main() {
  n = textureSize(tCielo, 0);
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec3 c = lee(p), s = c;
  float w = 1.;
  for (int k = 0; k < 24; k++) {
    float g = 2.399963 * float(k), r = sqrt((float(k) + .5) / 24.);
    ivec2 d = ivec2(round(r * vec2(64., 16.) * vec2(cos(g), sin(g))));
    vec3 m = .5 * (lee(p + d) + lee(p - d)), e = abs(m - c);
    float f = rango(max(e.r, max(e.g, e.b)), 2. / 255., 4. / 255., 1., 0.);
    s += m * f;
    w += f;
  }
  o = vec4(s / w, 1.);
}
`

/** Cielo de 360° con el sol difuso, para los reflejos; se dibuja una sola vez. */
export const HAZ_ENTORNO = /* glsl */ `${COMUN}${CIELO}
in vec2 vUV;
out vec4 o;
void main() {
  float az = (.5 - vUV.x) * 2. * PI, el = (vUV.y - .5) * PI, e = max(el, .004);
  vec3 d = vec3(cos(e) * cos(az), cos(e) * sin(az), sin(e));
  vec3 r = texture(tCielo, lugar(d)).rgb, L = halo(r * r, d);
  o = vec4(L * mix(1., .38, smoothstep(.0, -.05, el)), 1.);
}
`

// ---------------------------------------------------------------- barco

export const BARCO_V = /* glsl */ `${COMUN}
layout(location = 0) in vec3 aP;
layout(location = 1) in vec2 aN;
layout(location = 2) in vec3 aC;
layout(location = 3) in float aK;
uniform vec4 uEscala; // metros por paso, tope del color, 1 = lee el color de la hoja, alto útil de la hoja
uniform mat4 uCopia;
uniform bool uReflejo;
out vec3 vP, vN, vC;
flat out float vK;
void main() {
  vec4 w = uBarco * vec4(aP * uEscala.x, 1.);
  vP = w.xyz;
  vN = mat3(uBarco) * octa(aN);
  vC = uEscala.z > .5 ? vec3(aC.x, aC.y * uEscala.w, 0.) : lineal(aC) * uEscala.y;
  vK = aK;
  gl_Position = (uReflejo ? uCopia : uVP) * w;
}
`

export const BARCO_F = /* glsl */ `${COMUN}${GRADO}${NEBLINA}${ENTORNO}
in vec3 vP, vN, vC;
flat in float vK;
uniform sampler2D tCasco;
uniform vec4 uEscala;
uniform bool uReflejo;
out vec4 o;
void main() {
  vec3 D = uEscala.z > .5 ? texture(tCasco, vC.xy).rgb * uEscala.y : vC, L = D;
  vec3 N = normalize(vN), V = normalize(uOjo.xyz - vP);
  if (dot(N, V) < 0.) N = -N;
  float nv = clamp(dot(N, V), 0., 1.), f = pow(1. - nv, 5.);
  vec3 R = reflect(-V, N);
  float abierto = clamp(dot(D, vec3(9.)), 0., 1.); // lo que quedó a la sombra tampoco refleja
  if (vK > .5 && vK < 2.5) {
    vec3 a = min(D / luzTotal(N), 1.);
    L = mix(D, a * entorno(R, vK < 1.5 ? 4.2 : 5.) * 1.15, vK < 1.5 ? .80 : .62);
  } else if (vK > 2.5 && vK < 3.5) {
    L = D + vec3(1., .42, .12) * .07 + (.05 + .95 * f) * entorno(R, 2.5) * .8;
  } else if (vK > 3.5 && vK < 4.5) {
    L = D + vec3(1., .50, .16) * .32;
  } else {
    L = D + (.035 + .45 * f) * entorno(R, 5.) * abierto * .55;
  }
  if (uReflejo) { o = vec4(L, 1.); return; }
  vec4 n = neblina(vP);
  o = grado(mix(L, n.rgb, n.a), 1.);
}
`

// ---------------------------------------------------------------- telas

export const TELA_V = /* glsl */ `${COMUN}
layout(location = 0) in vec3 aP;
layout(location = 1) in vec3 aN;
layout(location = 2) in vec4 aUV;  // color y luz
layout(location = 3) in vec4 aQ;   // normal en reposo y cuánta luz deja pasar
uniform mat4 uCopia;
uniform bool uReflejo;
out vec3 vP, vN;
out vec4 vUV, vQ;
void main() {
  vec4 w = uBarco * vec4(aP, 1.);
  vP = w.xyz;
  vN = mat3(uBarco) * aN;
  vUV = aUV;
  vQ = aQ;
  gl_Position = (uReflejo ? uCopia : uVP) * w;
}
`

export const TELA_F = /* glsl */ `${COMUN}${GRADO}${NEBLINA}
in vec3 vP, vN;
in vec4 vUV, vQ;
uniform sampler2D tTela, tGrosor, tLuz;
uniform float uTope;
uniform bool uReflejo;
out vec4 o;
void main() {
  vec3 N = normalize(vN), Q = normalize(vQ.xyz), V = uOjo.xyz - vP;
  vec3 c = texture(tTela, vUV.xy).rgb;
  float m = texture(tGrosor, vUV.xy).r * vQ.w, sol = dot(N, uSol.xyz);
  vec3 F, B;
  if (vUV.z >= 0.) {
    // hoja de luz: cielo por cada cara arriba, sol que llega abajo
    F = texture(tLuz, vUV.zw).rgb * uTope * luzCielo(N) / luzCielo(Q);
    B = texture(tLuz, vUV.zw + vec2(.5, 0.)).rgb * uTope * luzCielo(-N) / luzCielo(-Q);
    F += uSolE.rgb * texture(tLuz, vUV.zw + vec2(0., .5)).r * max(sol, 0.);
    B += uSolE.rgb * texture(tLuz, vUV.zw + vec2(.5, .5)).r * max(-sol, 0.);
  } else {
    F = luzCielo(N) + uSolE.rgb * max(sol, 0.);
    B = luzCielo(-N) + uSolE.rgb * max(-sol, 0.);
  }
  if (dot(N, V) < 0.) { vec3 t = F; F = B; B = t; }
  vec3 L = c * ((1. - m) * F + m * vec3(1., .93, .82) * B);
  if (uReflejo) { o = vec4(L, 1.); return; }
  vec4 n = neblina(vP);
  o = grado(mix(L, n.rgb, n.a), 1.);
}
`

// ---------------------------------------------------------------- cabos

export const CABO_V = /* glsl */ `${COMUN}
layout(location = 0) in vec3 aA;
layout(location = 1) in vec3 aB;
layout(location = 2) in vec3 aR; // radio en mm, comba en cm, 0 = firme y 1 = de labor
uniform vec2 uTramos;            // tramos de la cinta y metros por paso
out vec3 vP;
out float vA;
flat out float vK;
vec3 punto(float t) {
  vec3 p = mix(aA, aB, t) * uTramos.y;
  p.z -= aR.y * .01 * 4. * t * (1. - t);
  return (uBarco * vec4(p, 1.)).xyz;
}
void main() {
  float t = float(gl_VertexID / 2) / uTramos.x, e = .5 / uTramos.x;
  vP = punto(t);
  vec4 a = uVP * vec4(punto(max(t - e, 0.)), 1.), b = uVP * vec4(punto(min(t + e, 1.)), 1.);
  gl_Position = uVP * vec4(vP, 1.);
  float asp = length(uArr.xyz) / length(uDer.xyz);
  vec2 d = b.xy / b.w - a.xy / a.w;
  d.y *= asp;
  d = normalize(d + 1e-7);
  float ancho = 2. * aR.x * .001 * uVista.w / gl_Position.w, ver = max(ancho, 1.1);
  vA = min(ancho / 1.1, 1.);
  vK = aR.z;
  vec2 q = vec2(-d.y, d.x) * (float(gl_VertexID % 2) - .5) * ver * 2. / uVista.x;
  gl_Position.xy += vec2(q.x * asp, q.y) * gl_Position.w;
}
`

export const CABO_F = /* glsl */ `${COMUN}${GRADO}${NEBLINA}
in vec3 vP;
in float vA;
flat in float vK;
out vec4 o;
void main() {
  vec3 c = mix(vec3(.024, .016, .012), vec3(.105, .068, .040), vK);
  vec3 L = c * (.72 * uShC[0].rgb + .22 * uSolE.rgb);
  vec4 n = neblina(vP);
  o = grado(mix(L, n.rgb, n.a), 1. - pow(1. - vA * .98, .4545));
}
`

// ---------------------------------------------------------------- bruma pegada al casco

export const JIRON_V = /* glsl */ `${COMUN}
uniform vec4 uJiron; // distancia al casco, opacidad, techo, semilla
out vec3 vP, vN;
out float vPunta; // metros que faltan, a lo ancho de la pantalla, para que se acabe la capa
vec2 orilla(float t) {
  vec2 s = vec2(cos(t), sin(t));
  return vec2(17.6 + uJiron.x, 4.7 + uJiron.x) * sign(s) * pow(abs(s), vec2(.80)) - vec2(.8, 0.);
}
void main() {
  float t = float(gl_VertexID / 2) / 72. * 2. * PI + .02;
  vec2 p = orilla(t), d = orilla(t + .02) - orilla(t - .02);
  vP = vec3(p, gl_VertexID % 2 == 0 ? -.6 : 9.);
  vN = normalize(vec3(d.y, -d.x, 0.));
  vec2 r = normalize(uDer.xy), m = pow(abs(r) * (vec2(17.6, 4.7) + uJiron.x), vec2(1.667));
  vPunta = pow(m.x + m.y, .6) - abs(dot(p + vec2(.8, 0.), r));
  gl_Position = uVP * vec4(vP, 1.);
}
`

export const JIRON_F = /* glsl */ `${COMUN}${GRADO}${NEBLINA}
in vec3 vP, vN;
in float vPunta;
uniform vec4 uJiron;
out vec4 o;
void main() {
  float n = 2.6 * ciclo(vP + uJiron.w * vec3(1., 2.3, .7), vec3(.085, .085, .15), vec3(.33, .33, .46), 2.) + .5;
  float a = rango(n - (vP.z / uJiron.z + .02), 0., .62, 0., 1.) * rango(vP.z, 0., .9, 0., 1.);
  a *= rango(abs(dot(normalize(vP - uOjo.xyz), normalize(vN))), .05, .55, 0., 1.) * uJiron.y;
  a *= rango(vPunta, .3, 7., 0., 1.); // sin esto la capa termina en un borde recto
  if (a < .004) discard;
  vec4 b = neblina(vP);
  vec3 L = mix(b.rgb, vec3(.74, .60, .52), .45) * (.22 * n + .90);
  o = grado(mix(L, b.rgb, b.a), a);
}
`

// ---------------------------------------------------------------- mar

/** Suma las olas de una banda en una loseta: pendientes, altura y pendiente al cuadrado. */
export const OLAS = /* glsl */ `
precision highp float;
#define OLAS 64
uniform vec4 uOla[OLAS]; // ciclos por loseta en x e y, altura, fase
uniform float uLado;
in vec2 vUV;
out vec4 o;
void main() {
  vec3 s = vec3(0.);
  for (int i = 0; i < OLAS; i++) {
    vec4 q = uOla[i];
    float f = 6.2831853 * fract(dot(q.xy, vUV)) + q.w, k = q.z * sin(f);
    s += vec3(-q.xy * k, q.z * cos(f));
  }
  s.xy *= 6.2831853 / uLado;
  o = vec4(s, dot(s.xy, s.xy));
}
`

/** Olas de Kelvin de la proa y la popa, quietas respecto del barco. */
export const ESTELA = /* glsl */ `
precision highp float;
in vec2 vUV;
out vec4 o;
uniform float uK0;
float rango(float v, float a, float b) { float t = clamp((v - a) / (b - a), 0., 1.); return t * t * (3. - 2. * t); }
void main() {
  vec2 P = vec2(mix(-90., 22., vUV.x), mix(-60., 60., vUV.y));
  vec3 s = vec3(0.);
  for (int j = 0; j < 2; j++) {
    float A = (j == 0 ? 13.4 : -13.8) - P.x, r = length(vec2(max(A, 0.), P.y)) + 3.;
    float m = (j == 0 ? 1. : .75) * rango(A, -1., 3.) * sqrt(8. / r) * rango(abs(P.y) / (3. + .42 * max(A, 0.)), 1.02, .80);
    vec3 q = vec3(0.);
    for (int i = 0; i < 120; i++) {
      float t = -1.30 + 2.60 * float(i) / 119., c = cos(t), k = uK0 / (c * c);
      float f = k * (A * c + P.y * sin(t)) + (j == 0 ? 0. : 1.9), w = sqrt(c) * exp(-(k / 5.5) * (k / 5.5));
      q += w * vec3(k * c * sin(f), -k * sin(t) * sin(f), cos(f));
    }
    s += m * q / 120.;
  }
  s *= .55;
  float b = rango(vUV.x, 0., .1) * rango(vUV.x, 1., .97) * rango(vUV.y, 0., .1) * rango(vUV.y, 1., .9);
  o = vec4(s * b, dot(s.xy, s.xy) * b * b);
}
`

const AGUA = /* glsl */ `
uniform sampler2DArray tOlas;
uniform sampler2D tEstela;
uniform vec4 uBanda[5]; // lado de la loseta, largo de ola / 2π, pendiente media, fuerza
const vec2 ZONA0 = vec2(-90., -60.), ZONA1 = vec2(112., 120.);
`

export const MAR_V = /* glsl */ `${COMUN}${AGUA}
uniform vec4 uAbanico; // rumbo, medio ángulo, ángulo bajo el horizonte más cercano y más lejano
uniform vec2 uMalla;   // anillos y radios
out vec3 vP;
out vec2 vX;
void main() {
  float i = float(gl_VertexID / int(uMalla.y)), j = float(gl_VertexID % int(uMalla.y));
  float q = (uAbanico.z - uAbanico.w) / (uMalla.x - 1.), r = uOjo.z / tan(uAbanico.z - q * i);
  float a = uAbanico.x + uAbanico.y * (1. - 2. * j / (uMalla.y - 1.));
  // la orilla se estira hacia afuera: si no, una ola cercana deja ver dónde termina el agua
  if (i < .5) r *= .3;
  if (j < .5) a += .6;
  if (j > uMalla.y - 1.5) a -= .6;
  vX = uOjo.xy + r * vec2(cos(a), sin(a));
  vP = vec3(vX, 0.);
  float paso = max(r * r / uOjo.z * q, r * 2. * uAbanico.y / uMalla.y);
  for (int b = 0; b < 4; b++) { // las crestas se juntan y los valles se abren
    vec4 t = textureLod(tOlas, vec3(vX / uBanda[b].x, float(b)), log2(max(paso * 128. / uBanda[b].x, 1.)));
    vP += vec3(t.xy * uBanda[b].y * 1.05, t.z) * uBanda[b].w;
  }
  vP.z += textureLod(tEstela, (vX - ZONA0) / ZONA1, log2(max(paso * 256. / 112., 1.))).z;
  gl_Position = uVP * vec4(vP, 1.);
}
`

export const MAR_F = /* glsl */ `${COMUN}${GRADO}${NEBLINA}${ENTORNO}${AGUA}
in vec3 vP;
in vec2 vX;
uniform sampler2D tReflejo, tCasco1;
uniform vec4 uPlano;  // recta horizontal del plano donde está el barco, dirección de la cámara al barco
uniform vec4 uMarco;  // ancho, base y alto de la imagen reflejada, avance del barco
uniform vec2 uEslora;
out vec4 o;
float campana(float r) { return .39894 * exp(-.5 * r * r); }
float acumula(float r) { return 1. / (1. + exp(-1.5976 * r - .07056 * r * r * r)); }
float espuma(vec2 p, float D) {
  float w = texture(tCasco1, vec2((p.x - uEslora.x) / (uEslora.y - uEslora.x), .5)).r, ax = abs(p.y);
  if (p.x < uEslora.x || p.x > uEslora.y) w = 0.;
  float fuera = max(max(p.x - uEslora.y, uEslora.x - p.x), 0.), lat = max(ax - w, 0.);
  float dist = length(vec2(fuera, fuera > 0. ? ax : lat)), s = max(uEslora.y - p.x, 0.);
  float E = .95 * exp(-pow(dist / .55, 1.2)) * rango(p.x, uEslora.x - 1.5, uEslora.x + 1., 0., 1.) * rango(p.x, uEslora.y + 1.2, uEslora.y - .5, 0., 1.);
  float cr = (lat - .35 - .16 * s) / (.35 + .075 * s);
  if (p.x < uEslora.y + .4) E = max(E, 1.05 * exp(-cr * cr - s / 13.));
  float at = uEslora.x + 1. - p.x;
  if (at > 0.) {
    E = max(E, .86 * rango(ax / (2.6 + .075 * at), 1.15, .55, 0., 1.) * exp(-at / 34.));
    float br = (ax - 3.2 - .20 * at) / (.5 + .035 * at);
    E = max(E, .55 * exp(-br * br - at / 26.));
  }
  if (E < .03) return 0.;
  vec2 X = p + vec2(uMarco.w, 0.);
  float r = .5 + 2.1 * (.45 * ruido(vec3(X * 1.1, 1.)) + .33 * ruido(vec3(X * 2.7, 3.)) + .22 * ruido(vec3(X * 6.1, 5.)) - .5);
  float suelta = .15 + min(D / 260., .5);
  return rango(r + .10, 1.17 - E - suelta, 1.17 - E + suelta, 0., 1.) * rango(E, .03, .2, 0., 1.);
}
void main() {
  vec3 V = uOjo.xyz - vP;
  float D = length(V);
  V /= D;
  vec2 h = normalize(V.xy), s = vec2(0.);
  float var = 0., cresta = 0., vivo = 0., paso = D * max(D / uOjo.z * 3.2e-4, 9.3e-4);
  float racha = .45 + 1.1 * clamp((ruido(vec3((vX + vec2(uMarco.w, 0.)) / 15., 2.)) - .5) * 2.4 + .5, 0., 1.);
  for (int b = 0; b < 5; b++) { // lo que ya no cabe en un píxel pasa a ser aspereza
    vec4 u = uBanda[b], t = texture(tOlas, vec3(vX / u.x, float(b)));
    float g = b < 2 ? 1. : racha, a = smoothstep(1.1, 4., u.y * 6.2831853 / paso) * u.w;
    s += t.xy * g * a;
    cresta += t.z * g * a / u.y;
    vivo += b < 2 ? 0. : g * g * a * a * u.z * u.z;
    var += g * g * (max(t.w - dot(t.xy, t.xy), 0.) * a * a + (1. - a * a) * u.z * u.z);
  }
  s /= max(1. - cresta, .7);
  vec4 e = texture(tEstela, (vX - ZONA0) / ZONA1);
  s += e.xy;
  float ef = .30 * max(e.w - dot(e.xy, e.xy), 0.), liso = .00015 + .30 * var + ef;
  var += .00015 + ef;

  // solo se ven las caras que miran a la cámara: se promedian varias, según cuánto se muestra cada una
  // y las que miran hacia atrás las tapa la cresta de adelante: en su lugar se ve otra cara, vuelta hacia la cámara
  float sg = sqrt(var * .5), tg = V.z / length(V.xy), mu = tg - dot(s, h), tapa = .32 * vivo * exp(-tg * tg / (vivo + 1e-5));
  float m2 = sqrt(mu * mu + tapa);
  s += h * (mu - m2);
  mu = m2;
  float n = 0., ancho = sg * 2.4 / float(TOMAS);
  vec3 L = vec3(0.), agua = vec3(.070, .070, .072) * luzCielo(vec3(0., 0., 1.)) * .9;
  float claro = log2(max(ancho * 2. * 512. / (2. * PI), 1.));
  for (int k = 0; k < TOMAS; k++) {
    float q = (float(k) + .5) / float(TOMAS) * 2. - 1., x = 2.1 * q, w = exp(-.5 * x * x), dm = x * sg;
    float a = max(mu + dm, 0.) + .004;
    w *= a;
    vec3 N = normalize(vec3(-s + h * dm, 1.)), R = reflect(-V, N);
    R.z = abs(R.z) + .002;
    float f = pow(1. - clamp(dot(N, V), 0., 1.), 5.);
    f = .0465 + .9535 * f;
    vec3 E = entorno(R, claro);
    // el barco reflejado: dónde corta el rayo el plano vertical que lo contiene
    vec2 g = vec2(-uPlano.y, uPlano.x);
    float t = -dot(vP.xy, g) / dot(R.xy, g);
    if (t > 0. && t < 160.) {
      vec3 Q = vP + R * t;
      vec2 uv = vec2(dot(Q.xy, vec2(uPlano.w, -uPlano.z)) / uMarco.x + .5, (Q.z - uMarco.y) / uMarco.z);
      vec4 b = textureLod(tReflejo, uv, log2(max(ancho * 2. * t * 128. / uMarco.z, 1.)));
      E = E * (1. - b.a) + b.rgb;
    }
    L += w * mix(agua, E, f);
    n += w;
  }
  L *= (1. - .18 * rango(D, 16., 50., 0., 1.)) / n;

  // brillo del sol
  float sb = sqrt(liso * .5), r = mu / sb, visto = (mu * acumula(r) + sb * campana(r)) * length(V.xy);
  vec3 H = normalize(V + uSol.xyz);
  vec2 dm = -H.xy / H.z - s;
  float v2 = liso + .0004, p = exp(-dot(dm, dm) / v2) / (PI * v2), hv = clamp(dot(H, V), 0., 1.);
  L += vec3(1., .56, .20) * .021 * (.0465 + .9535 * pow(1. - hv, 5.)) * p / (4. * pow(H.z, 4.) * max(visto, .004));

  float esp = espuma(vX, D);
  L = mix(L, vec3(.66, .62, .60) * .80 * luzTotal(normalize(vec3(-s, 1.))) * .8, esp);
  vec4 nb = neblina(vP);
  o = grado(mix(L, nb.rgb, nb.a), 1.);
}
`
