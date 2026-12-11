import { notFound } from "next/navigation";
import { CASUSSEN } from "@/lib/casussen";
import { CasusSpeler } from "@/components/Casus";

export function generateStaticParams() {
  return CASUSSEN.map((c) => ({ id: c.id }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const casus = CASUSSEN.find((c) => c.id === id);
  if (!casus) notFound();
  return <CasusSpeler casus={casus} />;
}
