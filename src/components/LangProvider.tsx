"use client";

import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";
import type { Lang } from "@/lib/questionnaire";

const DICT = {
  fr: {
    appName: "Saut en longueur",
    subtitle: "Conscience corporelle",
    langSwitch: "عربي",
    login: "Connexion",
    signup: "Créer un compte",
    email: "E-mail",
    password: "Mot de passe",
    submitLogin: "Se connecter",
    submitSignup: "Créer le compte",
    noAccount: "Pas encore de compte ?",
    hasAccount: "Déjà un compte ?",
    logout: "Déconnexion",
    newSession: "Nouvelle séance",
    history: "Historique",
    students: "Élèves",
    settings: "Réglages",
    chooseClass: "Choisir une classe",
    createClass: "Créer une classe",
    className: "Nom de la classe",
    create: "Créer",
    date: "Date de la séance",
    startStudentMode: "Lancer le mode élève",
    pin: "Code PIN du prof",
    pinNew: "Définir / changer le code PIN (4 à 8 chiffres)",
    pinSave: "Enregistrer le PIN",
    pinSaved: "PIN enregistré",
    pinRequired: "Définis d'abord un code PIN dans les réglages.",
    exitStudentMode: "Quitter le mode élève",
    exit: "Quitter",
    cancel: "Annuler",
    historyIntro: "Les séances et les réponses enregistrées.",
    noSession: "Aucune séance pour cette classe.",
    noClass: "Aucune classe. Crée-en une première.",
    noStudent: "Aucun élève dans cette classe.",
    allClasses: "Toutes les classes",
    deleteAnswer: "Supprimer la réponse",
    deleteConfirm: "Supprimer cette réponse ?",
    editName: "Corriger le nom",
    save: "Enregistrer",
    merge: "Fusionner avec…",
    mergeConfirm: "Fusionner ces deux élèves ? Leurs réponses seront conservées.",
    mergeTitle: "Fusionner un doublon",
    target: "Élève à garder",
    pending: "Réponses en attente hors-ligne",
    retrySend: "Renvoyer",
    back: "Retour",
    skip: "Passer sans détail",
    nextStudent: "Élève suivant",
    thanks: "Merci",
    thanksAr: "يعطيك الصحة",
    lastName: "Nom",
    firstName: "Prénom",
    suggest: "Suggestions des élèves de la classe",
    send: "Valider",
    sending: "Envoi…",
    savedOffline: "Réponse gardée sur le téléphone, sera renvoyée automatiquement.",
    offlineBanner: "Pas d'internet : tes réponses sont gardées et renvoyées dès le retour du réseau.",
    explain: "Peux-tu expliquer cette difficulté ? (facultatif)",
    error: "Erreur",
    total: "Total",
    sessions: "Séances",
    answers: "Réponses",
    more: "Détails",
    confirmed: "Confirmé",
    startTitle: "Commencer une séance",
    startConfirm: "Confirmer et passer aux élèves",
    firstPin: "Choisis un code PIN du prof (4 à 8 chiffres)",
    pinHint: "Code PIN du prof",
    manageLink: "Menu",
    classes: "Les classes",
    account: "Paramètres du compte",
    startIntro: "Entre le nom de la classe et la date, puis confirme pour passer le téléphone aux élèves.",
    renameClass: "Renommer",
    deleteClass: "Supprimer la classe",
    deleteClassConfirm: "Supprimer cette classe et toutes ses séances et réponses ?",
    viewSessions: "Voir les séances",
    elevesCount: "élèves",
    seancesCount: "séances",
    newPassword: "Nouveau mot de passe (6 caractères minimum)",
    savePassword: "Changer le mot de passe",
    passwordSaved: "Mot de passe modifié",
    classesIntro: "Gère tes classes : ajoute, renomme ou supprime.",
    classEmpty: "Aucune classe pour le moment.",
    accountIntro: "Ton compte professeur et ta sécurité.",
  },
  ar: {
    appName: "القفز الطويل",
    subtitle: "الوعي بالجسم",
    langSwitch: "Français",
    login: "الدخول",
    signup: "إنشاء حساب",
    email: "البريد الإلكتروني",
    password: "كلمة المرور",
    submitLogin: "دخول",
    submitSignup: "إنشاء الحساب",
    noAccount: "ما عندكش حساب؟",
    hasAccount: "عندك حساب؟",
    logout: "الخروج",
    newSession: "حصة جديدة",
    history: "السجل",
    students: "التلاميذ",
    settings: "الإعدادات",
    chooseClass: "اختار قسم",
    createClass: "إنشاء قسم",
    className: "اسم القسم",
    create: "إنشاء",
    date: "تاريخ الحصة",
    startStudentMode: "بدء وضع التلميذ",
    pin: "رمز الأستاذ",
    pinNew: "تحديد / تغيير رمز الأستاذ (4 إلى 8 أرقام)",
    pinSave: "حفظ الرمز",
    pinSaved: "تم حفظ الرمز",
    pinRequired: "أولاً حدد رمز الأستاذ في الإعدادات.",
    exitStudentMode: "الخروج من وضع التلميذ",
    exit: "خروج",
    cancel: "إلغاء",
    historyIntro: "الحصص والإجابات المحفوظة.",
    noSession: "ما فمّاش حصص لهذا القسم.",
    noClass: "ما فمّاش أقسام. أنشئ قسم أولاً.",
    noStudent: "ما فمّاش تلاميذ في هذا القسم.",
    allClasses: "كل الأقسام",
    deleteAnswer: "حذف الإجابة",
    deleteConfirm: "تحذف هذي الإجابة؟",
    editName: "تصحيح الاسم",
    save: "حفظ",
    merge: "دمج مع…",
    mergeConfirm: "تدمج التلميذين؟ إجاباتهم تبقى محفوظة.",
    mergeTitle: "دمج مكرّر",
    target: "التلميذ اللي نبقي عليه",
    pending: "إجابات في الانتظار بدون إنترنت",
    retrySend: "إعادة الإرسال",
    back: "رجوع",
    skip: "تجاوز بدون تفاصيل",
    nextStudent: "التلميذ اللي بعدو",
    thanks: "شكراً",
    thanksAr: "يعطيك الصحة",
    lastName: "اللقب",
    firstName: "الاسم",
    suggest: "اقتراحات تلاميذ القسم",
    send: "تأكيد",
    sending: "جاري الإرسال…",
    savedOffline: "الإجابة محفوظة في التليفون وترسل من بعد تلقائياً.",
    offlineBanner: "ما فمّاش إنترنت : إجاباتك تبقى محفوظة وتُرسل وقت ما يرجع الشباك.",
    explain: "تنجم تفسّرلي الصعوبة اللي واجهتك؟ (اختياري)",
    error: "خطأ",
    total: "المجموع",
    sessions: "الحصص",
    answers: "الإجابات",
    more: "تفاصيل",
    confirmed: "تم التأكيد",
    startTitle: "بدء حصة",
    startConfirm: "تأكيد وبدء إجابة التلاميذ",
    firstPin: "اختار رمز الأستاذ (4 إلى 8 أرقام)",
    pinHint: "رمز الأستاذ",
    manageLink: "القائمة",
    classes: "الأقسام",
    account: "إعدادات الحساب",
    startIntro: "اكتب اسم القسم والتاريخ، ثم أكّد لتمرير التليفون للتلاميذ.",
    renameClass: "تعديل الاسم",
    deleteClass: "حذف القسم",
    deleteClassConfirm: "تحذف هاذ القسم وكل الحصص والإجابات متاعو؟",
    viewSessions: "شوف الحصص",
    elevesCount: "تلاميذ",
    seancesCount: "حصص",
    newPassword: "كلمة مرور جديدة (6 أحرف على الأقل)",
    savePassword: "تغيير كلمة المرور",
    passwordSaved: "تم تغيير كلمة المرور",
    classesIntro: "أدر أقسامك : أضيف، بدّل الاسم أو احذف.",
    classEmpty: "ما فمّاش أقسام الآن.",
    accountIntro: "حساب الأستاذ والأمان متاعو.",
  },
} as const;

export type Dict = (typeof DICT)[Lang];

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: Dict };
const LangContext = createContext<Ctx>({ lang: "fr", setLang: () => {}, t: DICT.fr });

function subscribeLang(callback: () => void) {
  window.addEventListener("lang-change", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("lang-change", callback);
    window.removeEventListener("storage", callback);
  };
}

function getLangSnapshot(): Lang {
  return localStorage.getItem("lang") === "ar" ? "ar" : "fr";
}

function getServerLangSnapshot(): Lang {
  return "fr";
}

export function LangProvider({ children }: { children: ReactNode }) {
  const lang = useSyncExternalStore(subscribeLang, getLangSnapshot, getServerLangSnapshot);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  const setLang = (l: Lang) => {
    localStorage.setItem("lang", l);
    window.dispatchEvent(new Event("lang-change"));
  };

  return (
    <LangContext.Provider value={{ lang, setLang, t: DICT[lang] }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  return useContext(LangContext);
}
