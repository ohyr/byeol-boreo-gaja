// Everyone whose work this project stands on. Shown on the credits page; ASSETS.md is the
// maintainers' version, which also lists what still has to be traced.

export interface Credit {
  name: string
  by?: string
  license?: string
  url?: string
  /** Where it is used. */
  note?: string
}

export interface CreditGroup {
  title: string
  /** A line under the title. */
  about?: string
  items: readonly Credit[]
}

const sketchfab = (slug: string) => `https://sketchfab.com/3d-models/${slug}`

export const CREDITS: readonly CreditGroup[] = [
  {
    title: '원작',
    items: [
      {
        name: '별보러가자 (2022, SSAFY 팀 프로젝트)',
        by: '별보러가자 팀 6명',
        url: 'https://github.com/ohyr/byeolboleogaja',
        note: '월드의 구성, 주민과 대사, 로고',
      },
    ],
  },
  {
    title: '3D 모델',
    about: '모두 웹에서 쓰기 좋게 변환·압축했습니다.',
    items: [
      {
        name: 'The James Webb Space Telescope',
        by: 'Ignazio Pillitteri',
        license: 'CC BY 4.0',
        url: sketchfab('the-james-webb-space-telescope-dcb95b3193be49e7a60192055df2315d'),
        note: '박물관 1층',
      },
      {
        name: 'Low poly emergency exit sign',
        by: 'Mckai',
        license: 'CC BY 4.0',
        url: sketchfab('low-poly-emergency-exit-sign-c722867b5bf5457daf598bb3bc68dd24'),
        note: '박물관 출구',
      },
      {
        name: 'Rabbit Squat',
        by: 'hanjum',
        license: 'CC BY 4.0',
        url: sketchfab('rabbit-squat-08d4bf632019457bbfb87c3a9b3b9803'),
        note: '달토끼',
      },
      {
        name: 'Need some space?',
        by: 'Loïc Norgeot',
        license: 'CC BY 4.0',
        url: sketchfab('need-some-space-d6521362b37b48e3a82bce4911409303'),
        note: '갤러리 너머의 은하. 별의 위치를 쓰고 색과 밝기는 새로 입힘',
      },
      {
        name: 'Lodos',
        by: 'WKFO',
        license: 'CC BY-SA 4.0',
        url: sketchfab('lodos-ff4b129e2c9f4dac9a910362894646cb'),
        note: '갤러리 너머의 우주선. 변환한 파일도 같은 라이선스로 제공합니다',
      },
    ],
  },
  {
    title: '사진',
    items: [
      {
        name: '오로라 360° 사진 (Talkeetna, Alaska)',
        license: 'Unsplash License',
        url: 'https://unsplash.com/photos/IuyhXAia8EA',
        note: '천문대의 360° Star View',
      },
    ],
  },
  {
    title: '글꼴',
    items: [
      {
        name: 'Pretendard',
        by: '길형진 (orioncactus)',
        license: 'SIL Open Font License 1.1',
        url: 'https://github.com/orioncactus/pretendard',
      },
    ],
  },
  {
    title: '외부 서비스',
    items: [{ name: 'Stellarium Web', url: 'https://stellarium-web.org/', note: '천문대의 플라네타리움' }],
  },
  {
    title: '만드는 데 쓴 도구',
    items: [
      { name: 'three.js', license: 'MIT', url: 'https://threejs.org/' },
      { name: 'React Three Fiber · drei · react-three-rapier', by: 'Poimandres', license: 'MIT', url: 'https://github.com/pmndrs' },
      { name: 'Rapier', by: 'Dimforge', license: 'Apache 2.0', url: 'https://rapier.rs/' },
      { name: 'React · React Router', license: 'MIT', url: 'https://react.dev/' },
      { name: 'Tailwind CSS · shadcn/ui · Radix UI', license: 'MIT', url: 'https://ui.shadcn.com/' },
      { name: 'Lucide', license: 'ISC', url: 'https://lucide.dev/' },
      { name: 'glTF Transform', by: 'Don McCurdy', license: 'MIT', url: 'https://gltf-transform.dev/' },
    ],
  },
]
