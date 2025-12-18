import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Brain,
  Sparkles,
  BookOpen,
  Target,
  Save,
  ClipboardCopy,
  CheckCircle2,
} from "lucide-react";
import ConfettiExplosion from "react-confetti-explosion";
import { mapSliderToDifficulty, runStudyTool, StudyToolMode, QuizItem } from "../services/studyService";
import MarkdownRenderer from "../components/MarkdownRenderer";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { motion, AnimatePresence } from "framer-motion";

type QuizState = {
  items: QuizItem[];
  currentIndex: number;
  selected: string | null;
  revealed: boolean;
  score: number;
  phase: "lobby" | "question" | "reveal" | "results";
  timer: number;
  history: { item: QuizItem; selected: string | null; correct: boolean }[];
};

type ChatMessage = {
  id: number;
  from: "user" | "ai";
  text: string;
};

export default function StudyRoomPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  
  // Initialize mode from URL params if present
  const urlMode = searchParams.get("mode") as StudyToolMode | null;
  const urlTopic = searchParams.get("topic") || "";
  const urlDifficulty = searchParams.get("difficulty");
  const urlDiagramType = searchParams.get("diagram_type");
  
  const [mode, setMode] = useState<StudyToolMode>(urlMode || "explain");

  // Shared
  const [topic, setTopic] = useState(urlTopic || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userPreferences, setUserPreferences] = useState<{
    goal?: string;
    vibe?: string;
    pace?: string;
  } | null>(null);

  // Load user preferences for personalization
  useEffect(() => {
    if (!user?.id) return;
    (async () => {
      const { data: prefs } = await supabase
        .from("learning_preferences")
        .select("goal, vibe, pace")
        .eq("student_id", user.id)
        .single();
      
      if (prefs) {
        setUserPreferences(prefs);
        // Set default topic based on user's goal if no URL topic
        if (!urlTopic && prefs.goal) {
          setTopic(prefs.goal);
        }
      }
    })();
  }, [user?.id, urlTopic]);
  
  // Explain
  const [slider, setSlider] = useState(20);
  const [fullContent, setFullContent] = useState("");
  const [displayContent, setDisplayContent] = useState("");
  const [showChips, setShowChips] = useState(false);

  // Summarize
  const [rawText, setRawText] = useState("");
  const [summary, setSummary] = useState("");
  const [copied, setCopied] = useState(false);
  const [summaryDetail, setSummaryDetail] = useState<"short" | "standard" | "deep">("standard");

  // Quiz - Initialize with URL topic or default
  const [quizTopic, setQuizTopic] = useState(urlTopic || "Dynamic Programming");
  const [quizLevel, setQuizLevel] = useState<"easy" | "standard" | "hard">("standard");
  const [quizCountSetting, setQuizCountSetting] = useState<number>(5);
  const [quizState, setQuizState] = useState<QuizState>({
    items: [],
    currentIndex: 0,
    selected: null,
    revealed: false,
    score: 0,
    phase: "lobby",
    timer: 30,
    history: [],
  });
  const [showQuizConfetti, setShowQuizConfetti] = useState(false);

  // Socratic - Initialize with URL topic or default
  const [socraticTopic, setSocraticTopic] = useState(urlTopic || "Recursion");
  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  
  // Visualizer - Initialize with URL topic or default
  const [visualTopic, setVisualTopic] = useState(urlTopic || "Backpropagation in Neural Networks");
  const [diagramType, setDiagramType] = useState("Flowchart");
  const [visualContent, setVisualContent] = useState("");
  const [quizLogged, setQuizLogged] = useState(false);
  
  // Update topics when user preferences load
  useEffect(() => {
    if (userPreferences?.goal && !urlTopic) {
      const goalTopic = userPreferences.goal;
      setTopic(goalTopic);
      setQuizTopic(goalTopic);
      setSocraticTopic(goalTopic);
      setVisualTopic(goalTopic);
    }
  }, [userPreferences, urlTopic]);
  
  // Initialize from URL params on mount (after all state is declared)
  useEffect(() => {
    if (urlMode && ["explain", "summarize", "quiz", "socratic", "visualize"].includes(urlMode)) {
      setMode(urlMode);
    }
    if (urlTopic) {
      setTopic(urlTopic);
      setQuizTopic(urlTopic);
      setSocraticTopic(urlTopic);
      setVisualTopic(urlTopic);
    }
    if (urlDifficulty && ["easy", "standard", "hard"].includes(urlDifficulty)) {
      setQuizLevel(urlDifficulty as any);
    }
    if (urlDiagramType) {
      setDiagramType(urlDiagramType);
    }
  }, [urlMode, urlTopic, urlDifficulty, urlDiagramType]);
  const diagramOptions = [
    "Flowchart",
    "Mindmap",
    "Sequence Diagram",
    "Class Diagram",
    "State Diagram",
    "Entity Relationship (ER)",
    "User Journey",
    "Gantt",
    "Pie Chart",
  ];

  // Typewriter effect for explainer
  useEffect(() => {
    if (!fullContent) return;
    let index = 0;
    setDisplayContent("");
    setShowChips(false);

    const interval = setInterval(() => {
      setDisplayContent(fullContent.slice(0, index));
      index += 3;
      if (index >= fullContent.length) {
        clearInterval(interval);
        setDisplayContent(fullContent);
        setShowChips(true);
      }
    }, 20);

    return () => clearInterval(interval);
  }, [fullContent]);

  const getSliderLabel = () => {
    if (slider <= 30) return "ELI5";
    if (slider <= 70) return "Standard";
    return "PhD Research";
  };

  const getSliderColor = () => {
    if (slider <= 30) return "from-emerald-400 to-emerald-500";
    if (slider <= 70) return "from-primary to-primary";
    return "from-primary to-primary";
  };

  const handleExplain = async () => {
    if (!topic.trim()) return;
    setLoading(true);
    setError(null);
    setFullContent("");
    setDisplayContent("");
    setShowChips(false);
    try {
      const difficulty = slider;
      const res = await runStudyTool({
        tool_type: "explain",
        topic,
        difficulty,
      });
      setFullContent(res.content || "");
    } catch (err) {
      setError("Failed to generate explanation. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSummarize = async () => {
    if (!rawText.trim()) return;
    setLoading(true);
    setError(null);
    setSummary("");
    try {
      const res = await runStudyTool({
        tool_type: "summarize",
        input_text: rawText,
        detail: summaryDetail,
      });
      setSummary(res.content || "");
    } catch (err) {
      setError("Failed to summarize text. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleQuizGenerate = async () => {
    if (!quizTopic.trim()) return;
    setLoading(true);
    setError(null);
    setQuizState({
      items: [],
      currentIndex: 0,
      selected: null,
      revealed: false,
      score: 0,
      phase: "lobby",
      timer: 30,
      history: [],
    });
    try {
      const res = await runStudyTool({
        tool_type: "quiz",
        topic: quizTopic,
        num_questions: quizCountSetting,
        level: quizLevel,
      });
      const items = res.quiz && res.quiz.length > 0 ? res.quiz : null;
      if (!items) {
        throw new Error("Empty quiz payload");
      }
      setQuizState((prev) => ({
        ...prev,
        items,
        phase: "lobby",
      }));
    } catch (err) {
      // Fallback to a local static quiz so the UI is always usable
      const fallback: QuizItem[] = [
        {
          question: `What best describes ${quizTopic}?`,
          options: [
            "A random concept unrelated to the topic",
            "A core idea you should understand deeply",
            "A minor detail you can safely ignore",
            "A purely theoretical construct with no applications",
          ],
          correctAnswer: "A core idea you should understand deeply",
        },
        {
          question: "When you feel stuck on a problem, what is usually most helpful?",
          options: [
            "Re-reading the entire textbook from the beginning",
            "Taking a short break and then trying a smaller sub-problem",
            "Switching to a completely different topic",
            "Giving up and hoping it appears on a future quiz",
          ],
          correctAnswer: "Taking a short break and then trying a smaller sub-problem",
        },
        {
          question: "Which of the following is a good sign of real understanding?",
          options: [
            "You memorized the exact example from the notes",
            "You can explain the idea in your own words to a friend",
            "You recognize the term when you see it in a paragraph",
            "You saw a video about it once",
          ],
          correctAnswer: "You can explain the idea in your own words to a friend",
        },
        {
          question: "How should you use the Quiz Me tab?",
          options: [
            "As a way to cheat on exams",
            "As a quick diagnostic to see what you actually remember",
            "As a replacement for doing assignments",
            "Only when you already know everything",
          ],
          correctAnswer: "As a quick diagnostic to see what you actually remember",
        },
        {
          question: "What is the main purpose of instant feedback after each question?",
          options: [
            "To punish mistakes",
            "To update your score in real-time only",
            "To help you learn from errors immediately",
            "To make the UI more colorful",
          ],
          correctAnswer: "To help you learn from errors immediately",
        },
      ];
      setQuizState((prev) => ({
        ...prev,
        items: fallback,
        phase: "lobby",
      }));
      setError(null);
    } finally {
      setLoading(false);
    }
  };

  const handleQuizAnswer = (qIndex: number, option: string) => {
    const item = quizState.items[qIndex];
    if (!item || quizState.phase !== "question") return;
    setQuizState((prev) => ({
      ...prev,
      selected: option,
    }));
  };

  const startQuiz = () => {
    if (quizState.items.length === 0) return;
    setQuizState((prev) => ({
      ...prev,
      phase: "question",
      currentIndex: 0,
      selected: null,
      revealed: false,
      timer: 30,
      score: 0,
      history: [],
    }));
    setQuizLogged(false);
  };

  const gotoQuizIndex = (idx: number) => {
    if (idx < 0 || idx >= quizState.items.length) return;
    setQuizState((prev) => ({
      ...prev,
      phase: "question",
      currentIndex: idx,
      selected: null,
      revealed: false,
      timer: 30,
    }));
  };

  const revealCurrent = (timeoutSkip = false) => {
    const item = quizState.items[quizState.currentIndex];
    if (!item || quizState.phase !== "question") return;
    const selected = timeoutSkip ? null : quizState.selected;
    const correct = !!selected && selected === item.correctAnswer;
    setQuizState((prev) => ({
      ...prev,
      phase: "reveal",
      revealed: true,
      score: prev.score + (correct ? 1 : 0),
      history: [
        ...prev.history,
        { item, selected, correct },
      ],
    }));
    if (correct) {
      setShowQuizConfetti(true);
      setTimeout(() => setShowQuizConfetti(false), 800);
    }
    // Move to next question will be handled by user via Next button (faster + more control)
  };

  const nextQuestion = () => {
    const nextIndex = quizState.currentIndex + 1;
    if (nextIndex >= quizState.items.length) {
      setQuizState((prev) => ({ ...prev, phase: "results" }));
      return;
    }
    gotoQuizIndex(nextIndex);
  };

  const prevQuestion = () => {
    gotoQuizIndex(quizState.currentIndex - 1);
  };

  const logQuizResult = async (score: number, total: number) => {
    if (!user?.id || total === 0) return;
    try {
      await supabase.from("assessment_results").insert({
        student_id: user.id,
        topic: quizTopic,
        score: Math.round((score / total) * 100),
        weak_areas: [],
        suggested_action: "quiz_me",
      });

      // Update saga progress (estimate ~5 minutes per quiz)
      const xpEarned = Math.round((score / total) * 100); // XP based on score percentage
      const timeSpentMinutes = 5;
      const { updateSagaFromActivity } = await import("../services/sagaService");
      await updateSagaFromActivity(user.id, "quiz", xpEarned, timeSpentMinutes);
    } catch (e) {
      // Non-fatal – dashboard/mentor may simply not see this attempt
      // eslint-disable-next-line no-console
      console.error("Failed to log quiz result", e);
    }
  };

  // Timer effect for quiz
  useEffect(() => {
    if (mode !== "quiz" || quizState.phase !== "question") return;
    if (quizState.timer <= 0) {
      revealCurrent(true);
      return;
    }
    const timerId = setTimeout(
      () =>
        setQuizState((prev) =>
          prev.phase === "question"
            ? { ...prev, timer: prev.timer - 1 }
            : prev
        ),
      1000
    );
    return () => clearTimeout(timerId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, quizState.phase, quizState.timer, quizState.currentIndex]);

  // Persist quiz results once per attempt
  useEffect(() => {
    if (
      mode === "quiz" &&
      quizState.phase === "results" &&
      !quizLogged &&
      quizState.items.length > 0
    ) {
      setQuizLogged(true);
      void logQuizResult(quizState.score, quizState.items.length);
    }
  }, [mode, quizState.phase, quizState.score, quizState.items.length, quizLogged]);

  const handleSocraticSend = async () => {
    const text = chatInput.trim() || socraticTopic.trim();
    if (!text) return;
    const userMessage: ChatMessage = {
      id: Date.now(),
      from: "user",
      text,
    };
    setMessages((prev) => [...prev, userMessage]);
    setChatInput("");
    setLoading(true);
    setError(null);
    try {
      const res = await runStudyTool({
        tool_type: "socratic",
        topic: text,
      });
      const aiMessage: ChatMessage = {
        id: Date.now() + 1,
        from: "ai",
        text: res.content || "",
      };
      setMessages((prev) => [...prev, aiMessage]);
    } catch (err) {
      setError("Socratic tutor is unavailable. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopySummary = async () => {
    if (!summary) return;
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      // ignore
    }
  };

  const handleVisualize = async () => {
    if (!visualTopic.trim()) return;
    setLoading(true);
    setError(null);
    setVisualContent("");
    try {
      const res = await runStudyTool({
        tool_type: "visualize" as StudyToolMode,
        topic: visualTopic,
        diagram_type: diagramType.toLowerCase(),
      } as any);
      setVisualContent(res.content || "");
    } catch (err) {
      setError("Failed to generate diagram. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const renderMainContent = () => {
    if (mode === "explain") {
      return (
        <>
          {!displayContent && !loading && (
            <div className="flex flex-col items-center justify-center h-full text-center py-20">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-violet-500/20 to-purple-500/20 flex items-center justify-center mb-6">
                <Sparkles className="w-10 h-10 text-violet-500" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
                Ready to Learn Something Amazing?
              </h2>
              <p className="text-slate-600 dark:text-slate-400 max-w-md">
                Enter a topic below and adjust the brain power slider to customize your learning experience.
              </p>
            </div>
          )}
          {displayContent && (
            <MarkdownRenderer content={displayContent} />
          )}
          {showChips && (
            <div className="flex flex-wrap gap-3 mt-8 pt-6 border-t border-slate-200 dark:border-white/10">
              <button
                type="button"
                className="px-4 py-2 rounded-xl bg-primary/10 hover:bg-primary/20 border border-primary/40 text-primary font-medium flex items-center gap-2 transition-all hover:scale-105"
              >
                <Target className="w-4 h-4" />
                Generate Quiz
              </button>
              <button
                type="button"
                className="px-4 py-2 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-blue-600 dark:text-blue-400 font-medium flex items-center gap-2 transition-all hover:scale-105"
              >
                <BookOpen className="w-4 h-4" />
                Show Diagram
              </button>
              <button
                type="button"
                className="px-4 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-2 transition-all hover:scale-105"
              >
                <Save className="w-4 h-4" />
                Save to Notes
              </button>
            </div>
          )}
        </>
      );
    }

    if (mode === "summarize") {
      return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full">
          <div className="flex flex-col h-full">
            <label className="text-xs font-semibold text-slate-500 dark:text-slate-300 mb-2">
              Paste your notes or article here
            </label>
            <textarea
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              className="flex-1 rounded-2xl bg-slate-950/70 text-sm text-slate-100 border border-slate-700 px-4 py-3 resize-none focus:outline-none focus:ring-2 focus:ring-violet-500"
              placeholder="Drop in lecture notes, documentation, or a messy draft..."
            />
          </div>
          <div className="flex flex-col h-full">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-300">
                Condensed View
              </span>
              <button
                type="button"
                onClick={handleCopySummary}
                disabled={!summary}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-800 text-[11px] text-slate-100 hover:bg-slate-700 disabled:opacity-40"
              >
                {copied ? (
                  <>
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <ClipboardCopy className="w-3 h-3" />
                    Copy
                  </>
                )}
              </button>
            </div>
              <div className="flex-1 rounded-2xl bg-slate-900/70 text-sm text-slate-100 border border-slate-700 px-4 py-3 overflow-auto">
              {summary ? (
                <MarkdownRenderer content={summary} />
              ) : (
                <p className="text-xs text-slate-500">
                  Your condensed notes will appear here. Paste some text on the left and click &quot;Condense&quot;.
                </p>
              )}
            </div>
          </div>
        </div>
      );
    }

    if (mode === "quiz") {
      return (
        <div className="h-full flex flex-col">
          {quizState.phase === "lobby" && (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-3">
              <p className="text-sm text-slate-300">
                High Score: <span className="font-semibold">4 / 5</span>
              </p>
              <button
                type="button"
                onClick={startQuiz}
                disabled={quizState.items.length === 0}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 text-white text-sm font-semibold shadow-lg shadow-violet-500/40 disabled:opacity-40"
              >
                Start Quiz
              </button>
              {quizState.items.length === 0 && (
                <p className="text-xs text-slate-500">
                  Choose topic + difficulty + question count above, then click “Generate Quiz”.
                </p>
              )}
            </div>
          )}
          {quizState.phase === "question" && quizState.items[quizState.currentIndex] && (
            <div className="space-y-4">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>
                    Question {quizState.currentIndex + 1} / {quizState.items.length}
                  </span>
                  <span className="md:hidden">Time: {quizState.timer}s</span>
                </div>
                <div className="flex items-center justify-between md:justify-end gap-2 text-xs">
                  <span className="hidden md:inline text-slate-400">Time left: {quizState.timer}s</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={prevQuestion}
                      disabled={quizState.currentIndex === 0}
                      className="px-3 py-1.5 rounded-full bg-slate-800 text-slate-100 disabled:opacity-40"
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      onClick={nextQuestion}
                      className="px-3 py-1.5 rounded-full bg-slate-800 text-slate-100"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-violet-500 to-emerald-400 transition-all"
                  style={{
                    width: `${((quizState.currentIndex + 1) / Math.max(quizState.items.length, 1)) * 100}%`,
                  }}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {quizState.items.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => gotoQuizIndex(i)}
                    className={`h-8 w-8 rounded-lg text-xs border ${
                      i === quizState.currentIndex
                        ? "border-violet-400 bg-violet-500/20 text-violet-50"
                        : "border-slate-700 bg-slate-950/40 text-slate-300 hover:bg-slate-900"
                    }`}
                    aria-label={`Go to question ${i + 1}`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
              <div className="rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-4 text-sm text-slate-100">
                <p className="font-medium mb-3">
                  {quizState.items[quizState.currentIndex].question}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {quizState.items[quizState.currentIndex].options.map((opt) => {
                    const isSelected = quizState.selected === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleQuizAnswer(quizState.currentIndex, opt)}
                        className={`text-left rounded-xl px-3 py-2 text-xs border transition-all ${
                          isSelected
                            ? "border-violet-400 bg-violet-500/20 text-violet-50"
                            : "border-slate-700 bg-slate-950/60 hover:border-violet-500/60 hover:bg-slate-900"
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => revealCurrent(false)}
                    disabled={!quizState.selected}
                    className="px-4 py-2 rounded-full bg-slate-800 text-[11px] text-slate-100 disabled:opacity-40"
                  >
                    Submit
                  </button>
                </div>
              </div>
            </div>
          )}
          {quizState.phase === "reveal" && quizState.history.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>
                  Feedback — Question {quizState.currentIndex + 1} / {quizState.items.length}
                </span>
                <span>
                  Score: {quizState.score} / {quizState.items.length}
                </span>
              </div>
              {(() => {
                const last = quizState.history[quizState.history.length - 1];
                const correctOpt = last.item.correctAnswer;
                return (
                  <div className="rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-4 text-sm text-slate-100">
                    <p className="font-medium mb-3">{last.item.question}</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {last.item.options.map((opt) => {
                        const isCorrect = opt === correctOpt;
                        const isSelected = opt === last.selected;
                        const cls = isCorrect
                          ? "border-emerald-400 bg-emerald-500/20 text-emerald-50"
                          : isSelected && !isCorrect
                          ? "border-rose-400 bg-rose-500/20 text-rose-50"
                          : "border-slate-700 bg-slate-950/50 text-slate-200";
                        return (
                          <div key={opt} className={`rounded-xl px-3 py-2 text-xs border ${cls}`}>
                            {opt}
                          </div>
                        );
                      })}
                    </div>
                    <div className="mt-4 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={prevQuestion}
                        disabled={quizState.currentIndex === 0}
                        className="px-3 py-2 rounded-full bg-slate-800 text-[11px] text-slate-100 disabled:opacity-40"
                      >
                        Prev
                      </button>
                      <button
                        type="button"
                        onClick={nextQuestion}
                        className="px-3 py-2 rounded-full bg-violet-600 hover:bg-violet-500 text-[11px] text-white"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
          {quizState.phase === "results" && (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
              {quizState.score > 3 && (
                <ConfettiExplosion force={0.7} duration={1600} particleCount={150} />
              )}
              <p className="text-sm text-slate-300">
                Final Score:{" "}
                <span className="font-semibold">
                  {quizState.score} / {quizState.items.length}
                </span>
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={startQuiz}
                  className="px-4 py-2 rounded-xl bg-violet-600 text-xs text-white"
                >
                  Retry
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setQuizState((prev) => ({
                      ...prev,
                      phase: "lobby",
                      currentIndex: 0,
                      selected: null,
                      revealed: false,
                      score: 0,
                      timer: 30,
                    }))
                  }
                  className="px-4 py-2 rounded-xl bg-slate-800 text-xs text-slate-100"
                >
                  Review Answers
                </button>
              </div>
            </div>
          )}
          {showQuizConfetti && quizState.phase === "question" && (
            <div className="fixed inset-0 pointer-events-none flex items-center justify-center">
              <ConfettiExplosion force={0.6} duration={800} particleCount={100} />
            </div>
          )}
        </div>
      );
    }

    // Visualizer
    if (mode === "visualize") {
      return visualContent ? (
        <MarkdownRenderer content={visualContent} />
      ) : (
        <p className="text-xs text-slate-500">
          Generate a diagram for your topic and it will be rendered here as a Mermaid chart.
        </p>
      );
    }

    return (
      <div className="flex flex-col h-full">
        <div className="flex-1 space-y-3 overflow-auto pr-1">
          {messages.length === 0 && (
            <p className="text-xs text-slate-500">
              Start a conversation about a concept. The tutor will respond only with guiding questions to make you think.
            </p>
          )}
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.from === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[70%] rounded-2xl px-3 py-2 text-xs ${
                  m.from === "user"
                    ? "bg-violet-600 text-white rounded-br-sm"
                    : "bg-slate-800 text-slate-100 rounded-bl-sm"
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 pt-3 border-t border-slate-800 flex items-center gap-2">
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSocraticSend()}
            placeholder="Ask a question or describe what you’re stuck on..."
            className="flex-1 rounded-full bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
          <button
            type="button"
            onClick={handleSocraticSend}
            disabled={loading}
            className="px-3 py-2 rounded-full bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white disabled:opacity-40"
          >
            Ask
          </button>
        </div>
      </div>
    );
  };

  const renderBottomControls = () => {
    if (mode === "explain") {
      return (
        <>
          <div className="md:col-span-5">
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
              What do you want to learn?
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleExplain()}
              placeholder="e.g., Quantum Physics, Machine Learning..."
              className="w-full px-4 py-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all"
            />
          </div>
          <div className="md:col-span-5">
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                The Synapse Slider
              </label>
              <span
                className={`text-xs font-bold px-3 py-1 rounded-full bg-gradient-to-r ${getSliderColor()} text-white`}
              >
                {getSliderLabel()}
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={slider}
              onChange={(e) => setSlider(Number(e.target.value))}
              className="w-full h-3 rounded-full appearance-none cursor-pointer
                bg-gradient-to-r from-green-500 via-blue-500 to-purple-500
                slider-thumb"
              style={{
                background: `linear-gradient(to right, 
                  rgb(34, 197, 94) 0%, 
                  rgb(59, 130, 246) 50%, 
                  rgb(168, 85, 247) 100%)`,
              }}
            />
            <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 mt-1">
              <span>ELI5</span>
              <span>Standard</span>
              <span>PhD Level</span>
            </div>
          </div>
          <div className="md:col-span-2">
            <button
              type="button"
              onClick={handleExplain}
              disabled={loading || !topic.trim()}
              className="w-full px-6 py-3 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:scale-105 flex items-center justify-center gap-2"
            >
              <Sparkles className={`w-5 h-5 ${loading ? "animate-spin" : "animate-pulse"}`} />
              Ignite
            </button>
          </div>
        </>
      );
    }

    if (mode === "summarize") {
      return (
        <>
          <div className="md:col-span-8">
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Summary depth
            </label>
            <div className="flex flex-wrap gap-2">
              {[
                { id: "short", label: "Quick (TL;DR)" },
                { id: "standard", label: "Standard" },
                { id: "deep", label: "Deep (Glossary + Questions)" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSummaryDetail(opt.id as any)}
                  className={`px-3 py-2 rounded-xl text-xs border transition-colors ${
                    summaryDetail === opt.id
                      ? "border-violet-400 bg-violet-500/15 text-slate-900 dark:text-white"
                      : "border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/40 text-slate-700 dark:text-slate-300 hover:bg-white"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <div className="md:col-span-4">
            <button
              type="button"
              onClick={handleSummarize}
              disabled={loading || !rawText.trim()}
              className="w-full px-6 py-3 rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 text-white font-bold shadow-lg shadow-violet-500/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:scale-[1.02] flex items-center justify-center gap-2"
            >
              <Sparkles className={`w-5 h-5 ${loading ? "animate-spin" : "animate-pulse"}`} />
              Summarize
            </button>
          </div>
        </>
      );
    }

    if (mode === "quiz") {
      return (
        <>
          <div className="md:col-span-6">
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Quiz topic
            </label>
            <input
              type="text"
              value={quizTopic}
              onChange={(e) => setQuizTopic(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleQuizGenerate()}
              placeholder="e.g., Dynamic Programming, React Hooks..."
              className="w-full px-4 py-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Difficulty
            </label>
            <select
              value={quizLevel}
              onChange={(e) => setQuizLevel(e.target.value as any)}
              className="w-full px-3 py-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
            >
              <option value="easy">Easy</option>
              <option value="standard">Standard</option>
              <option value="hard">Hard</option>
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Questions
            </label>
            <select
              value={quizCountSetting}
              onChange={(e) => setQuizCountSetting(Number(e.target.value))}
              className="w-full px-3 py-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
            >
              {[5, 7, 10, 12, 15].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-12 flex justify-end">
            <button
              type="button"
              onClick={handleQuizGenerate}
              disabled={loading || !quizTopic.trim()}
              className="px-6 py-3 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:scale-[1.02] flex items-center justify-center gap-2"
            >
              <Sparkles className={`w-5 h-5 ${loading ? "animate-spin" : "animate-pulse"}`} />
              Generate Quiz
            </button>
          </div>
        </>
      );
    }

    // Visualizer
    if (mode === "visualize") {
      return (
        <>
          <div className="md:col-span-8">
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Topic to visualize
            </label>
            <input
              type="text"
              value={visualTopic}
              onChange={(e) => setVisualTopic(e.target.value)}
              placeholder="e.g., Backpropagation, HTTP Request Lifecycle..."
              className="w-full px-4 py-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all"
            />
          </div>
          <div className="md:col-span-4 flex flex-col gap-2">
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
              Diagram Type
            </label>
            <select
              value={diagramType}
              onChange={(e) => setDiagramType(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
            >
              {diagramOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleVisualize}
              disabled={loading || !visualTopic.trim()}
              className="mt-auto px-6 py-3 rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 text-white font-bold shadow-lg shadow-violet-500/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:scale-105 flex items-center justify-center gap-2"
            >
              <Sparkles className={`w-5 h-5 ${loading ? "animate-spin" : "animate-pulse"}`} />
              Generate Diagram
            </button>
          </div>
        </>
      );
    }

    return (
      <>
        <div className="md:col-span-8">
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
            Topic
          </label>
          <input
            type="text"
            value={socraticTopic}
            onChange={(e) => setSocraticTopic(e.target.value)}
            placeholder="e.g., Recursion, Limits in Calculus..."
            className="w-full px-4 py-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all"
          />
        </div>
        <div className="md:col-span-4 flex items-end">
          <button
            type="button"
            onClick={handleSocraticSend}
            disabled={loading || (!socraticTopic.trim() && !chatInput.trim())}
            className="w-full px-6 py-3 rounded-xl bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 text-white font-bold shadow-lg shadow-violet-500/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:scale-105 flex items-center justify-center gap-2"
          >
            <Sparkles className={`w-5 h-5 ${loading ? "animate-spin" : "animate-pulse"}`} />
            Ask a Guiding Question
          </button>
        </div>
      </>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className="min-h-screen bg-background px-4 py-6 md:px-8"
    >
      {/* Header */}
      <div className="max-w-6xl mx-auto mb-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center shadow-sm">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
                Quantum Study Lab
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Explain, summarize, quiz, visualize — in one place.
              </p>
            </div>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="mt-5 w-full overflow-x-auto">
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="inline-flex w-max p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
          >
          {[
            { id: "explain", label: "🧠 Explain" },
            { id: "summarize", label: "📝 Summarize" },
            { id: "quiz", label: "❓ Quiz Me" },
            { id: "socratic", label: "🦉 Socratic Mode" },
            { id: "visualize", label: "👁️ Visualizer" },
          ].map((tab) => (
            <motion.button
              key={tab.id}
              type="button"
              onClick={() => {
                setMode(tab.id as StudyToolMode);
                setError(null);
              }}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className={`px-4 py-2 rounded-lg text-xs font-medium transition-all ${
                mode === tab.id
                  ? "bg-primary text-white shadow-sm"
                  : "bg-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {tab.label}
            </motion.button>
          ))}
          </motion.div>
        </div>
      </div>

      {/* Main Stage */}
      <div className="max-w-6xl mx-auto">
        <div className="card overflow-hidden">
          {/* Controls (per tab) */}
          <div className="px-6 py-5 md:px-8 md:py-6 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              {renderBottomControls()}
            </div>
          </div>

          {/* Content */}
          <div className="px-6 py-6 md:px-8 md:py-8 min-h-[520px]">
            {loading ? (
              <div className="flex flex-col items-center justify-center h-full py-10">
                <div className="relative">
                  <div className="w-14 h-14 rounded-full border-4 border-primary/30 border-t-primary animate-spin" />
                  <Brain className="w-7 h-7 text-primary absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                </div>
                <p className="mt-4 text-slate-600 dark:text-slate-400 text-sm font-medium">
                  {mode === "summarize"
                    ? "Reading and distilling your notes..."
                    : mode === "quiz"
                    ? "Composing challenge questions..."
                    : mode === "visualize"
                    ? "Generating a diagram..."
                    : mode === "socratic"
                    ? "Framing the next guiding question..."
                    : "Generating your explanation..."}
                </p>
              </div>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={mode}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: "easeOut" }}
                  className="h-full"
                >
                  {error && (
                    <div className="mb-4 bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-xs text-red-600 dark:text-red-400">
                      {error}
                    </div>
                  )}
                  {renderMainContent()}
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </div>
      </div>

      <style>{`
        .slider-thumb::-webkit-slider-thumb {
          appearance: none;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: white;
          border: 3px solid rgb(139, 92, 246);
          cursor: pointer;
          box-shadow: 0 4px 12px rgba(139, 92, 246, 0.5);
          transition: all 0.2s;
        }
        .slider-thumb::-webkit-slider-thumb:hover {
          transform: scale(1.2);
          box-shadow: 0 6px 20px rgba(139, 92, 246, 0.7);
        }
        .slider-thumb::-moz-range-thumb {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: white;
          border: 3px solid rgb(139, 92, 246);
          cursor: pointer;
          box-shadow: 0 4px 12px rgba(139, 92, 246, 0.5);
          transition: all 0.2s;
        }
        .slider-thumb::-moz-range-thumb:hover {
          transform: scale(1.2);
          box-shadow: 0 6px 20px rgba(139, 92, 246, 0.7);
        }
        @keyframes shake {
          10%, 90% { transform: translateX(-1px); }
          20%, 80% { transform: translateX(2px); }
          30%, 50%, 70% { transform: translateX(-4px); }
          40%, 60% { transform: translateX(4px); }
        }
      `}</style>
    </motion.div>
  );
}
