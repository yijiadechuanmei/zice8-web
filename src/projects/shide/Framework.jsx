export default function Framework({ title, rows, cell, onChange }) {
  const index = Math.floor(cell / 4)
  const active = cell % 4
  const row = rows[index]
  return (
    <header className="sd-framework">
      <h2>{title}</h2>
      <div className="sd-dimension">
        <span>维度{row.dimension}</span>
        <label>
          指标 {index + 1} / {rows.length}
          <select
            aria-label="切换指标"
            value={index}
            onChange={(e) => onChange(Number(e.target.value) * 4 + active)}
          >
            {rows.map(({ indicator }, i) => (
              <option key={indicator} value={i}>
                {indicator}
              </option>
            ))}
          </select>
        </label>
      </div>
      <h3>{row.indicator}</h3>
      <div className="sd-stages" role="group" aria-label="内涵界定及各学段具体要求">
        {['内涵界定', '小学', '初中', '高中'].map((name, i) => (
          <button key={name} aria-pressed={i === active} onClick={() => onChange(index * 4 + i)}>
            {name}
          </button>
        ))}
      </div>
    </header>
  )
}
