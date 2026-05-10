# PPT MD Studio

파워포인트 슬라이드 스타일과 MD 템플릿을 관리하고, 원클릭으로 복사하여 Claude.ai 또는 Skywork.ai에서 슬라이드를 빠르게 생성할 수 있는 정적 웹 사이트입니다.

---

## 주요 기능

- **스타일 갤러리** — 색상/폰트/마스터 정보를 카드형으로 시각화
- **MD 템플릿 라이브러리** — 스타일별 × 플랫폼별 × 카테고리별 MD 관리
- **원클릭 복사** — 클립보드에 즉시 복사하여 Claude.ai/Skywork.ai에 붙여넣기
- **인라인 편집** — 사이트에서 직접 MD 수정 후 저장
- **Claude로 개선** — 기존 MD를 Claude.ai로 보내 개선 후 다시 가져오기
- **Claude로 분석** — PPT 슬라이드 이미지를 Claude.ai에서 분석 → JSON으로 일괄 등록
- **검색·필터** — 플랫폼/용도/태그 다중 필터
- **다크모드** — 라이트/다크 테마 자동 전환
- **데모 모드** — Apps Script 미설정 시 LocalStorage로 동작 (테스트용)

---

## 폴더 구조

```
ppt-md-studio/
├── index.html          # 메인 페이지 (단일 페이지 앱)
├── css/
│   └── main.css        # 디자인 시스템 + 모든 스타일
├── js/
│   ├── api.js          # Apps Script 통신 + 데모 모드
│   ├── ui.js           # Toast, Modal, Theme 유틸
│   └── app.js          # 메인 앱 로직 (갤러리, 상세, 폼)
└── README.md           # 이 파일
```

---

## 빠른 시작 (3분)

### 옵션 A: 데모 모드로 바로 테스트

1. `index.html` 파일을 더블클릭해서 브라우저에서 열기
2. 이미 4개의 샘플 스타일이 보입니다 (Deloitte/Audit/Risk/Training)
3. 모든 기능 사용 가능 (변경사항은 브라우저 LocalStorage에 저장)

### 옵션 B: Google Sheets와 연동

1. **Sheets 템플릿 가져오기**: `PPT_MD_Studio_Template.xlsx`를 Google Sheets에 import
2. **Apps Script 배포**: `AppsScript_Code.gs`를 배포하고 웹 앱 URL 받기 (자세한 가이드는 `AppsScript_배포가이드.md` 참고)
3. **사이트에서 설정**: 우측 상단 ⚙️ 아이콘 → URL과 토큰 입력 → 저장

---

## GitHub Pages 배포

1. GitHub에서 새 리포지토리 생성 (예: `ppt-md-studio`)
2. 이 폴더 안의 모든 파일을 리포지토리에 push
3. Settings → Pages → Source: `main` branch / `/ (root)` 선택
4. 1~2분 후 `https://본인아이디.github.io/ppt-md-studio/` 에서 접속 가능

> ⚠️ **API 토큰을 Git에 커밋하지 마세요.** 토큰은 사이트 설정 화면에서 입력하면 사용자의 LocalStorage에만 저장됩니다.

---

## 사용 워크플로우

### 일상적 사용 (가장 빈번)

```
1. 사이트 접속 → 원하는 스타일 카드 클릭
2. Claude for PPT / Skywork 탭 선택
3. 표지/목차/간지/차트/전체스타일 중 원하는 카테고리 선택
4. "복사" 버튼 클릭 → Claude.ai 또는 Skywork.ai에 붙여넣기
```

### MD 수정

**작은 수정**: 사이트의 "편집" 버튼 → 인라인 편집 → 저장  
**큰 개선**: "개선" 버튼 → Claude.ai로 프롬프트 복사 → 결과를 사이트에 붙여넣기 → 적용

### 새 스타일 등록

**수동 입력**: 우측 상단 "새 스타일" 버튼 → 폼 작성  
**이미지 분석**: "Claude 분석" 버튼 → Claude.ai에 슬라이드 이미지 + 프롬프트 전송 → JSON 결과 붙여넣기 → 등록

---

## 기술 스택

- **프론트엔드**: Vanilla HTML/CSS/JavaScript (프레임워크 없음, 빠른 로딩)
- **아이콘**: Tabler Icons (CDN)
- **폰트**: Pretendard (한글 최적화)
- **백엔드**: Google Apps Script (선택, 데모 모드도 지원)
- **데이터**: Google Sheets (선택, 또는 LocalStorage)

---

## 보안 고려사항

- API 토큰은 LocalStorage에 저장 (Git에 절대 커밋 금지)
- 모든 쓰기 작업은 토큰 검증 필수
- 모든 변경 사항은 ChangeLog 시트에 자동 기록 (감사 트레일)
- Soft delete 방식 (실제 삭제 안 함, 복구 가능)
- HTTPS만 사용 (Apps Script + GitHub Pages 모두 HTTPS 자동)

---

## 트러블슈팅

### "데이터를 불러올 수 없습니다" 오류
→ Apps Script URL이 잘못되었거나 배포 권한이 "모든 사용자"가 아님  
→ 설정에서 "연결 테스트" 클릭하여 확인

### MD 복사가 안 될 때
→ HTTPS 환경이 아닐 때 발생 (file:// 으로 열 때)  
→ GitHub Pages에 배포하거나 로컬 서버 (`python -m http.server`)로 실행

### 변경사항이 저장 안 됨 (데모 모드)
→ 브라우저 LocalStorage가 가득 찼거나 시크릿 모드일 수 있음  
→ 설정에서 "데모 데이터 초기화" 후 재시도

### Apps Script 호출 시 CORS 오류
→ 배포 시 액세스 권한이 "모든 사용자"가 아님  
→ Apps Script 배포 관리에서 권한 변경 후 새 버전 배포
