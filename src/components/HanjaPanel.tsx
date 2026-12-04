import { ArrowUpRight, BookOpen } from 'lucide-react'
import { hanjaDictionaryUrl } from '../data/hanja'
import { useLocalDay } from '../hooks/useLocalDay'
import { dailyHanja } from '../lib/hanja'
import './HanjaPanel.css'

export function HanjaPanel() {
  const today = useLocalDay()
  const hanja = dailyHanja(today)
  const { example } = hanja
  const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`

  return <section className="hanja-panel" aria-labelledby="hanja-title" data-hanja={hanja.character}>
    <div className="section-heading"><div><h2 id="hanja-title"><BookOpen size={20} strokeWidth={1.6} />오늘의 한자<span className="heading-en">A CHARACTER A DAY</span></h2><p>하루 한 글자, 조금씩 넓어지는 말</p></div></div>
    <div className="personal-card hanja-card">
      <div className="hanja-card-top"><span>오늘 만나는 글자</span><time dateTime={date}>{today.getMonth() + 1}월 {today.getDate()}일</time></div>
      <div className="hanja-letter-row">
        <span className="hanja-character" lang="ko" aria-label={`${hanja.character}, ${hanja.meaning} ${hanja.reading}`}>{hanja.character}</span>
        <div className="hanja-definition"><span className="hanja-label">훈 · 음</span><p className="hanja-reading">{hanja.meaning} <strong>{hanja.reading}</strong></p><p className="hanja-description">{hanja.description}</p></div>
      </div>
      <div className="hanja-example"><span className="hanja-label">단어 속에서 만나기</span><p className="hanja-word"><strong>{example.word}</strong><span lang="ko">{example.hanja}</span></p><p className="hanja-example-meaning">{example.meaning}</p></div>
      <div className="hanja-footer"><span>매일 자정에 새 글자</span><a href={hanjaDictionaryUrl(example)} target="_blank" rel="noopener noreferrer" aria-label={`${example.word}, 한국어기초사전에서 보기`}>단어 사전<ArrowUpRight size={13} aria-hidden="true" /></a></div>
    </div>
  </section>
}
