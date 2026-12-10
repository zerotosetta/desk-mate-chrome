import { useState } from 'react'
import { ArrowRight, ArrowUpRight, BookOpen } from 'lucide-react'
import { hanjaDictionaryUrl, hanjaExamples, type Hanja } from '../data/hanja'
import { useLocalDay } from '../hooks/useLocalDay'
import { dailyHanja } from '../lib/hanja'
import './HanjaPanel.css'

export function HanjaPanel() {
  const today = useLocalDay()
  const hanja = dailyHanja(today)

  return <section className="hanja-panel" aria-labelledby="hanja-title" data-hanja={hanja.character}>
    <div className="section-heading"><div><h2 id="hanja-title"><BookOpen size={20} strokeWidth={1.6} />오늘의 한자<span className="heading-en">A CHARACTER A DAY</span></h2><p>하루 한 글자, 조금씩 넓어지는 말</p></div></div>
    <HanjaCard key={hanja.character} hanja={hanja} today={today} />
  </section>
}

function HanjaCard({ hanja, today }: { hanja: Hanja; today: Date }) {
  const [exampleIndex, setExampleIndex] = useState(0)
  const examples = hanjaExamples(hanja)
  const example = examples[exampleIndex] ?? hanja.example
  const wordReading = Array.from(example.word)[Array.from(example.hanja).indexOf(hanja.character)]
  const otherReading = Array.from(example.word).length === Array.from(example.hanja).length && wordReading !== hanja.reading
  const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`

  return <div className="personal-card hanja-card">
      <div className="hanja-card-top"><span>오늘 만나는 글자</span><time dateTime={date}>{today.getMonth() + 1}월 {today.getDate()}일</time></div>
      <div className="panel-scroll-region hanja-content" role="region" aria-label="한자 풀이" tabIndex={0}>
      <div className="hanja-letter-row">
        <span className="hanja-character" lang="ko" aria-label={`${hanja.character}, ${hanja.meaning} ${hanja.reading}`}>{hanja.character}</span>
        <div className="hanja-definition"><span className="hanja-label">훈 · 음</span><p className="hanja-reading">{hanja.meaning} <strong>{hanja.reading}</strong></p><p className="hanja-description">{hanja.description}</p></div>
      </div>
      <div className="hanja-example">
        <div className="hanja-example-heading"><span className="hanja-label">단어 속에서 만나기</span>{examples.length > 1 && <button type="button" className="hanja-next-example" onClick={() => setExampleIndex(index => (index + 1) % examples.length)} aria-label="다음 한자 예시 단어" title="같은 글자가 들어가는 다른 단어"><span>{exampleIndex + 1} / {examples.length}</span><ArrowRight size={13} aria-hidden="true" /></button>}</div>
        <div aria-live="polite" aria-atomic="true"><p className="hanja-word"><strong>{example.word}</strong><span lang="ko">{example.hanja}</span>{otherReading && <small>여기서는 ‘{wordReading}’</small>}</p><p className="hanja-example-meaning">{example.meaning}</p></div>
      </div>
      </div>
      <div className="hanja-footer"><span>매일 자정에 새 글자</span><a href={hanjaDictionaryUrl(example)} target="_blank" rel="noopener noreferrer" aria-label={`${example.word}, 한국어기초사전에서 보기`}>단어 사전<ArrowUpRight size={13} aria-hidden="true" /></a></div>
    </div>
}
