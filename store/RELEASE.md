# 틈 1.0.0 Chrome 웹 스토어 제출

현재 상태: 로컬 제출 자료 준비. 스토어 업로드·심사 제출·공개는 아직 진행하지 않았습니다.

2026-12-04 갱신: 테마 편집의 달력 유리 설정에 배경 투명도(0–100%)와 블러 강도(0–30px)를 추가했습니다. 맑은 유리(96%·0px)와 부드러운 유리(86%·12px)를 바로 선택할 수 있고, 저장 전 미리보기와 실제 달력의 효과가 독립적으로 동작합니다. 블러 0에서도 가장자리 굴절과 반사광은 유지됩니다. SVG 필터와 굴절 맵은 확장에 포함되며 외부 요청은 추가하지 않습니다. 숫자는 14px의 굵은 글꼴로 유지하고 진한 글자 그림자는 제거했습니다. 평일은 따뜻한 화이트·토요일은 옅은 블루·일요일은 부드러운 로즈이며, 평일과 주말 글자색을 테마 세트마다 따로 저장하고 미리보기에서 확인할 수 있습니다. 글래스 효과를 테마 미리보기에서도 확인할 수 있으며 날짜별 일정 관리와 탭 간 반영·오프라인 복원을 제공합니다. 명언·속담, 오늘의 한자(30자), 우리은행·위비를 포함한 테마 5종과 시계 구분자 깜빡임도 포함합니다. 같은 1.0.0 이름의 최신 ZIP과 무결성 보고서를 사용하세요. [검증 결과](VALIDATION.md).

## 생성과 검증

프로젝트 루트에서 실행합니다. ZIP 생성은 Windows PowerShell/.NET을 사용합니다.

```powershell
npm run icons
npm run check
npm run test:e2e
npm run smoke
npm run store:assets
npm run store:package
```

- 설치 ZIP: `release/teum-1.0.0.zip` — 최상위에 `manifest.json` 포함, 개발 파일·계정·사용자 저장 데이터 제외.
- 무결성: `release/teum-1.0.0.zip.sha256`, `release/package-report.json`. ZIP의 모든 파일을 빌드 원본과 SHA-256으로 대조합니다.
- 스토어 이미지: `store/assets/01-*.png`부터 `05-*.png`까지 실제 확장 화면 1280×800, 아이콘 128×128, 프로모션 440×280·1400×560.
- 캡처는 격리된 임시 Chrome 프로필에서 예시 일정·메모·할 일·바로가기를 넣고 실제 RSS를 가져옵니다. 개발자의 로그인 계정이나 개인 데이터는 포함하지 않습니다. 이 예시 데이터는 설치 ZIP에 포함하지 않습니다.
- 소개: `store/listing.ko.txt`. 권한 설명·데이터 처리 항목: `store/submission.json`. 심사자 안내: `store/reviewer-notes.txt`.
- 개인정보처리방침: `public/privacy.html`이며 빌드에도 포함됩니다. 스토어에는 로그인 없이 접근할 수 있는 HTTPS 주소를 별도로 등록해야 합니다.

## 계정에서 마무리할 항목

1. [개발자 대시보드](https://chrome.google.com/webstore/devconsole)에서 현재 사용할 Google 계정을 확인합니다. 브라우저 프로필 계정과 Google 웹사이트의 현재 계정은 다를 수 있습니다.
2. 계정에 등록 절차가 표시되면 계정 소유자가 개발자 등록, 약관 동의, 필요한 결제 및 인증을 완료합니다. 기존 등록 여부는 아직 확인하지 못했습니다.
3. 공개 표시명 제안은 **틈**입니다. 연락처가 제공되지 않아 이메일을 임의로 넣지 않았습니다. 대시보드에서 실제 사용할 연락처와 필요한 검증을 완료하고 `submission.json`과 공개 방침을 갱신합니다.
4. `privacy.html`을 공개 HTTPS 주소에 게시하고 실제 주소를 `submission.json`의 `privacyPolicyUrl`과 스토어 개인정보처리방침 필드에 입력합니다. 현재 URL은 아직 없습니다.
5. ZIP을 새 항목으로 업로드하고 소개·이미지·권한 사유·개인정보 공개를 입력합니다. 앱은 무료·공개 배포를 기준으로 준비했습니다. 제공 기능과 실제 데이터 처리에 맞는 분류를 대시보드의 최신 선택지에서 확인합니다.
6. 심사자 안내를 입력하고 공개 배포 및 승인 후 자동 게시로 심사를 제출합니다. 심사 제출은 공개 완료와 다릅니다. 실제 항목 ID·심사 상태·스토어 URL을 확인한 뒤 기록합니다.

현재 브라우저 도구의 대시보드 열기 호출이 `Not allowed`로 거부되어 로그인 계정과 등록 상태를 확인하지 못했습니다. 도구 차단을 우회하거나 다른 계정의 API 인증을 대신 사용하지 않았습니다.

## 배포 범위

Chrome 프로필 이메일만 표시합니다. 이름·사진용 OAuth Client ID는 설정하지 않았습니다. Google 계정 개인 콘텐츠, 일반 방문 기록, 전체 웹사이트 권한, 서버 동기화, 분석·광고 추적을 사용하지 않습니다. 새 탭 전체를 대체하며 Google 서비스는 개별 링크로 연결합니다.

공식 요구사항: [게시 절차](https://developer.chrome.com/docs/webstore/publish), [개발자 등록](https://developer.chrome.com/docs/webstore/register), [이미지 규격](https://developer.chrome.com/docs/webstore/images), [개인정보 공개](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy).
