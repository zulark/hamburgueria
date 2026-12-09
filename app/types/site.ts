export interface NavLink {
  label: string;
  href: string;
}

export interface OpeningHours {
  weekday: number;
  label: string;
  open: string | null;
  close: string | null;
}

export interface Review {
  handle: string;
  text: string;
  when: string;
  likes: number;
}

export interface FaqItem {
  question: string;
  answer: string;
}
