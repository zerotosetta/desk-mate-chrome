import { COMMON_HANJA } from './hanja-common.ts'
import { EXTENDED_HANJA } from './hanja-library.ts'
import { HANJA_VOCABULARY } from './hanja-vocabulary.ts'

export interface HanjaExample {
  word: string
  hanja: string
  meaning: string
  dictionaryId?: number
}
export interface Hanja {
  character: string
  meaning: string
  reading: string
  description: string
  example: HanjaExample
}

// Original word pairs checked against the National Institute of Korean
// Language's Basic Korean Dictionary. Explanations are project-written.
// Expanded vocabulary uses exact entry IDs or search links; see DAILY_HANJA_SOURCES.txt.
const examples = {
  learning: { word: '학문', hanja: '學問', meaning: '한 분야를 깊이 공부하고 쌓아 가는 지식.', dictionaryId: 84269 },
  reading: { word: '독서', hanja: '讀書', meaning: '책 속의 글을 읽는 일.', dictionaryId: 48896 },
  wellbeing: { word: '심신', hanja: '心身', meaning: '생각과 감정을 담은 마음, 그리고 몸.', dictionaryId: 66153 },
  trust: { word: '신뢰', hanja: '信賴', meaning: '상대를 믿으며 의지하는 것.', dictionaryId: 65729 },
  forest: { word: '산림', hanja: '山林', meaning: '산과 그곳에 우거진 나무들.', dictionaryId: 61759 },
  world: { word: '천지', hanja: '天地', meaning: '위로 펼쳐진 하늘과 아래의 땅.', dictionaryId: 77770 },
  natural: { word: '자연히', hanja: '自然히', meaning: '일부러 애쓰지 않아도 저절로.', dictionaryId: 24789 },
  peace: { word: '평화', hanja: '平和', meaning: '싸움이나 갈등 없이 평온하게 어울리는 상태.', dictionaryId: 71342 },
  life: { word: '생명', hanja: '生命', meaning: '살아 있게 하는 힘과 그 살아 있음.', dictionaryId: 29034 },
  friendship: { word: '우정', hanja: '友情', meaning: '친구를 아끼며 나누는 따뜻한 마음.', dictionaryId: 26662 },
  courage: { word: '용기', hanja: '勇氣', meaning: '두려움을 넘어 씩씩하게 나서는 힘.', dictionaryId: 26629 },
  sincerity: { word: '성실', hanja: '誠實', meaning: '진심을 담아 정성을 다하는 태도.', dictionaryId: 64387 },
  happiness: { word: '행복', hanja: '幸福', meaning: '삶이 기쁘고 만족스럽다고 느끼는 상태.', dictionaryId: 72480 },
  progress: { word: '전진', hanja: '前進', meaning: '앞으로 움직이거나 더 나은 단계로 나아감.', dictionaryId: 74558 },
  time: { word: '시간', hanja: '時間', meaning: '어느 때부터 다른 때까지 이어지는 동안.', dictionaryId: 62841 },
} satisfies Record<string, HanjaExample>

