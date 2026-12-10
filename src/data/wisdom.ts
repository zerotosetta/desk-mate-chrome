import { ADDITIONAL_WORLD_QUOTES } from './wisdom-quotes.ts'
import { INTERNATIONAL_PROVERBS } from './wisdom-proverbs.ts'
import { EXTENDED_WORLD_QUOTES } from './wisdom-library.ts'
import { EXTENDED_WORLD_PROVERBS } from './wisdom-proverb-library.ts'

export interface Wisdom {
  id: string
  kind: 'quote' | 'proverb'
  text: string
  author: string
  source: string
  sourceUrl?: string
  original?: string
}

// Korean renderings are prepared for this project from the cited historical
// texts, not copied from a modern Korean translation or a quote API database.
const analects = 'https://en.wikisource.org/wiki/The_Chinese_Classics/Volume_1/Confucian_Analects/'
const emerson = 'https://en.wikisource.org/wiki/Essays:_First_Series/Self-Reliance'
const epictetus = 'https://classics.mit.edu/Epictetus/epicench.html'
const meditations = 'https://classics.mit.edu/Antoninus/meditations.'
const tagore = 'https://en.wikisource.org/wiki/Stray_Birds'

const ORIGINAL_WORLD_QUOTES: readonly Wisdom[] = [
  { id: 'confucius-learning', kind: 'quote', text: '배우고 때때로 익히니, 또한 기쁘지 않은가.', author: '공자', source: '논어 · 학이 1', sourceUrl: analects + 'I', original: '學而時習之，不亦說乎。' },
  { id: 'emerson-peace', kind: 'quote', text: '내게 평온을 가져다줄 수 있는 사람은 나 자신이다.', author: '랠프 월도 에머슨', source: '자기 신뢰 · 마지막 문단', sourceUrl: emerson, original: 'Nothing can bring you peace but yourself.' },
  { id: 'epictetus-control', kind: 'quote', text: '우리에게 달린 일이 있고, 달려 있지 않은 일도 있다.', author: '에픽테토스', source: '엥케이리디온 · 1절', sourceUrl: epictetus, original: 'Some things are in our control and others not.' },
  { id: 'aurelius-retreat', kind: 'quote', text: '자기 안으로 물러나 쉬고, 다시 자신을 새롭게 하라.', author: '마르쿠스 아우렐리우스', source: '명상록 · 4권 3절', sourceUrl: meditations + '4.four.html', original: 'Constantly then give to thyself this retreat, and renew thyself;' },
  { id: 'tagore-stars', kind: 'quote', text: '해를 놓쳤다고 눈물 흘리면, 별마저 놓치게 된다.', author: '라빈드라나트 타고르', source: '길 잃은 새 · 6', sourceUrl: tagore, original: 'If you shed tears when you miss the sun, you also miss the stars.' },
  { id: 'tagore-lamp', kind: 'quote', text: '저는 제가 할 수 있는 일을 하겠습니다, 작은 등불이 말했다.', author: '라빈드라나트 타고르', source: '길 잃은 새 · 153, 등불의 답', sourceUrl: tagore, original: '"I shall do what I can, my Master," said the earthen lamp.' },
  { id: 'confucius-renew', kind: 'quote', text: '옛것을 익히며 새것을 알면, 남의 스승이 될 수 있다.', author: '공자', source: '논어 · 위정 11', sourceUrl: analects + 'II', original: '溫故而知新，可以爲師矣。' },
  { id: 'emerson-trust', kind: 'quote', text: '너 자신을 믿어라. 모든 마음은 그 단단한 현에 울린다.', author: '랠프 월도 에머슨', source: '자기 신뢰 · Trust thyself', sourceUrl: emerson, original: 'Trust thyself: every heart vibrates to that iron string.' },
  { id: 'epictetus-judgment', kind: 'quote', text: '우리를 흔드는 것은 사건보다, 그 사건을 바라보는 생각이다.', author: '에픽테토스', source: '엥케이리디온 · 5절', sourceUrl: epictetus, original: 'Men are disturbed, not by things, but by the principles and notions which they form concerning things.' },
  { id: 'aurelius-good-now', kind: 'quote', text: '살아 있는 동안, 그럴 수 있는 동안, 선하게 살아라.', author: '마르쿠스 아우렐리우스', source: '명상록 · 4권 17절', sourceUrl: meditations + '4.four.html', original: 'While thou livest, while it is in thy power, be good.' },
  { id: 'tagore-petals', kind: 'quote', text: '꽃잎을 따 모은다고 꽃의 아름다움까지 모을 수는 없다.', author: '라빈드라나트 타고르', source: '길 잃은 새 · 154', sourceUrl: tagore, original: 'By plucking her petals you do not gather the beauty of the flower.' },
  { id: 'tagore-night', kind: 'quote', text: '밤은 남몰래 꽃을 피우고, 감사는 낮이 받도록 내어 준다.', author: '라빈드라나트 타고르', source: '길 잃은 새 · 157', sourceUrl: tagore, original: 'The night opens the flowers in secret and allows the day to get thanks.' },
  { id: 'confucius-knowledge', kind: 'quote', text: '아는 것을 안다 하고, 모르는 것을 모른다 하는 것이 앎이다.', author: '공자', source: '논어 · 위정 17', sourceUrl: analects + 'II', original: '知之爲知之，不知爲不知，是知也。' },
  { id: 'emerson-yourself', kind: 'quote', text: '자기 자신으로 살아가라. 남을 흉내 내지 말라.', author: '랠프 월도 에머슨', source: '자기 신뢰 · Insist on yourself', sourceUrl: emerson, original: 'Insist on yourself; never imitate.' },
  { id: 'epictetus-events', kind: 'quote', text: '일이 뜻대로 되기만 바라지 말고, 일어나는 일을 받아들여라.', author: '에픽테토스', source: '엥케이리디온 · 8절', sourceUrl: epictetus, original: "Don't demand that things happen as you wish, but wish that they happen as they do happen, and you will go on well." },
  { id: 'aurelius-response', kind: 'quote', text: '가장 좋은 복수는 나를 해친 사람과 같은 사람이 되지 않는 것이다.', author: '마르쿠스 아우렐리우스', source: '명상록 · 6권 6절', sourceUrl: meditations + '6.six.html', original: 'The best way of avenging thyself is not to become like the wrong doer.' },
  { id: 'tagore-silence', kind: 'quote', text: '침묵은 잠든 새를 품는 둥지처럼 너의 목소리를 품으리라.', author: '라빈드라나트 타고르', source: '길 잃은 새 · 155', sourceUrl: tagore, original: 'Silence will carry your voice like the nest that holds the sleeping birds.' },
  { id: 'tagore-still-hour', kind: 'quote', text: '이 고요한 시간에 마음의 그릇을 담그니, 사랑으로 가득 찼다.', author: '라빈드라나트 타고르', source: '길 잃은 새 · 170', sourceUrl: tagore, original: 'I have dipped the vessel of my heart into this silent hour; it has filled with love.' },
  { id: 'confucius-teachers', kind: 'quote', text: '셋이 함께 걸으면, 그 가운데 반드시 나의 스승이 있다.', author: '공자', source: '논어 · 술이, 三人行', sourceUrl: analects + 'VII', original: '三人行，必有我師焉。' },
  { id: 'emerson-best', kind: 'quote', text: '마음을 다해 최선을 다한 사람은 홀가분하고 기쁘다.', author: '랠프 월도 에머슨', source: '자기 신뢰 · A man is relieved and gay', sourceUrl: emerson, original: 'A man is relieved and gay when he has put his heart into his work and done his best;' },
  { id: 'epictetus-ability', kind: 'quote', text: '어떤 일이 생기면, 그 일을 다룰 힘이 내게 무엇인지 물어라.', author: '에픽테토스', source: '엥케이리디온 · 10절', sourceUrl: epictetus, original: 'With every accident, ask yourself what abilities you have for making a proper use of it.' },
  { id: 'aurelius-be-good', kind: 'quote', text: '좋은 사람이 어떠해야 하는지 말하기보다, 그런 사람이 되어라.', author: '마르쿠스 아우렐리우스', source: '명상록 · 10권 16절', sourceUrl: meditations + '10.ten.html', original: 'No longer talk at all about the kind of man that a good man ought to be, but be such.' },
  { id: 'tagore-calm-heart', kind: 'quote', text: '마음아, 고요히 있어라. 세상이 너에게 오는 길을 찾게 하라.', author: '라빈드라나트 타고르', source: '길 잃은 새 · 190', sourceUrl: tagore, original: 'Sit still my heart, do not raise your dust. Let the world find its way to you.' },
  { id: 'tagore-truth', kind: 'quote', text: '작은 진실은 말이 분명하고, 큰 진실은 침묵이 깊다.', author: '라빈드라나트 타고르', source: '길 잃은 새 · 176', sourceUrl: tagore, original: 'The small truth has words that are clear; the great truth has great silence.' },
  { id: 'confucius-understanding', kind: 'quote', text: '남이 나를 몰라줌보다, 내가 남을 알지 못함을 걱정하라.', author: '공자', source: '논어 · 학이 16', sourceUrl: analects + 'I', original: '不患人之不己知，患不知人也。' },
  { id: 'emerson-heart', kind: 'quote', text: '삶의 소박하고 고결한 자리에 머물며, 자신의 마음을 따르라.', author: '랠프 월도 에머슨', source: '자기 신뢰 · Abide in the simple', sourceUrl: emerson, original: 'Abide in the simple and noble regions of thy life, obey thy heart,' },
  { id: 'epictetus-banquet', kind: 'quote', text: '인생을 잔치처럼 대하라. 네 몫이 오면 알맞게 받아라.', author: '에픽테토스', source: '엥케이리디온 · 15절', sourceUrl: epictetus, original: 'Remember that you must behave in life as at a dinner party. Is anything brought around to you? Put out your hand and take your share with moderation.' },
  { id: 'aurelius-honesty', kind: 'quote', text: '옳지 않으면 하지 말고, 참이 아니면 말하지 말라.', author: '마르쿠스 아우렐리우스', source: '명상록 · 12권 17절', sourceUrl: meditations + '12.twelve.html', original: 'If it is not right, do not do it: if it is not true, do not say it.' },
  { id: 'tagore-mistakes', kind: 'quote', text: '진실의 물줄기는 실수라는 물길을 따라 흐른다.', author: '라빈드라나트 타고르', source: '길 잃은 새 · 243', sourceUrl: tagore, original: 'The stream of truth flows through its channels of mistakes.' },
  { id: 'tagore-movement', kind: 'quote', text: '마음아, 바람과 물을 타는 배처럼 세상의 움직임에서 아름다움을 찾아라.', author: '라빈드라나트 타고르', source: '길 잃은 새 · 255', sourceUrl: tagore, original: 'Find your beauty, my heart, from the world’s movement, like the boat that has the grace of the wind and the water.' },
]

