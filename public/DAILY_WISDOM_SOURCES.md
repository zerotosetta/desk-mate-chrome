# 오늘의 한 문장: 데이터와 출처

데이터판: 2026-12-10 · 세계 명언 365개(작가 21명과 《법구경》) / 한국 속담 120개 + 8개 해외 언어권 속담 245개.

앱에는 선별한 문장 730개를 포함하며 새 탭을 열 때 명언 API를 호출하지 않습니다. 사용자의 현지 날짜에 따라 명언과 속담을 하루씩 번갈아 표시합니다. 한 문장은 730일 뒤에 다시 돌아옵니다. 인터넷 연결, 계정, 저장소 쓰기가 필요하지 않습니다. 기존 문장의 ID를 유지하여 저장한 북마크도 계속 표시합니다. 업데이트로 순환 순서는 확장됩니다. 작가·전승 언어별 항목이 순환 전체에 고르게 배치되도록 순서를 정합니다.

## 세계 명언

한국어 문장은 아래의 고전 본문과 역사적 영어 번역을 참고해 프로젝트에서 새로 옮긴 짧은 발췌·의역입니다. 현대 한국어 번역서나 명언 서비스의 번역 DB를 복사하지 않았습니다. 작가, 작품·절, 참고 원문, URL은 `src/data/wisdom.ts`와 `src/data/wisdom-quotes.ts`, `src/data/wisdom-library.ts`의 각 항목에 함께 보관합니다. 소설·희곡의 대사는 작품과 화자를 함께 기록하며, 작가 개인의 발언으로 단정하지 않습니다. 화면에서는 작가 이름을 눌러 원문을 열 수 있습니다.

