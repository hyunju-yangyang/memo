import { Suspense } from "react";
import AllMemos from "./all-memos";

export default function AllMemosPage() {
  return (
    <Suspense>
      <AllMemos />
    </Suspense>
  );
}
