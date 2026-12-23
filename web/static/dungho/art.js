import { flies, breeds, vacs } from './sim.js'
const ink = '#291b28',
  cream = '#fff6d9'
const svg = (box, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="${box}" fill="${cream}" stroke="${ink}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`
const p = (d, fill = 'none', extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`
const e = (x, y, rx, ry, fill, extra = '') =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`
const flat = 'stroke="none"'
const star = (x, y, c) => p(`M${x} ${y - 11}l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z`, c, 'stroke-width="2"')
export function cow(id) {
  const { coat: c, spots: m, tier } = breeds[id]
  const badge = id === 21 ? '₿' : ['', '✦', '★', '✧', '♛', '✦'][tier]
  return svg(
    '-2 -6 190 148',
    `
 ${e(95, 124, 74, 9, '#36222044', flat)}
 ${p('M148 55Q179 54 172 85')}${p('M172 80Q161 89 175 99Q185 85 172 80', m)}
 ${p('M84 84L89 118H103L107 87M134 84L144 117H157L154 75', m)}
 ${e(118, 99, 20, 12, '#f59591')}${p('M112 107v6m12-6v5')}
 ${p('M57 65Q65 30 107 36C147 32 170 42 162 81L147 122H129L126 100Q110 106 86 100L82 123H64L63 93Z', c)}
 ${p('M85 39Q104 51 93 75T116 82Q121 68 138 73T156 47Q141 33 108 38Z', m, flat)}
 ${p('M62 74Q69 103 129 93Q147 91 163 67L146 120H131L126 101Q109 106 86 100L81 122H66Z', '#55193132', flat)}
 ${p('M64 114l20-1-2 10-18 1ZM129 114h21l-3 9h-17Z', ink)}
 ${p('M64 90q25 2 30-25l6 9q-5 23-32 23Z', '#dd3427')}
 ${p('M84 94l7-4 9 12-17 6Z', '#ffc127')}
 ${id === 28 || id === 27 ? p('M109 63Q92 48 108 16Q117 30 119 38Q128 13 144 16Q134 37 145 36Q133 61 109 63', cream) : ''}
 ${id === 25 || id === 26 ? e(126, 60, 52, 12, 'none', 'stroke="#fff391" stroke-width="6" transform="rotate(-22 126 60)"') : ''}
 <g class="head">
 ${p('M31 43Q5 21 4 39Q7 57 30 54M86 42Q117 21 112 42Q107 57 87 52', m)}
 ${p('M31 37Q16 32 22 14Q25 25 42 24M74 30Q93 25 88 10Q104 30 86 39', '#ffe6a1')}
 ${p('M25 69Q12 22 50 23Q93 17 94 59Q94 95 60 95Q27 96 25 69Z', c)}
 ${p('M64 24Q98 23 92 67Q72 77 63 60Q53 48 64 24', m, flat)}
 ${p('M39 24L34 15L51 20L54 9L70 23', c)}
 ${e(39, 51, 10, 15, 'white')}${e(69, 50, 11, 16, 'white')}
 ${e(43, 54, 4.6, 7, ink, flat)}${e(66, 53, 4.6, 7, ink, flat)}
 ${e(44, 51, 1.8, 2, 'white', flat)}${e(67, 50, 1.8, 2, 'white', flat)}
 ${p('M27 65Q49 59 74 65Q93 73 79 91Q60 105 26 93Q4 82 27 65', '#ffab99')}
 ${e(34, 77, 4, 5, ink, flat)}${e(65, 76, 4, 5, ink, flat)}
 ${p('M45 89q6 4 13-1', 'none', 'stroke-width="2.8"')}
 ${id === 15 || id === 19 ? p('M25 38L84 36L87 57L23 60Z', '#372348') + p('M32 47H76', 'none', 'stroke="#58fce3" stroke-width="6"') : ''}
 ${id === 11 ? p('M23 43L82 42L75 58H61L53 47L46 58H28Z', ink) : ''}
 ${id === 17 ? p('M32 91L37 105L42 92M64 92L70 103L75 90', cream) : ''}
 ${id === 23 ? p('M31 30L25 9M73 25L80 5') + e(25, 9, 5, 5, c) + e(80, 5, 5, 5, c) : ''}
 ${id === 5 ? p('M20 40Q30 4 76 22L94 42L66 34L58 47L51 36L36 43L39 33Z', c) : ''}
 ${id === 12 ? p('M20 27Q5 13 39 17L45 0H74L79 17Q111 13 91 26Z', '#98513c') : ''}
 ${id === 28 ? e(55, 6, 29, 5, 'none', 'stroke="#ffc21a" stroke-width="5"') : ''}
 ${tier >= 4 && id !== 28 ? p('M37 23L31 4L48 13L58 -2L68 12L85 1L78 23Z', '#ffcf20') : ''}
 </g>
 ${tier > 0 ? `<text x="121" y="73" fill="#fff4bf" stroke-width="4" font-size="32" text-anchor="middle" paint-order="stroke" font-family="sans-serif" font-weight="bold">${badge}</text>` : ''}
 ${tier >= 3 ? star(154, 32, '#ffe755') + star(16, 100, '#fff6ab') : ''}`,
  )
}
export function bug(id, dead = false, wing = 0) {
  const c = flies[id].colour
  return svg(
    '-6 -9 108 106',
    `
 ${p('M36 59L20 73L14 71M45 62L40 82L32 84M54 60L67 77L76 75M59 51L82 61L87 56', 'none', 'stroke-width="5"')}
 ${e(59, 52, 27, 21, c, 'stroke-width="5"')}${p('M65 33Q56 49 73 67M76 39Q70 50 82 59')}
 <g transform="rotate(${wing} 51 43)">
 ${p('M48 45Q12 12 32 6Q54 -1 57 41Q64 0 91 11Q113 35 48 45', '#dffcff', 'stroke-width="4"')}
 ${p('M48 38L34 13M59 37L87 19', 'none', 'stroke="#83c4d2" stroke-width="3"')}
 </g>
 ${e(37, 49, 27, 23, id === 7 ? '#79839d' : ink)}
 ${id === 5 ? p('M68 51Q94 38 87 67L77 71Q65 76 57 68Z', c) : ''}
 ${id === 8 ? star(84, 69, '#ffcf39') : ''}
 ${e(21, 44, 15, 18, '#fff9e6', 'stroke-width="4.5"')}${e(46, 43, 16, 19, '#fff9e6', 'stroke-width="4.5"')}
 ${dead ? p('M15 38l12 12m0-12L15 50m24-13 13 13m0-13L39 50') : id === 4 || id === 7 ? p('M4 36L62 35L56 51L39 52L32 41L28 51L9 51Z', id === 7 ? '#ff4642' : ink) : [17, 41].map((x) => e(x, 46, 7, 10, id === 2 ? '#327cca' : '#ed3f36') + e(x - 2, 42, 3, 3, 'white', flat)).join('')}
 ${id === 9 ? p('M11 28L7 2L24 13L34 -5L44 12L61 2L54 28Z', '#ffcf18') + e(34, 18, 4, 4, '#ec344d') : ''}
 ${id === 3 || id === 5 ? p('M7 25l20 7m9 0 19-11', 'none', 'stroke-width="7"') : ''}
 ${p('M26 63Q35 69 42 61', 'none', 'stroke="white" stroke-width="3"')}`,
  )
}
export function vacuum(id) {
  const c = vacs[id].colour
  return svg(
    '-5 -5 208 120',
    `
 ${p('M100 39L128 10Q177 -4 186 24L185 68Q157 96 145 68L160 32L139 30L117 53Z', c, 'stroke-width="5"')}
 ${p('M134 20L158 16Q173 16 174 34L170 59', 'none', 'stroke="#fff5c6"')}
 ${p('M17 57L94 29Q122 16 154 37Q175 58 153 86Q141 103 99 97L18 78Z', c, 'stroke-width="5"')}
 ${p('M19 55L87 30Q100 55 90 96L19 79Z', '#91d4d5', 'stroke-width="4"')}
 ${p('M20 68L90 74Q144 96 165 54Q164 108 87 95L20 79Z', '#391b3652', flat)}
 ${p('M31 59L78 43M105 34Q134 28 147 44', 'none', 'stroke="#fff9d6" stroke-width="6"')}
 ${p('M86 30Q101 59 90 96L102 98Q112 67 98 26Z', '#ffe4a3')}
 ${p('M7 45L32 52L33 82L7 89Z', '#56576c', 'stroke-width="5"')}
 ${e(8, 67, 7, 22, ink)}${p('M16 50V80', 'none', 'stroke="#9b99ad"')}
 ${id >= 4 ? p('M6 35L23 42V92L6 99Z', c) + e(6, 67, 6, 32, ink) : ''}
 ${id >= 8 ? p('M46 43L41 17L59 14L72 34M48 89L45 103L66 105L76 93', c) : ''}
 ${id >= 12 ? p('M143 34L160 7L183 1L170 46Z', '#ffd24a') : ''}
 ${
   id >= 16
     ? e(128, 62, 27, 27, '#974df9') + e(128, 62, 19, 19, '#ffae4d') + e(128, 62, 15, 15, ink)
     : p('M122 57L116 74M135 57L129 74M148 57L142 74', 'none', 'stroke-width="6"')
 }`,
  )
}
export const pile = svg(
  '0 0 88 75',
  `
 ${e(44, 65, 39, 7, '#3a241a38', flat)}
 ${p('M16 47Q9 33 31 29Q25 21 37 17Q42 13 35 5Q66 7 60 30Q78 35 71 46Q93 62 67 65H18Q-6 60 16 47', '#99502d', 'stroke-width="5"')}
 ${p('M16 47Q28 51 47 46M31 29Q38 32 48 29')}
 ${p('M18 55L29 56M27 39L35 38M44 21L49 19', 'none', 'stroke="#e79850" stroke-width="5"')}`,
)
export const icons = {
  key: p('M24 28A14 14 0 1 1 30 22L45 37V44H36V39H30V34H25Z', '#ffbe27') + e(14, 13, 4, 4, cream),
  coin:
    e(24, 24, 20, 20, '#ed8c14') +
    e(24, 22, 17, 17, '#ffd33a', 'stroke="#ab4e18" stroke-width="2"') +
    p(
      'M24 10L28 18L37 19L30 26L32 34L24 30L16 34L18 26L11 19L20 18Z',
      '#ed9418',
      'stroke="#ae5518" stroke-width="2"',
    ),
  squid:
    p(
      'M9 30Q2 30 5 22Q11 6 24 2Q37 6 43 22Q46 30 39 30Q46 42 38 43Q34 43 31 35Q30 46 24 46Q18 45 17 35Q14 43 10 43Q2 42 9 30Z',
      '#b981ff',
    ) +
    p('M14 14L21 9', 'none', 'stroke="#f3dbff"') +
    e(18, 24, 6, 7, '#fff4cf', 'stroke-width="2"') +
    e(30, 24, 6, 7, '#fff4cf', 'stroke-width="2"') +
    e(19, 24, 2.8, 4, ink, flat) +
    e(29, 24, 2.8, 4, ink, flat),
  play: p('M14 7L40 24L14 41Z', cream),
  pause: p('M11 8H20V40H11ZM29 8H38V40H29Z', cream),
  sound: p('M4 17H13L24 7V41L13 31H4Z', cream) + p('M31 16Q40 24 31 32M37 9Q51 24 37 39'),
  mute: p('M4 17H13L24 7V41L13 31H4Z', cream) + p('M31 17L44 30M44 17L31 30'),
  book:
    p('M3 8Q16 4 24 13Q32 4 45 8V39Q33 36 24 43Q15 36 3 39ZM24 13V43', cream) +
    p('M10 16L17 18M10 23L17 25M31 18L38 16M31 25L38 23'),
  shovel:
    p('M29 10L37 18L15 40L8 32Z', '#ef9940') +
    p('M6 24L21 39Q12 47 3 44Q0 34 6 24Z', '#b3d6e8') +
    p('M29 10L36 3L45 12L38 19Z', cream),
  sun:
    e(24, 24, 11, 11, '#ffd338') +
    p('M24 2V7M24 41V46M2 24H7M41 24H46M8 8L12 12M36 36L40 40M8 40L12 36M36 12L40 8'),
  close: p('M10 10L38 38M10 38L38 10', 'none', 'stroke-width="7"'),
  zap: p('M24 2L6 28H21L17 46L43 18H28L33 2Z', '#ffda32'),
}
export const icon = (k) => svg('0 0 48 48', icons[k])