- 공자, **논어** 5개. 중국어 원문과 James Legge의 역사적 영어 번역을 대조했습니다. [학이](https://en.wikisource.org/wiki/The_Chinese_Classics/Volume_1/Confucian_Analects/I), [위정](https://en.wikisource.org/wiki/The_Chinese_Classics/Volume_1/Confucian_Analects/II), [술이](https://en.wikisource.org/wiki/The_Chinese_Classics/Volume_1/Confucian_Analects/VII). 술이의 장 번호는 판본에 따라 달라 `三人行`으로 식별합니다.
- 랠프 월도 에머슨, **Self-Reliance / 자기 신뢰**(1841) 5개. [본문](https://en.wikisource.org/wiki/Essays:_First_Series/Self-Reliance).
- 에픽테토스, **Enchiridion / 엥케이리디온** 5개. Elizabeth Carter 번역으로 표기된 Internet Classics Archive의 1·5·8·10·15절을 참고했습니다. [본문](https://classics.mit.edu/Epictetus/epicench.html).
- 마르쿠스 아우렐리우스, **Meditations / 명상록** 5개. George Long의 역사적 영어 번역, 4.3·4.17·6.6·10.16·12.17. [4권](https://classics.mit.edu/Antoninus/meditations.4.four.html), [6권](https://classics.mit.edu/Antoninus/meditations.6.six.html), [10권](https://classics.mit.edu/Antoninus/meditations.10.ten.html), [12권](https://classics.mit.edu/Antoninus/meditations.12.twelve.html).
- 라빈드라나트 타고르, **Stray Birds / 길 잃은 새**(1916) 10개. 저자의 영어판 6·153·154·155·157·170·176·190·243·255번을 참고했습니다. [본문과 1916년 판본](https://en.wikisource.org/wiki/Stray_Birds). 153번은 해와 등불의 대화 중 등불의 답을 발췌했습니다.

- 노자, **도덕경** 10개. James Legge의 역사적 영어 번역에서 8·9·15·33·63·64·67장을 참고했습니다. [판본](https://www.gutenberg.org/ebooks/216).
- 벤저민 프랭클린, **The Way to Wealth / 부에 이르는 길** 10개. 시간, 꾸준함, 여유와 작은 부주의에 관한 문장을 선별했습니다. [판본](https://www.gutenberg.org/ebooks/43855).
- 헨리 데이비드 소로, **Walden / 월든** 10개. 「경제」, 「어디서 무엇을 위해 살았는가」, 「결론」의 짧은 구절. [판본](https://www.gutenberg.org/ebooks/205).
- 프랜시스 베이컨, **Essays / 수상록** 5개. 「학문에 관하여」, 「역경에 관하여」, 「의식과 예절에 관하여」. [판본](https://www.gutenberg.org/ebooks/575).
- 제인 오스틴, **Pride and Prejudice / 오만과 편견** 5개. 31·36·45·54·58장. [판본](https://www.gutenberg.org/ebooks/1342).
- 조지 엘리엇, **Middlemarch / 미들마치** 5개. 44·72장과 피날레. [판본](https://www.gutenberg.org/ebooks/145).
- 윌리엄 셰익스피어, **햄릿·자에는 자로·베니스의 상인·뜻대로 하세요** 5개. 작품·막·장과 화자를 각 항목에 기록했습니다. [판본](https://www.gutenberg.org/ebooks/100).
- 샬럿 브론테, **Jane Eyre / 제인 에어** 5개. 6·23·27·34장. [판본](https://www.gutenberg.org/ebooks/1260).
- 제임스 앨런, **As a Man Thinketh** 5개. 생각, 목적, 평온과 꿈에 관한 문장. [판본](https://www.gutenberg.org/ebooks/4507).

### 추가한 고전 발췌 275개

앞서 확보한 명언 90개에 다음 275개를 더했습니다. 아래 수량은 이번 추가분이며 타고르·명상록·에픽테토스·도덕경은 앞선 항목과 함께 순환합니다.

- 타고르, **Stray Birds** 50개 추가, 총 60개. [저자의 영어판](https://www.gutenberg.org/ebooks/6524).
- **Dhammapada / 법구경** 35개. F. Max Müller의 역사적 영어 번역. [판본](https://www.gutenberg.org/ebooks/2017).
- 칼릴 지브란, **The Prophet / 예언자** 35개. [1923년 영어판](https://www.gutenberg.org/ebooks/58585).
- 마르쿠스 아우렐리우스, **명상록** 30개 추가, 총 35개. 추가분은 Meric Casaubon의 역사적 영어 번역을 따르며 George Long 판과 절 번호를 혼용하지 않습니다. [판본](https://www.gutenberg.org/ebooks/2680).
- 에픽테토스, **The Golden Sayings of Epictetus** 25개 추가, 총 30개. Hastings Crossley의 역사적 영어 번역과 해당 격언 번호를 대조했습니다. [판본](https://www.gutenberg.org/ebooks/871).
- 미셸 드 몽테뉴, **수상록** 20개. Charles Cotton 번역·W. C. Hazlitt 편집판. [판본](https://www.gutenberg.org/ebooks/3600).
- 메리 울스턴크래프트, **여성의 권리 옹호** 10개. [판본](https://www.gutenberg.org/ebooks/3420).
- 로버트 루이스 스티븐슨, **Virginibus Puerisque and Other Papers** 10개. [판본](https://www.gutenberg.org/ebooks/386).
- 루이자 메이 올컷, **작은 아씨들** 10개. 대사와 서술을 구분했습니다. [판본](https://www.gutenberg.org/ebooks/514).
- 루이스 캐럴, **이상한 나라의 앨리스** 5개. 대사의 화자를 함께 기록했습니다. [판본](https://www.gutenberg.org/ebooks/11).
- 월트 휘트먼, **Leaves of Grass / 풀잎** 15개. 각 시의 제목과 짧은 발췌를 보관합니다. [판본](https://www.gutenberg.org/ebooks/1322).
- 노자, **도덕경** 30개 추가, 총 40개. James Legge의 역사적 영어 번역. [판본](https://www.gutenberg.org/ebooks/216).

추가한 275개는 모두 해당 역사적 판본의 본문과 대조했습니다. 짧게 옮긴 문장이나 문맥을 함께 옮긴 구절은 출처에 발췌·의역을 표시합니다. 작품 속 발언의 맥락과 사상은 오늘날의 조언과 다를 수 있습니다.

앞서 추가한 60개의 참고 원문은 위 판본의 본문에 있는지 대조했습니다. 역사적 작품의 짧은 본문만 참고합니다. 웹사이트의 편집 해설·현대 번역·이미지·전자책 전체를 배포하지 않습니다. 출처 사이트가 이 확장 프로그램을 보증하거나 제휴한다는 의미가 아닙니다.

## 한국 속담

한국어에서 널리 쓰이는 전승 속담 120개를 직접 선정했습니다. 띄어쓰기와 문장부호를 화면에 맞게 정리했으며 특정 작가의 말로 표시하지 않습니다. 사전의 뜻풀이·용례·DB를 가져오지 않았고 국립국어원 API 응답을 사용하지 않았습니다. 전승 표현 확인에는 [한국어 위키낱말사전의 속담 분류](https://ko.wiktionary.org/wiki/분류:한국어_속담)도 참고했으며, 사전의 설명은 복제하지 않았습니다. 사전 검색 참고: [한국어기초사전](https://krdict.korean.go.kr/), [우리말샘](https://opendict.korean.go.kr/).

## 해외 속담

Henry G. Bohn 편, **A Polyglot of Foreign Proverbs**(1857)의 언어별 장에서 총 215개를 선정하여 한국어로 옮겼습니다. 프랑스어·이탈리아어 각 40개, 독일어·스페인어 각 35개, 포르투갈어 30개, 네덜란드어 20개, 덴마크어 15개입니다. [역사적 판본 본문](https://www.gutenberg.org/cache/epub/51090/pg51090-images.html).

각 속담의 원문이 해당 언어 장에 실제로 실려 있는지 대조했습니다. `src/data/wisdom-proverbs.ts`와 `src/data/wisdom-proverb-library.ts`에 전승 언어, 원문과 출처를 보관합니다. 표기는 속담집의 언어 구분이며, 그 나라에서 최초로 생겼거나 해당 문화에만 존재한다는 의미가 아닙니다. 원어 또는 해당 판본의 역사적 영어 번역을 참고 원문으로 보관하며 어느 쪽인지 출처에 표시합니다. 원문의 역사적 철자는 그대로 보관하고 한국어 문장은 오늘날 읽기 편하게 옮겼습니다. 비유는 짧게 풀어 옮길 수 있습니다. 예를 들어 덴마크어의 ‘꽃은 열매의 계약금’이라는 비유는 ‘꽃은 열매의 약속’으로 옮겼습니다.

일본어권 속담 30개는 Lafcadio Hearn의 **In Ghostly Japan**(1899), 「Japanese Buddhist Proverbs」에서 18개와 Basil Hall Chamberlain의 **Things Japanese**(1905), 「Proverbs」에서 12개를 선정했습니다. 전자는 역사적 로마자 표기와 영어 풀이, 후자는 역사적 영어 번역을 대조하여 한국어로 옮겼습니다. [Hearn 판본](https://www.gutenberg.org/ebooks/8128), [Chamberlain 본문](https://en.wikisource.org/wiki/Things_Japanese/Proverbs).

새 해외 속담 185개도 해당 언어 장과 본문에서 확인했습니다. 한국어 문장, 같은 영어 풀이와 앞선 원문이 중복되는 후보는 제외했습니다. 여러 문화에 닮은 뜻의 속담이 전해지는 경우는 있습니다.

명언·속담의 한국어 문장은 모두 서로 다르며, 기존 문장과 새 문장을 섞어 순환합니다. 익명 전승 속담을 특정 인물의 명언으로 표시하지 않습니다.

## API 조사 (2026-12-04)

| 서비스 | 제공 기능 | 현재 적용 |
| --- | --- | --- |
| [ZenQuotes](https://zenquotes.io/) | `/api/today`, `/api/random`, `/api/quotes`. 무료 사용에는 출처 링크와 요청 제한이 있으며 CORS 허용 등은 유료 조건을 확인해야 합니다. 한국어 번역과 한국 속담 확보는 별도 과제입니다. | 미연결 |
| [Quotable](https://github.com/lukePeavey/quotable) | 무작위 명언·작가·태그 검색을 제공하는 오픈 소스 API. 공개 서버 상태와 데이터별 인용 출처를 도입 전에 검토해야 합니다. | 미연결 |
| [국립국어원 우리말샘](https://opendict.korean.go.kr/service/openApiInfo) | 인증키 필요. 사전 검색의 `advanced=y`, `type1=proverb`로 속담 구분을 지정할 수 있습니다. 무작위 오늘의 속담 API는 아니며 검색어와 선별 과정이 필요합니다. 데이터별 이용 조건도 확인해야 합니다. | 미연결 |

향후 API로 후보 문장을 확보할 때에는 원문·저자·작품·번역을 검토한 뒤 이 데이터 파일에 추가합니다. API 키를 확장 프로그램에 포함하거나 자동 번역 결과를 검토 없이 배포하는 구조는 사용하지 않습니다.
