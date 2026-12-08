/**
 * Herramientas externas de Recursos (specs/recursos-didacticos, D-1).
 * Un catálogo para las tres rutas: cada herramienta dice en cuáles aparece.
 * La app solo enlaza; `{w}` es la palabra ya limpia y codificada (buscar-palabra.ts).
 * Consignas en borrador hasta que el dueño las revise (tarea 5.3, D-6).
 */

/** Incluye b2c1 aunque `TrackId` aún no la tenga (plan S-1). */
export type RutaHerramienta = "a2b1" | "b1b2" | "b2c1";
export type GrupoHerramienta = "canciones" | "diccionarios" | "pronunciacion" | "escucha";

export interface Herramienta {
  id: string;
  nombre: string;
  url: string;
  grupo: GrupoHerramienta;
  rutas: RutaHerramienta[];
  que: string;
  consigna: Partial<Record<RutaHerramienta, string>>;
  coste: "gratis" | "gratis-con-limite";
  limite?: string;
  cuenta: "sin-cuenta" | "opcional" | "obligatoria";
  anuncios: boolean;
  busqueda?: { plantilla: string };
}

export const GRUPOS: { id: GrupoHerramienta; titulo: string }[] = [
  { id: "canciones", titulo: "Canciones: escucha y completa la letra" },
  { id: "diccionarios", titulo: "Diccionarios" },
  { id: "pronunciacion", titulo: "Pronunciación" },
  { id: "escucha", titulo: "Escucha con transcripción" },
];

