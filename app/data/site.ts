import type { FaqItem, NavLink, OpeningHours, Review } from "@/app/types/site";

export const contact = {
  whatsapp: "5541999990041",
  whatsappLabel: "(41) 99999-0041",
  instagram: "brasa41",
  neighborhood: "São Francisco, Curitiba",
  github: "https://github.com/zulark/hamburgueria",
};

export const navLinks: NavLink[] = [
  { label: "Cardápio", href: "/#cardapio" },
  { label: "Monte o seu", href: "/#monte-o-seu" },
  { label: "Onde estamos", href: "/#onde-estamos" },
];

export const openingHours: OpeningHours[] = [
  { weekday: 1, label: "Segunda", open: null, close: null },
  { weekday: 2, label: "Terça", open: "18:00", close: "23:00" },
  { weekday: 3, label: "Quarta", open: "18:00", close: "23:00" },
  { weekday: 4, label: "Quinta", open: "18:00", close: "23:00" },
  { weekday: 5, label: "Sexta", open: "18:00", close: "24:00" },
  { weekday: 6, label: "Sábado", open: "18:00", close: "24:00" },
  { weekday: 0, label: "Domingo", open: "18:00", close: "22:30" },
];

export const marqueePhrases = [
  "Na brasa",
  "Carvão de verdade",
  "Blend de 160 g",
  "Cheddar",
  "Brioche na manteiga",
  "Molho da casa",
  "São Francisco",
  "Desde 2021",
];

export const faq: FaqItem[] = [
  {
    question: "Tem opção vegetariana?",
    answer: "Tem. No montador dá pra trocar a carne por burger de grão-de-bico em qualquer combinação.",
  },
  {
    question: "Aceita cartão?",
    answer: "Crédito, débito e Pix. Dinheiro também, se você ainda anda com isso.",
  },
  {
    question: "Faz evento?",
    answer: "Faz. Chama no WhatsApp e a gente conversa sobre levar a churrasqueira.",
  },
  {
    question: "Tem estacionamento?",
    answer: "Não. O São Francisco é melhor a pé, e depois de um Bacon Jam você vai agradecer a caminhada.",
  },
];

export const reviews: Review[] = [
  {
    handle: "ju.comebem",
    text: "Pedi o Bacon Jam achando que era exagero. Era exagero. Volto sexta.",
    when: "2 d",
    likes: 48,
  },
  {
    handle: "rafa.cwb",
    text: "Melhor ponto de carne do São Francisco, e olha que eu testei todos, piá.",
    when: "5 d",
    likes: 112,
  },
  {
    handle: "bia_nolargo",
    text: "Montei o meu no site e chegou igualzinho. Até a ordem do picles.",
    when: "1 sem",
    likes: 37,
  },
  {
    handle: "pedro.hq",
    text: "Fui de Clássico 41. Simples, suculento, sumiu em quatro mordidas.",
    when: "1 sem",
    likes: 21,
  },
  {
    handle: "carolzinha.cwb",
    text: "Milkshake de doce de leite devia ser tombado como patrimônio de Curitiba.",
    when: "2 sem",
    likes: 64,
  },
];
