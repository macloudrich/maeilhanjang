# 매일한장 · A Page a Day

나만 쓰는 독서 기록 웹앱(PWA)입니다. 기록은 각자 기기의 브라우저에만 저장됩니다.

- 앱 주소: https://macloudrich.github.io/maeilhanjang/
- 설치: 휴대폰 브라우저로 앱 주소를 열고 "홈 화면에 추가"

## 구성
- `index.html` 앱 전체 (HTML/CSS/JS)
- `manifest.webmanifest`, `sw.js`, `icon.svg` 설치와 오프라인용 파일
- `vendor/` 바코드 인식 라이브러리 (barcode-detector, zxing-wasm, MIT 라이선스)
- `search-proxy/worker.js` 카카오 책 검색 중계 서버 (Cloudflare Worker)
  - 비밀 변수 `KAKAO_KEY`: 카카오 REST API 키 (저장소에 넣지 않습니다)
  - 변수 `ALLOWED_ORIGINS`: `https://macloudrich.github.io`
  - (선택) 비밀 변수 `NL_KEY`: 국립중앙도서관 Open API 인증키. 넣으면 ISBN으로 국내 도서 쪽수를 찾아요. (알라딘 OpenAPI는 2026-10-30 종료)
