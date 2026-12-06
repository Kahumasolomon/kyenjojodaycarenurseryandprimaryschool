export const school = {
  name: "Kyenjojo Day Care and Nursery School",
  motto: "We Trust God For Success",
  location: "Kyenjojo, Uganda",
};

export type NavItem = { label: string; href: string };

// Minimal, App-Like Navigation
export const navItems: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about" },
  { label: "Admissions", href: "/admissions" },
  { label: "Gallery", href: "/gallery" },
  { label: "News", href: "/news" },
  { label: "Contact", href: "/contact" },
];

export const academics = [
  {
    level: "Nursery",
    classes: ["Daycare", "Baby Class", "Middle Class", "Top Class"],
    description: "Play-based and competency-oriented early childhood education.",
  },
  {
    level: "Primary",
    classes: ["P1", "P2", "P3", "P4", "P5", "P6", "P7"],
    description: "Ugandan primary curriculum leading to PLE.",
  },
];