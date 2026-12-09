import React from "react";
import { motion } from "framer-motion";
import {
  FileBarChart,
  Salad,
  Dumbbell,
  Leaf,
  ShieldAlert,
  Info
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const card = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 }
};

const markdownComponents = {
  h1: ({ node, ...props }) => <h3 {...props} />,
  h2: ({ node, ...props }) => <h3 {...props} />,
  table: ({ node, ...props }) => (
    <div className="overflow-x-auto">
      <table {...props} />
    </div>
  ),
};

function LifestyleReport({ report }) {
  return (
    <div className="prose prose-slate max-w-none break-words rounded-2xl border border-slate-200 bg-slate-50 p-4 leading-relaxed sm:p-6 prose-headings:scroll-mt-20 prose-headings:text-indigo-950 prose-h3:mt-7 prose-h3:border-b prose-h3:border-slate-200 prose-h3:pb-2 prose-strong:text-slate-900 prose-table:my-2 prose-th:bg-indigo-50 prose-th:p-3 prose-td:p-3 print:border-0 print:bg-white print:p-0">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
        {report.trim() || "No report generated."}
      </ReactMarkdown>
    </div>
  );
}

export default function LifestyleResult({ data = {}, report }) {
  if (typeof report === "string") return <LifestyleReport report={report} />;

  const sections = [
    {
      title: "Health Summary",
      icon: FileBarChart,
      color: "text-blue-600",
      bg: "bg-blue-50",
      text: data.summary
    },
    {
      title: "Diet Recommendations",
      icon: Salad,
      color: "text-green-600",
      bg: "bg-green-50",
      text: data.diet
    },
    {
      title: "Fitness Plan",
      icon: Dumbbell,
      color: "text-purple-600",
      bg: "bg-purple-50",
      text: data.fitness
    },
    {
      title: "Environmental Adjustments",
      icon: Leaf,
      color: "text-amber-600",
      bg: "bg-amber-50",
      text: data.environment
    },
    {
      title: "Risk Precautions",
      icon: ShieldAlert,
      color: "text-red-600",
      bg: "bg-red-50",
      text: data.risk
    },
    {
      title: "Medical Disclaimer",
      icon: Info,
      color: "text-slate-600",
      bg: "bg-slate-100",
      text: data.disclaimer
    }
  ];

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      transition={{ staggerChildren: 0.15 }}
      className="space-y-6"
    >
      {sections.map((sec, i) => (
        <motion.div
          key={i}
          variants={card}
          className={`p-6 rounded-xl shadow border ${sec.bg}`}
        >
          <div className="flex items-center gap-3 mb-4">
            <sec.icon className={`w-6 h-6 ${sec.color}`} />
            <h2 className="text-xl font-semibold">{sec.title}</h2>
          </div>

          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            className="prose prose-slate max-w-none"
            components={{
              table: ({ node, ...props }) => (
                <table className="border border-slate-300 w-full" {...props} />
              ),
              th: ({ node, ...props }) => (
                <th className="border border-slate-300 bg-slate-200 px-3 py-2 text-left" {...props} />
              ),
              td: ({ node, ...props }) => (
                <td className="border border-slate-300 px-3 py-2 align-top" {...props} />
              )
            }}
          >
            {sec.text?.trim() || "_No data available._"}
          </ReactMarkdown>
        </motion.div>
      ))}
    </motion.div>
  );
}
