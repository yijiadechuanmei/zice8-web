// Coordinates from the supplied 750 × 1624 design.
export const resultPages = {
  玫瑰: '06-result-rose',
  兰花: '07-result-orchid',
  山茶: '08-result-camellia',
  向日葵: '09-result-sunflower',
  铃兰: '10-result-lily-of-the-valley',
  鸢尾: '11-result-iris',
}
export const quizPages = ['03-quiz-one', '04-quiz-two', '05-quiz-three']
export const prizeByResult = { 1: 1, 2: 2, 3: 3, 4: 4, 6: 5, 9: 6, 8: 7, 7: 8 }
export const spinDuration = 2250

const refreshedAssets = new Set([
  '01-home-logo-top',
  '01-home-headline',
  '01-home-event-logo',
  '02-rules-rules-frame-full',
  '16-confirmation-save-voucher',
  '16-confirmation-back-to-prizes',
])

export function asset(base, page, name) {
  const file = page + '-' + name
  const version = file === '01-home-headline' ? '?v=4' : refreshedAssets.has(file) ? '?v=3' : ''
  return base + file + '.webp' + version
}

export const layers = {
  '01-home': [
    ['background', 0, 0, 750, 1624],
    ['logo-bottom', 286, 1536, 187, 38],
    ['frame', 45, 150, 667, 1096],
    ['logo-top', 279, 206, 192, 61],
    ['event-logo', 294, 320, 168, 61],
    ['event-date', 218, 1047, 314, 99],
    ['headline', 114, 385, 513, 385],
    ['start-test', 219, 1301, 320, 77],
    ['home-actions', 133, 1412, 493, 67],
  ],
  '02-rules': [
    ['background', 0, 0, 750, 1624],
    ['logo-top', 246, 76, 254, 54],
    ['logo-bottom', 232, 1476, 284, 58],
    ['event-logo', 290, 170, 168, 61],
    ['rules-frame', 56, 263, 634, 966],
    ['rules-content', 129, 329, 481, 635],
    ['back-home', 219, 1301, 320, 77],
  ],
  '03-quiz-one': [
    ['background', 0, 0, 750, 1624],
    ['art-v3', -96, -4, 916, 1628],
    ['logo-bottom', 254, 1493, 254, 55],
    ['back-home', 123, 1266, 163, 77],
    ['next', 305, 1266, 320, 77],
  ],
  '04-quiz-two': [
    ['background', 0, 0, 750, 1624],
    ['art-v3', -106, -4, 943, 1628],
    ['logo-bottom', 248, 1493, 254, 55],
    ['previous', 123, 1222, 163, 77],
    ['next', 305, 1222, 320, 78],
  ],
  '05-quiz-three': [
    ['background', 0, 0, 750, 1624],
    ['art-v3', -72, -22, 854, 1646],
    ['logo-bottom', 248, 1493, 254, 55],
    ['previous', 123, 1224, 163, 77],
    ['reveal-result', 305, 1224, 320, 77],
  ],
  '06-result-rose': [
    ['background', 0, 0, 750, 1624],
    ['partner-logos', 53, 63, 635, 46],
    ['logo-bottom', 260, 1443, 254, 55],
    ['flower-card', 105, 206, 557, 815],
    ['view-gifts', 227, 1141, 320, 77],
    ['result-actions', 144, 1270, 485, 55],
  ],
  '07-result-orchid': [
    ['background', 0, 0, 750, 1624],
    ['partner-logos', 53, 63, 635, 46],
    ['logo-bottom', 260, 1440, 254, 54],
    ['flower-card', 103, 208, 558, 814],
    ['view-gifts', 219, 1143, 320, 78],
    ['result-actions', 135, 1271, 487, 56],
  ],
  '08-result-camellia': [
    ['background', 0, 0, 750, 1624],
    ['partner-logos', 53, 63, 635, 46],
    ['logo-bottom', 260, 1440, 254, 54],
    ['flower-card', 102, 206, 558, 817],
    ['view-gifts', 227, 1143, 320, 78],
    ['result-actions', 143, 1271, 487, 56],
  ],
  '09-result-sunflower': [
    ['background', 0, 0, 750, 1624],
    ['partner-logos', 53, 63, 635, 46],
    ['logo-bottom', 260, 1440, 254, 54],
    ['flower-card', 104, 204, 559, 817],
    ['view-gifts', 227, 1141, 320, 77],
    ['result-actions', 143, 1271, 487, 56],
  ],
  '10-result-lily-of-the-valley': [
    ['background', 0, 0, 750, 1624],
    ['partner-logos', 53, 99, 636, 46],
    ['logo-bottom', 260, 1440, 254, 54],
    ['flower-card', 107, 206, 557, 814],
    ['view-gifts', 227, 1143, 320, 78],
    ['result-actions', 144, 1271, 486, 56],
  ],
  '11-result-iris': [
    ['background', 0, 0, 750, 1624],
    ['partner-logos', 53, 63, 635, 46],
    ['logo-bottom', 260, 1440, 254, 54],
    ['flower-card', 104, 206, 557, 814],
    ['view-gifts', 227, 1143, 320, 78],
    ['result-actions', 143, 1271, 487, 56],
  ],
  '12-prize-gallery': [
    ['background', 0, 0, 750, 1624],
    ['logo-bottom', 243, 1444, 264, 78],
    ['title', 313, 87, 124, 30],
    ['back', 101, 93, 32, 17],
    ['art-v3', 108, 187, 518, 994],
    ['gallery-heading', 84, 194, 581, 284],
    ['prize-frame', 44, 560, 657, 564],
    ['prizes', 70, 627, 602, 439],
    ['enter-draw', 124, 1233, 503, 78],
  ],
  '13-draw': [
    ['background', 0, 0, 750, 1624],
    ['logo-top', 243, 50, 263, 78],
    ['draw-heading', 56, 165, 623, 103],
    ['draw-instructions', 81, 1053, 587, 66],
    ['slot-machine', 38, 378, 686, 643],
    ['slot-lever', 652, 487, 72, 260],
    ['my-prizes', 215, 1169, 320, 77],
    ['back-to-card', 262, 1272, 227, 66],
    ['share', 203, 1367, 343, 66],
  ],
  '14-winner': [
    ['background', 0, 0, 750, 1624],
    ['logo-top', 243, 74, 264, 78],
    ['event-title', 216, 238, 294, 107],
    ['winner-heading', 248, 418, 266, 53],
    ['prize', 316, 515, 120, 136],
    ['book-visit', 215, 1033, 320, 77],
  ],
  '15-reservations': [
    ['background', 0, 0, 750, 1624],
    ['logo-top', 243, 91, 264, 78],
    ['event-title', 228, 194, 294, 107],
    ['reservation-heading', 204, 423, 352, 91],
    ['view-reservation', 215, 853, 320, 77],
  ],
  '16-confirmation': [
    ['background', 0, 0, 750, 1624],
    ['logo-top', 228, 55, 264, 78],
    ['voucher-art-v3', 64, 270, 626, 830],
    ['save-voucher', 80, 1194, 188, 50],
    ['back-to-prizes', 290, 1194, 188, 50],
    ['navigation-v4', 496, 1194, 144, 50],
  ],
}

