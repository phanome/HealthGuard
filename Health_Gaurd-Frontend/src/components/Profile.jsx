import SymptomResult from "./SymptomResult";
import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Activity, ArrowUpRight, ChevronDown, ClipboardList, Leaf, Mail } from "lucide-react";
import ReactMarkdown from "react-markdown";
import api from "../api/axios";
import { AuthContext } from "../context/AuthContext";

function SavedResult({ record }) {
  if (record.type === "symptom") {
    try {
      const result = JSON.parse(record.aiResult);
      if (Array.isArray(result?.conditions)) return <SymptomResult data={result} />;
    } catch {
      // Older symptom records can contain plain text.
    }
  }
  return <ReactMarkdown>{record.aiResult || "No AI output stored."}</ReactMarkdown>;
}

export default function Profile() {
  const { user } = useContext(AuthContext);
  const [records, setRecords] = useState([]);
  const [status, setStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api.get("/records/me", { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        setRecords(Array.isArray(data.records) ? data.records : []);
        setStatus("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("error");
      });
    return () => controller.abort();
  }, [attempt]);

  const names = [user?.first_name, user?.last_name].filter(Boolean);
  const initials = names.map((name) => name[0]).join("").toUpperCase();

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:py-12">
      <h1 className="text-3xl font-bold tracking-tight text-slate-950">My Profile</h1>
      <section aria-label="Account details" className="flex flex-wrap items-center gap-4 rounded-2xl border border-indigo-100 bg-indigo-50 p-6 sm:p-8">
        <div aria-hidden="true" className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-indigo-700 text-xl font-semibold text-white">
          {initials || user?.email?.[0]?.toUpperCase() || "HG"}
        </div>
        <div className="min-w-0">
          <h2 className="break-words text-xl font-semibold text-slate-950">{names.join(" ") || "HealthGuard account"}</h2>
          {user?.email && (
            <p className="mt-1 flex items-center gap-2 break-all text-sm text-slate-700">
              <Mail aria-hidden="true" className="h-4 w-4 shrink-0" /> {user.email}
            </p>
          )}
        </div>
      </section>

      <nav aria-label="Health tools" className="grid gap-3 sm:grid-cols-2">
        <Link to="/symptom-checker" className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 font-medium text-slate-900 hover:border-indigo-300 hover:bg-indigo-50">
          <Activity aria-hidden="true" className="h-5 w-5 text-indigo-600" /> Symptom Checker
          <ArrowUpRight aria-hidden="true" className="ml-auto h-4 w-4" />
        </Link>
        <Link to="/lifestyle-enhancer" className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 font-medium text-slate-900 hover:border-emerald-300 hover:bg-emerald-50">
          <Leaf aria-hidden="true" className="h-5 w-5 text-emerald-700" /> Lifestyle Enhancer
          <ArrowUpRight aria-hidden="true" className="ml-auto h-4 w-4" />
        </Link>
      </nav>

      <section aria-labelledby="profile-records" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 id="profile-records" className="flex items-center gap-2 text-xl font-semibold text-slate-950">
          <ClipboardList aria-hidden="true" className="h-5 w-5 text-indigo-600" /> My Records
        </h2>
        {status === "loading" && <p role="status" className="text-sm text-slate-600">Loading your records…</p>}
        {status === "error" && (
          <div role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-900">
            <p>We couldn’t load your records.</p>
            <button type="button" className="mt-2 font-semibold underline" onClick={() => {
              setStatus("loading");
              setAttempt((previous) => previous + 1);
            }}>Try again</button>
          </div>
        )}
        {status === "ready" && !records.length && (
          <p className="rounded-xl border border-dashed border-slate-300 p-5 text-sm text-slate-600">No saved records yet. Choose “Save to profile” after a symptom check or lifestyle plan.</p>
        )}
        {records.map((record) => {
          const isSymptom = record.type === "symptom";
          const Icon = isSymptom ? Activity : Leaf;
          return (
            <details key={record._id} className="group rounded-xl border border-slate-200">
              <summary className="flex cursor-pointer list-none items-center gap-3 rounded-xl p-4 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-600 [&::-webkit-details-marker]:hidden">
                <Icon aria-hidden="true" className={`h-5 w-5 shrink-0 ${isSymptom ? "text-indigo-600" : "text-emerald-700"}`} />
                <span>
                  <span className="block font-semibold text-slate-900">{isSymptom ? "Symptom check" : "Lifestyle plan"}</span>
                  {record.createdAt && <time dateTime={record.createdAt} className="text-sm text-slate-600">{new Date(record.createdAt).toLocaleString()}</time>}
                </span>
                <ChevronDown aria-hidden="true" className="ml-auto h-5 w-5 shrink-0 text-slate-500 group-open:rotate-180" />
              </summary>
              <div className="space-y-4 border-t border-slate-200 p-4 break-words">
                <div>
                  <h3 className="mb-2 font-semibold text-slate-900">Input details</h3>
                  <pre className="whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-xs">{JSON.stringify(record.inputData, null, 2)}</pre>
                </div>
                <div>
                  <h3 className="mb-2 font-semibold text-slate-900">AI result</h3>
                  <div className="prose prose-sm prose-slate max-w-none">
                    <SavedResult record={record} />
                  </div>
                </div>
              </div>
            </details>
          );
        })}
      </section>
    </main>
  );
}
