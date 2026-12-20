export interface VRVariant {
  id: string;
  size: string;
  color: string;
  colorHex: string | null;
  stock: number;
}

export interface VRItem {
  id: string;
  slug: string;
  name: string;
  nameNe: string | null;
  price: number; // paisa
  compareAtPrice: number | null;
  image: string | null;
  images: string[];
  isNew: boolean;
  soldOut: boolean;
  sizes: string[];
  variants: VRVariant[];
}

export interface VRRack {
  key: string;
  title: string;
  titleNe: string | null;
  items: VRItem[];
}
