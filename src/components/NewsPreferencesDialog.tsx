import { useState } from 'react'
import { Check, RotateCcw } from 'lucide-react'
import { Dialog } from './Dialog'
import { parseTerms } from '../lib/personalization'
import type { Workspace } from '../hooks/useWorkspace'

export function NewsPreferencesDialog({ workspace, sources, onClose }: { workspace: Workspace; sources: string[]; onClose: () => void }) {
  const preferences = workspace.newsPreferences
  const [interests, setInterests] = useState(preferences.interests.join(', '))
  const [excluded, setExcluded] = useState(preferences.excludedKeywords.join(', '))
  const [publishers, setPublishers] = useState(preferences.excludedSources.join(', '))
  const [hideRead, setHideRead] = useState(preferences.hideRead)
  return <Dialog title="뉴스 맞춤 필터" description="제목·요약에 관심 키워드가 하나라도 있으면 보여주고, 제외 조건에 해당하면 숨깁니다." onClose={onClose}>
    <form className="personal-form" onSubmit={event => { event.preventDefault(); workspace.updateNewsPreferences({ interests: parseTerms(interests), excludedKeywords: parseTerms(excluded), excludedSources: parseTerms(publishers), hideRead }); onClose() }}>
      <label>관심 키워드<input aria-label="관심 키워드" value={interests} maxLength={1800} onChange={event => setInterests(event.target.value)} placeholder="예: AI, React, 디자인" /><small>비워두면 모든 주제 · 쉼표로 구분 · 최대 30개</small></label>
      <label>제외할 키워드<input value={excluded} maxLength={1800} onChange={event => setExcluded(event.target.value)} placeholder="예: 연예, 스포츠" /></label>
      <label>제외할 언론사<input aria-label="제외할 언론사" value={publishers} maxLength={1800} onChange={event => setPublishers(event.target.value)} placeholder="언론사 이름을 쉼표로 구분" /><small>입력한 이름이 포함된 언론사를 제외합니다.</small></label>
      {sources.length > 0 && <div className="source-suggestions"><span>현재 소식의 언론사 · 누르면 제외 목록에 추가</span><div>{sources.slice(0, 16).map(source => <button type="button" key={source} className="filter-button" onClick={() => setPublishers(parseTerms([...parseTerms(publishers), source]).join(', '))}>{source}</button>)}</div></div>}
      <label className="inline-checkbox"><input type="checkbox" checked={hideRead} onChange={event => setHideRead(event.target.checked)} />읽은 기사 숨기기</label>
      <p className="field-hint">키워드는 대소문자 구분 없이 부분 일치로 찾습니다. 저장한 소식에는 필터를 적용하지 않아요.</p>
      <footer className="dialog-footer"><button type="button" className="text-button" onClick={() => { setInterests(''); setExcluded(''); setPublishers(''); setHideRead(false) }}><RotateCcw size={14} />필터 초기화</button><button className="primary-button" type="submit">필터 적용<Check size={15} /></button></footer>
    </form>
  </Dialog>
}
