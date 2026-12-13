import { notFound } from "next/navigation";
import { INZETTEN } from "@/lib/inzet";
import { InzetSpeler } from "@/components/Inzet";

export function generateStaticParams() {
  return INZETTEN.map((i) => ({ id: i.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const inzet = INZETTEN.find((i) => i.id === id);
  return { title: `${inzet?.titel ?? "Inzet"} · AmbuBambu` };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const inzet = INZETTEN.find((i) => i.id === id);
  if (!inzet) notFound();
  return <InzetSpeler inzet={inzet} />;
}
