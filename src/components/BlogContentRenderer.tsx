import React from "react";
import { slugifyHeading } from "@/lib/blogMarkdown";

function renderInline(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\((?:https?:\/\/|\/|#)[^\s)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={`b-${keyIdx++}`} className="font-bold text-zinc-900 dark:text-white">
          {renderInline(token.slice(2, -2))}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(
        <em key={`i-${keyIdx++}`} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={`c-${keyIdx++}`}
          className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-[#BC0202] dark:text-red-400 font-mono text-[0.9em]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("[")) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(((?:https?:\/\/|\/|#)[^\s)]+)\)$/);
      if (linkMatch) {
        const [, label, href] = linkMatch;
        const isExternal = href.startsWith("http");
        nodes.push(
          <a
            key={`a-${keyIdx++}`}
            href={href}
            target={isExternal ? "_blank" : undefined}
            rel={isExternal ? "noopener noreferrer" : undefined}
            className="text-[#BC0202] hover:underline font-semibold [overflow-wrap:anywhere]"
          >
            {label}
          </a>
        );
      } else {
        nodes.push(token);
      }
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function parseTableRow(rowLine: string): string[] {
  const cleaned = rowLine.trim().replace(/^\|/, "").replace(/\|$/, "");
  return cleaned.split("|").map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes("|")) return false;
  const cells = parseTableRow(trimmed);
  return cells.length > 0 && cells.every((cell) => /^:?-{2,}:?$/.test(cell));
}

export default function BlogContentRenderer({ content }: { content: string }) {
  const lines = (content || "").replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  const usedHeadingIds = new Map<string, number>();
  let i = 0;

  function nextHeadingId(rawText: string, fallbackIdx: number): string {
    const base = slugifyHeading(rawText) || `section-${fallbackIdx}`;
    const count = usedHeadingIds.get(base) || 0;
    usedHeadingIds.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`;
  }

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^-{3,}$/.test(trimmed)) {
      blocks.push(
        <hr key={`hr-${i}`} className="my-8 border-zinc-200 dark:border-zinc-800" />
      );
      i += 1;
      continue;
    }

    // Headings
    if (trimmed.startsWith("### ")) {
      const text = trimmed.slice(4).trim();
      blocks.push(
        <h3
          key={`h3-${i}`}
          id={nextHeadingId(text, i)}
          className="scroll-mt-28 sm:scroll-mt-32 text-lg sm:text-2xl font-bold text-zinc-900 dark:text-white mt-6 sm:mt-7 mb-2.5 sm:mb-3 leading-snug break-words"
        >
          {renderInline(text)}
        </h3>
      );
      i += 1;
      continue;
    }
    if (trimmed.startsWith("## ")) {
      const text = trimmed.slice(3).trim();
      blocks.push(
        <h2
          key={`h2-${i}`}
          id={nextHeadingId(text, i)}
          className="scroll-mt-28 sm:scroll-mt-32 font-serif text-[22px] sm:text-3xl font-normal text-zinc-900 dark:text-white mt-8 sm:mt-10 mb-3 sm:mb-3.5 leading-snug border-b border-zinc-200 dark:border-zinc-800 pb-2 break-words"
        >
          {renderInline(text)}
        </h2>
      );
      i += 1;
      continue;
    }
    if (trimmed.startsWith("# ")) {
      const text = trimmed.slice(2).trim();
      blocks.push(
        <h2
          key={`h1-${i}`}
          id={nextHeadingId(text, i)}
          className="scroll-mt-28 sm:scroll-mt-32 font-serif text-[22px] sm:text-3xl font-normal text-zinc-900 dark:text-white mt-8 sm:mt-10 mb-3 sm:mb-3.5 leading-snug break-words"
        >
          {renderInline(text)}
        </h2>
      );
      i += 1;
      continue;
    }

    // Markdown table (stacked cards on mobile, full table on tablet/desktop)
    if (
      trimmed.includes("|") &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headerCells = parseTableRow(trimmed);
      i += 2; // Skip header and separator rows
      const bodyRows: string[][] = [];
      while (
        i < lines.length &&
        lines[i].trim() !== "" &&
        lines[i].trim().includes("|")
      ) {
        bodyRows.push(parseTableRow(lines[i]));
        i += 1;
      }
      blocks.push(
        <div key={`tbl-${i}`} className="my-5 sm:my-6">
          {/* Mobile stacked comparison cards */}
          <div className="sm:hidden space-y-3">
            {bodyRows.map((row, rIdx) => (
              <div
                key={rIdx}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden shadow-2xs"
              >
                <div className="bg-[#BC0202] text-white px-4 py-2.5 text-sm font-bold leading-snug break-words">
                  {renderInline(row[0] ?? "")}
                </div>
                <dl className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {headerCells.slice(1).map((colHeader, offset) => (
                    <div
                      key={offset}
                      className={`px-4 py-2.5 ${
                        offset % 2 === 1
                          ? "bg-[#FCF9EA]/60 dark:bg-zinc-800/40"
                          : "bg-white dark:bg-zinc-900"
                      }`}
                    >
                      <dt className="text-[11px] font-bold uppercase tracking-wider text-[#BC0202] dark:text-red-400">
                        {renderInline(colHeader)}
                      </dt>
                      <dd className="mt-0.5 text-[14.5px] text-zinc-700 dark:text-zinc-300 leading-relaxed break-words">
                        {renderInline(row[offset + 1] ?? "")}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>

          {/* Tablet & Desktop table */}
          <div className="hidden sm:block overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-2xs">
            <table className="w-full text-left border-collapse text-sm md:text-[15px]">
              <thead>
                <tr className="bg-[#BC0202] text-white">
                  {headerCells.map((cell, cIdx) => (
                    <th
                      key={cIdx}
                      scope="col"
                      className="px-4 py-3 font-bold border-r border-white/15 last:border-r-0"
                    >
                      {renderInline(cell)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 bg-white dark:bg-zinc-900">
                {bodyRows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className={
                      rIdx % 2 === 1
                        ? "bg-[#FCF9EA]/60 dark:bg-zinc-800/40"
                        : "bg-white dark:bg-zinc-900"
                    }
                  >
                    {headerCells.map((_, cIdx) => (
                      <td
                        key={cIdx}
                        className={`px-4 py-3 align-top border-r border-zinc-100 dark:border-zinc-800 last:border-r-0 leading-relaxed break-words ${
                          cIdx === 0
                            ? "font-semibold text-zinc-900 dark:text-white"
                            : "text-zinc-700 dark:text-zinc-300"
                        }`}
                      >
                        {renderInline(row[cIdx] ?? "")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
      continue;
    }

    // Blockquote
    if (trimmed.startsWith("> ")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("> ")) {
        quoteLines.push(lines[i].trim().slice(2));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={`q-${i}`}
          className="my-5 sm:my-6 pl-3.5 sm:pl-5 border-l-4 border-[#BC0202] bg-[#FCF9EA] dark:bg-zinc-900/70 py-3 pr-3.5 sm:pr-4 rounded-r-xl italic text-[15px] sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed break-words"
        >
          {renderInline(quoteLines.join(" "))}
        </blockquote>
      );
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ul
          key={`ul-${i}`}
          className="my-3.5 sm:my-4 pl-5 sm:pl-6 list-disc space-y-1.5 sm:space-y-2 text-zinc-700 dark:text-zinc-300 leading-[1.7] sm:leading-relaxed text-[15.5px] sm:text-[17px] break-words"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ol
          key={`ol-${i}`}
          className="my-3.5 sm:my-4 pl-5 sm:pl-6 list-decimal space-y-1.5 sm:space-y-2 text-zinc-700 dark:text-zinc-300 leading-[1.7] sm:leading-relaxed text-[15.5px] sm:text-[17px] break-words"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (collect consecutive non-empty plain lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].trim().startsWith("#") &&
      !lines[i].trim().startsWith("> ") &&
      !/^-{3,}$/.test(lines[i].trim()) &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !(
        lines[i].trim().includes("|") &&
        i + 1 < lines.length &&
        isTableSeparator(lines[i + 1])
      )
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }

    if (paraLines.length > 0) {
      blocks.push(
        <p
          key={`p-${i}`}
          className="my-3.5 sm:my-4 text-[15.5px] sm:text-[17px] text-zinc-700 dark:text-zinc-300 leading-[1.72] sm:leading-[1.8] break-words"
        >
          {renderInline(paraLines.join(" "))}
        </p>
      );
    }
  }

  return <div className="blog-prose">{blocks}</div>;
}
