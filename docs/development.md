# 개발과 배포

로컬에서 돌려 보고, 확인하고, 배포하는 방법입니다. 구조와 기술 결정은 [architecture.md](architecture.md)에 있습니다.

## 명령

Node 22.22 이상과 pnpm이 필요합니다. pnpm 버전은 `package.json`의 `packageManager`에 적혀 있습니다.

```bash
pnpm install
pnpm dev          # 개발 서버 (화면과 방 서버가 함께 뜹니다)
pnpm check        # 타입 검사 + 린트 + 테스트
pnpm build        # 프로덕션 빌드 (타입 검사를 먼저 합니다)
pnpm preview      # 빌드 결과를 배포 환경과 같은 런타임으로 실행
pnpm check:room   # 방 서버 동작 확인 (아래 참고)
pnpm assets       # 에셋 다시 만들기 (아래 참고)
pnpm release      # 빌드 후 배포
```

GitHub Actions가 `main` 브랜치에 푸시할 때와 풀 리퀘스트마다 `pnpm check`를 돌립니다(`.github/workflows/ci.yml`).

## 로컬에서 확인하기

- **함께 걷기.** 브라우저 창을 두 개 열면 혼자 확인할 수 있습니다. 방 서버는 개발 서버 안에서 Cloudflare의 런타임(workerd)으로 돌고, 채팅 기록과 달의 깃발 같은 상태는 `.wrangler/`에 남습니다. Cloudflare 계정은 필요 없습니다.
- **캐릭터 실험실.** `/dev/avatar`에서 캐릭터의 움직임과 머리 장식을 한 화면에 봅니다.
- **프레임 속도.** 주소 뒤에 `?stats`를 붙이면 프레임 속도 패널이 보입니다.
- **브라우저 자동화.** `window.__byeol`에 스토어와 플레이어 위치가 열려 있어서, 플레이어를 옮기고 카메라를 돌려 장면을 확인할 수 있습니다.

캐릭터 실험실, `?stats`, `window.__byeol`은 프로덕션 빌드에 들어가지 않습니다(`import.meta.env.DEV`로 막습니다).

## 방 서버 점검

`pnpm check:room [호스트:포트]`는 실행 중인 서버에 가짜 접속자를 붙여 확인합니다(기본값 `localhost:5173`). 입장, 이동, 채팅, 도배 제한, 정원 초과, 퇴장에 더해, 같은 이름에 번호가 붙는지, 같은 탭이 다시 연결하면 옛 자리를 치우는지, 잠든 방에서 나간 사람의 퇴장이 알려지는지도 봅니다. 잠시 방을 가득 채우므로 로컬 서버에만 사용합니다.

## 에셋 다시 만들기

`public/`의 모델과 텍스처는 변환을 마친 결과물이고 저장소에 들어 있습니다. 변환 전 파일 가운데 NASA, Quaternius, Poly Haven에서 받은 것은 `assets-src/`에 받은 그대로 들어 있고(용량이 큰 밤하늘 사진만 빠져 있고, 받는 곳은 [ASSETS.md](../ASSETS.md)에 있습니다), 2022년 파일은 출처를 모두 확인할 수 없는 것이 섞여 있어 공개하지 않고 따로 보관합니다. 스크립트는 2022년 파일이 있으면 함께 만들고, 없는 파일에서 만드는 것은 건너뜁니다. 그래서 그 파일 없이는 `assets-src/`에서 만드는 것만 다시 만들어집니다. 실행과 개발에는 필요 없고, 다시 만들 일이 있을 때만 실행합니다.

```bash
# ../byeolboleogaja/frontend/src/assets 에 2022년 파일이 있으면 함께, 없는 것은 건너뜀
pnpm assets
# 2022년 파일이 다른 위치에 있을 때
LEGACY_ASSETS=/path/to/frontend/src/assets pnpm assets
# 하나만 다시 만들 때: 결과 경로에 들어 있는 낱말을 붙임
pnpm assets spaceship
```

`scripts/optimize-assets.mjs`가 하는 일은 재질 변환(spec/gloss → metal/rough), 메시 병합, WebP 텍스처(최대 1024px), meshopt 압축입니다. 2022년 에셋을 처음 변환했을 때 월드 모델 13개가 104.6MB에서 4.6MB로, 박물관 모델 10개가 35.7MB에서 4.1MB로, 하늘 이미지가 25MB에서 1.1MB로 줄었습니다. NASA 모델은 여기에 더해 필요한 부분만 남기고, 방향과 크기를 맞추고, 색을 입힙니다. Quaternius 모델 가운데 glTF가 없는 도서관은 OBJ 파일을 직접 읽습니다.

새 에셋을 쓰면 출처를 [ASSETS.md](../ASSETS.md)에 적고, 표기가 필요하면 `src/data/credits.ts`에도 추가합니다.

## 배포

Cloudflare Workers 하나로 올라갑니다. 정적 파일은 에셋으로 나가고, `/api/*`만 Worker가 받습니다. 설정은 `wrangler.jsonc`에 있습니다.

```bash
pnpm exec wrangler login   # 처음 한 번
pnpm release               # 빌드 후 배포
```

Cloudflare 계정의 이메일 인증이 끝나 있어야 배포됩니다. 주소는 <https://byeol-boreo-gaja.ohyr.workers.dev>이고, 2026-12-03에 처음 배포했습니다.

### 검색 막기

주소를 아는 사람은 누구나 들어올 수 있지만, 검색 결과에는 나오지 않게 막아 두었습니다. 막는 곳은 세 군데이고, 풀 때는 함께 풉니다.

- `public/robots.txt`
- `public/_headers`: 모든 정적 파일에 `X-Robots-Tag`
- `index.html`의 robots 메타

### 무료 요금제 안에서

방 서버는 무료 요금제에 포함되는 SQLite 기반 Durable Object입니다. 아무도 움직이지 않는 동안에는 연결을 유지한 채 잠들어(hibernation) 사용량이 쌓이지 않습니다. 무료 한도(하루 요청 10만 건, WebSocket 수신 메시지는 20개를 1건으로 계산)를 넘으면 그날은 함께 걷기가 멈출 수 있지만, 정적 파일로 나가는 나머지는 그대로 동작합니다.

## 남은 일

- 여러 사람이 여러 기기로 동시에 들어온 상태 확인
- 실제 휴대폰에서 확인 (iPhone 시뮬레이터 점검은 마쳤습니다. [mobile-check.md](mobile-check.md))
- 시연 영상
- 검색 노출을 열기 전: 채팅 신고·차단, 그다음 검색 막기 풀기
