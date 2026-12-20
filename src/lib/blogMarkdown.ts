export interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export function stripInlineMarkdown(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\((?:https?:\/\/|\/|#)[^\s)]+\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .trim();
}

export function slugifyHeading(input: string): string {
  return stripInlineMarkdown(input)
    .toLowerCase()
    .replace(/ö/g, "o")
    .replace(/ü/g, "u")
    .replace(/ä/g, "a")
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function extractTableOfContents(content: string): TocItem[] {
  const lines = (content || "").replace(/\r\n/g, "\n").split("\n");
  const items: TocItem[] = [];
  const usedIds = new Map<string, number>();

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("## ")) continue;
    const rawText = trimmed.slice(3).trim();
    const text = stripInlineMarkdown(rawText);
    if (!text) continue;
    const baseId = slugifyHeading(text) || `section-${items.length + 1}`;
    const count = usedIds.get(baseId) || 0;
    usedIds.set(baseId, count + 1);
    const id = count === 0 ? baseId : `${baseId}-${count + 1}`;
    items.push({ id, text, level: 2 });
  }

  return items;
}

export function extractFaqItems(content: string): FaqItem[] {
  const lines = (content || "").replace(/\r\n/g, "\n").split("\n");
  const faqs: FaqItem[] = [];
  let inFaqSection = false;
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();

    if (trimmed.startsWith("## ")) {
      const heading = stripInlineMarkdown(trimmed.slice(3)).toLowerCase();
      inFaqSection = heading.includes("frequently asked questions") || /\bfaqs?\b/.test(heading);
      i += 1;
      continue;
    }

    if (inFaqSection && trimmed.startsWith("### ")) {
      const rawQuestion = stripInlineMarkdown(trimmed.slice(4));
      const question = rawQuestion.replace(/^Q\d+\.\s*/i, "").trim();
      i += 1;
      const answerParts: string[] = [];
      while (i < lines.length) {
        const next = lines[i].trim();
        if (next.startsWith("## ") || next.startsWith("### ")) break;
        if (next) {
          answerParts.push(stripInlineMarkdown(next));
        }
        i += 1;
      }
      const answer = answerParts.join(" ").trim();
      if (question && answer) {
        faqs.push({ question, answer });
      }
      continue;
    }

    i += 1;
  }

  return faqs;
}
