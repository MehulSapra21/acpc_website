"use client";

import { useEffect, useState } from "react";
import { Code, ExternalLink } from "lucide-react";
import { supabase } from "@/lib/supabase";
import Navbar from "@/components/Navbar";

export default function LeetcodePage() {
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchQuestions();
  }, []);

  const fetchQuestions = async () => {
    const { data, error } = await supabase
      .from("leetcode_potd")
      .select("*")
      .neq("is_visible", false)
      .order("created_at", { ascending: false })
      .limit(5);

    if (error) console.error("Error fetching questions:", error);

    setQuestions(data || []);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-[#ededed] font-sans selection:bg-blue-500/30 pb-20">
      <Navbar />

      <main className="max-w-4xl mx-auto px-6 mt-16">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm mb-6">
            <Code size={16} /> Problem of the Day
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-4">Daily Grind</h1>
          <p className="text-gray-400">
            Consistent execution builds algorithmic dominance. Showing the 5 most recent challenges.
          </p>
        </div>

        {loading ? (
          <div className="text-center text-gray-500 mt-20">Fetching algorithms...</div>
        ) : (
          <div className="space-y-4">
            {questions.length === 0 ? (
              <div className="text-center bg-gray-900/30 border border-gray-800 rounded-xl p-12 text-gray-500">
                No challenges posted yet. Check back soon.
              </div>
            ) : (
              questions.map((q, index) => (
                <div
                  key={q.id}
                  className={`bg-black border rounded-xl p-6 transition-colors flex flex-col md:flex-row justify-between items-start md:items-center gap-4 ${
                    index === 0
                      ? "border-blue-500/60 shadow-[0_0_25px_rgba(59,130,246,0.1)]"
                      : "border-gray-800 hover:border-gray-700"
                  }`}
                >
                  <div>
                    {index === 0 && (
                      <span className="inline-block text-[11px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 mb-2">
                        Latest POTD
                      </span>
                    )}
                    <h3 className="text-lg font-semibold mb-1">
                      {q.question_id ? `#${q.question_id} - ` : ""}
                      {q.problem_title}
                    </h3>
                    <div className="flex gap-3 items-center mt-2">
                      <span
                        className={`text-xs px-2 py-1 rounded-md ${
                          q.difficulty === "Easy"
                            ? "bg-green-500/20 text-green-400"
                            : q.difficulty === "Medium"
                            ? "bg-yellow-500/20 text-yellow-400"
                            : "bg-red-500/20 text-red-400"
                        }`}
                      >
                        {q.difficulty}
                      </span>
                      <span className="text-xs text-gray-500">{q.date_posted}</span>
                    </div>
                  </div>

                  {q.problem_url && (
                    <a
                      href={q.problem_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 text-sm whitespace-nowrap mt-4 md:mt-0"
                    >
                      Solve on LeetCode <ExternalLink size={16} />
                    </a>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
}