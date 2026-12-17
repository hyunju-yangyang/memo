import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export const CATEGORIES = ["업무", "개인", "아이디어"] as const;
export type Category = (typeof CATEGORIES)[number];

export const COLORS = ["blue", "green", "orange", "pink"] as const;
export type MemoColor = (typeof COLORS)[number];

export type Memo = {
  id: number;
  title: string;
  category: Category;
  color: MemoColor;
  /** 서식이 들어간 본문(HTML). 에디터에서 만든 것만 저장한다. */
  html: string;
  /** 목록 미리보기용 순수 글자 */
  text: string;
  createdAt: number;
  pinned: boolean;
};

type MemoRow = {
  id: number;
  title: string;
  category: Category;
  color: MemoColor;
  html: string;
  text: string;
  pinned: boolean;
  created_at: string;
};

function fromRow(row: MemoRow): Memo {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    color: row.color,
    html: row.html,
    text: row.text,
    pinned: row.pinned,
    createdAt: new Date(row.created_at).getTime(),
  };
}

export async function fetchMemos(): Promise<Memo[]> {
  const { data, error } = await supabase
    .from("memos")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data as MemoRow[]).map(fromRow);
}

export async function fetchMemo(id: number): Promise<Memo | null> {
  const { data, error } = await supabase.from("memos").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? fromRow(data as MemoRow) : null;
}

export async function addMemo(input: Omit<Memo, "id" | "createdAt" | "pinned">) {
  const { error } = await supabase.from("memos").insert(input);
  if (error) throw error;
}

export async function togglePin(id: number, pinned: boolean) {
  const { error } = await supabase.from("memos").update({ pinned }).eq("id", id);
  if (error) throw error;
}

const LOCAL_KEY = "memos";

/** 예전에 브라우저(localStorage)에 저장한 메모를 Supabase로 한 번 옮기고 비운다 */
export function migrateLocalMemos() {
  // 여러 번 불려도 같은 작업을 기다리게 해서, 이전이 끝난 뒤에 목록을 읽게 한다
  migration ??= runMigration().finally(() => {
    migration = null;
  });
  return migration;
}

let migration: Promise<void> | null = null;

async function runMigration() {
  const raw = localStorage.getItem(LOCAL_KEY);
  if (!raw) return;
  let list: unknown;
  try {
    list = JSON.parse(raw);
  } catch {
    return;
  }
  // 읽자마자 바로 비워서, 동시에 두 번 실행돼도 중복으로 올라가지 않게 한다
  localStorage.removeItem(LOCAL_KEY);
  if (!Array.isArray(list) || list.length === 0) return;
  const rows = list.map((m) => ({
    title: m.title ?? "",
    category: CATEGORIES.includes(m.category) ? m.category : "개인",
    color: COLORS.includes(m.color) ? m.color : "blue",
    html: m.html ?? "",
    text: m.text ?? m.content ?? "",
    pinned: m.pinned === true,
    created_at: new Date(m.createdAt ?? m.id ?? Date.now()).toISOString(),
  }));
  const { error } = await supabase.from("memos").insert(rows);
  // 실패하면 원래대로 돌려놓아 다음 접속 때 다시 시도한다.
  if (error) localStorage.setItem(LOCAL_KEY, raw);
}

/** 목록 화면용: 메모를 불러오고 다시 불러오는 함수를 돌려준다 */
export function useMemos() {
  const [memos, setMemos] = useState<Memo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setMemos(await fetchMemos());
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await migrateLocalMemos().catch(() => {});
      if (!cancelled) await refresh();
    })();
    return () => {
      cancelled = true;
    };
  }, [refresh]);

  return { memos, loading, error, refresh };
}

const ALLOWED_TAGS = new Set(["B", "STRONG", "H1", "H2", "UL", "LI", "DIV", "P", "BR"]);

/** 저장된 본문 HTML에서 서식 태그만 남기고 나머지는 걸러낸다 */
export function sanitizeHtml(html: string) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  function clean(node: Element) {
    for (const child of Array.from(node.children)) {
      if (!ALLOWED_TAGS.has(child.tagName)) {
        if (["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED"].includes(child.tagName)) {
          child.remove();
          continue;
        }
        clean(child);
        child.replaceWith(...Array.from(child.childNodes));
        continue;
      }
      for (const attr of Array.from(child.attributes)) child.removeAttribute(attr.name);
      clean(child);
    }
  }
  clean(doc.body);
  return doc.body.innerHTML;
}

export function formatMemoDateTime(createdAt: number) {
  const d = new Date(createdAt);
  const h = d.getHours();
  const time = `${h < 12 ? "오전" : "오후"} ${h % 12 === 0 ? 12 : h % 12}:${String(d.getMinutes()).padStart(2, "0")}`;
  return { date: `${d.getMonth() + 1}월 ${d.getDate()}일`, time };
}

export function formatMemoDate(createdAt: number) {
  const d = new Date(createdAt);
  const today = new Date();
  const dayDiff = Math.round(
    (new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime() -
      new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) /
      86400000,
  );
  if (dayDiff === 0) return "오늘";
  if (dayDiff === 1) return "어제";
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}
