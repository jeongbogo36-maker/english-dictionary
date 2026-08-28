# English Dictionary App

영어 단어를 입력하면 뜻, 한글 발음, 원어민 발음 오디오를 제공하는 웹 앱입니다.

## 기술 스택

- 프론트엔드: HTML, CSS, JavaScript (정적 파일)
- 백엔드: Netlify Functions (Python)
- AI: OpenAI API (GPT-4o-mini + TTS)
- 배포: GitHub + Netlify

## 배포 방법

### 1. GitHub 저장소 생성

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/your-username/english-dictionary.git
git push -u origin main
