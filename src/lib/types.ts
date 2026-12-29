import type { Answers } from "@/lib/questionnaire";

export type Classe = { id: string; nom: string };
export type Eleve = {
  id: string;
  classe_id: string;
  nom: string;
  prenom: string;
};
export type Seance = {
  id: string;
  classe_id: string;
  date_seance: string;
};
export type Reponse = Answers & {
  id: string;
  seance_id: string;
  eleve_id: string;
  created_at: string;
};
