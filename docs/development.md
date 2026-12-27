# 개발과 배포

로컬에서 돌려 보고, 확인하고, 배포하는 방법입니다. 구조와 기술 결정은 [architecture.md](architecture.md)에 있습니다.

## 명령

Node 24.12 이상과 pnpm이 필요합니다. Node 26을 쓴다면 26.15.1 이상이어야 합니다. 그 전의 26에는 JSON을 받는 것만으로 프로세스를 빼앗길 수 있는 [취약점](https://nodejs.org/en/blog/vulnerability/december-2026-json-parse-vulnerability)이 있습니다. pnpm 버전은 `package.json`의 `packageManager`에 적혀 있습니다.

```bash
pnpm install
pnpm dev          # 개발 서버 (화면과 방 서버가 함께 뜹니다)
pnpm check        # 타입 검사 + 린트 + 테스트
pnpm build        # 프로덕션 빌드 (타입 검사를 먼저 합니다)
pnpm preview      # 빌드 결과를 배포 환경과 같은 런타임으로 실행
pnpm serve        # 빌드 결과를 Node 서버로 실행 (아래 참고)
pnpm check:room   # 돌고 있는 서버 점검 (아래 참고)
pnpm assets       # 에셋 다시 만들기 (아래 참고)
pnpm release      # 빌드 후 Cloudflare에 배포
```

GitHub Actions가 `main` 브랜치에 푸시할 때와 풀 리퀘스트마다 `pnpm check`를 돌리고, 빌드한 것으로 두 서버를 띄워 `pnpm check:room`까지 돌립니다(`.github/workflows/ci.yml`).

## 로컬에서 확인하기

- **함께 걷기.** 브라우저 창을 두 개 열면 혼자 확인할 수 있습니다. 방 서버는 개발 서버 안에서 Cloudflare의 런타임(workerd)으로 돌고, 채팅 기록과 달의 깃발 같은 상태는 `.wrangler/`에 남습니다. Cloudflare 계정은 필요 없습니다. 한 컴퓨터에서 연 창은 모두 한 방문자로 세므로 여섯 개까지만 들어갑니다.
- **캐릭터 실험실.** `/dev/avatar`에서 캐릭터의 움직임과 머리 장식을 한 화면에 봅니다.
- **프레임 속도.** 주소 뒤에 `?stats`를 붙이면 프레임 속도 패널이 보입니다.
- **브라우저 자동화.** `window.__byeol`에 스토어와 플레이어 위치가 열려 있어서, 플레이어를 옮기고 카메라를 돌려 장면을 확인할 수 있습니다.

캐릭터 실험실, `?stats`, `window.__byeol`은 프로덕션 빌드에 들어가지 않습니다(`import.meta.env.DEV`로 막습니다).

## 서버 점검

`pnpm check:room [호스트:포트]`는 돌고 있는 서버에 브라우저처럼 접속해서 돌아오는 것을 확인합니다(기본값 `localhost:5173`, 30초쯤 걸립니다). 들어오기, 이동, 채팅, 정원, 자리 이어받기, 방문자마다의 제한, 끊어야 할 연결, 깃발, 조용해진 방을 봅니다. 두 서버가 모두 통과해야 합니다.

```bash
# Cloudflare 쪽
pnpm dev
pnpm check:room

# Node 쪽
pnpm build
CLIENT_IP_HEADER=cf-connecting-ip pnpm serve
pnpm check:room 127.0.0.1:8080
```

접속자마다 주소가 달라야 방문자 단위의 제한을 확인할 수 있습니다. 그래서 아무도 쓰지 않는 주소(198.18.0.0/15, 2001:db8::/32)를 `CF-Connecting-IP` 헤더로 붙입니다. 개발 서버는 이 헤더를 그대로 넘기고, Node 서버는 위처럼 켰을 때만 믿습니다.

잠시 방을 가득 채우고 "점검" 깃발을 열 개까지 꽂으므로 내 컴퓨터의 서버에만 씁니다. 10분 안에 다시 돌리면 들판의 몫이 이미 차 있어서, 깃발 점검 가운데 방문자마다의 제한을 보는 것은 건너뜁니다.

개발 서버는 서버 코드를 고쳐도 떠 있던 방을 다시 만들지 않을 때가 있으니, `server/`를 고쳤으면 껐다 켜고 점검합니다. 또 거절된 WebSocket 요청의 상태 코드(403, 429)를 넘겨 주지 않고 그냥 끊습니다. 상태 코드까지 보려면 Node 서버로 확인합니다.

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

## Cloudflare에 배포

Worker 하나로 올라갑니다. 정적 파일은 에셋으로 나가고, `/api/*`만 Worker가 받습니다. 설정은 `wrangler.jsonc`에 있습니다.

```bash
pnpm exec wrangler login   # 처음 한 번
pnpm release               # 빌드 후 배포
```

Cloudflare 계정의 이메일 인증이 끝나 있어야 배포됩니다. 주소는 <https://byeol-boreo-gaja.ohyr.workers.dev>이고, 2026-12-03에 처음 배포했습니다.

배포하면 방이 새 코드로 다시 시작합니다. 들어와 있던 사람은 연결이 한 번 끊겼다가 몇 초 안에 스스로 다시 붙고, 서 있던 자리와 최근 채팅은 그대로입니다. 왜 이렇게 했는지는 [architecture.md](architecture.md#비용을-0에-가깝게-hibernation)에 있습니다.

### 검색 막기

주소를 아는 사람은 누구나 들어올 수 있지만, 검색 결과에는 나오지 않게 막아 두었습니다. 막는 곳은 세 군데이고, 풀 때는 함께 풉니다.

- `public/robots.txt`
- `public/_headers`: 모든 정적 파일에 `X-Robots-Tag` (같은 파일의 보안 헤더는 검색과 상관없으니 그대로 둡니다)
- `index.html`의 robots 메타

### 무료 요금제 안에서

방 서버는 무료 요금제에 포함되는 SQLite 기반 Durable Object입니다. 아무도 움직이지 않는 동안에는 연결을 유지한 채 잠들어(hibernation) 사용량이 쌓이지 않습니다. 무료 한도(하루 요청 10만 건, WebSocket 수신 메시지는 20개를 1건으로 계산)를 넘으면 그날은 함께 걷기와 깃발이 멈추지만, 정적 파일로 나가는 나머지는 그대로 동작합니다.

한도는 계정 단위라서, 넘으면 같은 계정의 다른 Worker도 다음 날 09:00(한국 시간)까지 함께 멈춥니다. 서버가 거는 제한은 방을 지킬 뿐 이 한도까지 지켜 주지는 못합니다([알고 고른 한계](architecture.md#알고-고른-한계)). 다른 서비스와 떼어 놓으려면 계정을 따로 쓰거나 아래의 Node 서버로 옮깁니다.

## Node 서버로 돌리기

Cloudflare 없이 프로세스 하나로 사이트, 방, 깃발을 모두 내보냅니다. 빌드한 것을 그대로 쓰고, 서버 코드는 빌드하지 않습니다.

```bash
pnpm build
pnpm serve   # http://127.0.0.1:8080
```

설정은 환경 변수입니다.

| 변수 | 기본값 | 뜻 |
|---|---|---|
| `HOST` | `127.0.0.1` | 들을 주소. 기본값은 이 컴퓨터에서만 열립니다. 집 안의 다른 기기에서 보려면 `0.0.0.0` |
| `PORT` | `8080` | 포트 |
| `DATABASE_FILE` | `data/town.sqlite` | 깃발과 최근 채팅을 담는 SQLite 파일. 없으면 만듭니다. `:memory:`로 두면 저장하지 않습니다 |
| `SITE_FOLDER` | `dist/client` | 내보낼 사이트. `pnpm build`가 만드는 폴더입니다 |
| `CLIENT_IP_HEADER` | 없음 | 앞에 둔 프록시가 방문자 주소를 적어 주는 헤더 |
| `PUBLIC_HOST` | 없음 | 방문자가 쓰는 호스트. 프록시가 `Host`를 바꿔서 넘길 때만 필요합니다 |

### 인터넷에 열기

서버는 HTTP로만 말합니다. HTTPS는 앞에 둔 터널이나 리버스 프록시가 맡습니다. 집에서 돌린다면 공유기의 포트를 여는 대신 터널을 쓰는 편이 낫습니다. 집 주소가 드러나지 않고, 밖에서 집으로 들어오는 길도 열지 않습니다. 아래는 각 서비스의 문서를 보고 정리한 것이고, 아직 실제로 열어 보지는 않았습니다.

| 앞에 두는 것 | `CLIENT_IP_HEADER` | 알아 둘 것 |
|---|---|---|
| Cloudflare 임시 터널 | `cf-connecting-ip` | 계정도 도메인도 필요 없음. 켤 때마다 주소가 바뀌고 컴퓨터가 잠들면 사라져서, 잠깐 보여 줄 때만 |
| Cloudflare 터널 | `cf-connecting-ip` | Cloudflare에 올린 도메인이 필요. 주소가 고정 |
| Tailscale Funnel | `x-forwarded-for` | 도메인 없이 주소가 고정. 아직 베타이고 속도 제한이 있음 |
| nginx, Caddy | `x-forwarded-for` | 포트를 직접 열 때. 헤더에 주소가 여럿이면 프록시가 적은 마지막 것을 씀 |

```bash
# 잠깐 열어 보기: 터미널 두 개
CLIENT_IP_HEADER=cf-connecting-ip pnpm serve
cloudflared tunnel --url http://127.0.0.1:8080
```

- **헤더를 빼먹으면 모두가 한 사람이 됩니다.** 프록시를 거친 요청은 전부 같은 주소에서 오기 때문에, 헤더를 정해 주지 않으면 한 방문자의 몫(6자리)을 모두가 나눠 씁니다. 서버가 그런 헤더를 보면 한 번 경고합니다.
- **헤더를 정했으면 다른 길은 막습니다.** 프록시를 거치지 않고 서버에 닿을 수 있는 사람은 그 헤더에 아무 주소나 적을 수 있습니다. 터널이 같은 컴퓨터에서 돈다면 `HOST`를 기본값으로 둡니다.
- **Node를 최신으로 둡니다.** 모르는 사람이 보낸 것을 읽는 서버입니다. 위의 취약점이 있는 Node 26에서는 밖에서 닿을 수 있게 하는 설정(`HOST`, `CLIENT_IP_HEADER`, `PUBLIC_HOST`)을 하면 서버가 시작하지 않습니다.
- **개인 파일이 있는 컴퓨터와 나눕니다.** 오래 켜 둘 것이라면 따로 둔 작은 컴퓨터나 컨테이너가 낫습니다.

### 켜 두기

- **끄기.** SIGTERM이나 Ctrl+C를 받으면 연결을 모두 닫고 채팅 기록을 저장한 뒤 끝납니다. 길어야 4초쯤 걸리고, 접속해 있던 브라우저는 서버가 돌아오면 스스로 다시 붙습니다. 파일을 받던 중이었다면 끊기므로 새로 고쳐야 합니다.
- **다시 켜기.** 죽었을 때와 컴퓨터가 켜질 때 서버를 다시 띄우는 일은 systemd, launchd, Docker 같은 것에 맡깁니다.
- **새 버전.** 사이트는 시작할 때 메모리에 읽어 두므로, `pnpm build` 뒤에 서버를 다시 켜야 바뀝니다.
- **백업.** 저장되는 것은 SQLite 파일 하나입니다. 켜 둔 채로 복사하면 아직 옮겨 적지 않은 것이 빠지므로 `sqlite3 data/town.sqlite ".backup data/town-backup.sqlite"`로 받습니다. 대화와 깃발이 들어 있으므로, git이 무시하는 `data/` 안에 둡니다.

## 남은 일

- 여러 사람이 여러 기기로 동시에 들어온 상태 확인
- 실제 휴대폰에서 확인 (iPhone 시뮬레이터 점검은 마쳤습니다. [mobile-check.md](mobile-check.md))
- 검색 노출을 열기 전: 채팅 신고·차단, 그다음 검색 막기 풀기
