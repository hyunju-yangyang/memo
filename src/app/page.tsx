"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { IconNote, IconPin, IconPlus } from "@/components/icons";
import {
  CATEGORIES,
  formatMemoDate,
  useMemos,
  type Category,
  type Memo,
  type MemoColor,
} from "@/lib/memos";

const TILE: Record<MemoColor, string> = {
  blue: "bg-label-blue-soft text-label-blue",
  green: "bg-label-green-soft text-label-green",
  orange: "bg-label-orange-soft text-label-orange",
  pink: "bg-label-pink-soft text-label-pink",
};

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

// 오늘 날짜는 브라우저에서만 읽는다 (서버 렌더 때는 빈 값)
function subscribeNever() {
  return () => {};
}
function getTodayLabel() {
  const d = new Date();
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEKDAYS[d.getDay()]}요일`;
}
function getTodayServer() {
  return "";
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

export default function Home() {
  const { memos, loading, error } = useMemos();
  const today = useSyncExternalStore(subscribeNever, getTodayLabel, getTodayServer);
  const [filter, setFilter] = useState<Category | "전체">("전체");

  const visible = filter === "전체" ? memos : memos.filter((m) => m.category === filter);
  const pinned = visible.filter((m) => m.pinned);
  const recent = visible.filter((m) => !m.pinned);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-space-16 px-space-16 pt-space-64">
      <div className="flex flex-1 flex-col gap-space-16">
        <header className="flex flex-col gap-space-8 px-space-8">
          <p className="min-h-[22px] text-caption-md text-text-muted">{today}</p>
          <h1 className="text-heading-xl text-text-primary">
            You&apos;ve written
            <br />
            <span className="text-primary">{memos.length}</span> {memos.length === 1 ? "memo" : "memos"} so far
          </h1>
        </header>

        <div className="flex gap-space-8 px-space-4">
          {(["전체", ...CATEGORIES] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setFilter(c)}
              aria-pressed={filter === c}
              className={`h-9 rounded-full px-space-16 text-label-md ${
                filter === c
                  ? "bg-primary text-text-on-primary"
                  : "bg-surface-card text-text-secondary"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {pinned.length > 0 && (
          <section className="flex flex-col overflow-clip rounded-xl bg-surface-card py-space-8">
            <h2 className="flex items-center gap-space-4 pt-space-12 pr-space-16 pb-space-4 pl-space-20 text-label-md text-text-primary">
              <IconPin className="size-4 text-primary" />
              고정한 메모
            </h2>
            {pinned.map((m) => (
              <MemoRow key={m.id} memo={m} />
            ))}
          </section>
        )}

        {(recent.length > 0 || pinned.length === 0) && (
        <section className="flex flex-col overflow-clip rounded-xl bg-surface-card py-space-8">
          <div className="flex items-center justify-between pt-space-12 pr-space-16 pb-space-4 pl-space-20">
            <h2 className="text-label-md text-text-primary">최근 메모</h2>
            <Link href="/memos" className="text-caption-md text-text-muted">
              전체 보기
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="px-space-20 py-space-24 text-body-sm text-text-muted">
              {loading
                ? "메모를 불러오는 중이에요."
                : error
                  ? "메모를 불러오지 못했어요. 잠시 후 다시 시도해 주세요."
                  : memos.length === 0
                    ? "아직 메모가 없어요. 아래 버튼으로 첫 메모를 남겨 보세요."
                    : "이 분류의 메모가 아직 없어요."}
            </p>
          ) : (
            recent.map((m) => <MemoRow key={m.id} memo={m} />)
          )}
        </section>
        )}
      </div>

      <div className="sticky bottom-0 bg-surface-page pt-space-16 pb-space-34">
        <Link
          href="/memo"
          className="flex h-14 w-full items-center justify-center gap-space-8 rounded-md bg-primary px-space-24 text-button-md text-text-on-primary"
        >
          <IconPlus className="size-5" />
          새 메모 쓰기
        </Link>
      </div>
    </main>
  );
}
