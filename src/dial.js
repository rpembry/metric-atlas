function point(a, r) {
  const rad = (a * Math.PI) / 180
  return [150 + r * Math.cos(rad), 150 - r * Math.sin(rad)]
}
function ray(a, r, dash = false) {
  const [x, y] = point(a, r)
  return `<line x1="150" y1="150" x2="${x}" y2="${y}" stroke="${dash ? '#12685a' : '#e1622c'}" stroke-width="3" stroke-linecap="round" ${dash ? 'stroke-dasharray="5 5"' : ''}/>`
}
export function angleMarks(a, ref) {
  const [x, y] = point(a, 105)
  const wedge =
    a === 360
      ? '<circle cx="150" cy="150" r="89" fill="#b7dfcc"/>'
      : `<path d="M150 150 H239 A89 89 0 ${a > 180 ? 1 : 0} 0 ${point(a, 89).join(' ')}Z" fill="#b7dfcc"/>`
  return `${wedge}
   <path d="M150 150h112" stroke="#193b31" stroke-width="3"/>
   ${ref == null ? '' : ray(ref, 119, true)}${ray(a, 105)}
   <circle cx="150" cy="150" r="5" fill="#193b31"/>
   <circle cx="${x}" cy="${y}" r="7" fill="#e1622c" stroke="white" stroke-width="2"/>`
}
const ticks = Array.from(
  { length: 72 },
  (_, i) =>
    `<path d="M${i % 3 === 0 ? 258 : 264} 150H270" transform="rotate(${i * 5} 150 150)" stroke="${i % 3 === 0 ? '#1f5046' : '#819d94'}" stroke-width="1.6"/>`,
).join('')
const labels = Array.from({ length: 12 }, (_, i) => {
  const [x, y] = point(i * 30, 136)
  return `<text x="${x}" y="${y + 3}" text-anchor="middle" font-size="9.5" fill="#476c5c">${i * 30}°</text>`
}).join('')
export function dial(a, ref) {
  return `<svg class="shot dial" viewBox="0 0 300 300" role="img" aria-label="Angle measured counterclockwise from the right">
    <circle cx="150" cy="150" r="122" fill="#f8faf7" stroke="#c5d7cc"/>
    ${ticks}${ref == null ? '' : labels}<g class="rays">${angleMarks(a, ref)}</g></svg>`
}
