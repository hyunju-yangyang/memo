"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  IconChevronDown,
  IconChevronLeft,
  IconNote,
  IconSearch,
} from "@/components/icons";
import {
  CATEGORIES,
  formatMemoDate,
  useMemos,
  type Category,
  type Memo,
  type MemoColor,
} from "@/lib/memos";

const PAGE_SIZE = 20;

const TILE: Record<MemoColor, string> = {
  blue: "bg-label-blue-soft text-label-blue",
  green: "bg-label-green-soft text-label-green",
  orange: "bg-label-orange-soft text-label-orange",
  pink: "bg-label-pink-soft text-label-pink",
};

const SORTS = ["최신순", "오래된순", "제목순"] as const;
type Sort = (typeof SORTS)[number];

function dayStart(t: number) {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** 날짜 묶음 머리글: 오늘 / 어제 / 이번 주 / 이번 달 / N월 */
function groupLabel(createdAt: number, now: Date) {
  const diff = Math.round((dayStart(now.getTime()) - dayStart(createdAt)) / 86400000);
  if (diff <= 0) return "오늘";
  if (diff === 1) return "어제";
  if (diff < 7) return "이번 주";
  const d = new Date(createdAt);
  if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()) return "이번 달";
  return d.getFullYear() === now.getFullYear()
    ? `${d.getMonth() + 1}월`
    : `${d.getFullYear()}년 ${d.getMonth() + 1}월`;
}

function MemoRow({ memo: m }: { memo: Memo }) {
  return (
    <Link
      href={`/memo/${m.id}`}
      className="flex h-[72px] items-center gap-space-16 px-space-20 py-space-12"
    >
      <div
        className={`flex size-11 shrink-0 items-center justify-center rounded-sm ${TILE[m.color]}`}
      >
        <IconNote className="size-[22px]" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-space-4">
        <p className="truncate text-title-md text-text-primary">{m.title || "제목 없음"}</p>
        <p className="truncate text-body-sm text-text-secondary">{m.text}</p>
      </div>
      <p className="shrink-0 text-caption-sm text-text-muted">{formatMemoDate(m.createdAt)}</p>
    </Link>
  );
}

export default function AllMemos() {
  const { memos, loading, error } = useMemos();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | "전체">("전체");
  const [sort, setSort] = useState<Sort>("최신순");
  const [sortOpen, setSortOpen] = useState(false);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const sortRef = useRef<HTMLDivElement>(null);

  // 정렬 메뉴 바깥을 누르면 닫는다
  useEffect(() => {
    if (!sortOpen) return;
    function onDown(e: MouseEvent) {
      if (!sortRef.current?.contains(e.target as Node)) setSortOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [sortOpen]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = memos.filter(
      (m) =>
        (category === "전체" || m.category === category) &&
        (q === "" || m.title.toLowerCase().includes(q) || m.text.toLowerCase().includes(q)),
    );
    if (sort === "최신순") list.sort((a, b) => b.createdAt - a.createdAt);
    else if (sort === "오래된순") list.sort((a, b) => a.createdAt - b.createdAt);
    else list.sort((a, b) => a.title.localeCompare(b.title, "ko"));
    return list;
  }, [memos, query, category, sort]);

  const shown = filtered.slice(0, limit);
  const remaining = filtered.length - shown.length;

  // 날짜순이면 날짜 묶음으로, 제목순이면 한 묶음으로 보여 준다
  const groups = useMemo(() => {
    const now = new Date();
    const result: { label: string; items: Memo[] }[] = [];
    for (const m of shown) {
      const label = sort === "제목순" ? "가나다순" : groupLabel(m.createdAt, now);
      const last = result[result.length - 1];
      if (last?.label === label) last.items.push(m);
      else result.push({ label, items: [m] });
    }
    return result;
  }, [shown, sort]);

  // 검색·분류·정렬이 바뀌면 처음 20개부터 다시 보여 준다
  function resetLimit() {
    setLimit(PAGE_SIZE);
  }

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-space-16 px-space-16 pt-space-48 pb-space-34">
      <nav className="flex items-center">
        <Link
          href="/"
          aria-label="뒤로"
          className="flex size-10 items-center justify-center rounded-sm text-text-primary"
        >
          <IconChevronLeft className="size-6" />
        </Link>
        <div className="flex flex-1 items-baseline gap-space-8 px-space-4">
          <h1 className="text-title-lg text-text-primary">전체 메모</h1>
          <span className="text-caption-md text-text-muted">{filtered.length}</span>
        </div>
        <div ref={sortRef} className="relative">
          <button
            type="button"
            onClick={() => setSortOpen((o) => !o)}
            aria-haspopup="listbox"
            aria-expanded={sortOpen}
            className="flex items-center gap-space-4 text-caption-md text-text-muted"
          >
            {sort}
            <IconChevronDown className="size-4" />
          </button>
          {sortOpen && (
            <ul
              role="listbox"
              className="absolute top-full right-0 z-20 mt-space-8 w-32 overflow-clip rounded-md border border-border-default bg-surface-card py-space-8"
            >
              {SORTS.map((s) => (
                <li key={s} role="option" aria-selected={sort === s}>
                  <button
                    type="button"
                    onClick={() => {
                      setSort(s);
                      setSortOpen(false);
                      resetLimit();
                    }}
                    className={`w-full px-space-16 py-space-8 text-left text-label-md ${
                      sort === s ? "text-primary" : "text-text-secondary"
                    }`}
                  >
                    {s}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </nav>

      <label className="flex h-12 items-center gap-space-8 rounded-md bg-surface-card px-space-16 focus-within:ring-2 focus-within:ring-primary focus-within:ring-inset">
        <IconSearch className="size-5 text-text-muted" />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            resetLimit();
          }}
          placeholder="제목이나 내용으로 찾기"
          className="min-w-0 flex-1 bg-transparent text-body-md text-text-primary outline-none placeholder:text-text-muted"
        />
      </label>

      <div className="flex gap-space-8 px-space-4">
        {(["전체", ...CATEGORIES] as const).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => {
              setCategory(c);
              resetLimit();
            }}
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

      {filtered.length === 0 ? (
        <p className="px-space-8 py-space-48 text-center text-body-md text-text-muted">
          {loading
            ? "메모를 불러오는 중이에요."
            : error
              ? "메모를 불러오지 못했어요. 잠시 후 다시 시도해 주세요."
              : "찾는 메모가 없어요"}
        </p>
      ) : (
        <div className="flex flex-col gap-space-20">
          {groups.map((g) => (
            <section key={g.label} className="flex flex-col gap-space-8">
              <h2 className="sticky top-0 z-10 bg-surface-page px-space-8 py-space-4 text-caption-md text-text-muted">
                {g.label}
              </h2>
              <div className="flex flex-col overflow-clip rounded-xl bg-surface-card py-space-8">
                {g.items.map((m) => (
                  <MemoRow key={m.id} memo={m} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {remaining > 0 && (
        <button
          type="button"
          onClick={() => setLimit((l) => l + PAGE_SIZE)}
          className="flex h-[52px] items-center justify-center rounded-md bg-surface-card px-space-24 text-label-md text-primary"
        >
          메모 {Math.min(PAGE_SIZE, remaining)}개 더 보기
        </button>
      )}
    </main>
  );
}
