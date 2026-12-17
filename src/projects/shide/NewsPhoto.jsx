import { useState } from 'react'
import ImageViewer from 'antd-mobile/es/components/image-viewer'

const NEWS_ASSET_BASE = 'https://assets.zice8.com/shide/jn26/news/'

export default function NewsPhoto({ photo, onZoom }) {
  const [failed, setFailed] = useState(false)
  const src = NEWS_ASSET_BASE + encodeURIComponent(photo.image)
  return (
    <figure>
      <button
        className="sd-photo"
        style={{ height: photo.displayHeight }}
        onClick={() => (failed ? setFailed(false) : onZoom(src))}
        aria-label={failed ? '重新加载图片' : '放大查看' + (photo.caption || '新闻配图')}
      >
        {failed ? (
          '图片加载失败，点击重试'
        ) : (
          <>
            <img src={src} alt={photo.caption || '教学新闻配图'} onError={() => setFailed(true)} />
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="10" cy="10" r="7" />
              <path d="M15 15l6 6M7 10h6M10 7v6" />
            </svg>
          </>
        )}
      </button>
      {photo.caption && <figcaption>{photo.caption}</figcaption>}
    </figure>
  )
}

export function PhotoViewer({ src, onClose }) {
  return (
    <ImageViewer
      visible
      image={src}
      maxZoom={6}
      onClose={onClose}
      renderFooter={() => (
        <div className="sd-photo-footer">
          双指缩放查看细节
          <button onClick={onClose}>关闭</button>
        </div>
      )}
    />
  )
}

export function NewsCard({ article, onRead }) {
  const cover = article.article.find((item) => item.image)
  return (
    <button className={'sd-news-card sd-paper' + (cover ? ' sd-with-cover' : '')} onClick={onRead}>
      {cover && <img alt="" src={NEWS_ASSET_BASE + encodeURIComponent(cover.image)} />}
      <span className="sd-news-label">AI辅助教学新闻</span>
      <strong>{article.title}</strong>
      <span className="sd-news-link">
        阅读全文 <span aria-hidden="true">›</span>
      </span>
    </button>
  )
}
