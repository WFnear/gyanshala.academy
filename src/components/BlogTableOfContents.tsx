"use client";

import { useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  List,
  Sparkles,
} from "lucide-react";
import type { TocItem } from "@/lib/blogMarkdown";

function parseTocLabel(text: string): { num: string | null; label: string } {
  const match = text.match(/^(\d{1,2})\.\s+(.*)$/);
  if (match) {
    return {
      num: match[1].padStart(2, "0"),
      label: match[2].trim(),
    };
  }
  return { num: null, label: text.trim() };
}

function renderTrailingIcon(label: string) {
  const lower = label.toLowerCase();
  if (lower.includes("conclusion") || lower.includes("summary")) {
    return <CheckCircle2 className="w-3.5 h-3.5" />;
  }
  if (lower.includes("reference") || lower.includes("source")) {
    return <ExternalLink className="w-3.5 h-3.5" />;
  }
  if (lower.includes("gyanshala") || lower.includes("journey") || lower.includes("start")) {
    return <Sparkles className="w-3.5 h-3.5" />;
  }
  return <BookOpen className="w-3.5 h-3.5" />;
}

export default function BlogTableOfContents({ items }: { items: TocItem[] }) {
  const [isOpen, setIsOpen] = useState(true);

  if (!items || items.length < 3) return null;

  return (
    <nav
      aria-label="Table of Contents"
      className="mb-7 sm:mb-9 rounded-2xl border border-[#E6DAC1] dark:border-zinc-800 bg-gradient-to-br from-[#FCF9EA] via-[#FBF7E6] to-[#F6EFE0] dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-800/70 shadow-xs overflow-hidden"
    >
      {/* Top accent bar matching Gyanshala brand */}
      <div className="h-1 w-full bg-gradient-to-r from-[#BC0202] via-[#D94E1F] to-[#ECBB0C]" />

      {/* Header */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="w-full flex items-center justify-between gap-3 px-4 sm:px-6 py-4 text-left cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-[#BC0202] text-white flex items-center justify-center shadow-xs shrink-0">
            <List className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <span className="block text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#BC0202] dark:text-[#ECBB0C] leading-none">
              Quick Navigation
            </span>
            <span className="mt-1 block text-base sm:text-lg font-bold text-zinc-900 dark:text-white leading-tight truncate">
              Table of Contents
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-white/90 dark:bg-zinc-800 border border-[#E6DAC1] dark:border-zinc-700 text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
            {items.length} sections
          </span>
          <span
            className="w-8 h-8 rounded-full bg-white/90 dark:bg-zinc-800 border border-[#E6DAC1] dark:border-zinc-700 flex items-center justify-center text-zinc-600 dark:text-zinc-300 transition-transform duration-200"
            aria-hidden="true"
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                isOpen ? "rotate-180" : "rotate-0"
              }`}
            />
          </span>
        </div>
      </button>

      {/* Collapsible Jump Links Grid */}
      {isOpen && (
        <div className="px-4 sm:px-6 pb-4 sm:pb-6 pt-1 border-t border-[#E8DEC8]/80 dark:border-zinc-800">
          <ol className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {items.map((item) => {
              const { num, label } = parseTocLabel(item.text);
              const isHighlight =
                label.toLowerCase().includes("gyanshala") ||
                label.toLowerCase().includes("start your");

              return (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className={`group flex items-center gap-3 min-h-[48px] px-3 sm:px-3.5 py-2.5 rounded-xl border transition-all duration-150 ${
                      isHighlight
                        ? "bg-[#BC0202]/[0.05] dark:bg-[#BC0202]/10 border-[#BC0202]/25 hover:border-[#BC0202] hover:bg-[#BC0202]/[0.09]"
                        : "bg-white dark:bg-zinc-900/90 border-[#E8DEC8] dark:border-zinc-700/80 hover:border-[#BC0202]/50 hover:shadow-xs"
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-lg text-[11px] font-extrabold tabular-nums flex items-center justify-center shrink-0 transition-colors ${
                        num
                          ? "bg-[#BC0202]/10 text-[#BC0202] dark:bg-[#BC0202]/20 dark:text-red-300 group-hover:bg-[#BC0202] group-hover:text-white"
                          : isHighlight
                          ? "bg-[#BC0202] text-white"
                          : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 group-hover:bg-[#BC0202] group-hover:text-white"
                      }`}
                    >
                      {num ?? renderTrailingIcon(label)}
                    </span>

                    <span className="flex-1 min-w-0 text-[13.5px] sm:text-[14px] font-semibold text-zinc-800 dark:text-zinc-200 group-hover:text-[#BC0202] dark:group-hover:text-[#ECBB0C] leading-snug break-words transition-colors">
                      {label}
                    </span>

                    <ChevronRight className="w-4 h-4 text-zinc-300 dark:text-zinc-600 group-hover:text-[#BC0202] group-hover:translate-x-0.5 shrink-0 transition-all" />
                  </a>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </nav>
  );
}
