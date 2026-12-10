/** The star on top of the tree, drawn as LED dots, pulsing gently, with four twinkling sparks. */
const STAR = [
  '.....#.....',
  '.....#.....',
  '....###....',
  '....#o#....',
  '###########',
  '.###ooo###.',
  '..##ooo##..',
  '..#######..',
  '.####.####.',
  '.###...###.',
  '##.......##',
];

export function PixelStar() {
  const dots: { x: number; y: number; core: boolean }[] = [];
  STAR.forEach((row, y) => [...row].forEach((ch, x) => ch !== '.' && dots.push({ x, y, core: ch === 'o' })));
  return (
    <div className="pixel-star" aria-hidden="true">
      <svg viewBox="-2 -2 15 15">
        <g className="pixel-star__body">
          {dots.map((d) => (
            <circle key={`${d.x}-${d.y}`} cx={d.x + 0.5} cy={d.y + 0.5} r={0.38} className={d.core ? 'core' : ''} />
          ))}
        </g>
        {[[-1.2, 1.5], [12.2, 1.5], [-0.8, 10.5], [11.8, 10.5]].map(([x, y], i) => (
          <g key={i} className="pixel-star__spark" style={{ animationDelay: `${i * 0.6}s` }}>
            <circle cx={x} cy={y} r={0.3} />
            <circle cx={x - 0.8} cy={y} r={0.2} />
            <circle cx={x + 0.8} cy={y} r={0.2} />
            <circle cx={x} cy={y - 0.8} r={0.2} />
            <circle cx={x} cy={y + 0.8} r={0.2} />
          </g>
        ))}
      </svg>
    </div>
  );
}
