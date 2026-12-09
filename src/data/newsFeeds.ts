import type { Feed, FeedId, NewsCategoryId } from '../types.js'

export const NEWS_CATALOG_VERSION = 2
export const NEWS_CATEGORIES: { id: NewsCategoryId; label: string; color: string }[] = [
  { id: 'general', label: '종합', color: '#527658' },
  { id: 'politics', label: '정치', color: '#6f658a' },
  { id: 'economy', label: '경제', color: '#987642' },
  { id: 'society', label: '사회', color: '#74845b' },
  { id: 'world', label: '세계', color: '#627c98' },
  { id: 'tech', label: '테크', color: '#b27a45' },
  { id: 'science', label: '과학', color: '#56868a' },
  { id: 'culture', label: '생활/문화', color: '#98805e' },
  { id: 'entertainment', label: '연예', color: '#a16d86' },
  { id: 'sports', label: '스포츠', color: '#5d8779' },
  { id: 'health', label: '건강', color: '#7d8a50' },
]
const edition = 'hl=ko&gl=KR&ceid=KR:ko'
const topic = (name: string) => `https://news.google.com/rss/headlines/section/topic/${name}?${edition}`
const search = (query: string) => `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&${edition}`
function feed(id: FeedId, categoryId: NewsCategoryId, name: string, url: string, description: string): Feed {
  const category = NEWS_CATEGORIES.find(item => item.id === categoryId)!
  return { id, categoryId, name, category: category.label, color: category.color, url, description }
}

export const FEEDS: Feed[] = [
  // Keep the original IDs so saved articles, read markers and caches remain valid.
  feed('general', 'general', 'Google 뉴스', `https://news.google.com/rss?${edition}`, '국내외 주요 소식을 한눈에'),
  feed('tech', 'tech', 'GeekNews', 'https://feeds.feedburner.com/geeknews-feed', '개발, 기술 그리고 새로운 아이디어'),
  feed('world', 'world', 'BBC World', 'https://feeds.bbci.co.uk/news/world/rss.xml', '세계 곳곳에서 전하는 소식 · 영어'),
  feed('politics', 'politics', 'Google 뉴스 · 정치', search('(정치 OR 국회 OR 정당 OR 대통령) when:3d'), '국회·정당·대통령 관련 소식 · 키워드 모음'),
  feed('economy', 'economy', 'Google 뉴스 · 경제', topic('BUSINESS'), '금융·산업·기업과 경제 흐름'),
  feed('society', 'society', 'Google 뉴스 · 사회', search('(사회 OR 교육 OR 노동 OR 사건사고) when:3d'), '사회·교육·노동·사건사고 소식 · 키워드 모음'),
  feed('google-world', 'world', 'Google 뉴스 · 세계', topic('WORLD'), '한국어로 모아보는 국제 소식'),
  feed('google-tech', 'tech', 'Google 뉴스 · 테크', topic('TECHNOLOGY'), 'IT·디지털·인공지능과 기술 소식'),
  feed('science', 'science', 'Google 뉴스 · 과학', topic('SCIENCE'), '우주·자연·연구와 새로운 발견'),
  feed('culture', 'culture', 'Google 뉴스 · 생활/문화', search('(intitle:문화 OR intitle:여행 OR intitle:공연 OR intitle:전시 OR intitle:문학 OR intitle:요리) when:7d'), '문화·여행·공연·전시·문학·요리 소식 · 제목 키워드 모음'),
  feed('entertainment', 'entertainment', 'Google 뉴스 · 연예', topic('ENTERTAINMENT'), '방송·영화·음악과 연예 소식'),
  feed('sports', 'sports', 'Google 뉴스 · 스포츠', topic('SPORTS'), '국내외 경기와 선수들의 이야기'),
  feed('health', 'health', 'Google 뉴스 · 건강', topic('HEALTH'), '건강·의료·운동과 생활 습관'),
]

export function parseEnabledFeeds(value: unknown, version: unknown): FeedId[] {
  if (!Array.isArray(value)) return FEEDS.map(item => item.id)
  const enabled = FEEDS.filter(item => value.includes(item.id)).map(item => item.id)
  // Expand only the former default. Keep custom selections and explicit opt-outs.
  const formerDefaults = ['general', 'tech', 'world']
  if (version !== NEWS_CATALOG_VERSION && enabled.length === formerDefaults.length && formerDefaults.every(id => enabled.includes(id as FeedId))) return FEEDS.map(item => item.id)
  return enabled
}
