import { Suspense } from "react";
import MemoDetail from "./memo-detail";

export default function MemoDetailPage() {
  return (
    <Suspense>
      <MemoDetail />
    </Suspense>
  );
}
