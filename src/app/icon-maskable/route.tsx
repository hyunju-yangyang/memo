import { pwaIcon } from "@/lib/pwa-icon";

// 마스커블: 바깥 20%가 잘려도 메모 모양이 남도록 작게 그린다
export function GET() {
  return pwaIcon(512, 0.46);
}
