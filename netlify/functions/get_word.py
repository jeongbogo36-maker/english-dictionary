import os
import base64
import io
import yaml  # 사용 안 함 — 실제 코드에는 없음, 아래 실제 코드로 대체

import openai

API_KEY = os.environ.get("OPENAI_API_KEY")
if not API_KEY:
    raise ValueError("OPENAI_API_KEY 환경 변수가 설정되지 않았습니다.")

client = openai.OpenAI(api_key=API_KEY)


def encode_audio_to_data_url(audio_bytes: bytes, mime: str = "audio/mpeg") -> str:
    b64 = base64.b64encode(audio_bytes).decode("utf-8")
    return f"data:{mime};base64,{b64}"


def get_meaning(word: str) -> dict:
    """뜻, 품사, 한글 발음, 예문을 JSON으로 반환"""

    prompt = f"""
다음 영어 단어에 대해 아래 JSON 형식으로만 응답하세요.
다른 설명, 인사, 마크다운 없이 순수 JSON만 출력하세요.

단어: "{word}"

출력 형식 예시:
{{
  "word": "apple",
  "phonetic": "/ˈæp.əl/ (애플)",
  "meanings": [
    {{
      "part": "명사",
      "mean": "사과",
      "example": "She ate an apple for breakfast."
    }},
    {{
      "part": "명사",
      "mean": "사과 나무",
      "example": ""
    }}
  ]
}}

규칙:
- phonetic 필드에 IPA와 한글 발음을 함께 적을 것 (예: "/ˈwɔːtər/ (워터)")
- 의미는 1~3개 정도, 예문은 있을 때만 기재
- JSON 외 다른 텍스트 절대 출력하지 말 것
"""

    resp = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": prompt}],
        temperature=0.3,
        max_tokens=600,
    )

    raw = resp.choices[0].message.content.strip()
    # markdown code block 제거 시도
    if raw.startswith("```"):
        raw = raw.strip().lstrip("`")
        if "\n" in raw:
            raw = raw.split("\n", 1)[1]
        raw = raw.rstrip("`").strip()

    import json
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return {"word": word, "phonetic": "", "meanings": []}


def get_tts_audio(word: str) -> str | None:
    """TTS 음성을 base64 data URL로 반환"""

    try:
        # 문장 형태로 발음
        sentence = f"The word is {word}."
        audiresp = client.audio.speech.create(
            model="tts-1",
            voice="alloy",
            input=sentence,
        )
        audio_bytes = audiresp.read()
        return encode_audio_to_data_url(audio_bytes)
    except Exception:
        return None


def handler(event, context):
    method = event.get("httpMethod", event.get("method", ""))
    path = event.get("path", "/")

    if method != "POST" or path != "/.netlify/functions/get_word":
        return {
            "statusCode": 405,
            "headers": {"Access-Control-Allow-Origin": "*"},
            "body": '{"error": "POST만 허용됩니다"}',
        }

    try:
        body = event.get("body", "{}")
        if isinstance(body, str):
            import json
            body = json.loads(body)
        word = (body.get("word") or "").strip()
        if not word:
            return {
                "statusCode": 400,
                "headers": {"Access-Control-Allow-Origin": "*"},
                "body": '{"error": "word 파라미터가 필요합니다"}',
            }

        meaning_data = get_meaning(word)
        audio_url = get_tts_audio(word)

        result = {
            "word": meaning_data.get("word", word),
            "phonetic": meaning_data.get("phonetic", ""),
            "meanings": meaning_data.get("meanings", []),
            "audioUrl": audio_url,
        }

        return {
            "statusCode": 200,
            "headers": {
                "Access-Control-Allow-Origin": "*",
                "Content-Type": "application/json",
            },
            "body": json.dumps(result, ensure_ascii=False),
        }

    except Exception as e:
        import json
        return {
            "statusCode": 500,
            "headers": {"Access-Control-Allow-Origin": "*"},
            "body": json.dumps({"error": str(e)}, ensure_ascii=False),
        }
