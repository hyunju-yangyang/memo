"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { IconChevronLeft, IconMore, IconPin, IconShare } from "@/components/icons";
import {
  fetchMemo,
  formatMemoDate,
  formatMemoDateTime,
  sanitizeHtml,
  togglePin,
  type Memo,
  type MemoColor,
} from "@/lib/memos";

const BADGE: Record<MemoColor, string> = {
  blue: "bg-label-blue-soft text-label-blue",
  green: "bg-label-green-soft text-label-green",
  orange: "bg-label-orange-soft text-label-orange",
  pink: "bg-label-pink-soft text-label-pink",
};

const iconButtonBase = "flex size-10 items-center justify-center rounded-sm";
const iconButton = `${iconButtonBase} text-text-primary`;

export default function MemoDetail() {
  const { id } = useParams<{ id: string }>();
  const [memo, setMemo] = useState<Memo | null>(null);
  // 불러오기가 끝난 뒤에만 "없음"을 판단한다
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const numericId = Number(id);
      let found: Memo | null = null;
      try {
        found = Number.isInteger(numericId) ? await fetchMemo(numericId) : null;
      } catch {
        found = null;
      }
      if (cancelled) return;
      setMemo(found);
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function onTogglePin() {
    if (!memo) return;
    try {
      await togglePin(memo.id, !memo.pinned);
      setMemo({ ...memo, pinned: !memo.pinned });
    } catch {
      // 실패하면 현재 상태를 그대로 둔다
    }
  }

  const html = useMemo(() => (memo?.html ? sanitizeHtml(memo.html) : ""), [memo]);

  const when = memo ? formatMemoDateTime(memo.createdAt) : null;

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-space-16 px-space-16 pt-space-48">
      <nav className="flex items-center justify-between">
        <Link href="/" aria-label="뒤로" className={iconButton}>
          <IconChevronLeft className="size-6" />
        </Link>
        <div className="flex">
          <button
            type="button"
            aria-label="고정"
            aria-pressed={memo?.pinned ?? false}
            disabled={!memo}
            onClick={onTogglePin}
            className={`${iconButtonBase} ${memo?.pinned ? "text-primary" : "text-text-primary"}`}
          >
            <IconPin className="size-6" />
          </button>
          <button type="button" aria-label="공유" className={iconButton}>
            <IconShare className="size-6" />
          </button>
          <button type="button" aria-label="더보기" className={iconButton}>
            <IconMore className="size-6" />
          </button>
        </div>
      </nav>

      <div className="flex flex-1 flex-col">
        {memo && when ? (
          <article className="flex flex-col gap-space-12 rounded-xl bg-surface-card px-space-20 py-space-24">
            <div className="flex items-center gap-space-8">
              <span
                className={`flex h-[26px] items-center rounded-full px-space-8 text-caption-sm ${BADGE[memo.color]}`}
              >
                {memo.category}
              </span>
              <span className="text-caption-sm text-text-muted">
                {when.date} {when.time}
              </span>
            </div>
            <h1 className="text-heading-lg break-words text-text-primary">
              {memo.title || "제목 없음"}
            </h1>
            <div className="h-px bg-border-default" />
            {html ? (
              <div className="editor" dangerouslySetInnerHTML={{ __html: html }} />
            ) : (
              <p className="editor">{memo.text}</p>
            )}
            <p className="text-caption-sm text-text-muted">
              {formatMemoDate(memo.createdAt)} {when.time} 작성
            </p>
          </article>
        ) : (
          ready && (
            <p className="rounded-xl bg-surface-card px-space-20 py-space-24 text-body-md text-text-muted">
              메모를 찾을 수 없어요.
            </p>
          )
        )}
      </div>

      <div className="sticky bottom-0 bg-surface-page pt-space-16 pb-space-34">
        <button
          type="button"
          className="flex h-14 w-full items-center justify-center rounded-md bg-primary px-space-24 text-button-md text-text-on-primary"
        >
          수정하기
        </button>
      </div>
    </main>
  );
}