export const HERRAMIENTAS: Herramienta[] = [
  {
    id: "lyricstraining",
    nombre: "LyricsTraining",
    url: "https://lyricstraining.com/en",
    grupo: "canciones",
    rutas: ["a2b1", "b1b2", "b2c1"],
    que: "Escuchas el videoclip y completas los huecos de la letra, tecleando o eligiendo entre cuatro opciones.",
    consigna: {
      a2b1: "Nivel Beginner y modo Elegir. Una canción que ya conozcas: así el oído se fija en las palabras y no en la melodía.",
      b1b2: "Nivel Intermediate en modo Escribir. Si fallas tres huecos seguidos, vuelve a escuchar la frase antes de mirar la respuesta.",
      b2c1: "Nivel Advanced o Expert en modo Escribir. Al acabar, apunta dos expresiones que no usarías tú y búscalas en el diccionario.",
    },
    coste: "gratis-con-limite",
    limite: "El plan gratuito limita las partidas al día y tiene bastantes anuncios.",
    cuenta: "opcional",
    anuncios: true,
  },
  {
    id: "cambridge",
    nombre: "Cambridge Dictionary",
    url: "https://dictionary.cambridge.org/",
    grupo: "diccionarios",
    rutas: ["a2b1", "b1b2", "b2c1"],
    que: "Diccionario para estudiantes: definición, ejemplos, audio británico y americano y nivel CEFR de cada acepción.",
    consigna: {
      a2b1: "Lee primero el ejemplo y después la definición. Copia la frase de ejemplo entera, no la palabra suelta.",
      b1b2: "Fíjate en la etiqueta de nivel: si la acepción es B2, apúntala; si es C1, déjala para más adelante.",
      b2c1: "Úsalo para comprobar la preposición o el patrón que acompaña a la palabra, no solo el significado.",
    },
    coste: "gratis",
    cuenta: "sin-cuenta",
    anuncios: true,
    busqueda: { plantilla: "https://dictionary.cambridge.org/search/direct/?datasetsearch=english&q={w}" },
  },
  {
    id: "oxford",
    nombre: "Oxford Learner's Dictionaries",
    url: "https://www.oxfordlearnersdictionaries.com/",
    grupo: "diccionarios",
    rutas: ["b1b2", "b2c1"],
    que: "Diccionario para estudiantes con las listas Oxford 3000 y 5000, nivel CEFR, audio y colocaciones.",
    consigna: {
      b1b2: "Si la palabra está en la Oxford 3000, apréndela ya; si solo está en la 5000, puede esperar.",
      b2c1: "Abre la pestaña de colocaciones y anota dos combinaciones que suenen naturales para tu próximo writing.",
    },
    coste: "gratis",
    cuenta: "sin-cuenta",
    anuncios: true,
    busqueda: { plantilla: "https://www.oxfordlearnersdictionaries.com/search/english/?q={w}" },
  },
  {
    id: "wordreference",
    nombre: "WordReference",
    url: "https://www.wordreference.com/es/",
    grupo: "diccionarios",
    rutas: ["a2b1", "b1b2", "b2c1"],
    que: "Traducción inglés-español, con foros donde se resuelven dudas de uso.",
    consigna: {
      a2b1: "Solo cuando te atasques: mira la traducción y vuelve después al diccionario en inglés para ver el ejemplo.",
      b1b2: "Úsalo para expresiones que no se traducen palabra por palabra; los foros suelen tener la respuesta.",
      b2c1: "Como último recurso. Si necesitas la traducción, busca luego la palabra en Oxford para ver cómo se usa.",
    },
    coste: "gratis",
    cuenta: "sin-cuenta",
    anuncios: true,
    busqueda: { plantilla: "https://www.wordreference.com/es/translation.asp?tranword={w}" },
  },
  {
    id: "youglish",
    nombre: "YouGlish",
    url: "https://youglish.com/",
    grupo: "pronunciacion",
    rutas: ["a2b1", "b1b2", "b2c1"],
    que: "Busca la palabra en vídeos reales de YouTube y reproduce el momento en que alguien la dice.",
    consigna: {
      a2b1: "Escucha tres vídeos y repite la palabra en voz alta después de cada uno.",
      b1b2: "Escucha la frase entera, no solo la palabra: fíjate en qué sílaba cae el acento.",
      b2c1: "Cambia de acento (US, UK, AUS) y compara cómo suena la misma palabra en cada uno.",
    },
    coste: "gratis",
    cuenta: "opcional",
    anuncios: true, // por verificar (tarea 0.1): se avisa de más antes que de menos
    busqueda: { plantilla: "https://youglish.com/pronounce/{w}/english" },
  },
  {
    id: "forvo",
    nombre: "Forvo",
    url: "https://forvo.com/",
    grupo: "pronunciacion",
    rutas: ["a2b1", "b1b2"],
    que: "Pronunciaciones grabadas por hablantes nativos, palabra a palabra.",
    consigna: {
      a2b1: "Escucha dos grabaciones de la misma palabra y repítela hasta que te suene igual.",
      b1b2: "Úsalo para nombres propios y palabras sueltas difíciles; para frases, mejor YouGlish.",
    },
    coste: "gratis",
    cuenta: "opcional",
    anuncios: true,
    busqueda: { plantilla: "https://forvo.com/word/{w}/#en" },
  },
  {
    id: "bbc",
    nombre: "BBC Learning English",
    url: "https://www.bbc.co.uk/learningenglish/",
    grupo: "escucha",
    rutas: ["a2b1", "b1b2", "b2c1"],
    que: "Audios y vídeos cortos con transcript, como 6 Minute English y The English We Speak.",
    consigna: {
      a2b1: "The English We Speak: escúchalo dos veces sin texto y la tercera con el transcript delante.",
      b1b2: "6 Minute English: escucha sin leer, apunta tres palabras que no entiendas y compruébalas en el transcript.",
      b2c1: "Elige un episodio y resume en voz alta, en un minuto, lo que has entendido antes de leer el transcript.",
    },
    coste: "gratis",
    cuenta: "sin-cuenta",
    anuncios: false,
  },
  {
    id: "ted",
    nombre: "TED / TED-Ed",
    url: "https://www.ted.com/",
    grupo: "escucha",
    rutas: ["b1b2", "b2c1"],
    que: "Charlas con transcript interactivo y subtítulos en inglés.",
    consigna: {
      b1b2: "Prueba con una lección de TED-Ed de cinco minutos: primero sin subtítulos y después con subtítulos en inglés.",
      b2c1: "Una charla completa con el transcript abierto; para cuando te pierdas, haz clic en la frase y vuelve a oírla.",
    },
    coste: "gratis",
    cuenta: "sin-cuenta",
    anuncios: false,
  },
];

/** D-5: WordReference nunca es el destino por defecto (AC-25). */
export const DESTINO_POR_DEFECTO: Record<RutaHerramienta, string> = {
  a2b1: "cambridge",
  b1b2: "cambridge",
  b2c1: "oxford",
};
