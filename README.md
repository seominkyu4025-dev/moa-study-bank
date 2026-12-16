# 모아 — 강의안 문제은행

강의안을 넣으면 AI가 그 내용에 맞는 객관식 문제와 해설을 만듭니다. 문제를 바로 풀고, 틀린 문제는 오답 노트에서 다시 풀 수 있습니다. 화면 메뉴는 **대시보드**와 **오답 노트**만 둡니다.

## GitHub Pages

사이트는 정적 GitHub Pages로 제공됩니다. 문제 생성 AI의 비밀 키를 보호하기 위해 `worker/` 안의 작은 API 서버가 별도로 필요합니다.

## AI 연결 설정

### 1. OpenAI API 키 만들기

OpenAI API 플랫폼에서 API 키를 만들고 API 결제를 설정합니다. ChatGPT 구독과 API 결제는 별도이며, API 사용량에 따라 비용이 생깁니다. 생성기는 비용을 낮추기 위해 `gpt-6-luna`를 사용합니다.

### 2. Cloudflare Worker 배포

컴퓨터에 Node.js를 설치한 뒤 PowerShell에서 저장소 폴더의 `worker` 안으로 이동하고 다음을 실행합니다.

```powershell
npm install --global wrangler
wrangler login
wrangler secret put OPENAI_API_KEY
wrangler deploy
```

`wrangler secret put`이 키를 물으면 API 키를 입력합니다. 키는 GitHub 저장소나 `config.js`에 넣지 마세요. Worker는 분당 IP당 6번 요청으로 제한됩니다.

배포가 끝나면 Cloudflare가 `https://moa-study-bank-ai.<계정>.workers.dev` 형태의 주소를 보여줍니다.

### 3. 사이트와 Worker 연결

`config.js`의 빈 주소를 배포된 Worker 주소로 바꿉니다.

```js
window.MOA_AI_ENDPOINT = 'https://moa-study-bank-ai.<계정>.workers.dev';
```

변경한 `config.js`를 GitHub `main` 브랜치에 올리면 Pages가 갱신됩니다.

## 사용 흐름

1. 대시보드에서 **강의안 넣고 문제 만들기**를 선택합니다.
2. 여러 TXT, MD, CSV, HTML, 텍스트 PDF 또는 DOCX 파일을 고르거나 내용을 붙여넣습니다.
3. 과목과 공부 서랍 이름, 문제 수를 정하고 **AI로 문제 만들기**를 누릅니다.
4. 생성된 문제를 확인하고 **저장하고 문제 풀러 가기**를 누릅니다.
5. 틀린 문제는 자동으로 오답 노트에 저장됩니다.

강의안 파일은 브라우저에서 텍스트로 읽은 뒤 문제 생성을 위해 Worker와 OpenAI API로 전송됩니다. 스캔 이미지 PDF는 OCR이 없으면 읽지 못합니다. 문제 수는 5, 10, 15, 20개 중에서 고를 수 있습니다.

## 학습 기록

문제, 과목별 공부 서랍, 오답, 풀이 통계는 브라우저의 `localStorage`에 저장됩니다. 친구와 링크를 공유해도 친구의 기록과 내 기록은 합쳐지지 않습니다. 문제 콘텐츠를 서버에 함께 보관하려면 별도 데이터베이스와 계정 기능을 추가해야 합니다.

## 키보드

- `Alt+Enter`: 정답과 해설 보기/숨기기
- `Alt+←` / `Alt+→`: 이전 문제 / 다음 문제

