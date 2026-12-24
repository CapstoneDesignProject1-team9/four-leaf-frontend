// 네잎클로버 마크. 잎 하나는 가운데를 향한 하트(정사각형 + 바깥쪽 두 변의 반원)이고,
// 같은 잎을 90도씩 돌려 네 장을 만든다. 잎 사이 틈(2단위)이 16px 파비콘에서도 보이도록 남겨 둔다.
// 색은 currentColor라서 부모의 color를 따른다. public/favicon.svg와 같은 모양이다.
const LEAF_ANGLES = [0, 90, 180, 270]

function Logo({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      {LEAF_ANGLES.map((angle) => (
        <g key={angle} transform={`rotate(${angle} 12 12)`}>
          <rect x="4.5" y="4.5" width="6.5" height="6.5" />
          <circle cx="7.75" cy="4.5" r="3.25" />
          <circle cx="4.5" cy="7.75" r="3.25" />
        </g>
      ))}
    </svg>
  )
}

export default Logo
