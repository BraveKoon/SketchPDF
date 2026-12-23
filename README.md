# SketchPDF

Adobe Acrobat 모바일의 무료 대체를 목표로 하는 **iOS용 PDF 도구 앱** (Expo / React Native + TypeScript).
모든 처리는 기기 안에서 이루어지며 파일이 서버로 전송되지 않습니다.

## 기능
| 기능 | 설명 |
|---|---|
| PDF 병합 | 여러 PDF를 하나로 |
| PDF 분할 | 범위별로 나누기 (`1-3, 4-6`) |
| PDF 압축 | 구조 최적화(객체 스트림, 메타데이터 제거). **내장 이미지는 재압축하지 않아** 스캔본은 감소폭이 작을 수 있음 |
| PDF 암호화 | 비밀번호로 열람 보호 (AES, `pdf-lib-plus-encrypt`) |
| 페이지 회전 / 삭제 / 추출 | 페이지 범위 지정 |
| 이미지 → PDF | 사진 라이브러리에서 선택 |
| PDF → 이미지 | 페이지를 200dpi JPG로 저장 (iOS PDFKit) |
| HWP·HWPX | 모든 도구에서 한글 문서를 바로 선택 가능. 기기 안에서 PDF로 변환 ([rhwp](https://github.com/edwardkim/rhwp), MIT). 기기에 없는 글꼴은 대체되어 줄바꿈이 원본과 다를 수 있고, 암호 문서는 미지원 |
| 이어서 작업 | 만든 파일이 모두 "최근 작업"에 남고, 누르면 다른 도구로 바로 이어서 편집 |
| 페이지 순서 변경 / 복제 / 빈 페이지 삽입 | 페이지 구성 편집 |
| 워터마크 / 페이지 번호 / 페이지 자르기 | 문서 꾸미기 (워터마크는 **한글 지원**) |
| 텍스트 추가 / 형광펜 / 서명 이미지 | 페이지 모양 캔버스에서 **끌어서 배치** |
| ✍️ 손으로 서명 | 손가락으로 그린 서명을 벡터로 삽입 (이미지 불필요) |
| 양식 작성 / 평탄화 | AcroForm 입력 칸 채우기 |
| 문서 속성 | 제목·작성자·주제·키워드 |
| 미리보기 / 저장 | iOS Quick Look, 공유 시트("파일에 저장", AirDrop 등) |

## SketchPDF만의 기능 (Acrobat과의 차별점)
| 기능 | 이유 |
|---|---|
| 🛡️ 안전 공유 패키지 | 양식 평탄화 → 개인정보 정리 → 압축 → 워터마크/페이지 번호 → 암호를 한 번에. Acrobat은 각각 별도 메뉴(일부 유료) |
| 🕵️ 개인정보 검사 | 공유 전 작성자·XMP·자동 실행 스크립트·첨부 파일이 숨어 있는지 확인 |
| 🧼 개인정보 정리 | 위 항목을 제거하고 본문은 그대로 유지 |
| 🗂️ 모아찍기 | A4 한 장에 2~16쪽 배치 (인쇄/요약본) |
| 🧹 빈 페이지 제거 | 병합·양면 스캔 후 남은 완전한 빈 페이지 삭제 |
| 광고·로그인·구독 없음, 오프라인 | 모든 처리는 기기 안에서 수행 |

## Sketch 시리즈 디자인
SketchScan·SketchPhoto와 같은 패밀리 룩을 씁니다.
- `src/theme.ts` — 시리즈 공통 토큰 (배경 `#F4F1EA`, 카드 `#FFFFFF`, 포인트 `#D97757`). **두 앱의 `mobile/src/theme.ts`와 동일하게 유지**하세요.
- `src/components/ui.tsx` — `Button`(primary/secondary/ghost/danger, big/small) · `Chip` · `Segmented` · `LogoMark`
- 홈 화면: 히어로 → 장점 알약 → 기능 카드 → "모든 기능이 무료예요"
- 아이콘/스플래시: 주황 그라데이션 + 흰 페이지 + 윤곽 있는 알약 라벨 (`assets/icon.png`, `assets/splash-icon.png`)

## 개발
```bash
npm install
npm test            # PDF 처리 로직 단위 테스트 (Node)
npm run typecheck
npm run ios         # macOS + Xcode 필요 (또는 Expo Go / 개발 빌드)
```

- `src/pdf/ops.ts` — UI와 무관한 순수 PDF 처리 로직 (테스트 대상)
- `src/tools.ts` — 도구 정의, `src/screens/ToolScreen.tsx` — 공통 도구 화면
- `modules/sketch-native` — Swift 모듈: HWP→PDF(숨은 WKWebView), PDF→이미지, 여러 파일 공유
- `scripts/build-hwp-converter.mjs` — `npm install` 때 rhwp를 변환 페이지 하나로 묶음 (결과물은 커밋하지 않음)
- `ci/` — iOS 시뮬레이터에서 실제 앱 코드를 돌려 보는 점검 (`.github/workflows/ios-check.yml`)
- `src/files.ts` — 파일/이미지 선택, 저장, 공유, 미리보기

## 폰트
한글 텍스트는 `assets/fonts/NotoSansKR-Regular.ttf`(SIL OFL 1.1)를 쓰며, PDF에는 사용한 글자만 서브셋으로 임베드합니다. 한글을 입력했을 때만 폰트를 불러옵니다.

## 알려진 한계 / 다음 단계
- 이미 암호화된 PDF의 해제·편집은 미지원
- 이미지 재압축 기반의 강력한 압축 (네이티브 모듈 필요)
- 배치 캔버스는 페이지 **비율만** 보여 주고 PDF 내용은 그리지 않음 (렌더러 미포함)
- 비라틴 텍스트는 Noto Sans KR 번들 폰트 기준 — 한글·영문·숫자·기호 외 문자(한자, 이모지 등)는 글리프가 없을 수 있음
- 앱 내 뷰어, 파일 목록 화면
- 렌더링 엔진이 필요한 기능: 본문 텍스트 편집, OCR, PDF→Word, 문서 비교, 진짜 마스킹(redaction)
- 디지털 서명(인증서), 암호화 PDF 해제
- 실제 iOS 기기/시뮬레이터 검증은 아직 하지 못했습니다 (이 환경은 Linux)

## TestFlight 배포
[docs/TESTFLIGHT.md](docs/TESTFLIGHT.md) 참고. GitHub Actions(권장) 또는 EAS Build, 계정/Secrets 단계 안내 포함.

## CI
`.github/workflows/ci.yml`이 PR마다 타입 검사와 테스트를 실행합니다.
