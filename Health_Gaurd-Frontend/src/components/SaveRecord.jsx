import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/api";

export default function SaveRecord({ type, inputData, aiResult }) {
  const [status, setStatus] = useState("idle");

  async function save() {
    setStatus("saving");
    try {
      await api.post("/records", { type, inputData, aiResult });
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="my-4 flex flex-wrap items-center gap-3 text-sm print:hidden" aria-live="polite">
      {status === "saved" ? (
        <Link className="font-semibold text-emerald-800 underline" to="/profile">
          Saved · View in My Records
        </Link>
      ) : (
        <>
          <button type="button" onClick={save} disabled={status === "saving"}
            className="rounded-lg bg-indigo-700 px-4 py-2 font-semibold text-white hover:bg-indigo-800 disabled:opacity-60">
            {status === "saving" ? "Saving…" : "Save to profile"}
          </button>
          {status === "error" ? (
            <span role="alert" className="text-rose-700">Couldn’t save. Please try again.</span>
          ) : (
            <span className="text-slate-600">Saves your input and this result to My Records.</span>
          )}
        </>
      )}
    </div>
  );
}
