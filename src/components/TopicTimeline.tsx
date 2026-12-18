export default function TopicTimeline({ topics }: { topics: string[] }) {
  // Most recent topic is first (leftmost); older topics scroll to the right
  const reversed = [...topics].reverse()

  return (
    <div
      className="flex-shrink-0 flex items-center relative"
      style={{
        height: 30,
        background: 'var(--bg)',
        borderBottom: '1px solid var(--b1)',
        overflowX: 'auto',
        overflowY: 'hidden',
        scrollbarWidth: 'none'
      }}
    >
      {/* Fade edges */}
      <div style={{
        position: 'absolute', left: 0, top: 0, bottom: 0, width: 28, zIndex: 2,
        pointerEvents: 'none',
        background: 'linear-gradient(to right, var(--bg), transparent)'
      }} />
      <div style={{
        position: 'absolute', right: 0, top: 0, bottom: 0, width: 28, zIndex: 2,
        pointerEvents: 'none',
        background: 'linear-gradient(to left, var(--bg), transparent)'
      }} />

      <div className="flex items-center" style={{ padding: '0 20px', whiteSpace: 'nowrap', minWidth: 'max-content' }}>
        {reversed.length === 0 ? (
          <span style={{ fontSize: 10, fontFamily: 'monospace', color: 'var(--t4)' }}>
            initializing...
          </span>
        ) : (
          reversed.map((topic, i) => {
            const isCurrent = i === 0
            const isNear    = i > 0 && i <= 2
            return (
              <span key={i} className="inline-flex items-center">
                <span className="inline-flex items-center gap-[5px]" style={{ padding: '0 2px', cursor: 'default' }}>
                  <span style={{
                    display: 'inline-block',
                    width: isCurrent ? 5 : 4, height: isCurrent ? 5 : 4,
                    borderRadius: '50%', flexShrink: 0,
                    background: isCurrent ? 'var(--red)' : isNear ? 'var(--t3)' : 'var(--t4)'
                  }} />
                  <span style={{
                    fontSize: 10, fontFamily: 'monospace', letterSpacing: '-0.01em',
                    color: isCurrent ? 'var(--t1)' : isNear ? 'var(--t3)' : 'var(--t4)',
                    fontWeight: isCurrent ? 500 : 400
                  }}>
                    {topic}
                  </span>
                </span>
                {/* Arrow points right = "older" direction */}
                {i < reversed.length - 1 && (
                  <span style={{ fontSize: 10, color: 'var(--t4)', padding: '0 6px', userSelect: 'none' }}>
                    ›
                  </span>
                )}
              </span>
            )
          })
        )}
      </div>
    </div>
  )
}
