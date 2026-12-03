"use client";

import { useEffect, useState } from "react";
import {
  Code,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  AlertTriangle,
  Edit2,
  Check,
  X,
  Search,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

type PotdItem = {
  id: string;
  question_id: number | null;
  problem_title: string;
  problem_url: string;
  difficulty: string;
  date_posted: string;
  created_at: string;
  is_visible: boolean;
};

export default function AdminPotdManager() {
  const [questions, setQuestions] = useState<PotdItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Add Form State
  const [formData, setFormData] = useState({
    question_id: "",
    problem_title: "",
    problem_url: "",
    difficulty: "Medium",
    date_posted: new Date().toISOString().split("T")[0],
  });
  const [submitting, setSubmitting] = useState(false);
  const [autoFetching, setAutoFetching] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Duplicate Warning State
  const [duplicateMatch, setDuplicateMatch] = useState<PotdItem | null>(null);

  // Inline Edit State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    question_id: "",
    problem_title: "",
    problem_url: "",
    difficulty: "Medium",
    date_posted: "",
  });

  useEffect(() => {
    fetchQuestions();
  }, []);

  const fetchQuestions = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("leetcode_potd")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data) {
      setQuestions(data);
    }
    setLoading(false);
  };

  // Check if a question was already used (by number, title, or URL)
  const findDuplicate = (qId: string, title: string, url: string): PotdItem | undefined => {
    const cleanTitle = title.trim().toLowerCase();
    const cleanUrl = url.trim().toLowerCase().replace(/\/$/, "");
    const parsedId = qId ? parseInt(qId, 10) : null;

    return questions.find((q) => {
      const sameId = parsedId !== null && !isNaN(parsedId) && q.question_id === parsedId;
      const sameTitle = cleanTitle && q.problem_title?.trim().toLowerCase() === cleanTitle;
      const sameUrl = cleanUrl && q.problem_url?.trim().toLowerCase().replace(/\/$/, "") === cleanUrl;
      return sameId || sameTitle || sameUrl;
    });
  };

  const handleAddSubmit = async (e: React.FormEvent, forceAdd = false) => {
    e.preventDefault();
    setStatusMsg(null);

    if (!forceAdd) {
      const match = findDuplicate(formData.question_id, formData.problem_title, formData.problem_url);
      if (match) {
        setDuplicateMatch(match);
        return;
      }
    }

    setSubmitting(true);
    setDuplicateMatch(null);

    const { error } = await supabase.from("leetcode_potd").insert([
      {
        question_id: formData.question_id ? parseInt(formData.question_id, 10) : null,
        problem_title: formData.problem_title.trim(),
        problem_url: formData.problem_url.trim(),
        difficulty: formData.difficulty,
        date_posted: formData.date_posted || new Date().toISOString().split("T")[0],
        is_visible: true,
      },
    ]);

    if (error) {
      setStatusMsg({ type: "error", text: `Failed to add question: ${error.message}` });
    } else {
      setStatusMsg({ type: "success", text: "New POTD added and set to the top of the user page." });
      setFormData({
        question_id: "",
        problem_title: "",
        problem_url: "",
        difficulty: "Medium",
        date_posted: new Date().toISOString().split("T")[0],
      });
      await fetchQuestions();
    }
    setSubmitting(false);
  };

  const handleAutoFetch = async () => {
    setAutoFetching(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/potd");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Auto-fetch failed");
      setStatusMsg({ type: "success", text: `Auto-generated: ${data.generated}` });
      await fetchQuestions();
    } catch (err: any) {
      setStatusMsg({ type: "error", text: err.message });
    }
    setAutoFetching(false);
  };

  const toggleVisibility = async (item: PotdItem) => {
    const newVisibility = !(item.is_visible ?? true);
    const { error } = await supabase
      .from("leetcode_potd")
      .update({ is_visible: newVisibility })
      .eq("id", item.id);

    if (!error) {
      setQuestions((prev) =>
        prev.map((q) => (q.id === item.id ? { ...q, is_visible: newVisibility } : q))
      );
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Permanently delete this question from history? (Tip: Use Hide instead if you want to keep it in the used-questions record.)")) {
      return;
    }
    const { error } = await supabase.from("leetcode_potd").delete().eq("id", id);
    if (!error) {
      setQuestions((prev) => prev.filter((q) => q.id !== id));
    }
  };

  const startEditing = (item: PotdItem) => {
    setEditingId(item.id);
    setEditForm({
      question_id: item.question_id ? String(item.question_id) : "",
      problem_title: item.problem_title || "",
      problem_url: item.problem_url || "",
      difficulty: item.difficulty || "Medium",
      date_posted: item.date_posted || "",
    });
  };

  const saveEdit = async (id: string) => {
    const { error } = await supabase
      .from("leetcode_potd")
      .update({
        question_id: editForm.question_id ? parseInt(editForm.question_id, 10) : null,
        problem_title: editForm.problem_title.trim(),
        problem_url: editForm.problem_url.trim(),
        difficulty: editForm.difficulty,
        date_posted: editForm.date_posted,
      })
      .eq("id", id);

    if (!error) {
      setEditingId(null);
      await fetchQuestions();
    }
  };

  // Identify the exact 5 visible questions currently shown on /leetcode
  const liveVisibleIds = new Set(
    questions.filter((q) => q.is_visible !== false).slice(0, 5).map((q) => q.id)
  );

  // Live duplicate check while typing
  const liveDuplicate = findDuplicate(
    formData.question_id,
    formData.problem_title,
    formData.problem_url
  );

  const filteredQuestions = questions.filter((q) => {
    const term = searchQuery.toLowerCase();
    return (
      q.problem_title?.toLowerCase().includes(term) ||
      String(q.question_id || "").includes(term) ||
      q.difficulty?.toLowerCase().includes(term)
    );
  });

  return (
    <section className="bg-black border border-gray-800 rounded-xl p-6 md:p-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-800 pb-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2 text-white">
            <Code className="text-blue-500" size={24} />
            LeetCode POTD Manager
          </h2>
          <p className="text-sm text-gray-400 mt-1">
            Add or update daily questions. The 5 most recent visible questions appear on the POTD page.
          </p>
        </div>

        <button
          type="button"
          onClick={handleAutoFetch}
          disabled={autoFetching}
          className="bg-gray-900 hover:bg-gray-800 border border-gray-700 text-gray-200 px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors disabled:opacity-50"
        >
          <RefreshCw size={16} className={autoFetching ? "animate-spin" : ""} />
          {autoFetching ? "Fetching..." : "Auto-Fetch Next"}
        </button>
      </div>

      {/* Add / Set New POTD Form */}
      <form onSubmit={(e) => handleAddSubmit(e, false)} className="space-y-4 bg-gray-900/40 border border-gray-800 rounded-xl p-5">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-400">
          Post New Question of the Day
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <input
            type="number"
            placeholder="LC # (e.g. 605)"
            value={formData.question_id}
            onChange={(e) => {
              setFormData({ ...formData, question_id: e.target.value });
              setDuplicateMatch(null);
            }}
            className="bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500"
          />
          <input
            required
            type="text"
            placeholder="Problem Title (e.g. Can Place Flowers)"
            value={formData.problem_title}
            onChange={(e) => {
              setFormData({ ...formData, problem_title: e.target.value });
              setDuplicateMatch(null);
            }}
            className="md:col-span-2 bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500"
          />
          <select
            value={formData.difficulty}
            onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
            className="bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500"
          >
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <input
            required
            type="url"
            placeholder="https://leetcode.com/problems/..."
            value={formData.problem_url}
            onChange={(e) => {
              setFormData({ ...formData, problem_url: e.target.value });
              setDuplicateMatch(null);
            }}
            className="md:col-span-3 bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500"
          />
          <input
            type="date"
            value={formData.date_posted}
            onChange={(e) => setFormData({ ...formData, date_posted: e.target.value })}
            className="bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500"
          />
        </div>

        {/* Instant Duplicate Warning Banner */}
        {(liveDuplicate || duplicateMatch) && (
          <div className="bg-yellow-500/10 border border-yellow-500/50 text-yellow-300 p-4 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="text-yellow-400 shrink-0 mt-0.5" size={20} />
              <div className="text-sm">
                <p className="font-semibold">Duplicate Question Detected!</p>
                <p className="text-yellow-200/80">
                  <strong>
                    #{(duplicateMatch || liveDuplicate)?.question_id} -{" "}
                    {(duplicateMatch || liveDuplicate)?.problem_title}
                  </strong>{" "}
                  was already used on{" "}
                  <span className="underline">{(duplicateMatch || liveDuplicate)?.date_posted}</span>.
                </p>
              </div>
            </div>

            {duplicateMatch && (
              <div className="flex gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setDuplicateMatch(null)}
                  className="px-3 py-1.5 text-xs rounded-md bg-gray-800 hover:bg-gray-700 text-gray-200"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={(e) => handleAddSubmit(e as any, true)}
                  className="px-3 py-1.5 text-xs rounded-md bg-yellow-600 hover:bg-yellow-700 text-white font-medium"
                >
                  Add Anyway
                </button>
              </div>
            )}
          </div>
        )}

        {statusMsg && (
          <p className={`text-sm ${statusMsg.type === "success" ? "text-green-400" : "text-red-400"}`}>
            {statusMsg.text}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white px-5 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors"
        >
          <Plus size={16} />
          {submitting ? "Saving..." : "Set as New POTD"}
        </button>
      </form>

      {/* Used Questions History & Management */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-400">
            Used Questions History ({questions.length} total)
          </h3>

          <div className="relative w-full sm:w-64">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              placeholder="Search # or title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-gray-900 border border-gray-800 rounded-lg pl-9 pr-3 py-1.5 text-sm outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-gray-500">Loading history...</p>
        ) : filteredQuestions.length === 0 ? (
          <p className="text-sm text-gray-500 bg-gray-900/30 border border-gray-800 rounded-lg p-6 text-center">
            No questions found.
          </p>
        ) : (
          <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
            {filteredQuestions.map((q) => {
              const isVisible = q.is_visible !== false;
              const isLiveOnPage = liveVisibleIds.has(q.id);
              const isEditing = editingId === q.id;

              return (
                <div
                  key={q.id}
                  className={`border rounded-lg p-4 transition-colors ${
                    isLiveOnPage
                      ? "bg-blue-500/5 border-blue-500/30"
                      : isVisible
                      ? "bg-gray-900/40 border-gray-800"
                      : "bg-gray-950/60 border-gray-800/60 opacity-60"
                  }`}
                >
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                        <input
                          type="number"
                          value={editForm.question_id}
                          onChange={(e) => setEditForm({ ...editForm, question_id: e.target.value })}
                          className="bg-gray-900 border border-gray-700 rounded px-2.5 py-1.5 text-sm"
                          placeholder="LC #"
                        />
                        <input
                          type="text"
                          value={editForm.problem_title}
                          onChange={(e) => setEditForm({ ...editForm, problem_title: e.target.value })}
                          className="md:col-span-2 bg-gray-900 border border-gray-700 rounded px-2.5 py-1.5 text-sm"
                          placeholder="Title"
                        />
                        <select
                          value={editForm.difficulty}
                          onChange={(e) => setEditForm({ ...editForm, difficulty: e.target.value })}
                          className="bg-gray-900 border border-gray-700 rounded px-2.5 py-1.5 text-sm"
                        >
                          <option value="Easy">Easy</option>
                          <option value="Medium">Medium</option>
                          <option value="Hard">Hard</option>
                        </select>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                        <input
                          type="url"
                          value={editForm.problem_url}
                          onChange={(e) => setEditForm({ ...editForm, problem_url: e.target.value })}
                          className="md:col-span-3 bg-gray-900 border border-gray-700 rounded px-2.5 py-1.5 text-sm"
                          placeholder="URL"
                        />
                        <input
                          type="date"
                          value={editForm.date_posted}
                          onChange={(e) => setEditForm({ ...editForm, date_posted: e.target.value })}
                          className="bg-gray-900 border border-gray-700 rounded px-2.5 py-1.5 text-sm"
                        />
                      </div>
                      <div className="flex gap-2 justify-end">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-3 py-1 text-xs rounded bg-gray-800 hover:bg-gray-700 text-gray-300 flex items-center gap-1"
                        >
                          <X size={14} /> Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => saveEdit(q.id)}
                          className="px-3 py-1 text-xs rounded bg-green-600 hover:bg-green-700 text-white flex items-center gap-1"
                        >
                          <Check size={14} /> Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-sm text-white">
                            {q.question_id ? `#${q.question_id} - ` : ""}
                            {q.problem_title}
                          </span>
                          {isLiveOnPage && (
                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-green-500/20 text-green-400 border border-green-500/30 font-medium">
                              Live on Page
                            </span>
                          )}
                          {!isVisible && (
                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-gray-800 text-gray-400">
                              Hidden
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-xs text-gray-400">
                          <span
                            className={`px-2 py-0.5 rounded ${
                              q.difficulty === "Easy"
                                ? "bg-green-500/20 text-green-400"
                                : q.difficulty === "Medium"
                                ? "bg-yellow-500/20 text-yellow-400"
                                : "bg-red-500/20 text-red-400"
                            }`}
                          >
                            {q.difficulty || "Unknown"}
                          </span>
                          <span>Used: {q.date_posted}</span>
                          {q.problem_url && (
                            <a
                              href={q.problem_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-400 hover:underline inline-flex items-center gap-1"
                            >
                              Link <ExternalLink size={12} />
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleVisibility(q)}
                          title={isVisible ? "Hide from user page" : "Show on user page"}
                          className="p-2 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-700 text-gray-300 transition-colors"
                        >
                          {isVisible ? <Eye size={16} /> : <EyeOff size={16} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditing(q)}
                          title="Edit question"
                          className="p-2 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-700 text-gray-300 transition-colors"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(q.id)}
                          title="Delete permanently"
                          className="p-2 rounded-lg bg-gray-900 hover:bg-red-900/40 border border-gray-700 hover:border-red-500/50 text-red-400 transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}