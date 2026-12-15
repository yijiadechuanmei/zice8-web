// The API returns the non-empty paragraphs of the merged Word table in row order.
// Recover the dimension and indicator shared by the three school stages.
export function readFramework(article) {
  if (article.slice(1, 6).join('|') !== '维度|指标|内涵界定|学段|具体要求') return null
  const rows = []
  let dimension = ''
  for (let i = 6; i < article.length; ) {
    if (/^（[一二三四]）$/.test(article[i])) {
      const start = i++
      while (i < article.length && !/^\d+\./.test(article[i])) i++
      dimension = article.slice(start, i).join('')
    }
    const [indicator, definition, primary, first, middle, second, high, third] = article.slice(i, i + 8)
    // Fall back to the complete original text if the source format changes.
    if (
      !dimension ||
      !indicator?.startsWith(rows.length + 1 + '.') ||
      primary !== '小学' ||
      middle !== '初中' ||
      high !== '高中' ||
      !third
    )
      return null
    rows.push({ dimension, indicator, cells: [definition, first, second, third] })
    i += 8
  }
  return rows.length ? rows : null
}

function blockTag(text, index) {
  if (!index || text === '新时代幼儿园教师职业行为十项准则') return 'h2'
  if (
    /^(?:转自：|来源：|发布时间：|20\d\d-\d\d-\d\d |责任编辑：|【责任编辑|文\/西安报业|极目新闻记者|实习生 |（来源：)/.test(
      text,
    )
  )
    return 'small'
  if (text.length < 48 && /^[一二三四五六七八九十（0-9]/.test(text)) return 'h3'
  return 'p'
}

// Measure a single page at a time, independent of CSS columns and scrollWidth.
export function paginate(article, probe, rect, framework) {
  const bottom = rect.bottom - 1
  const pages = []
  let blocks = []
  let offset = 0
  let cell
  function finish() {
    pages.push({ blocks, end: offset, cell })
    blocks = []
    probe.textContent = ''
  }

  article.forEach((text, index) => {
    if (text.image) {
      // Reserve the space before downloading the image. Never separate it from its caption.
      const figure = document.createElement('figure')
      if (text.caption) {
        const caption = document.createElement('figcaption')
        caption.textContent = text.caption
        figure.appendChild(caption)
      }
      probe.appendChild(figure)
      const displayHeight = Math.min(
        (rect.width * text.height) / text.width,
        rect.height - figure.getBoundingClientRect().height - 2,
      )
      figure.style.paddingTop = displayHeight + 'px'
      if (blocks.length && figure.getBoundingClientRect().bottom > bottom) {
        finish()
        probe.appendChild(figure)
      }
      blocks.push({ photo: { ...text, displayHeight } })
      offset += 1 + (text.caption?.length || 0)
      return
    }
    if (framework) {
      if (blocks.length) finish()
      cell = index
    }
    const tag = framework ? 'p' : blockTag(text, index)
    const node = document.createElement(tag)
    let rest = text
    while (rest) {
      const continued = rest !== text
      node.className = continued ? 'sd-continued' : ''
      node.textContent = rest
      probe.appendChild(node)
      if (node.getBoundingClientRect().bottom <= bottom) {
        blocks.push({ tag, text: rest, continued })
        offset += rest.length
        break
      }

      // Keep headings together. For long paragraphs, find the largest prefix
      // that fits, then carry every remaining character over to the next page.
      const chars = Array.from(rest)
      let low = 0
      let high = tag === 'p' || !blocks.length ? chars.length - 1 : 0
      while (low < high) {
        const mid = Math.ceil((low + high) / 2)
        node.textContent = chars.slice(0, mid).join('')
        if (node.getBoundingClientRect().bottom <= bottom) low = mid
        else high = mid - 1
      }
      while (low > 1 && /^[，。！？；：、）》”]/.test(chars[low])) low--
      if (!low && !blocks.length) low = 1
      if (low) {
        const part = chars.slice(0, low).join('')
        blocks.push({ tag, text: part, continued })
        offset += part.length
        rest = rest.slice(part.length)
      }
      finish()
    }
  })
  if (blocks.length) finish()
  return pages
}
