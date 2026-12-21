import qrcode from 'qrcode-generator'
import { motion, useReducedMotion } from 'framer-motion'
qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']

export default function QR({ value }) {
  const still = useReducedMotion()
  let q
  try { q = qrcode(0, 'M'); q.addData(value); q.make() } catch { return <p role="alert">Too long / النص طويل</p> }
  const n = q.getModuleCount(), cells = []
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) cells.push([x, y])
  return (
    <div className="relative overflow-hidden bg-white border border-ink" dir="ltr">
      <svg viewBox={`-4 -4 ${n + 8} ${n + 8}`} className="block w-full" role="img" aria-label="QR code" shapeRendering="crispEdges">
        {cells.map(([x, y]) => <motion.rect key={`${n}-${x}-${y}`} x={x} y={y} width="1" height="1" fill="#000"
          initial={still ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: ((x * 7 + y * 13) % 23) / 40 }} />)}
      </svg>
      {!still && <motion.div aria-hidden className="absolute inset-x-0 h-0.5 bg-black" initial={{ top: '0%', opacity: 1 }}
        animate={{ top: '100%', opacity: 0 }} transition={{ delay: 0.6, duration: 1.1 }} />}
    </div>
  )
}
