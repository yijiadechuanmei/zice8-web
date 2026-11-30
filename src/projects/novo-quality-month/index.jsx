/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState } from 'react'
import DesignStage from '../../shared/components/DesignStage'
import { useWechatAuth } from '../../shared/hooks/useWechatAuth'
import { useWechatShare } from '../../shared/hooks/useWechatShare'
import { trackEvent, trackPageView } from '../../shared/analytics'
import { answerNovoQualityMonth, finishNovoQualityMonth, getNovoQualityMonthPublicConfig, getNovoQualityMonthState, startNovoQualityMonth } from './api'
import './styles.css'

const ASSET_BASE = `${import.meta.env.VITE_OSS_BASE_URL || 'https://assets.zice8.com'}/novo_quality_month/nnqm26`
const asset = (name) => `${ASSET_BASE}/${name}.png`
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']
const BUTTON_SIZES = {
  'btn-home-go': [366, 109],
  'btn-participant-rules': [330, 109],
  'btn-rules-start': [331, 110],
  'btn-quiz-confirm': [330, 110],
  'btn-quiz-next': [330, 110],
  'btn-quiz-finish': [288, 110],
}
const RULES = [
  '每人每周限答题1次。',
  '每周从题库随机抽取5道题目：单选题3道、判断题1道、多选题1道。',
  '单选题：答对得20分，答错不得分。',
  '判断题：答对得20分，答错不得分。',
  '多选题：全部选对得20分；少选得10分；错选、多选不得分。',
  '5道题目得分累加，即为最终得分。',
  '最终得分≥70分，判定为合格。',
  '本次质量月共开展4轮答题，每轮主题不同。4轮全部参与且每轮成绩均≥70分，可额外参与礼品奖励。',
]

function Art({ name, className = '', style = {} }) {
  return <img className={`nqm-art ${className}`} style={style} src={asset(name)} alt="" draggable="false" />
}

function ArtButton({ name, label, onClick, disabled = false, className = '' }) {
  const [width, height] = BUTTON_SIZES[name]
  return <button className={`nqm-art-button ${className}`} style={{ width, height }} type="button" aria-label={label} onClick={onClick} disabled={disabled}>
    <img src={asset(name)} alt="" draggable="false" />
  </button>
}

function createPreview(phase) {
  const question = { id: '1', type: 'single', title: 'AI最适合辅助以下哪项工作？', options: ['独立批放行', 'CAPA趋势分析', 'QA审批签字', '最终偏差结论'] }
  const answer = { questionId: '1', selectedOptions: [phase === 'wrong' ? 2 : 1], correctOptions: [1], isCorrect: phase !== 'wrong', points: phase === 'wrong' ? 0 : 20 }
  return { activity: { title: '诺和诺德 2026年质量月', activityKey: 'nnqm26' }, currentWeek: 1, totalWeeks: 4, weekTitle: 'GDP 达人，AI 小助手', phase: ['quiz', 'correct', 'wrong'].includes(phase) ? 'quiz' : phase === 'result' ? 'result' : 'home', attemptId: 'preview', questions: [question, question, question, { ...question, type: 'judge' }, { ...question, type: 'multi' }], answers: ['correct', 'wrong', 'result'].includes(phase) ? [answer] : [], totalQuestions: 5, score: 80, passed: true, profile: { initials: 'NN', area: 'STJ' } }
}

