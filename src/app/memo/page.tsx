"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { IconChevronLeft } from "@/components/icons";
import {
  addMemo,
  CATEGORIES,
  COLORS,
  type Category,
  type MemoColor,
} from "@/lib/memos";

const DOT_BG: Record<MemoColor, string> = {
  blue: "bg-label-blue",
  green: "bg-label-green",
  orange: "bg-label-orange",
  pink: "bg-label-pink",
};

type Format = "bold" | "title" | "subtitle" | "list";

const TOOLBAR: { format: Format; label: string }[] = [
  { format: "bold", label: "B" },
  { format: "title", label: "제목" },
  { format: "subtitle", label: "소제목" },
  { format: "list", label: "목록" },
];

export default function MemoWritePage() {
  const router = useRouter();
  const editorRef = useRef<HTMLDivElement>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Category>("개인");
  const [color, setColor] = useState<MemoColor>("blue");
  const [hasText, setHasText] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState<Record<Format, boolean>>({
    bold: false,
    title: false,
    subtitle: false,
    list: false,
  });

  // 커서가 있는 글자의 서식을 툴바에 표시한다
  useEffect(() => {
    function update() {
      const editor = editorRef.current;
      const sel = document.getSelection();
      if (!editor || !sel?.anchorNode || !editor.contains(sel.anchorNode)) return;
      const block = String(document.queryCommandValue("formatBlock")).toLowerCase();
      setActive({
        bold: document.queryCommandState("bold"),
        title: block === "h1",
        subtitle: block === "h2",
        list: document.queryCommandState("insertUnorderedList"),
      });
    }
    document.addEventListener("selectionchange", update);
    return () => document.removeEventListener("selectionchange", update);
  }, []);

  function applyFormat(format: Format) {
    editorRef.current?.focus();
    if (format === "bold") document.execCommand("bold");
    else if (format === "list") document.execCommand("insertUnorderedList");
    else {
      const tag = format === "title" ? "h1" : "h2";
      document.execCommand("formatBlock", false, active[format] ? "div" : tag);
    }
  }

  async function save() {
    const editor = editorRef.current;
    if (!editor || saving) return;
    setSaving(true);
    setFailed(false);
    try {
      await addMemo({
        title: title.trim(),
        category,
        color,
        html: editor.innerHTML,
        text: editor.innerText.replace(/\s+/g, " ").trim(),
      });
      router.push("/");
    } catch {
      setFailed(true);
      setSaving(false);
    }
  }

  const canSave = (title.trim() !== "" || hasText) && !saving;

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-space-16 px-space-16 pt-space-48">
      <nav className="flex items-center justify-between">
        <Link
          href="/"
          aria-label="뒤로"
          className="flex size-10 items-center justify-center rounded-sm text-text-primary"
        >
          <IconChevronLeft className="size-6" />
        </Link>
      </nav>

      <div className="flex flex-1 flex-col gap-space-12">
        <label className="flex flex-col gap-space-4 rounded-lg bg-surface-card px-space-20 py-space-16 focus-within:ring-2 focus-within:ring-primary focus-within:ring-inset">
          <span className="text-caption-sm text-text-muted">제목</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="제목을 입력하세요"
            className="bg-transparent text-title-md text-text-primary outline-none placeholder:text-text-muted"
          />
        </label>

        <div className="flex flex-col gap-space-12 px-space-8 py-space-4">
          <div className="flex items-center gap-space-8">
            <span className="text-caption-sm text-text-muted">분류</span>
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                aria-pressed={category === c}
                className={`h-9 rounded-full px-space-16 text-label-md ${
                  category === c
                    ? "bg-primary text-text-on-primary"
                    : "bg-surface-card text-text-secondary"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-space-8">
            <span className="text-caption-sm text-text-muted">색</span>
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                aria-label={c}
                aria-pressed={color === c}
                className={`flex size-8 items-center justify-center rounded-full border-2 ${
                  color === c ? "border-primary" : "border-transparent"
                }`}
              >
                <span className={`size-[22px] rounded-full ${DOT_BG[c]}`} />
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col overflow-clip rounded-lg bg-surface-card focus-within:ring-2 focus-within:ring-primary focus-within:ring-inset">
          <div className="flex h-[52px] items-center gap-space-4 px-space-12">
            {TOOLBAR.map(({ format, label }) => (
              <button
                key={format}
                type="button"
                // 버튼을 눌러도 글자 선택이 풀리지 않게 한다
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => applyFormat(format)}
                aria-pressed={active[format]}
                className={`flex h-9 items-center justify-center rounded-sm px-space-12 text-label-md ${
                  active[format]
                    ? "bg-label-blue-soft text-primary"
                    : "text-text-secondary"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="h-px bg-border-default" />
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            role="textbox"
            aria-multiline="true"
            data-placeholder="내용을 입력하세요"
            onInput={(e) => setHasText(e.currentTarget.innerText.trim() !== "")}
            onPaste={(e) => {
              // 붙여넣기는 글자만 받아서 서식이 섞이지 않게 한다
              e.preventDefault();
              document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
            }}
            className="editor min-h-64 px-space-20 py-space-16"
          />
        </div>
      </div>

      <div className="sticky bottom-0 bg-surface-page pt-space-16 pb-space-34">
        {failed && (
          <p className="pb-space-12 text-center text-body-sm text-text-muted">
            저장하지 못했어요. 잠시 후 다시 시도해 주세요.
          </p>
        )}
        <button
          type="button"
          onClick={save}
          disabled={!canSave}
          className="flex h-14 w-full items-center justify-center rounded-md bg-primary px-space-24 text-button-md text-text-on-primary disabled:opacity-50"
        >
          저장하기
        </button>
      </div>
    </main>
  );
}