// Traditional sayings only; no dictionary definitions or database export.
export const KOREAN_PROVERBS: readonly Wisdom[] = [
  ['first-step', '천 리 길도 한 걸음부터.'],
  ['beginning', '시작이 반이다.'],
  ['small-things', '티끌 모아 태산.'],
  ['together', '백지장도 맞들면 낫다.'],
  ['stone-bridge', '돌다리도 두들겨 보고 건너라.'],
  ['kind-words', '가는 말이 고와야 오는 말이 곱다.'],
  ['one-word', '말 한마디에 천 냥 빚도 갚는다.'],
  ['careful-words', '낮말은 새가 듣고 밤말은 쥐가 듣는다.'],
  ['effort', '공든 탑이 무너지랴.'],
  ['beads', '구슬이 서 말이라도 꿰어야 보배.'],
  ['seeds', '콩 심은 데 콩 나고 팥 심은 데 팥 난다.'],
  ['harvest', '뿌린 대로 거둔다.'],
  ['one-well', '우물을 파도 한 우물을 파라.'],
  ['rolling-stone', '구르는 돌에는 이끼가 끼지 않는다.'],
  ['lamp', '등잔 밑이 어둡다.'],
  ['known-road', '아는 길도 물어 가라.'],
  ['slow-down', '급할수록 돌아가라.'],
  ['learning', '서당 개 삼 년이면 풍월을 읊는다.'],
  ['stay-calm', '호랑이에게 물려 가도 정신만 차리면 산다.'],
  ['after-hardship', '고생 끝에 낙이 온다.'],
  ['smile', '웃는 낯에 침 못 뱉는다.'],
  ['reputation', '호랑이는 죽어서 가죽을 남기고 사람은 죽어서 이름을 남긴다.'],
  ['habits', '세 살 버릇 여든까지 간다.'],
  ['mistakes', '원숭이도 나무에서 떨어진다.'],
  ['two-hands', '손바닥도 마주쳐야 소리가 난다.'],
  ['take-a-break', '금강산도 식후경.'],
  ['good-rice-cake', '보기 좋은 떡이 먹기도 좋다.'],
  ['small-pepper', '작은 고추가 맵다.'],
  ['empty-cart', '빈 수레가 요란하다.'],
  ['sincerity', '지성이면 감천이다.'],
].map(([id, text]) => ({ id: `proverb-${id}`, kind: 'proverb', text: text!, author: '한국 속담', source: '전승 속담' }))

