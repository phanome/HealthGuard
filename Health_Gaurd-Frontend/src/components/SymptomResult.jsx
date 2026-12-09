import { Activity, AlertTriangle, FlaskConical, HeartPulse } from "lucide-react";

function ResultSection({ icon: Icon, title, children, priority = false }) {
  return (
    <section className={`min-w-0 rounded-2xl border p-5 sm:p-6 ${priority ? "border-amber-200 bg-amber-50" : "border-slate-200 bg-white"}`}>
      <h3 className="mb-4 flex items-center gap-3 text-lg font-semibold text-slate-900">
        <Icon aria-hidden="true" className={`h-5 w-5 shrink-0 ${priority ? "text-amber-700" : "text-indigo-600"}`} />
        {title}
      </h3>
      {children}
    </section>
  );
}

function DetailList({ items, emptyMessage }) {
  if (!Array.isArray(items) || !items.length) {
    return <p className="text-sm text-slate-600">{emptyMessage}</p>;
  }

  return (
    <ul className="divide-y divide-slate-100">
      {items.map((item, index) => (
        <li key={index} className="py-3 first:pt-0 last:pb-0">
          <p className="font-medium text-slate-900">{typeof item === "string" ? item : item?.name}</p>
          {item?.description && <p className="mt-1 text-sm leading-relaxed text-slate-600">{item.description}</p>}
        </li>
      ))}
    </ul>
  );
}

export default function SymptomResult({ data }) {
  return (
    <div className="space-y-4 break-words">
      <h2 className="text-2xl font-bold tracking-tight text-slate-900">Symptom analysis</h2>
      {data?.doctor?.when_to_visit && (
        <ResultSection icon={AlertTriangle} title="When to seek medical care" priority>
          <p className="whitespace-pre-line leading-relaxed text-slate-800">{data.doctor.when_to_visit}</p>
        </ResultSection>
      )}
      <ResultSection icon={Activity} title="Possible conditions">
        <DetailList items={data?.conditions} emptyMessage="The analysis did not return any possible conditions." />
      </ResultSection>
      <div className="grid gap-4 md:grid-cols-2">
        <ResultSection icon={FlaskConical} title="Tests to discuss with a clinician">
          <DetailList items={data?.tests} emptyMessage="The analysis did not suggest any tests." />
        </ResultSection>
        <ResultSection icon={HeartPulse} title="Self-care suggestions">
          <DetailList items={data?.remedies} emptyMessage="The analysis did not suggest any self-care steps." />
        </ResultSection>
      </div>
      {data?.raw_output && (
        <p className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
          The analysis could not be formatted. Try submitting your symptoms again.
        </p>
      )}
      <p className="rounded-xl bg-slate-100 p-4 text-sm leading-relaxed text-slate-700">
        {data?.disclaimer?.text || "AI-generated information for educational purposes. Consult a qualified healthcare professional for medical advice."}
      </p>
    </div>
  );
}