export default function NovoQualityMonthProject({ routeParams }) {
  const activityKey = routeParams?.activityKey || 'nnqm26'
  const preview = import.meta.env.DEV ? new URLSearchParams(window.location.search).get('preview') : ''
  const [publicConfig, setPublicConfig] = useState(null)
  const [state, setState] = useState(() => preview ? createPreview(preview) : null)
  const [scene, setScene] = useState(() => ['form', 'rules'].includes(preview) ? preview : '')
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState([])
  const [profile, setProfile] = useState({ initials: '', area: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const { authReady, blockedMessage } = useWechatAuth(activityKey, publicConfig)
  useWechatShare(activityKey, publicConfig)

  useEffect(() => {
    if (preview) return undefined
    let active = true
    getNovoQualityMonthPublicConfig(activityKey).then((data) => { if (active) setPublicConfig(data) }).catch((err) => { if (active) setError(err.message || '活动加载失败') })
    return () => { active = false }
  }, [activityKey, preview])

  useEffect(() => {
    if (!authReady || preview) return undefined
    let active = true
    getNovoQualityMonthState(activityKey).then((data) => {
      if (!active) return
      setState(data)
      setProfile(data.profile || { initials: '', area: '' })
      setIndex(nextQuestionIndex(data))
    }).catch((err) => { if (active) setError(err.message || '答题状态加载失败') })
    return () => { active = false }
  }, [activityKey, authReady, preview])

  useEffect(() => { if (blockedMessage) setError(blockedMessage) }, [blockedMessage])
  useEffect(() => { document.title = publicConfig?.title || '诺和诺德 2026年质量月' }, [publicConfig])
  useEffect(() => { if (authReady && !preview) trackPageView(activityKey, '/novo-quality-month', { activityType: 'novo_quality_month' }) }, [activityKey, authReady, preview])

  const question = state?.questions?.[index]
  const feedback = state?.answers?.find((answer) => answer.questionId === question?.id)
  const visibleScene = scene || state?.phase || 'loading'
  const hasSavedProfile = Boolean(state?.profile?.initials?.trim() && state?.profile?.area?.trim())

  function choose(optionIndex) {
    if (feedback) return
    setSelected((current) => question.type === 'multi'
      ? current.includes(optionIndex) ? current.filter((item) => item !== optionIndex) : [...current, optionIndex]
      : [optionIndex])
  }

  async function confirmAnswer() {
    if (!question || selected.length === 0 || busy || feedback) return
    setBusy(true); setError('')
    try {
      const answer = preview
        ? { questionId: question.id, selectedOptions: selected, correctOptions: [1], isCorrect: selected.length === 1 && selected[0] === 1, points: selected.length === 1 && selected[0] === 1 ? 20 : 0 }
        : await answerNovoQualityMonth(activityKey, state.attemptId, question.id, selected)
      setState((current) => ({ ...current, answers: [...(current.answers || []), answer] }))
    } catch (err) { setError(err.message || '提交答案失败') } finally { setBusy(false) }
  }

  async function nextQuestion() {
    if (!feedback || busy) return
    if (index < state.questions.length - 1) { setIndex(index + 1); setSelected([]); return }
    setBusy(true); setError('')
    try {
      const result = preview ? { ...state, phase: 'result', score: 80, passed: true } : await finishNovoQualityMonth(activityKey, state.attemptId)
      setState(result); setScene('')
      if (!preview) trackEvent({ activityKey, eventType: 'novo_quality_month_finish', page: '/novo-quality-month', extra: { weekNo: result.currentWeek, score: result.score } })
    } catch (err) { setError(err.message || '结束答题失败') } finally { setBusy(false) }
  }

  async function start() {
    if (!profile.initials.trim() || !profile.area.trim()) { setError('请填写 Initial 和 Area'); setScene('form'); return }
    if (busy) return
    setBusy(true); setError('')
    try {
      const next = preview ? { ...createPreview('quiz'), profile } : await startNovoQualityMonth(activityKey, profile)
      setState(next); setScene(''); setIndex(nextQuestionIndex(next)); setSelected([])
      if (!preview) trackEvent({ activityKey, eventType: 'novo_quality_month_start', page: '/novo-quality-month', extra: { weekNo: next.currentWeek } })
    } catch (err) { setError(err.message || '开始答题失败') } finally { setBusy(false) }
  }

  function closeResult() {
    if (window.WeixinJSBridge?.call) window.WeixinJSBridge.call('closeWindow')
    else window.close()
  }

  return <main className="nqm-shell">
    <div className="nqm-viewport">
      <DesignStage width={751} height={1625} className="nqm-stage">
        <Art name="bg-shared" className="nqm-background" />
        {visibleScene === 'loading' ? <p className="nqm-loading">{error || '正在加载质量月答题…'}</p> : null}
        {visibleScene === 'home' ? <>
          <Art name="home-title-quality-month" className="nqm-home-title" />
          <Art name="home-ai-helper-card" className="nqm-home-card" />
          {state?.currentWeek > 1 ? <div className="nqm-home-card-current"><strong>第{state.currentWeek}周</strong><span>{state.weekTitle}</span></div> : null}
          <ArtButton name="btn-home-go" label="进入活动" onClick={() => { setScene(hasSavedProfile ? 'rules' : 'form'); setError('') }} />
        </> : null}
        {visibleScene === 'form' ? <>
          <div className="nqm-form-illustration">
            <Art name="participant-info-fields" />
            <input aria-label="Initial" autoComplete="off" maxLength={80} value={profile.initials} onChange={(event) => setProfile((current) => ({ ...current, initials: event.target.value }))} />
            <input aria-label="Area" autoComplete="off" maxLength={100} value={profile.area} onChange={(event) => setProfile((current) => ({ ...current, area: event.target.value }))} />
          </div>
          <ArtButton name="btn-participant-rules" label="查看答题规则" onClick={() => { if (!profile.initials.trim() || !profile.area.trim()) { setError('请填写 Initial 和 Area'); return }; setScene('rules'); setError('') }} />
        </> : null}
        {visibleScene === 'rules' ? <>
          <Art name="rules-heading-rays" className="nqm-heading-rays" />
          <Art name="rules-heading" className="nqm-rules-heading" />
          <Art name="rules-content" className="nqm-rules-art" />
          <ol className="nqm-rules-accessible">{RULES.map((rule) => <li key={rule}>{rule}</li>)}</ol>
          <ArtButton name="btn-rules-start" label="开始答题" onClick={start} disabled={busy} />
        </> : null}
        {visibleScene === 'quiz' && question ? <>
          <Art name="quiz-heading-rays" className="nqm-heading-rays" />
          <h1 className="nqm-question-number">第{index + 1}题</h1>
          <section className={`nqm-question ${question.title.length + question.options.join('').length > 240 ? 'nqm-question--dense' : ''}`}>
            <h2><span>【{question.type === 'multi' ? '多选' : question.type === 'judge' ? '判断' : '单选'}】</span>{question.title}</h2>
            <div className="nqm-options" role={question.type === 'multi' ? 'group' : 'radiogroup'} aria-label={question.title}>
              {question.options.map((option, optionIndex) => {
                const picked = (feedback?.selectedOptions || selected).includes(optionIndex)
                const correct = feedback?.correctOptions?.includes(optionIndex)
                return <button key={`${question.id}-${optionIndex}`} type="button" role={question.type === 'multi' ? 'checkbox' : 'radio'} aria-checked={picked} disabled={Boolean(feedback)} className={`${picked ? 'is-picked' : ''} ${feedback && correct ? 'is-correct' : ''} ${feedback && picked && !correct ? 'is-wrong' : ''}`} onClick={() => choose(optionIndex)}>
                  {feedback && correct ? <span className="nqm-correct-answer-label">【正确答案】</span> : null}
                  <span className="nqm-option-letter">{LETTERS[optionIndex]}、</span>{option}
                </button>
              })}
            </div>
          </section>
          {feedback ? <Art name={feedback.isCorrect ? 'quiz-stamp-correct' : 'quiz-stamp-incorrect'} className="nqm-stamp" /> : null}
          <ArtButton name={!feedback ? 'btn-quiz-confirm' : index === state.questions.length - 1 ? 'btn-quiz-finish' : 'btn-quiz-next'} label={!feedback ? '确认答案' : index === state.questions.length - 1 ? '结束答题' : '下一题'} onClick={feedback ? nextQuestion : confirmAnswer} disabled={busy || (!feedback && selected.length === 0)} />
        </> : null}
        {visibleScene === 'result' ? <>
          <div className="nqm-result-score"><Art name="result-final-score-field" /><strong>{state?.score ?? 0}</strong></div>
          {state?.currentWeek < 4 ? <Art name="result-next-week-message" className="nqm-next-week" /> : <p className="nqm-finish-message">感谢参与质量月答题</p>}
          <ArtButton name="btn-quiz-finish" label="结束" onClick={closeResult} />
        </> : null}
        {error && visibleScene !== 'loading' ? <p className="nqm-error" role="alert">{error}</p> : null}
      </DesignStage>
    </div>
  </main>
}

function nextQuestionIndex(state) {
  const questions = state?.questions || []
  const firstUnanswered = questions.findIndex((question) => !state.answers?.some((answer) => answer.questionId === question.id))
  return firstUnanswered < 0 ? Math.max(0, questions.length - 1) : firstUnanswered
}
