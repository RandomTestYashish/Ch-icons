/** The trunk under the last tier: warm brown LED dots with a soft glow and a gold rim. */
const TRUNK = ['ggggggggg', '.bbbbbbb.', '.bbbbbbb.', '.bbbbbbb.', '..bbbbb..'];

export function PixelTrunk() {
  return (
    <div className="pixel-trunk" aria-hidden="true">
      <svg viewBox={`0 0 ${TRUNK[0].length} ${TRUNK.length}`}>
        {TRUNK.flatMap((row, y) =>
          [...row].map((ch, x) => (ch === '.' ? null : <circle key={`${x}-${y}`} cx={x + 0.5} cy={y + 0.5} r={0.38} className={ch === 'g' ? 'rim' : ''} />)),
        )}
      </svg>
    </div>
  );
}
