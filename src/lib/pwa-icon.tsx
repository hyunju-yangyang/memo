import { ImageResponse } from "next/og";

// 앱 아이콘: color/primary 바탕에 흰 메모 모양.
// 이미지 생성 코드라 CSS 변수를 못 쓰므로 토큰 값(color/primary, text/on-primary)을 여기에 적는다.
const PRIMARY = "#3182f6";
const ON_PRIMARY = "#ffffff";

/** glyph: 아이콘 안 메모 모양이 차지하는 비율 (마스커블은 가장자리가 잘리므로 더 작게) */
export function pwaIcon(size: number, glyph: number) {
  const g = Math.round(size * glyph);
  return new ImageResponse(
    (
      <div
        style={{
          width: size,
          height: size,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: PRIMARY,
        }}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width={g}
          height={g}
          viewBox="0 0 24 24"
          fill="none"
          stroke={ON_PRIMARY}
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
          <path d="M14 3v5h5M9 13h6M9 17h6" />
        </svg>
      </div>
    ),
    { width: size, height: size },
  );
}