export const hotzones = {
  '01-home': [
    ['rules', 133, 1412, 164, 67],
    ['prize-gallery', 297, 1412, 165, 67],
    ['my-prizes', 462, 1412, 164, 67],
  ],
  '06-result-rose': [
    ['save-card', 144, 1270, 162, 55],
    ['share', 306, 1270, 161, 55],
    ['retry', 467, 1270, 162, 55],
  ],
  '07-result-orchid': [
    ['save-card', 135, 1271, 162, 56],
    ['share', 297, 1271, 163, 56],
    ['retry', 460, 1271, 162, 56],
  ],
  '08-result-camellia': [
    ['save-card', 143, 1271, 162, 56],
    ['share', 305, 1271, 163, 56],
    ['retry', 468, 1271, 162, 56],
  ],
  '09-result-sunflower': [
    ['save-card', 143, 1271, 162, 56],
    ['share', 305, 1271, 163, 56],
    ['retry', 468, 1271, 162, 56],
  ],
  '10-result-lily-of-the-valley': [
    ['save-card', 144, 1271, 162, 56],
    ['share', 306, 1271, 162, 56],
    ['retry', 468, 1271, 162, 56],
  ],
  '11-result-iris': [
    ['save-card', 143, 1271, 162, 56],
    ['share', 305, 1271, 163, 56],
    ['retry', 468, 1271, 162, 56],
  ],
}

export const reelWindows = [
  [100, 515, 164, 289],
  [268, 515, 167, 289],
  [439, 515, 164, 289],
]
export const startZone = [160, 842, 380, 110]

export const questionLayouts = [
  {
    question: '周末半天，你先把时间留给什么?',
    options: [
      '约朋友来家吃饭喝酒',
      '一个人泡茶，看光影',
      '陪家人下楼逛花园',
      '休闲晒太阳，跑步',
      '买束花，整理阳台，泡杯茶',
      '看展，或会所里独处/会友',
    ],
    rows: [
      [103, 659, 659, 733],
      [103, 741, 659, 815],
      [103, 824, 659, 897],
      [103, 906, 659, 979],
      [103, 988, 659, 1062],
      [103, 1071, 659, 1144],
    ],
  },
  {
    question: '家最打动你的瞬间？',
    options: [
      '开门灯亮，长桌酒柜等朋友',
      '层高留白，安静不被安排',
      '四季有绿，家人下楼遇春天',
      '全明大面宽，晨昏都有光',
      '入户一束花，阳台一杯茶',
      '双核会所，热闹独处随切换',
    ],
    rows: [
      [103, 657, 659, 731],
      [103, 740, 659, 813],
      [103, 822, 659, 896],
      [103, 904, 659, 978],
      [103, 987, 659, 1060],
      [103, 1069, 659, 1143],
    ],
  },
  {
    question: '朋友更可能怎么形容你？',
    options: [
      '生活主理人',
      '安静鉴赏家',
      '从容守护者',
      '向阳行动派',
      '温柔生活家',
      '随心漫游者',
    ],
    rows: [
      [103, 659, 659, 733],
      [103, 741, 659, 815],
      [103, 824, 659, 897],
      [103, 906, 659, 979],
      [103, 988, 659, 1062],
      [103, 1071, 659, 1144],
    ],
  },
]

export const giftImages = Object.fromEntries([
  '02-raspberry-coffee-cups',
  '03-aroma-music-box',
  '04-flower-pillow',
  '05-dog-pillow',
  '06-trekking-poles',
  '07-coffee-tumbler',
  '01-farm-blind-box',
  '08-surprise-gift',
].map((name, i) => [i + 1, {
  reel: 'reels-v3-' + name + '.webp',
  winner: 'winners-v3-' + name + '.webp',
}]))