export const DAILY_HANJA: readonly Hanja[] = [
  { character: '學', meaning: '배울', reading: '학', description: '새로운 것을 배우고 익힌다는 뜻이에요.', example: examples.learning },
  { character: '問', meaning: '물을', reading: '문', description: '궁금한 것을 묻는다는 뜻이에요.', example: examples.learning },
  { character: '讀', meaning: '읽을', reading: '독', description: '글을 읽고 내용을 이해한다는 뜻이에요.', example: examples.reading },
  { character: '書', meaning: '글', reading: '서', description: '글이나 책, 글을 쓰는 일을 나타내요.', example: examples.reading },
  { character: '心', meaning: '마음', reading: '심', description: '생각하고 느끼는 마음을 나타내요.', example: examples.wellbeing },
  { character: '身', meaning: '몸', reading: '신', description: '우리의 몸이나 자기 자신을 가리켜요.', example: examples.wellbeing },
  { character: '信', meaning: '믿을', reading: '신', description: '믿음과 서로 지키는 약속을 나타내요.', example: examples.trust },
  { character: '賴', meaning: '힘 입을', reading: '뢰', description: '도움을 받거나 누군가에게 의지한다는 뜻이에요.', example: examples.trust },
  { character: '山', meaning: '메', reading: '산', description: '땅 위로 높이 솟은 산을 나타내요.', example: examples.forest },
  { character: '林', meaning: '수풀', reading: '림', description: '나무들이 함께 자라는 수풀을 나타내요.', example: examples.forest },
  { character: '天', meaning: '하늘', reading: '천', description: '우리 위에 펼쳐진 하늘을 가리켜요.', example: examples.world },
  { character: '地', meaning: '땅', reading: '지', description: '발을 딛고 서 있는 땅을 나타내요.', example: examples.world },
  { character: '自', meaning: '스스로', reading: '자', description: '자기 자신이나 스스로 하는 일을 나타내요.', example: examples.natural },
  { character: '然', meaning: '그럴', reading: '연', description: '그러하다는 뜻으로 상태나 모습을 나타내요.', example: examples.natural },
  { character: '平', meaning: '평평할', reading: '평', description: '고르고 평평함, 또는 평온함을 나타내요.', example: examples.peace },
  { character: '和', meaning: '화목할', reading: '화', description: '서로 잘 어울리고 사이좋게 지낸다는 뜻이에요.', example: examples.peace },
  { character: '生', meaning: '날', reading: '생', description: '태어나고 자라며 살아간다는 뜻이에요.', example: examples.life },
  { character: '命', meaning: '목숨', reading: '명', description: '살아 있는 목숨을 나타내요.', example: examples.life },
  { character: '友', meaning: '벗', reading: '우', description: '가까이 지내는 친구를 가리켜요.', example: examples.friendship },
  { character: '情', meaning: '뜻', reading: '정', description: '마음속의 뜻이나 느끼는 감정을 나타내요.', example: examples.friendship },
  { character: '勇', meaning: '날랠', reading: '용', description: '겁내지 않고 씩씩하게 나서는 모습을 나타내요.', example: examples.courage },
  { character: '氣', meaning: '기운', reading: '기', description: '움직이고 살아가는 힘과 기운을 나타내요.', example: examples.courage },
  { character: '誠', meaning: '정성', reading: '성', description: '거짓 없는 진심과 정성을 나타내요.', example: examples.sincerity },
  { character: '實', meaning: '열매', reading: '실', description: '열매뿐 아니라 참되고 알찬 것을 나타내요.', example: examples.sincerity },
  { character: '幸', meaning: '다행', reading: '행', description: '좋은 일이 생기는 행운을 나타내요.', example: examples.happiness },
  { character: '福', meaning: '복', reading: '복', description: '삶에 찾아오는 좋은 일과 복을 나타내요.', example: examples.happiness },
  { character: '前', meaning: '앞', reading: '전', description: '앞쪽이나 시간상 먼저인 때를 가리켜요.', example: examples.progress },
  { character: '進', meaning: '나아갈', reading: '진', description: '앞으로 움직이거나 발전한다는 뜻이에요.', example: examples.progress },
  { character: '時', meaning: '때', reading: '시', description: '어떤 일이 일어나는 때를 가리켜요.', example: examples.time },
  { character: '間', meaning: '사이', reading: '간', description: '두 곳의 사이, 또는 그동안의 틈을 나타내요.', example: examples.time },
  ...COMMON_HANJA,
  ...EXTENDED_HANJA,
]

// Build once; the daily card can explore related words without any network request.
const vocabularyByCharacter = new Map<string, HanjaExample[]>()
for (const example of HANJA_VOCABULARY) {
  for (const character of new Set(example.hanja)) {
    const words = vocabularyByCharacter.get(character) ?? []
    words.push(example)
    vocabularyByCharacter.set(character, words)
  }
}

export function hanjaExamples(hanja: Hanja): readonly HanjaExample[] {
  const { example } = hanja
  return [example, ...(vocabularyByCharacter.get(hanja.character) ?? []).filter(word =>
    word.word !== example.word || word.hanja !== example.hanja)]
}

export function hanjaDictionaryUrl(example: HanjaExample): string {
  return example.dictionaryId
    ? `https://krdict.korean.go.kr/kor/dicSearch/SearchView?ParaWordNo=${example.dictionaryId}`
    : `https://krdict.korean.go.kr/kor/dicMarinerSearch/search?mainSearchWord=${encodeURIComponent(example.word)}`
}
