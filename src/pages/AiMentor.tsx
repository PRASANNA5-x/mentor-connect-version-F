import { useState, useRef, useEffect } from "react";
import { Bot, Send, RotateCcw, Compass, ArrowUpRight } from "lucide-react";
import { ResponsiveLayout } from "@/components/mentor-connect/ResponsiveLayout";
import { industries } from "@/lib/constants";
import api from "@/lib/api";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

interface ChatTurn {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const STARTER_PROMPTS = [
  "What skills should I learn to get my first internship in Nashik?",
  "Review my 90-day career roadmap for transitioning into this field.",
  "What projects stand out to hiring managers in this industry?",
  "How should I prepare for technical interviews?",
];

export default function AiMentor() {
  const navigate = useNavigate();
  const [selectedIndustry, setSelectedIndustry] = useState<string>("Software");
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hello! I am your MentorConnect AI Mentor powered by Gemini. Pick an industry field above and ask me about career roadmaps, skill gaps, portfolio projects, or interview preparation.",
    },
  ]);

  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const sendMessage = async (textOverride?: string) => {
    const prompt = (textOverride ?? input).trim();
    if (!prompt || sending) return;

    const userTurn: ChatTurn = {
      id: `${Date.now()}-u`,
      role: "user",
      content: prompt,
    };

    const nextHistory = [...messages, userTurn];
    setMessages(nextHistory);
    if (!textOverride) setInput("");
    setSending(true);

    try {
      const res = await api.post("/ai-mentor/chat", {
        message: prompt,
        industry: selectedIndustry,
        history: nextHistory
          .filter((m) => m.id !== "welcome")
          .slice(-8)
          .map((m) => ({ role: m.role, content: m.content })),
      });

      const reply = res.data?.data?.reply;
      if (!reply) {
        throw new Error("Empty response from AI Mentor");
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-a`,
          role: "assistant",
          content: reply,
        },
      ]);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "AI Mentor could not respond right now.";
      toast.error(msg);
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-err`,
          role: "assistant",
          content: `I ran into an issue reaching Gemini (${msg}). Please try again in a moment.`,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const resetChat = () => {
    setMessages([
      {
        id: "welcome",
        role: "assistant",
        content: `Fresh session started for ${selectedIndustry}. What would you like to work on today?`,
      },
    ]);
  };

  return (
    <ResponsiveLayout>
      <div className="min-h-screen bg-background pb-24 lg:pb-8">
        <div className="max-w-4xl mx-auto px-4 py-6 space-y-5">
          {/* Header */}
          <div className="surface-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
                <Bot size={22} />
              </div>
              <div>
                <h1 className="text-h2 text-foreground">AI Industry Mentor</h1>
                <p className="text-caption text-muted-foreground">
                  24/7 career guidance powered by Gemini · Tailored for {selectedIndustry}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate("/student/explore")}
                className="btn-outline h-9 px-3 text-xs"
              >
                <Compass size={14} /> Human Mentors <ArrowUpRight size={13} />
              </button>
              <button
                type="button"
                onClick={resetChat}
                className="btn-ghost h-9 px-3 text-xs border border-border"
                title="Reset conversation"
              >
                <RotateCcw size={14} /> Reset
              </button>
            </div>
          </div>

          {/* Field selector */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {industries.map((field) => {
              const active = selectedIndustry === field;
              return (
                <button
                  key={field}
                  type="button"
                  onClick={() => setSelectedIndustry(field)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-muted-foreground border-border hover:text-foreground hover:border-foreground/30"
                  }`}
                >
                  {field}
                </button>
              );
            })}
          </div>

          {/* Starter Prompts */}
          {messages.length <= 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  className="text-left p-3.5 rounded-xl bg-card border border-border hover:border-primary/40 hover:bg-muted/40 transition-colors text-xs text-foreground leading-relaxed"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {/* Chat Thread */}
          <div className="surface-card flex flex-col h-[52vh] min-h-[380px]">
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {messages.map((turn) => (
                <div
                  key={turn.id}
                  className={`flex ${turn.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      turn.role === "user"
                        ? "bg-primary text-primary-foreground rounded-br-sm"
                        : "bg-muted/60 text-foreground border border-border rounded-bl-sm"
                    }`}
                  >
                    {turn.content}
                  </div>
                </div>
              ))}

              {sending && (
                <div className="flex justify-start">
                  <div className="bg-muted/60 border border-border rounded-2xl rounded-bl-sm px-4 py-3 text-xs text-muted-foreground">
                    Thinking about {selectedIndustry} guidance...
                  </div>
                </div>
              )}
              <div ref={endRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="p-3 border-t border-border flex items-center gap-2 bg-card rounded-b-xl"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={`Ask your ${selectedIndustry} AI Mentor anything...`}
                className="flex-1 px-4 py-2.5 rounded-lg border border-input bg-background text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/25"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="btn-primary h-10 px-4"
              >
                <Send size={16} />
                <span className="hidden sm:inline">Send</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </ResponsiveLayout>
  );
}
