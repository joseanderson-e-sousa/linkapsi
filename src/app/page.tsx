import { Landing } from "@/components/landing/landing";
import { brandMetadata } from "@/lib/brand-metadata";
export const metadata = {
  ...brandMetadata,
  title: "Linkapsi — Sua presença digital profissional em um único link",
  description: "Apresente seu trabalho, reúna seus canais de contato e crie sua página profissional gratuita para psicólogos.",
};
export default function Home() { return <Landing />; }
