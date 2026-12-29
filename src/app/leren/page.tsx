import { Suspense } from "react";
import { Flashcards } from "@/components/Flashcards";

export const metadata = { title: "Kaarten · Ambuddy" };

export default function Page() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-slate-400">Laden…</div>}>
      <Flashcards />
    </Suspense>
  );
}
