import { Suspense } from "react";
import { Quiz } from "@/components/Quiz";

export const metadata = { title: "Quiz · AmbuBambu" };

export default function Page() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-slate-400">Laden…</div>}>
      <Quiz />
    </Suspense>
  );
}
