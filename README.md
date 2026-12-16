# 모아 — 강의안 문제은행

강의안을 넣으면 AI가 그 내용에 맞는 객관식 문제와 해설을 만듭니다. 문제를 바로 풀고, 틀린 문제는 오답 노트에서 다시 풀 수 있습니다. 화면 메뉴는 **대시보드**와 **오답 노트**만 둡니다.

## 서비스 구성

- 학습 화면은 공개 GitHub Pages에서 제공됩니다.
- `api/generate.js`는 같은 GitHub 저장소를 Vercel에 연결해 실행하는 서버 기능입니다.
- OpenAI API 키는 Vercel 환경 변수에만 저장합니다. `config.js`나 GitHub에 API 키를 입력하지 마세요.

## AI 문제 생성 연결하기

### 1. OpenAI API 키 준비

OpenAI API 플랫폼에서 API 키를 만들고 API 결제를 설정합니다. ChatGPT 구독과 API 결제는 별도이며, API 사용량에 따라 비용이 발생합니다. 생성기는 `gpt-6-luna`를 사용합니다.

### 2. Vercel에 저장소 연결

1. Vercel에 가입하거나 로그인합니다.
2. **Add New → Project**에서 GitHub 저장소 `seominkyu4025-dev/moa-study-bank`를 가져옵니다.
3. 저장소 루트 폴더를 프로젝트로 선택하고, 빌드 설정은 기본값으로 둔 채 배포합니다. 이 저장소의 `api/` 폴더는 Vercel Function으로 배포됩니다.
4. 프로젝트 **Settings → Environment Variables**에서 다음 두 값을 추가합니다.

| 이름 | 값 |
| --- | --- |
| `OPENAI_API_KEY` | OpenAI에서 발급한 비밀 키 |
| `ALLOWED_ORIGIN` | `https://seominkyu4025-dev.github.io` |

환경 변수를 저장한 뒤 Vercel에서 다시 배포합니다. Vercel 프로젝트 주소가 `https://내-프로젝트.vercel.app`이면 API 주소는 `https://내-프로젝트.vercel.app/api/generate`입니다.

### 3. GitHub Pages 화면과 연결

`config.js`의 `YOUR-VERCEL-PROJECT`를 실제 Vercel 프로젝트 이름으로 바꿉니다. 예를 들어 주소가 `https://moa-study-bank.vercel.app`이면 다음과 같이 설정합니다.

```js
window.MOA_AI_ENDPOINT = 'https://moa-study-bank.vercel.app/api';
```

변경한 `config.js`를 GitHub `main` 브랜치에 올리면 Pages 화면에서 AI 문제 생성 기능을 사용할 수 있습니다.

## 사용 흐름

1. 대시보드에서 **강의안 넣고 문제 만들기**를 선택합니다.
2. 여러 TXT, MD, CSV, HTML, 텍스트 PDF 또는 DOCX 파일을 고르거나 내용을 붙여넣습니다.
3. 과목과 공부 서랍 이름, 문제 수를 정하고 **AI로 문제 만들기**를 누릅니다.
4. 생성된 문제를 확인하고 **저장하고 문제 풀러 가기**를 누릅니다.
5. 틀린 문제는 자동으로 오답 노트에 저장됩니다.

강의안 텍스트는 문제 생성을 위해 Vercel 서버를 거쳐 OpenAI API로 전송됩니다. 스캔 이미지 PDF는 OCR이 없으면 읽지 못합니다. 문제 수는 5, 10, 15, 20개 중에서 고를 수 있습니다.

## 학습 기록

문제, 과목별 공부 서랍, 오답, 풀이 통계는 각 브라우저의 `localStorage`에 저장됩니다. 친구와 링크를 공유해도 각자의 기록은 합쳐지지 않습니다.

## 키보드

- `Alt+Enter`: 정답과 해설 보기/숨기기
- `Alt+←` / `Alt+→`: 이전 문제 / 다음 문제