// Keep every entry when collections grow at different rates. IDs remain stable
// for saved bookmarks; fresh and existing entries share the daily rotation.
export function interleaveWisdom(...collections: readonly (readonly Wisdom[])[]): Wisdom[] {
  const length = Math.max(0, ...collections.map(collection => collection.length))
  return Array.from({ length }, (_, index) => collections.flatMap(collection => {
    const item = collection[index]
    return item ? [item] : []
  })).flat()
}

// Space each author/language across the full cycle, even when group sizes differ.
// Keep the original opening item and all bookmark IDs stable.
function spreadByAuthor(collection: readonly Wisdom[]): Wisdom[] {
  const first = collection[0]
  if (!first) return []
  const groups = new Map<string, Wisdom[]>()
  for (const item of collection.slice(1)) {
    const group = groups.get(item.author) ?? []
    group.push(item)
    groups.set(item.author, group)
  }
  const spaced = [...groups.values()].flatMap(group => group.map((item, index) => ({
    item, position: (index + 0.5) / group.length,
  }))).sort((a, b) => a.position - b.position)
  return [first, ...spaced.map(({ item }) => item)]
}

export const WORLD_QUOTES: readonly Wisdom[] = spreadByAuthor([...ORIGINAL_WORLD_QUOTES, ...ADDITIONAL_WORLD_QUOTES, ...EXTENDED_WORLD_QUOTES])
export const WORLD_PROVERBS: readonly Wisdom[] = spreadByAuthor([...KOREAN_PROVERBS, ...INTERNATIONAL_PROVERBS, ...EXTENDED_WORLD_PROVERBS])
