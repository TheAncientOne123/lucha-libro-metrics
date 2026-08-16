export const REACTIONS = [
  ["LAUGHTER", "Risa"],
  ["SURPRISE", "Sorpresa"],
  ["TENSION", "Tensión"],
  ["SADNESS", "Tristeza"],
  ["FEAR", "Miedo"],
  ["JOY", "Alegría"],
  ["NOSTALGIA", "Nostalgia"],
  ["CURIOSITY", "Curiosidad"],
  ["INTRIGUE", "Intriga"],
  ["EMOTION", "Emoción"],
  ["DISCOMFORT", "Incomodidad"],
  ["CONFUSION", "Confusión"],
  ["INDIFFERENCE", "Indiferencia"],
  ["ENTHUSIASM", "Entusiasmo"],
  ["OTHER", "Otra"],
] as const;

export const SOURCE_LABELS = {
  FRIENDS: "Amigos",
  WEBSITE: "Sitio web",
  COMPETITION: "Competencia",
  RANDOM_GENERATOR: "Generador aleatorio",
  OTHER: "Otro",
} as const;

export const STATUS_LABELS = {
  DRAFT: "Borrador",
  PUBLISHED: "Publicada",
  ARCHIVED: "Archivada",
} as const;
