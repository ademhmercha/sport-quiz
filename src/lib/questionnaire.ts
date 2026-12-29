export type Lang = "fr" | "ar";

export type Option = { code: string; fr: string; ar: string };
export type Question = {
  id: "q1_corps" | "q2_tronc" | "q3_jambe" | "q4_vitesse" | "q5_equilibre" | "q6_difficulte";
  fr: string;
  ar: string;
  options: Option[];
};

export const QUESTIONS: Question[] = [
  {
    id: "q1_corps",
    fr: "Comment as-tu senti ton corps pendant le saut ?",
    ar: "كيفاش حسّيت بجسمك أثناء القفز؟",
    options: [
      { code: "leger", fr: "Léger", ar: "خفيف" },
      { code: "lourd", fr: "Lourd", ar: "ثقيل" },
      { code: "stable", fr: "Stable", ar: "متوازن" },
      { code: "desequilibre", fr: "Déséquilibré", ar: "فاقد التوازن" },
    ],
  },
  {
    id: "q2_tronc",
    fr: "Comment était la position de ton tronc pendant l'impulsion ?",
    ar: "كيف كانت وضعية الجزء العلوي من جسمك أثناء الارتقاء؟",
    options: [
      { code: "droit", fr: "Droit", ar: "مستقيم" },
      { code: "avant", fr: "Légèrement incliné vers l'avant", ar: "مائل قليلاً إلى الأمام" },
      { code: "arriere", fr: "Incliné vers l'arrière", ar: "مائل إلى الخلف" },
    ],
  },
  {
    id: "q3_jambe",
    fr: "As-tu réussi à tendre ta jambe d'appel pour pousser ton corps vers le haut et vers l'avant ?",
    ar: "هل نجحت في مدّ الرجل التي استعملتها للارتقاء ودفع جسمك نحو الأعلى والأمام؟",
    options: [
      { code: "oui_totalement", fr: "Oui, totalement", ar: "نعم، بشكل كامل" },
      { code: "partiellement", fr: "Partiellement", ar: "جزئياً" },
      { code: "non", fr: "Non", ar: "لا" },
    ],
  },
  {
    id: "q4_vitesse",
    fr: "As-tu réussi à contrôler ta vitesse avant l'impulsion ?",
    ar: "هل استطعت التحكم في سرعتك أثناء الجري قبل الارتقاء؟",
    options: [
      { code: "oui_facilement", fr: "Oui, facilement", ar: "نعم، بسهولة" },
      { code: "avec_difficulte", fr: "Avec difficulté", ar: "بصعوبة" },
      { code: "non", fr: "Non", ar: "لا" },
    ],
  },
  {
    id: "q5_equilibre",
    fr: "As-tu réussi à garder ton équilibre pendant la réception ?",
    ar: "هل استطعت المحافظة على توازنك عند الهبوط؟",
    options: [
      { code: "oui_facilement", fr: "Oui, facilement", ar: "نعم، بسهولة" },
      { code: "avec_difficulte", fr: "Avec difficulté", ar: "بصعوبة" },
      { code: "non", fr: "Non", ar: "لا" },
    ],
  },
  {
    id: "q6_difficulte",
    fr: "Quelle difficulté as-tu rencontrée ?",
    ar: "شنوّة الصعوبة اللي واجهتك أثناء القفز الطويل؟",
    options: [
      { code: "vitesse", fr: "Difficulté à contrôler ma vitesse", ar: "صعوبة في التحكم في السرعة" },
      { code: "impulsion", fr: "Difficulté à réaliser l'impulsion", ar: "صعوبة في الارتقاء" },
      { code: "corps", fr: "Difficulté à contrôler la position de mon corps", ar: "صعوبة في التحكم في وضعية جسمي" },
      { code: "reception", fr: "Difficulté à garder mon équilibre à la réception", ar: "صعوبة في المحافظة على التوازن عند الهبوط" },
      { code: "aucune", fr: "Aucune difficulté", ar: "لم أواجه أي صعوبة" },
      { code: "autre", fr: "Autre", ar: "مشكل آخر" },
    ],
  },
];

export const Q6_DETAIL_QUESTION = {
  fr: "Peux-tu expliquer cette difficulté ? (facultatif)",
  ar: "تنجم تفسّرلي الصعوبة اللي واجهتك؟ (اختياري)",
};

export type Answers = Record<(typeof QUESTIONS)[number]["id"], string> & {
  q6_detail?: string | null;
};

export function labelFor(questionId: string, code: string, lang: Lang = "fr"): string {
  const q = QUESTIONS.find((item) => item.id === questionId);
  return q?.options.find((o) => o.code === code)?.[lang] ?? code;
}
