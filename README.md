# 별 보러 가자

[![CI](https://github.com/ohyr/byeol-boreo-gaja/actions/workflows/ci.yml/badge.svg)](https://github.com/ohyr/byeol-boreo-gaja/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](#라이선스)

걸어 다니며 즐기는 천문 체험 3D 월드입니다. 2022년 SSAFY 팀 프로젝트 「별보러가자」를 React Three Fiber와 Cloudflare로 처음부터 다시 만들었습니다. 리뉴얼은 2026년 11월 말부터 오용록([@ohyr](https://github.com/ohyr))이 혼자 진행하고 있습니다.

**[바로 들어가 보기 →](https://byeol-boreo-gaja.ohyr.workers.dev)** 로그인 없이 닉네임과 캐릭터만 고르면 들어갈 수 있습니다. 데스크톱 브라우저와 iPhone Safari(시뮬레이터)에서 확인했습니다.

![마을 교차로. 천문대 앞에 선 다른 방문자의 머리 위에 뜬 채팅 말풍선과 왼쪽 아래의 최근 채팅](docs/images/world.webp)

## 이 프로젝트에서 볼 만한 것

- **규칙은 한 벌, 서버는 둘.** 함께 걷기와 채팅의 규칙은 소켓도 저장소도 모르는 TypeScript 코드(`server/core`)이고, Cloudflare Durable Object와 Node 서버가 이를 함께 씁니다. 공개 주소는 Cloudflare에서 돕니다. 아무도 움직이지 않으면 방이 메모리에서 내려가므로(hibernation) 무료 요금제 한도 안에서 운영할 수 있습니다. 직접 돌릴 때는 Node 프로세스 하나가 사이트, WebSocket, 저장까지 맡습니다. 메시지 규칙은 브라우저와 서버가 같은 파일(`protocol.ts`)을 쓰고, 두 서버는 가짜 접속자를 붙이는 같은 점검(`pnpm check:room`)을 통과합니다. → [규칙은 한 벌, 서버는 둘](docs/architecture.md#규칙은-한-벌-서버는-둘)
- **아무나 들어올 수 있는 방 지키기.** 로그인이 없으므로 주소를 방문자로 보고(IPv6는 /64 하나), 자리, 연결, 들어오는 횟수, 말하는 속도, 깃발에 상한을 둡니다. 인사하지 않는 연결, 끊어도 계속 말하는 연결, 받지 않고 쌓이게 두는 연결을 실제로 붙여 보며 확인했습니다. 막지 못하는 것도 적어 두었습니다. → [서버가 지키는 것](docs/architecture.md#서버가-지키는-것)
- **초당 60번 바뀌는 값은 React 밖에.** 내 위치와 다른 사람의 위치는 프레임 루프(`useFrame`)가 직접 읽는 변수에 두고, 누가 있는지만 zustand에 둡니다. 위치가 초당 10번씩 도착해도 React는 다시 그리지 않고, 사람이 들어오고 나갈 때만 컴포넌트가 바뀝니다. → [상태를 세 곳에 나눈 이유](docs/architecture.md#상태를-세-곳에-나눈-이유)
- **에셋 130MB를 1.1MB로, 출처는 하나씩 대조.** 2022년 월드는 에셋만 약 130MB였습니다. glTF Transform으로 만든 변환 스크립트(재질 변환, 메시 병합, WebP 텍스처, meshopt 압축)로 먼저 약 6MB까지 줄였습니다. 그다음 2022년에 팀이 모은 파일을 공개된 원본과 면 개수, 노드 이름, 파일 속 정보로 대조해 출처를 찾았고, 찾지 못했거나 다시 배포할 수 없는 것은 코드로 다시 그리거나 NASA와 CC0 모델로 바꿨습니다. 지금 월드가 받는 에셋은 모델 넷과 하늘 사진 하나, 약 1.1MB입니다. → [3D 장면](docs/architecture.md#3d-장면), [ASSETS.md](ASSETS.md)
- **녹음 파일 없는 배경음악.** 장소마다 조성, 빠르기, 악기 구성을 규칙으로 적어 두고, 브라우저가 Web Audio로 그 자리에서 곡을 지어 연주합니다. 곡을 만드는 부분은 Web Audio와 떼어 낸 순수 함수라서 단위 테스트로 검증합니다. → [배경음악](docs/architecture.md#배경음악)
- **휴대폰에서도 걷고 말합니다.** 조이스틱과 점프 버튼, 프레임 속도에 맞춘 해상도 조절, iOS 키보드가 화면을 밀어 올릴 때 앱을 보이는 영역에 맞추는 처리까지 iPhone 시뮬레이터로 확인했습니다. → [휴대폰 대응](docs/architecture.md#휴대폰-대응)
- **알고 고른 한계.** 위치를 브라우저가 정하게 둔 이유, 퀴즈 채점을 브라우저에 둔 대가, 다시 만든다면 바꿀 것을 적었습니다. → [알고 고른 한계](docs/architecture.md#알고-고른-한계)

## 둘러보기

<table>
  <tr>
    <td width="50%"><img src="docs/images/moon.webp" alt="달 표면. 떡방아를 찧는 달토끼와 그 옆에 방문자들이 꽂은 깃발"></td>
    <td width="50%"><img src="docs/images/museum.webp" alt="인공위성 박물관 1층. 붉은 카펫 양옆과 끝에 선 우주 망원경 모형들"></td>
  </tr>
  <tr>
    <td>달: 달토끼의 OX 퀴즈를 맞히면 깃발을 꽂고, 꽂은 깃발은 모두에게 보입니다</td>
    <td>인공위성 박물관: 우주 망원경 여섯 기. 망원경을 누르면 설명이 나옵니다</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/galaxy.webp" alt="노란 중심과 푸른 나선팔이 보이는 은하와 오른쪽 아래의 작은 우주선"></td>
    <td width="50%"><img src="docs/images/phone.webp" alt="휴대폰 화면 두 장. 달에 앉은 마스코트 로고가 있는 첫 화면과, 조이스틱과 빠른 말 버튼이 펼쳐진 월드"></td>
  </tr>
  <tr>
    <td>액자 속 우주: 은하 사진 속으로 들어가 별 5만 개로 된 은하를 둘러봅니다</td>
    <td>휴대폰: 조이스틱으로 걷고, 빠른 말로 글을 치지 않고 인사합니다</td>
  </tr>
</table>

## 2022 원작에서 달라진 점

| | 2022 원작 | 리뉴얼 |
|---|---|---|
| 3D | A-Frame 1.3 | React Three Fiber |
| 캐릭터 | 카메라에 붙은 모델, 충돌 없음 | 물리 기반 캐릭터 컨트롤러, 3인칭 카메라 |
| 월드 에셋 | 약 130MB | 약 1.1MB(모델 넷과 하늘 사진 하나, 나머지는 코드로 그림) |
| 서버 | Spring Boot, MySQL, Redis, Kafka | 정적 파일 우선, 필요한 부분만 서버리스(Node 프로세스 하나로도 돌아감) |
| 실시간 | 채팅만 (WebSocket + Kafka + Redis) | 채팅과 캐릭터 위치 (WebSocket) |
| 배경음악 | 장소마다 다른 녹음 곡(출처 불명) | 장소마다 브라우저가 연주하는 곡 |
| 액자 속 은하 | 거의 흰색인 점 5만 개 | 같은 별 위치에 색, 밝기, 크기를 입혀 노란 중심과 푸른 나선팔이 보이는 은하 |

원작은 서버가 내려가 더는 실행되지 않습니다. 원작의 플레이어 캐릭터는 다른 게임의 캐릭터여서 가져오지 않았고, 팀원이 그린 로고의 마스코트를 코드로 만들어 씁니다. 마을 주민 다섯과 달토끼도 원작의 이름과 설정만 이어받아 코드로 새로 그렸습니다(`src/scenes/figures/`). 배경음악은 원곡에서 조성, 빠르기, 비트와 베이스의 세기만 측정해 따르고 곡은 새로 지었습니다(`src/audio/`).

## 할 수 있는 것

- **들어가기.** 닉네임과 캐릭터(목도리 색, 머리 장식)를 고르면 바로 월드로 갑니다. 다시 오면 이어서 들어갈 수 있습니다.
- **마을 걷기.** 3인칭 캐릭터로 도로와 다섯 장소(천문대, 도서관, 인공위성 박물관, 우주선, 별자리 운세) 사이를 걷고, 달리고, 뜁니다. 느낌표가 뜬 주민에게 말을 걸면 장소를 소개해 줍니다.
- **함께 걷기와 채팅.** 같은 시간에 들어온 사람(한 번에 20명까지)의 캐릭터와 닉네임이 보이고, 채팅은 말한 사람의 머리 위에 말풍선으로도 뜹니다.
- **천문대.** 360° 오로라 파노라마와 Stellarium(외부 서비스 임베드)을 볼 수 있습니다.
- **도서관과 별자리 운세.** 별자리, 행성, 우주비행사, 우주 상식을 다룬 책 31권과 열두 별자리의 오늘 운세가 있습니다. 글은 모두 새로 썼습니다.
- **인공위성 박물관.** 1층에 우주 망원경 여섯 기, 엘리베이터로 올라가는 2층에 천체 사진 열 장이 있습니다.
- **달 여행.** 우주선을 타고 달에 갑니다. 중력이 약해 높이 뜁니다.
- **장소마다 다른 배경음악.** 마을, 천문대, 도서관, 박물관, 달 등 장소마다 다른 곡이 나옵니다.

다른 방문자가 보이는 곳은 마을뿐입니다. 건물 안과 달은 혼자 둘러보고, 달의 깃발만 모두에게 보입니다.

<details>
<summary>조작법</summary>

| 조작 | 동작 |
|---|---|
| `W` `A` `S` `D` / 방향키 | 이동 |
| `Shift` | 달리기 |
| `Space` | 점프 |
| 드래그 / 휠 | 시점 회전 / 확대·축소 |
| `E` / 클릭 | 주민에게 말 걸기 |
| `Enter` | 채팅 입력 (`Esc`로 돌아가기) |

휴대폰에서는 왼쪽 아래 조이스틱(끝까지 밀면 달리기)과 오른쪽 아래 점프 버튼을 씁니다. 화면을 끌면 시점이 돌고, 두 손가락으로 확대·축소합니다. 월드 메뉴의 "장소 바로가기"로 걷지 않고 바로 갈 수도 있습니다.

</details>

## 직접 실행하기

Node 24.12 이상(26이라면 26.15.1 이상)과 pnpm이 필요합니다. Cloudflare 계정은 없어도 됩니다.

```bash
pnpm install
pnpm dev     # 화면과 방 서버가 함께 뜹니다
pnpm check   # 타입 검사 + 린트 + 테스트

pnpm build && pnpm serve   # 빌드한 것을 Node 서버로 실행: http://127.0.0.1:8080
```

함께 걷기는 브라우저 창 두 개를 열어 혼자 확인할 수 있습니다. 개발용 화면, 서버 점검, 에셋 다시 만들기, 배포, Node 서버를 인터넷에 여는 방법은 [docs/development.md](docs/development.md)에 있습니다.

## 기술 스택

| 영역 | 사용한 것 |
|---|---|
| 화면 | React 19, TypeScript 6, Vite 8, React Router 8, zustand, Tailwind CSS 4, shadcn/ui |
| 3D | React Three Fiber 9, drei, three.js, @react-three/rapier(캐릭터 컨트롤러와 충돌) |
| 서버(공개 주소) | Cloudflare Workers, Durable Objects(SQLite, hibernating WebSocket) |
| 서버(직접 돌릴 때) | Node, ws, node:sqlite |
| 소리 | Web Audio API |
| 에셋 변환 | glTF Transform, meshoptimizer, sharp |
| 품질 | Vitest, ESLint, GitHub Actions |

각각을 고른 이유와 다른 선택지는 [docs/architecture.md](docs/architecture.md#기술-스택과-고른-이유)에 있습니다.

## 문서

| 문서 | 내용 |
|---|---|
| [docs/architecture.md](docs/architecture.md) | 구조와 기술 결정: 스택을 고른 이유, 상태 나누기, 실시간 방과 두 서버, 한계와 다시 만든다면 |
| [docs/development.md](docs/development.md) | 개발과 배포: 로컬에서 확인하기, 서버 점검, 에셋 다시 만들기, Cloudflare에 배포, Node 서버로 돌리기 |
| [docs/mobile-check.md](docs/mobile-check.md) | iPhone 시뮬레이터 점검 기록 |
| [ASSETS.md](ASSETS.md) | 에셋 하나하나의 출처, 라이선스, 확인한 근거 |

## 알려진 한계

- 월드에 들어갈 때 받는 JS가 큽니다(gzip 약 1.2MB). 물리 엔진(rapier)이 WebAssembly를 품고 있어서입니다. 랜딩 페이지는 이를 받지 않습니다(약 120KB).
- 함께 걷기는 가짜 접속자 점검과 브라우저 여러 창으로 확인했습니다. 여러 사람이 각자의 기기로 동시에 들어온 상태는 아직 확인하지 못했습니다.
- Node 서버는 제 컴퓨터에서만 돌려 봤습니다. 터널이나 프록시를 앞에 두고 인터넷에 열어 보는 것은 아직입니다.
- 채팅과 깃발에는 신고, 차단, 지우기 기능이 없습니다.
- 달 퀴즈는 브라우저에서 채점하므로 마음먹으면 풀지 않고도 깃발을 꽂을 수 있습니다. 대신 꽂는 횟수를 제한합니다.

## 원작과 크레딧

「별보러가자」는 2022년 SSAFY에서 여섯 명이 함께 만든 팀 프로젝트입니다. 원작 저장소: <https://github.com/ohyr/byeolboleogaja>

월드 구성, 주민의 이름과 대사, 로고와 그 마스코트는 원작 팀의 것입니다. 사용한 모델, 사진, 글꼴의 출처는 앱의 크레딧 화면(랜딩 아래, 월드 메뉴)과 [ASSETS.md](ASSETS.md)에 있습니다.

## 라이선스

이 저장소의 소스 코드는 [MIT 라이선스](LICENSE)를 따릅니다. 다음은 MIT에 포함되지 않습니다.

- **`public/`과 `assets-src/`의 모델, 텍스처, 사진, 그리고 이것들이 찍힌 `docs/images/`의 스크린샷.** 파일마다 원래의 라이선스(CC0, CC BY 4.0, CC BY-SA 3.0·4.0, NASA 공개 자료, Unsplash 라이선스)를 따릅니다. 항목별 내용은 [ASSETS.md](ASSETS.md)에 있습니다.
- **2022년 원작 팀의 것.** 로고와 로고 속 마스코트의 디자인, 월드 구성, 주민의 이름과 대사, 그리고 원작 팀이 쓴 퀴즈와 로딩 화면 문구는 원작 팀에 권리가 있습니다. 이를 코드로 옮긴 부분(예: `src/scenes/avatar/`, `src/scenes/figures/`, `src/scenes/world/world-data.ts`, `src/hud/MoonHud.tsx`, `src/data/`)도 코드는 MIT로 쓸 수 있지만, 그 디자인과 월드 구성, 이름, 글까지 쓸 수 있게 허락하지는 않습니다.
