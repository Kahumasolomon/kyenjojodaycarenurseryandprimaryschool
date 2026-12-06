export const school = {
  name: "Kyenjojo Daycare Nursery and Primary School",
  motto: "Education is an investment",
  location: "Kyenjojo, Uganda",
  contacts: ["0783763036", "0780448005", "0778134691"],
};

export type NavItem = { label: string; href: string };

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