# 모아 — 개인 강의안 문제은행

강의안을 AI가 분석해 객관식 문제와 해설을 만들고, 브라우저에서 풀이 기록을 관리하는 GitHub Pages 학습 도구입니다.

## 사용하기

1. GitHub Pages에서 사이트를 엽니다.
2. **강의안 넣고 문제 만들기**를 누릅니다.
3. 과목과 공부 서랍 이름을 정하고 TXT, MD, CSV, HTML, 텍스트 PDF, DOCX 파일을 선택하거나 내용을 붙여넣습니다.
4. 문제 수를 고르고 **AI로 문제 만들기**를 누릅니다.
5. 생성 결과를 확인한 뒤 저장하고 풉니다. 틀린 문제는 오답 노트에 모입니다.

문제 생성 때 강의안 내용이 설정된 Vercel API를 거쳐 OpenAI API로 전송됩니다. 문제와 풀이 기록은 사용자 브라우저의 `localStorage`에 저장되며 친구와 자동 공유되지 않습니다. OpenAI API 키는 절대로 `config.js`나 GitHub에 올리지 마세요.

## AI API 배포 설정

이 저장소는 GitHub Pages 화면과 Vercel API를 함께 사용합니다. `api/generate.js`는 Vercel Function으로 동작합니다.

1. Vercel에서 이 저장소를 프로젝트로 가져와 루트 폴더를 배포합니다.
2. Vercel 프로젝트의 **Settings → Environment Variables**에 다음 값을 추가합니다.
   - `OPENAI_API_KEY`: OpenAI API에서 발급한 키
   - `ALLOWED_ORIGIN`: `https://seominkyu4025-dev.github.io`
3. 환경 변수 저장 후 Vercel 프로젝트를 다시 배포합니다.
4. 배포된 Vercel 주소를 `config.js`의 `YOUR-VERCEL-PROJECT` 부분에 넣습니다. 예를 들어 주소가 `https://moa-study-bank.vercel.app`이면:
   ```js
   window.MOA_AI_ENDPOINT = 'https://moa-study-bank.vercel.app/api';
   ```
5. 수정한 `config.js`를 GitHub `main` 브랜치에 반영합니다.

OpenAI API는 ChatGPT 구독과 별도이며 사용량에 따라 요금이 발생합니다. 생성 API는 `gpt-6-luna`를 사용합니다. [OpenAI API 모델 및 요금](https://platform.openai.com/pricing)에서 현재 요금을 확인하세요.

## 데이터

강의안 텍스트는 문제 생성을 위해 Vercel API와 OpenAI API로 전송됩니다. 추출한 문제와 학습 기록은 사용 중인 브라우저에만 저장됩니다. 다른 브라우저나 기기와 자동 동기화되지 않습니다. 스캔 이미지 PDF는 OCR 없이는 읽지 못합니다.
