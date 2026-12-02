import { ReactNode, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

/** Horizontal strip that drifts left on its own, loops forever, and stops while the visitor hovers, touches or focuses it.
 *  With "reduce motion" on, it does not move by itself and can only be scrolled by hand or with the arrows. */
export default function AutoRail({ children, speed = 0.6, label }: { children: ReactNode[]; speed?: number; label: string }) {
  const box = useRef<HTMLDivElement>(null); const paused = useRef(false); const [reduced, setReduced] = useState(false)
  useEffect(() => { const m = matchMedia('(prefers-reduced-motion: reduce)'); setReduced(m.matches); const f = () => setReduced(m.matches); m.addEventListener?.('change', f); return () => m.removeEventListener?.('change', f) }, [])
  useEffect(() => {
    const el = box.current; if (!el || reduced) return
    let raf = 0, acc = 0
    const tick = () => {
      if (!paused.current && !document.hidden) {
        acc += speed; const whole = Math.floor(acc); if (whole) { acc -= whole; el.scrollLeft += whole }
        const half = el.scrollWidth / 2; if (half > 0 && el.scrollLeft >= half) el.scrollLeft -= half
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf)
  }, [speed, reduced, children.length])
  const hold = (v: boolean) => () => { paused.current = v }
  const nudge = (dir: number) => { const el = box.current; if (!el) return; el.scrollBy({ left: dir * Math.min(el.clientWidth * 0.8, 520), behavior: 'smooth' }) }
  return <div className="rail-wrap" onMouseEnter={hold(true)} onMouseLeave={hold(false)} onTouchStart={hold(true)} onTouchEnd={() => setTimeout(hold(false), 2500)} onFocus={hold(true)} onBlur={hold(false)}>
    <button className="rail-btn l" aria-label={`Scroll ${label} left`} onClick={() => nudge(-1)}><ChevronLeft size={20} /></button>
    <div className="rail" ref={box} role="region" aria-label={label} tabIndex={0}>
      {children.map((c, i) => <div className="rail-item" key={'a' + i}>{c}</div>)}
      {!reduced && children.map((c, i) => <div className="rail-item" key={'b' + i} aria-hidden="true" {...({ inert: '' } as any)}>{c}</div>)}
    </div>
    <button className="rail-btn r" aria-label={`Scroll ${label} right`} onClick={() => nudge(1)}><ChevronRight size={20} /></button>
  </div>
}
