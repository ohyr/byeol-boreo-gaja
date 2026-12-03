# 에셋 출처

아래 표에서 "교체 대상"이던 것은 2026-12-03에 모두 교체했습니다. 그래도 이 저장소를 그대로 공개하지는 않습니다(이유는 아래에 있습니다).

원본의 에셋은 팀원들이 각자 인터넷에서 모은 것입니다. 무료 사이트와 유료 사이트가 섞여 있고, 4년이 지나 누가 어디서 받았는지 기억으로는 되짚기 어렵습니다. 그래서 2026-12-03에 원본 파일을 하나씩 뜯어보고 공개된 원본과 대조해 출처를 찾았습니다. 찾은 것은 표에 근거와 함께 적었고, 찾지 못했거나 찾았지만 그대로 쓸 수 없는 것은 "교체 대상"으로 두었습니다. 지금까지 교체한 것은 물고기 머리 성운 사진(2026-12-03, 첫 배포 전), 코드로 다시 만든 열 가지(느낌표, 울타리, 엘리베이터, 달 깃대, 박물관 2층 갤러리 방, 마녀의 집, 박물관, 천문대, 마을 땅, 달 땅. 2026-12-03), NASA가 공개한 모델로 바꾼 네 가지(찬드라, 스피처, 우주선, 위성. 2026-12-03), Quaternius의 CC0 모델로 바꾼 여섯 가지(주민 5명, 도서관. 2026-12-03), Poly Haven의 CC0 재질과 바위를 입힌 달 땅(2026-12-03), Poly Haven의 CC0 사진으로 바꾼 마을 하늘(2026-12-03)입니다. 교체 대상은 이제 남아 있지 않습니다. 라이선스와 상관없이 더 어울리는 것으로 바꾸려는 것은 [교체 대상과 대체 후보](#교체-대상과-대체-후보)에 있습니다.

유료 에셋은 보통 구매한 사람이 자기 결과물에 넣어 쓰는 것만 허용하고, 파일 자체를 다시 배포하는 것은 금지합니다. 그런 파일이 섞여 있으므로, 교체를 마친 뒤에도 이 저장소를 그대로 공개하지 않습니다. 예전 파일이 커밋 기록에 남기 때문에, 기록을 정리하거나 새 저장소로 옮긴 뒤에 공개합니다.

출처가 확인되어 계속 쓸 수 있는 것은 앱의 크레딧 화면(`/credits`, 데이터는 `src/data/credits.ts`)에 표기합니다. 표기가 필요한 에셋을 새로 쓰면 그 파일에도 추가하세요. 망원경 모델과 갤러리 사진은 설명 대화상자에도 표기합니다(`src/data/telescopes.ts`의 `modelCredit`, `src/data/gallery.ts`의 `credit`).

`public/`의 파일은 물고기 머리 성운 사진, NASA 모델 네 개, Quaternius 모델 다섯 개, Poly Haven의 바위 하나와 달 표면 텍스처 둘, 마을 하늘 사진 하나를 빼면 모두 2022년 원본 저장소의 에셋을 `pnpm assets`로 변환한 것입니다. 코드로 다시 만든 것은 파일이 없고, 대신하게 된 2022년 파일은 `public/`에서 지웠습니다(예전 커밋 기록에는 남아 있습니다). 원본 파일 경로는 `assets-src/`로 시작하면 이 저장소, 아니면 원본 저장소의 `frontend/src/assets/` 기준입니다.

NASA 모델은 2026-12-03에 [NASA-3D-Resources 저장소](https://github.com/nasa/NASA-3D-Resources)에서 받았고, 받은 파일을 손대지 않은 채 `assets-src/nasa/`에 넣어 두었습니다. `pnpm assets`가 이 파일도 함께 변환합니다(Draco 압축을 풀고, 필요한 부분만 남기고, 색을 입히는 일까지 `scripts/optimize-assets.mjs`에 적혀 있습니다).

Quaternius 모델은 2026-12-03에 받았고, 받은 파일을 손대지 않은 채 `assets-src/quaternius/`에 묶음별로 넣어 두었습니다. 묶음은 넷이고 묶음 페이지는 모두 CC0라고 밝히고 있습니다. [Ultimate Space Kit](https://quaternius.com/packs/ultimatespacekit.html), [Buildings Pack](https://quaternius.com/packs/buildings.html)은 [quaternius.com](https://quaternius.com/)의 묶음 페이지에 걸린 내려받기 링크(제작자의 Google Drive 폴더)에서 필요한 파일만 받았고, 묶음에 들어 있는 `License.txt`(CC0 1.0)를 함께 두었습니다. Buildings Pack에는 glTF 파일이 없어서 `pnpm assets`가 OBJ와 MTL을 직접 읽습니다. [Ultimate Modular Men](https://quaternius.com/packs/ultimatemodularcharacters.html)과 [Ultimate Modular Women](https://quaternius.com/packs/ultimatemodularwomen.html)은 그날 제작자의 Drive가 내려받기 한도를 넘겨 받을 수 없었습니다. 그래서 제작자가 직접 운영하는 [Poly Pizza 계정](https://poly.pizza/u/Quaternius)에 올라와 있는 같은 캐릭터를 받았습니다(각 모델 페이지의 표시도 CC0). 이 두 폴더에는 묶음의 `License.txt`가 없고, 받은 주소와 md5를 적은 `SOURCE.txt`를 대신 두었습니다.

Poly Haven의 파일은 2026-12-03에 [polyhaven.com](https://polyhaven.com/)의 자산 페이지가 가리키는 주소(`dl.polyhaven.org`)에서 필요한 것만 받았고, 받은 파일을 손대지 않은 채 `assets-src/polyhaven/`에 넣어 두었습니다. Poly Haven의 자산은 모두 CC0입니다([라이선스 안내](https://polyhaven.com/license)). 받은 것은 셋입니다: [Moon Meteor 01](https://polyhaven.com/a/moon_meteor_01)의 색과 노멀 텍스처(2k), [Moon Rock 01](https://polyhaven.com/a/moon_rock_01)의 모델(1k), [Lakeside Night](https://polyhaven.com/a/lakeside_night)의 사진(8192×4096 JPG). 하늘 사진은 38MB라서 저장소에 넣지 않았습니다(`.gitignore`). 다시 만들려면 <https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/lakeside_night.jpg>(md5 `930c5c7556cb1a83c855eae35d4e9718`)를 `assets-src/polyhaven/lakeside_night/`에 받아 두고 `pnpm assets sky-world`를 실행합니다. 파일이 없으면 그 작업만 건너뜁니다.

## 지금 쓰는 것

| 파일 | 원본 | 출처 · 라이선스 | 상태 |
|---|---|---|---|
| 마을 땅 (도로, 보도, 건물 마당, 가로등, 나무, 도로 표지판) | 없음 | 코드로 만든 도형. `src/scenes/world/town-plan.ts`가 도로·보도·마당의 자리와 높이를 정하고, `TownGround.tsx`가 그대로 땅을, `TownDecor.tsx`가 가로등·나무·표지판을 만듦. 아스팔트와 포장 무늬, 가로등 불빛도 실행할 때 그리는 텍스처라 받는 파일이 없음. 출처를 찾지 못한 2022년 모델(3ds Max(V-Ray) 장면을 Blender로 내보낸 파일)을 대신함. 그 모델의 파일은 쓰지 않았고, 건물과 주민이 선 자리가 그대로 맞도록 길의 자리·폭과 세 가지 높이(도로, 보도, 마당)만 그 모델에서 재어 따름. 가로등, 나무, 큰길 위의 길 안내 표지판은 새로 디자인 | 문제 없음 |
| `models/world/library.glb` | `assets-src/quaternius/buildings-pack/Building1_Large.obj`, `.mtl` | Quaternius [Buildings Pack](https://quaternius.com/packs/buildings.html)의 `Building1_Large` · CC0. 모양은 그대로 두고 크기와 방향만 맞췄고(길이 96, 문이 도로 쪽), 재질별 단색을 팔레트 하나로 모음. 크레딧 화면에 표기. 출처를 찾지 못한 2022년 모델(Blender로 내보낸 파일, 노드 이름 `Library_Large_003`)을 대신함 | 문제 없음 |
| 인공위성 박물관 | 지붕의 돔만 파일: `assets-src/quaternius/ultimate-space-kit/GeodesicDome.gltf` → `models/world/museum-dome.glb` | 몸체는 코드로 만든 도형 (`src/scenes/world/Museum.tsx`): 흰 원통에 보라색 띠와 창, 기둥 둘이 받친 현관. 지붕의 유리 돔은 Quaternius [Ultimate Space Kit](https://quaternius.com/packs/ultimatespacekit.html)의 Geodesic Dome · CC0이고 크레딧 화면에 표기. 출처를 찾지 못한 2022년 모델(Blender로 내보낸 파일, 노드 이름 `CornerHouse`, `Columns`)을 대신함. 그 모델의 파일은 쓰지 않았고, 흰 벽에 보라색 띠라는 배색만 이어받아 새로 디자인 | 문제 없음 |
| 마녀의 집 (별자리 운세) | 없음 | 코드로 만든 도형 (`src/scenes/world/WitchHouse.tsx`). 출처를 찾지 못한 2022년 모델을 대신함. 그 모델의 생김새를 본뜨지 않고, 같은 자리에 둥근 탑과 고깔 지붕으로 새로 디자인 | 문제 없음 |
| `models/world/spaceship.glb` (마을과 달의 우주선) | `assets-src/nasa/Space Shuttle (A).glb` | NASA 3D Resources의 [Space Shuttle (A)](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Space%20Shuttle%20(A)). 발사 때의 묶음 전체가 든 파일에서 궤도선만 남김(연료 탱크, 부스터, 그림이 없는 날개 표식, 볼트 머리는 뺌). 파일은 온통 회색이지만 재질이 실제 도색대로 나뉘어 있어 그에 맞춰 색을 입힘. 착륙 장치는 모델에 없어 코드로 만든 도형(`src/scenes/shared/Shuttle.tsx`). 크레딧 화면에 표기. 2022년 모델을 대신함: 그 모델은 Windows의 "3D 라이브러리"(그림판 3D와 3D 뷰어에 딸린 모델 모음)의 우주왕복선이었고(면 13,079개 일치), Microsoft가 다시 배포해도 된다고 허락한 조항을 찾지 못했음 | 문제 없음 |
| `models/world/satellite.glb` | `assets-src/nasa/Satellite Kit body 1.glb`, `wings 2.glb`, `radio 2.glb` | NASA 3D Resources의 [Satellite Kit](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Satellite%20Kit). 부품 아홉 개 가운데 몸통·날개·안테나 하나씩을 맞춰 한 모델로 만들고 몸통에 금색을 입힘. 크레딧 화면에 표기. 2022년 모델을 대신함: 같은 3D 라이브러리의 인공위성이었음(면 34,981개 일치) | 문제 없음 |
| 천문대 | 없음 | 코드로 만든 도형 (`src/scenes/world/Observatory.tsx`): 창에 불이 켜진 둥근 탑, 틈이 열린 돔, 그 틈으로 하늘을 보는 망원경. 출처를 찾지 못한 2022년 모델(우주선·위성과 같은 도구로 저장한 파일이라 3D 라이브러리에서 왔을 가능성이 컸음)을 대신함. 그 모델의 생김새를 본뜨지 않고 새로 디자인 | 문제 없음 |
| `models/world/npc-*.glb` (3개) | `assets-src/quaternius/ultimate-modular-men/business-man.glb`, `ultimate-modular-women/woman-formal.glb`, `woman-casual.glb` | Quaternius [Ultimate Modular Men](https://quaternius.com/packs/ultimatemodularcharacters.html), [Ultimate Modular Women](https://quaternius.com/packs/ultimatemodularwomen.html) · CC0. 사람인 주민 셋이고, 이름에 어울리게 꾸몄습니다. 천문대의 오박사는 정장 차림의 남성(윗옷을 흰 가운으로, 머리를 회색으로 다시 칠함), 도서관의 박배우는 드레스 차림의 여성(왼팔을 굽혀 가슴에 책을 안음), 박물관의 윤쿼카는 티셔츠 차림의 여성(쿼카의 갈색으로 다시 칠하고 둥근 귀를 달음). 책과 귀는 코드로 만들어 뼈에 붙였고(`src/scenes/world/wearables.ts`), 색칠과 팔 굽히기는 `pnpm assets`가 합니다. 들어 있던 여러 동작 가운데 가만히 선 동작(`Idle`)만 남김. 크레딧 화면에 표기. 출처를 찾지 못한 2022년 모델(우주선·위성과 같은 도구로 저장한 파일이고 생김새도 3D 라이브러리의 캐릭터와 비슷했음)을 대신함. 처음 교체할 때는 Ultimate Monsters의 마법사·외계인·고양이와 Ultimate Space Kit의 개구리 우주비행사를 썼으나, 라이선스만 보고 골라 이름과 어울리지 않아서 같은 날 사람 모델로 다시 바꿈 | 문제 없음 |
| 권토끼와 이빙빙 | 없음 | 코드로 만든 도형 (`src/scenes/figures/`). 플레이어 캐릭터와 같은 방식(단색에 그림자 한 띠, 잉크 외곽선)으로 그림. 별자리 운세의 권토끼는 실크햇을 쓰고 별무늬 망토를 두른 흰 토끼(한쪽 귀가 접혀 있고, 별이 달린 지팡이를 돌리다 가끔 윙크함), 우주선의 이빙빙은 유리 헬멧을 쓴 우주복 차림의 아기곰(손을 흔들며 콩콩 뜀. 마을과 달 양쪽). 2022년 캐릭터에서는 '마술사 모자를 쓴 흰 토끼', '신난 우주비행사'라는 설정만 이어받았고 생김새는 새로 디자인. 2026-12-03부터 하루 동안은 Quaternius의 토끼(Ultimate Monsters의 Bunny)와 우주비행사(Ultimate Modular Men의 Astronaut)를 썼으나, 캐릭터 느낌이 맞지 않아 2026-12-04에 코드로 다시 만듦 | 문제 없음 |
| 주민 머리 위의 느낌표 | 없음 | 코드로 만든 도형 (`src/scenes/world/Npc.tsx`). 출처를 찾지 못한 2022년 모델을 대신함 | 문제 없음 |
| `textures/sky-world.webp` | `assets-src/polyhaven/lakeside_night/lakeside_night.jpg` (저장소에는 없음) | Poly Haven [Lakeside Night](https://polyhaven.com/a/lakeside_night) (사진 Greg Zaal, 보정 Jarod Guest) · CC0. 크레딧 화면에 표기. 호숫가에서 길게 노출해 찍은 360° 사진이라 해 질 녘처럼 밝고 둘레에 나무와 둑이 서 있어서, 하늘만 씀: 사진의 별과 은하수, 지평선의 노을은 그대로 두고 밤처럼 어둡고 파랗게 손봤고, 나무와 둑은 옆의 하늘빛으로 덮었고, 노을에서 먼 쪽의 낮은 하늘은 사진의 하늘빛에 별을 그려 넣었고, 지평선 아래는 어두운 땅과 낮은 언덕으로 그림 (`scripts/optimize-assets.mjs`의 `nightSky`). 노을은 2022년 하늘에서 노을이 있던 방향에 둠. 출처를 확인하지 못한 2022년 하늘 사진(`img/world/bg-world.jpg`)을 대신함. 그 파일 속 정보(XMP)에는 제목 "Green Coast by night 360", 제작자 "Gianni Lisci"가 적혀 있었지만, 그 이름으로 웹 검색, Flickr, Wikimedia Commons, Adobe Stock을 찾아도 올려 둔 페이지와 라이선스를 찾지 못함(2026-12-03) | 문제 없음 |
| `images/logo.webp` | `img/common/logo-rmbg.png` | 원작 팀 로고. 팀원이 직접 그린 그림(2026-12-03 확인). 크레딧 화면의 원작 항목에 표기 | 문제 없음 |
| `textures/pano-aurora.webp`, `images/pano-aurora-thumb.webp` | `img/observatory/img-aurora360-1.jpg` | [Unsplash 사진](https://unsplash.com/photos/IuyhXAia8EA) · Bryan Goff · Unsplash 라이선스(원본 코드 주석에 주소가 남아 있음). 표기 의무는 없지만 크레딧 화면에 표기 | 문제 없음 |
| `models/museum/jwst.glb` | `model/museum/mdl-james.glb` | [The James Webb Space Telescope](https://sketchfab.com/3d-models/the-james-webb-space-telescope-dcb95b3193be49e7a60192055df2315d) · Ignazio Pillitteri · CC BY 4.0. 설명 대화상자에 표기 | 문제 없음 |
| `models/museum/hubble.glb` | `model/museum/mdl-hubble.glb` | NASA 3D Resources의 [Hubble Space Telescope (A)](https://science.nasa.gov/3d-resources/hubble-space-telescope-a/). 면 7,672개 일치. NASA가 저작권 없이 공개한 자료. 설명 대화상자와 크레딧 화면에 표기 | 문제 없음 |
| `models/museum/kepler.glb` | `model/museum/mdl-kepler.glb` | NASA 3D Resources의 [Kepler (A)](https://science.nasa.gov/3d-resources/kepler-a/). 노드 이름 7개와 삼각형 9,042개 일치. 표기는 허블과 같음 | 문제 없음 |
| `models/museum/fermi.glb` | `model/museum/mdl-fermi.glb` | NASA 3D Resources의 [Fermi Gamma-ray Large Area Space Telescope](https://science.nasa.gov/3d-resources/fermi-gamma-ray-large-area-space-telescope/). 파일 안에 변환 전 이름 `FERMI-GLAST`가 남아 있고 삼각형 수가 1% 안에서 같음. 표기는 허블과 같음 | 문제 없음 |
| `models/museum/chandra.glb`, `spitzer.glb` | `assets-src/nasa/Chandra X-ray Observatory.glb`, `Spitzer Space Telescope.glb` | NASA 3D Resources의 [Chandra X-ray Observatory](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Chandra%20X-ray%20Observatory), [Spitzer Space Telescope](https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Spitzer%20Space%20Telescope). 모양은 그대로 두고 가볍게만 함(스피처는 삼각형을 62,000개에서 27,000개로 줄이고 43가지 단색을 팔레트 하나로 모음). 설명 대화상자와 크레딧 화면에 표기. 2022년 모델을 대신함: 그 모델은 Sketchfab에 uperesito가 올린 [Chandra](https://sketchfab.com/3d-models/b77e540d3df24727b83ed1b818091376), [Spitzer](https://sketchfab.com/3d-models/cf7859160b3e485db98eb1964331d663)와 면 개수가 똑같았는데, CC BY 4.0 표시와 달리 올린 사람의 설명으로는 Celestia Motherlode의 애드온에서 가져온 것이고 그곳에는 라이선스가 "unknown"으로 적혀 있었음 | 문제 없음 |
| `models/museum/exit-sign.glb` | `model/museum/mdl-exit.glb` | [Low poly emergency exit sign](https://sketchfab.com/3d-models/low-poly-emergency-exit-sign-c722867b5bf5457daf598bb3bc68dd24) · Mckai · CC BY 4.0. 크레딧 화면에 표기 | 문제 없음 |
| `models/museum/galaxy.glb` | `model/museum/mdl-rubin.glb` | [Need some space?](https://sketchfab.com/3d-models/need-some-space-d6521362b37b48e3a82bce4911409303) · Loïc Norgeot · CC BY 4.0. 장면과 크레딧 화면에 표기. 파일은 원본 그대로(거의 흰색인 점 5만 개)이고, 장면이 별의 위치만 읽어 색·밝기·크기를 새로 입힘(변경 사실도 함께 표기) | 문제 없음 |
| `models/museum/lodos.glb` | `model/museum/mdl-spaceship.glb` | [Lodos](https://sketchfab.com/3d-models/lodos-ff4b129e2c9f4dac9a910362894646cb) · WKFO · CC BY-SA 4.0. 장면과 크레딧 화면에 표기. 변환한 이 파일도 CC BY-SA 4.0 | 문제 없음 |
| 박물관 2층 갤러리 방 | 없음 | 코드로 만든 도형 (`src/scenes/museum/gallery-room.ts`, `GalleryRoom.tsx`). 2022년 모델을 대신함. 그 모델은 Sketchfab 스토어의 유료 모델 [ART Gallery VR](https://sketchfab.com/3d-models/26458a69ea1a428783ae67381f8e5029)(vslite, US$14)로 보여 다시 배포할 수 없었음. 새 방은 그 모델의 파일이나 텍스처를 쓰지 않고, 2022년 장면 코드에 있던 사진 자리만 그대로 두고 새로 설계함 | 문제 없음 |
| 박물관의 울타리와 엘리베이터 | 없음 | 코드로 만든 도형 (`src/scenes/museum/Fence.tsx`, `Elevator.tsx`). 출처를 찾지 못한 2022년 모델을 대신함 | 문제 없음 |
| `images/gallery/*.webp` 중 8장 | `img/museum/img-*.{png,jpg}` | 허블 우주망원경 사진. 사진별 출처와 표기는 [갤러리 사진](#갤러리-사진) 표. 설명 대화상자와 크레딧 화면에 표기 | 문제 없음 |
| `images/gallery/horsehead-nebula.webp` | `img/museum/img-Horsehead nebula.jpg` | 허블 사진이 아니라 Ken Crawford의 사진 · CC BY-SA 3.0. 표기했고, 줄이고 형식을 바꾼 이 파일도 CC BY-SA 3.0 | 문제 없음 |
| `images/gallery/fishhead-nebula.webp` | 없음 (새로 받은 사진) | Wikimedia Commons의 [Astrophoto Andy 사진](https://commons.wikimedia.org/wiki/File:Fish_Head_Nebula_IC1795_-_Flickr_-_astrophotography_andy.jpg) · CC0. 성운이 가운데 오도록 자르고 줄임. 설명 대화상자와 크레딧 화면에 표기. 원작의 사진을 대신함([갤러리 사진](#갤러리-사진) 표 아래) | 문제 없음 |
| 달토끼와 절구 | 없음 | 코드로 만든 도형 (`src/scenes/figures/MoonRabbit.tsx`). 권토끼·이빙빙과 같은 방식으로 그림: 빨간 머리띠를 맨 흰 토끼가 두 손으로 떡메를 쥐고 허리를 숙여 가며 앞쪽 절구에 떡방아를 찧음(내리칠 때 떡이 눌리고 눈을 질끈 감음). 2022년 모델은 출처가 확인된 Sketchfab의 [Rabbit Squat](https://sketchfab.com/3d-models/rabbit-squat-08d4bf632019457bbfb87c3a9b3b9803)(hanjum, CC BY 4.0)이었고 2026-12-04까지 그대로 썼으나, 팔을 양옆으로 벌린 동작이라 떡방아를 찧는 모습이 어색해서 같은 날 코드로 다시 만듦 | 문제 없음 |
| 달 땅 | 지형은 없음. 표면: `assets-src/polyhaven/moon_meteor_01/` → `textures/moon/dust-color.webp`, `dust-normal.webp`. 바위: `assets-src/polyhaven/moon_rock_01/` → `models/moon/rock.glb` | 지형은 코드로 만든 도형 (`src/scenes/moon/terrain.ts`가 높이를 정하는 식, `MoonGround.tsx`가 그 땅): 가운데 평지, 크레이터 26개, 바깥의 언덕과 능선. 표면의 흙은 Poly Haven [Moon Meteor 01](https://polyhaven.com/a/moon_meteor_01), 바위는 [Moon Rock 01](https://polyhaven.com/a/moon_rock_01)(정밀도별 네 벌 가운데 가장 가벼운 것) · 둘 다 CC0. 크레딧 화면에 표기. 출처를 찾지 못한 2022년 모델(Blender로 내보낸 파일, 텍스처 이름 "Space Demo 2")을 대신함. 그 모델의 모양은 따르지 않았고, 토끼·깃발·우주선이 선 자리만 그대로 둠 | 문제 없음 |
| 달의 깃발 | 없음 | 깃대와 천은 코드로 만든 도형 (`src/scenes/moon/FlagPole.tsx`), 천의 그림은 원작 팀 로고(`images/logo.webp`). 출처를 찾지 못한 2022년 깃대 모델을 대신함 | 문제 없음 |
| 달 하늘의 지구 | 없음 | 코드로 그린 그림 (`src/scenes/moon/Earth.tsx`) | 문제 없음 |
| 플레이어 캐릭터 | 없음 | 원작 팀 로고의 마스코트(팀원이 그림)를 코드로 만든 도형 (`src/scenes/avatar/`) | 문제 없음 |
| 배경음 | 없음 | 브라우저에서 합성 (`src/audio/ambient.ts`) | 문제 없음 |
| 글꼴 Pretendard | npm `pretendard` | SIL Open Font License 1.1 | 문제 없음 |

천문대의 Stellarium 화면은 외부 서비스 [Stellarium Web](https://stellarium-web.org/)을 그대로 띄우는 것이라 저장소에 포함된 에셋이 없습니다.

## 갤러리 사진

"표기"는 출처 페이지에 적힌 그대로입니다.

| 파일 | 사진 | 출처 | 표기 | 조건 |
|---|---|---|---|---|
| `eagle-nebula` | 허블, 2014년의 창조의 기둥 | [heic1501a](https://esahubble.org/images/heic1501a/) | NASA, ESA/Hubble and the Hubble Heritage Team | CC BY 4.0 |
| `sdss-j1531` | 허블, 2014 | [heic1414a](https://esahubble.org/images/heic1414a/) | NASA, ESA/Hubble and Grant Tremblay (European Southern Observatory) | CC BY 4.0 |
| `arp-273` | 허블, 2011 | [heic1107a](https://esahubble.org/images/heic1107a/) | NASA, ESA and the Hubble Heritage Team (STScI/AURA) | CC BY 4.0 |
| `ring-nebula` | 허블, 2013 | [heic1310a](https://esahubble.org/images/heic1310a/) | NASA, ESA, and C. Robert O'Dell (Vanderbilt University) | CC BY 4.0 |
| `rubin-galaxy` | 허블, 2020 | [heic2002a](https://esahubble.org/images/heic2002a/) | NASA, ESA, and B. Holwerda (University of Louisville) | CC BY 4.0 |
| `bubble-nebula` | 허블, 2016 (NASA가 낸 색 보정판) | [NASA Science](https://science.nasa.gov/asset/hubble/bubble-nebula-ngc-7635/) | NASA, ESA, and the Hubble Heritage Team (STScI/AURA) | 표기하면 자유롭게 사용 |
| `m82` | 허블, 2014년 초신성이 찍힌 모자이크 | [NASA Science](https://science.nasa.gov/asset/hubble/m82-hubble-mosaic-with-2014-supernova/) | NASA, ESA, A. Goobar (Stockholm University), and the Hubble Heritage Team (STScI/AURA) | 표기하면 자유롭게 사용 |
| `v838-mon` | 허블, 2002-10-28에 찍은 빛의 메아리 | [NASA Science](https://science.nasa.gov/asset/hubble/light-echo-from-star-v838-monocerotis-october-28-2002/) | NASA, ESA and H.E. Bond (STScI) | 표기하면 자유롭게 사용 |
| `horsehead-nebula` | 허블 사진이 아님. Ken Crawford 촬영 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Barnard_33.jpg) | Ken Crawford | CC BY-SA 3.0. 표기와 함께 고친 사실을 밝히고, 고친 파일도 같은 라이선스로 제공 |
| `fishhead-nebula` | 원작의 사진이 아님. Astrophoto Andy가 2022-10-18에 찍은 사진으로 2026-12-03에 교체 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Fish_Head_Nebula_IC1795_-_Flickr_-_astrophotography_andy.jpg) | Astrophoto Andy | CC0. 표기할 의무는 없지만 표기함 |

원작에 걸려 있던 물고기 머리 성운 사진(`img/museum/img-TheFishheadNebula.jpg`)은 Alan Pham의 사진으로, 2019-07-31의 ["오늘의 천문 사진"](https://apod.nasa.gov/apod/ap190731.html)에 "Image Credit & Copyright: Alan Pham"으로 실렸고 파일에 워터마크가 들어 있습니다. 저작권이 있는 사진이라 쓰지 않습니다. 변환한 파일은 이 저장소의 예전 커밋 기록에 남아 있습니다.

이용 조건: [ESA/Hubble](https://esahubble.org/copyright/), [NASA](https://www.nasa.gov/nasa-brand-center/images-and-media/), [STScI](https://www.stsci.edu/copyright). NASA와 ESA의 자료는 두 기관이 이 프로젝트를 보증하는 것처럼 보이게 쓰면 안 되고, NASA 로고는 쓸 수 없습니다.

## 출처를 확인한 방법

- 원본 `.glb` 파일에 남은 기록(내보낸 도구, 노드·재질·텍스처 이름, 삼각형 수)을 읽고 후보 원본과 대조했습니다.
- NASA 모델은 NASA 3D Resources의 파일과 이름·면 개수를 대조했습니다. NASA는 이 자료를 "free and without copyright"로 공개합니다([저장소](https://github.com/nasa/NASA-3D-Resources)).
- Sketchfab 모델은 면 개수가 정확히 같은 것을 찾고(Sketchfab이 모델마다 공개하는 값) 생김새를 눈으로 대조했습니다.
- "Microsoft glTF 내보내기"로 저장된 파일이 11개 있습니다. 그런데 찬드라(Sketchfab에서 온 것)와 허블(NASA에서 온 것)도 여기에 들어 있으므로, 이 도구는 형식을 바꾸는 데 쓰였을 뿐이고 이 흔적만으로 출처를 말할 수는 없습니다. 우주선과 위성은 면 개수 대조로 따로 확인했습니다. 두 모델이 Sketchfab에 올라온 것은 2022년 8월 이후이고 원본 저장소에 파일이 들어온 것은 2022년 5월이므로, 팀은 Sketchfab이 아니라 3D 라이브러리에서 직접 받았다고 봅니다. 같은 위성 모델은 2019년부터 Sketchfab 스토어에서 유료(US$25)로도 팔리고 있습니다.
- 천문대·주민 5명·느낌표는 같은 방법으로 찾았으나 일치하는 모델이 없었습니다. 도서관·박물관·마녀의 집·엘리베이터도 이름과 면 개수로 찾지 못했습니다.
- 사진은 출처 페이지의 사진과 나란히 놓고 대조했습니다.

## 교체 대상과 대체 후보

남은 교체 대상은 없습니다(2026-12-03). 마지막으로 주민 네 명을 이름에 어울리는 사람 모델로 바꿨습니다(위 표의 `npc-*.glb` 행).

다음에 에셋을 받을 때 주의할 점:

- Poly Pizza의 라이선스 표시는 옮겨 적은 값이라 틀릴 수 있습니다. 제작자의 사이트가 있으면 거기서 받습니다. 주민 네 명은 제작자의 Drive가 막혀 제작자의 Poly Pizza 계정에서 받았지만, 라이선스는 제작자의 묶음 페이지에서 확인했습니다.
- Quaternius의 묶음 가운데 일부는 CC0가 아니라 파일 재배포를 막는 자체 라이선스(QAL)입니다. 이미 쓴 다섯 묶음은 묶음 페이지가 모두 CC0이고, Drive에서 받은 세 묶음은 받은 폴더의 `License.txt`도 CC0입니다.
- NASA 모델에는 CC0 같은 정식 라이선스가 붙어 있지 않습니다. 근거는 NASA의 [이용 안내](https://www.nasa.gov/nasa-brand-center/images-and-media/)입니다.

우주선은 후보로 적어 두었던 Space Shuttle (C) 대신 (A)를 썼습니다. 받아서 열어 보니 (C)는 화물칸 문이 열린 채 재질이 하나뿐인 흰 모델이었고, (A)는 화물칸이 닫혀 있고 재질이 도색대로 나뉘어 있어 색을 입히기에 알맞았습니다.

천문대는 후보로 적어 두었던 Quaternius의 House Cylinder를 쓰지 않고 전부 코드로 만들었습니다. 받아서 열어 보니 짧은 다리 위에 선 밋밋한 원통(우주 기지의 부품)이라 탑의 몸체로 쓰기에 맞지 않았습니다. 도서관은 Buildings Pack의 건물 아홉 채 가운데 한 채만 넣었습니다.

마을 땅은 후보로 적어 두었던 Kenney의 City Kit을 받지 않고 전부 코드로 만들었습니다. 길이 반듯한 격자라 상자와 원통 몇 가지로 충분했고, 조각을 이어 붙이는 도로 묶음으로는 2022년의 길 자리와 폭을 그대로 지키기 어려웠습니다. 자리가 달라지면 건물과 주민을 모두 다시 놓아야 합니다.

## 가져오지 않은 것

- **달 하늘 사진, 우주여행 카드의 달·화성·태양 사진** (`img/moon/bg-moonsky.jpg`, `img/spaceship/`): 출처를 알 수 없어 코드로 그린 지구와 행성으로 대신했습니다.
- **퀴즈 문제** (원본 Redis): 페이지에 들어 있던 기본 3문제는 사실관계를 고쳐서 쓰고, 나머지는 새로 냈습니다 (`src/data/quiz.ts`).

- **위성 설명 6편** (원본 DB의 `SATELLITE` 테이블): 백과사전 글을 옮긴 것이고 발사일 오류도 있어 새로 썼습니다 (`src/data/telescopes.ts`).
- **박물관의 카펫·입구·바깥 풍경·우주 배경** (`mdl-carpet.glb` 46MB, `mdl-enterance.glb`, `img-backimg.png`, `bg-space.jpg`): 코드로 만든 도형과 별 배경으로 대신했습니다.

- **도서관 책 내용 31편** (원본 DB의 `BOOK` 테이블): 온라인 백과사전의 글을 옮긴 것이라 쓰지 않고, 같은 주제로 새로 썼습니다 (`src/data/library.ts`).
- **별자리 운세 문구** (원본 DB의 `HOROSCOPE` 테이블): 포털에서 수집한 글이라 쓰지 않고, 직접 쓴 문구를 조합합니다 (`src/lib/horoscope.ts`).
- **별자리 그림 12장** (`img/horoscope/`): 출처를 알 수 없어 쓰지 않고 별자리 기호로 대신합니다.

- **플레이어 캐릭터 모델 9개** (`model/common/`): 타사 게임 캐릭터라 쓰지 않습니다.
- **배경음악 9곡** (`audio/`): 출처를 알 수 없어 쓰지 않습니다.

## 아직 쓰지 않지만 출처가 파일에 남아 있는 것

Sketchfab에서 받은 모델로, 파일 안에 제작자와 라이선스가 기록되어 있습니다. 사용할 때 아래 표기를 화면이나 문서에 넣어야 합니다.

| 원본 | 제목 · 제작자 | 라이선스 |
|---|---|---|
| `model/museum/mdl-vending-machine.glb` | [Red Japanese Vending Machine](https://sketchfab.com/3d-models/red-japanese-vending-machine-a8a6874f62da478f8572554959d3c62e) · Watanuki_San | CC BY 4.0 |

원본의 나머지 모델에는 출처 정보가 없습니다.
