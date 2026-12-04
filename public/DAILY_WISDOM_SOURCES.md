# 오늘의 한 문장: 데이터와 출처

데이터판: 2026-12-04 · 세계 명언 30개 / 한국어 속담 30개.

앱에는 선별한 문장만 포함하며 새 탭을 열 때 명언 API를 호출하지 않습니다. 사용자의 현지 날짜에 따라 명언과 속담을 하루씩 번갈아 표시합니다. 한 문장은 60일 뒤에 다시 돌아옵니다. 인터넷 연결, 계정, 저장소 쓰기가 필요하지 않습니다.

## 세계 명언

한국어 문장은 아래의 고전 본문과 역사적 영어 번역을 참고해 프로젝트에서 새로 옮긴 짧은 발췌·의역입니다. 현대 한국어 번역서나 명언 서비스의 번역 DB를 복사하지 않았습니다. 작가, 작품·절, 참고 원문, URL은 `src/data/wisdom.ts`의 각 항목에 함께 보관합니다. 화면에서는 작가 이름을 눌러 원문을 열 수 있습니다.

- 공자, **논어** 5개. 중국어 원문과 James Legge의 역사적 영어 번역을 대조했습니다. [학이](https://en.wikisource.org/wiki/The_Chinese_Classics/Volume_1/Confucian_Analects/I), [위정](https://en.wikisource.org/wiki/The_Chinese_Classics/Volume_1/Confucian_Analects/II), [술이](https://en.wikisource.org/wiki/The_Chinese_Classics/Volume_1/Confucian_Analects/VII). 술이의 장 번호는 판본에 따라 달라 `三人行`으로 식별합니다.
- 랠프 월도 에머슨, **Self-Reliance / 자기 신뢰**(1841) 5개. [본문](https://en.wikisource.org/wiki/Essays:_First_Series/Self-Reliance).
- 에픽테토스, **Enchiridion / 엥케이리디온** 5개. Elizabeth Carter 번역으로 표기된 Internet Classics Archive의 1·5·8·10·15절을 참고했습니다. [본문](https://classics.mit.edu/Epictetus/epicench.html).
- 마르쿠스 아우렐리우스, **Meditations / 명상록** 5개. George Long의 역사적 영어 번역, 4.3·4.17·6.6·10.16·12.17. [4권](https://classics.mit.edu/Antoninus/meditations.4.four.html), [6권](https://classics.mit.edu/Antoninus/meditations.6.six.html), [10권](https://classics.mit.edu/Antoninus/meditations.10.ten.html), [12권](https://classics.mit.edu/Antoninus/meditations.12.twelve.html).
- 라빈드라나트 타고르, **Stray Birds / 길 잃은 새**(1916) 10개. 저자의 영어판 6·153·154·155·157·170·176·190·243·255번을 참고했습니다. [본문과 1916년 판본](https://en.wikisource.org/wiki/Stray_Birds). 153번은 해와 등불의 대화 중 등불의 답을 발췌했습니다.

역사적 작품의 짧은 본문만 참고합니다. 웹사이트의 편집 해설·현대 번역·이미지·전체 데이터베이스를 배포하지 않습니다. 출처 사이트가 이 확장 프로그램을 보증하거나 제휴한다는 의미가 아닙니다.

## 한국 속담

한국어에서 널리 쓰이는 전승 속담 30개를 직접 선정했습니다. 띄어쓰기와 문장부호를 화면에 맞게 정리했으며 특정 작가의 말로 표시하지 않습니다. 사전의 뜻풀이·용례·DB를 가져오지 않았고 국립국어원 API 응답을 사용하지 않았습니다. 사전 검색 참고: [한국어기초사전](https://krdict.korean.go.kr/), [우리말샘](https://opendict.korean.go.kr/).

## API 조사 (2026-12-04)

| 서비스 | 제공 기능 | 현재 적용 |
| --- | --- | --- |
| [ZenQuotes](https://zenquotes.io/) | `/api/today`, `/api/random`, `/api/quotes`. 무료 사용에는 출처 링크와 요청 제한이 있으며 CORS 허용 등은 유료 조건을 확인해야 합니다. 한국어 번역과 한국 속담 확보는 별도 과제입니다. | 미연결 |
| [Quotable](https://github.com/lukePeavey/quotable) | 무작위 명언·작가·태그 검색을 제공하는 오픈 소스 API. 공개 서버 상태와 데이터별 인용 출처를 도입 전에 검토해야 합니다. | 미연결 |
| [국립국어원 우리말샘](https://opendict.korean.go.kr/service/openApiInfo) | 인증키 필요. 사전 검색의 `advanced=y`, `type1=proverb`로 속담 구분을 지정할 수 있습니다. 무작위 오늘의 속담 API는 아니며 검색어와 선별 과정이 필요합니다. 데이터별 이용 조건도 확인해야 합니다. | 미연결 |

향후 API로 후보 문장을 확보할 때에는 원문·저자·작품·번역을 검토한 뒤 이 데이터 파일에 추가합니다. API 키를 확장 프로그램에 포함하거나 자동 번역 결과를 검토 없이 배포하는 구조는 사용하지 않습니다.
