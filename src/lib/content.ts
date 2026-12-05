// Phase 1a static content — staff, prefects, academics, gallery placeholders.
// News and school settings now come from the database. Staff and gallery move to
// the database in Phase 1b Batch 2.

export type NavItem = { label: string; href: string };

export const navItems: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "About School", href: "/about" },
  { label: "Management", href: "/management" },
  { label: "PTA", href: "/pta" },
  { label: "Prefects Body", href: "/prefects" },
  { label: "Teachers", href: "/teachers" },
  { label: "Academics", href: "/academics" },
  { label: "Classes", href: "/classes" },
  { label: "Gallery", href: "/gallery" },
  { label: "News & Events", href: "/news" },
  { label: "Admissions", href: "/admissions" },
  { label: "Downloads", href: "/downloads" },
  { label: "Contact", href: "/contact" },
  { label: "Login", href: "/login" },
];

export type GalleryItem = {
  id: string;
  caption: string;
  tint: string;
};

export const galleryItems: GalleryItem[] = [
  { id: "g1", caption: "Learners in class — photo to be supplied", tint: "bg-emerald-700" },
  { id: "g2", caption: "School compound — photo to be supplied", tint: "bg-emerald-800" },
  { id: "g3", caption: "Sports day — photo to be supplied", tint: "bg-teal-700" },
  { id: "g4", caption: "Library reading — photo to be supplied", tint: "bg-green-800" },
  { id: "g5", caption: "Morning assembly — photo to be supplied", tint: "bg-lime-800" },
  { id: "g6", caption: "Graduation — photo to be supplied", tint: "bg-emerald-900" },
];

export type Profile = {
  id: string;
  name: string;
  title: string;
  bio: string;
  placeholder: boolean;
};

export const management: Profile[] = [
  { id: "m1", name: "Name To Be Updated", title: "Director", bio: "Biography to be supplied by the school.", placeholder: true },
  { id: "m2", name: "Name To Be Updated", title: "Head Teacher", bio: "Biography to be supplied by the school.", placeholder: true },
  { id: "m3", name: "Name To Be Updated", title: "Deputy Head Teacher", bio: "Biography to be supplied by the school.", placeholder: true },
];

export const teachers: Profile[] = [
  { id: "t1", name: "Name To Be Updated", title: "Class Teacher — P1", bio: "Qualifications and subjects to be supplied.", placeholder: true },
  { id: "t2", name: "Name To Be Updated", title: "Class Teacher — P4", bio: "Qualifications and subjects to be supplied.", placeholder: true },
  { id: "t3", name: "Name To Be Updated", title: "Subject Teacher — Mathematics", bio: "Qualifications and subjects to be supplied.", placeholder: true },
];

export const prefects: Profile[] = [
  { id: "p1", name: "Learner Name To Be Updated", title: "Head Prefect", bio: "Appointment details to be supplied.", placeholder: true },
  { id: "p2", name: "Learner Name To Be Updated", title: "Academic Prefect", bio: "Appointment details to be supplied.", placeholder: true },
  { id: "p3", name: "Learner Name To Be Updated", title: "Sports Prefect", bio: "Appointment details to be supplied.", placeholder: true },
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