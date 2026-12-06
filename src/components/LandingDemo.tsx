"use client";

import { useState } from "react";

interface DemoScenario {
  id: string;
  label: string;
  noteTitle: string;
  noteText: string;
  questions: {
    question: string;
    answer: string;
    grounded: boolean;
  }[];
}

const SCENARIOS: DemoScenario[] = [
  {
    id: "personal",
    label: "Personal notes",
    noteTitle: "About me",
    noteText:
      "My name is Munira. I am a CSE student. I am interested in software engineering, artificial intelligence, and web development.",
    questions: [
      {
        question: "What do I study?",
        answer: "You are a CSE student.",
        grounded: true,
      },
      {
        question: "What are my interests?",
        answer:
          "You are interested in software engineering, artificial intelligence, and web development.",
        grounded: true,
      },
      {
        question: "What is my phone number?",
        answer:
          "That information is not in your saved knowledge yet. Add it to your Knowledge Library and ask again.",
        grounded: false,
      },
    ],
  },
  {
    id: "business",
    label: "Business FAQ",
    noteTitle: "Store hours and returns",
    noteText:
      "Cedar & Page Books is open Tuesday through Sunday, 10:00 AM to 7:00 PM. We are closed on Mondays. Unread books can be returned within 14 days with a receipt for a full refund or store credit.",
    questions: [
      {
        question: "Are you open on Monday?",
        answer:
          "No. Cedar & Page Books is closed on Mondays and open Tuesday through Sunday, 10:00 AM to 7:00 PM.",
        grounded: true,
      },
      {
        question: "What is the return policy?",
        answer:
          "Unread books can be returned within 14 days with a receipt for a full refund or store credit.",
        grounded: true,
      },
      {
        question: "Do you ship internationally?",
        answer:
          "That information is not in your saved knowledge yet. Add your shipping details in the Knowledge Library and ask again.",
        grounded: false,
      },
    ],
  },
];

export function LandingDemo() {
  const [scenarioId, setScenarioId] = useState<string>("personal");
  const [questionIndex, setQuestionIndex] = useState<number>(0);

  const scenario =
    SCENARIOS.find((item) => item.id === scenarioId) ?? SCENARIOS[0];
  const activeQA = scenario.questions[questionIndex] ?? scenario.questions[0];

  function handleSelectScenario(id: string) {
    setScenarioId(id);
    setQuestionIndex(0);
  }

  return (
    <section className="mx-auto max-w-5xl px-6">
      <div className="rounded-xl border border-border bg-surface p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-center">
          <h2 className="text-xl font-medium tracking-tight text-ink sm:text-2xl">
            How it answers
          </h2>

          <div
            role="tablist"
            aria-label="Example scenarios"
            className="inline-flex self-start rounded-lg border border-border bg-paper p-1"
          >
            {SCENARIOS.map((item) => {
              const selected = item.id === scenario.id;
              return (
                <button
                  key={item.id}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  onClick={() => handleSelectScenario(item.id)}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                    selected
                      ? "bg-surface text-ink shadow-xs"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          {/* Saved knowledge */}
          <div className="lg:col-span-5">
            <p className="text-xs font-medium text-ink-subtle">Saved note</p>
            <div className="mt-2.5 rounded-lg border border-border bg-paper p-4">
              <p className="text-sm font-semibold text-ink">
                {scenario.noteTitle}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-ink/90">
                {scenario.noteText}
              </p>
            </div>
          </div>

          {/* Grounded Q&A */}
          <div className="lg:col-span-7">
            <p className="text-xs font-medium text-ink-subtle">
              Try a question
            </p>

            <div className="mt-2.5 flex flex-wrap gap-2">
              {scenario.questions.map((item, idx) => {
                const isSelected = idx === questionIndex;
                return (
                  <button
                    key={item.question}
                    type="button"
                    onClick={() => setQuestionIndex(idx)}
                    className={`rounded-lg border px-3 py-1.5 text-left text-xs font-medium transition-colors ${
                      isSelected
                        ? "border-accent bg-accent-soft text-accent"
                        : "border-border bg-paper text-ink-muted hover:border-border-strong hover:text-ink"
                    }`}
                  >
                    {item.question}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 space-y-3 rounded-lg border border-border bg-paper p-4">
              <p className="text-sm font-medium text-ink">{activeQA.question}</p>
              <p className="border-t border-border pt-3 text-sm leading-relaxed text-ink/90">
                {activeQA.answer}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
