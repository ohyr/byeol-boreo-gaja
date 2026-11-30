// The moon rabbit's O/X quiz.
//
// The 2022 version kept its questions in Redis and fell back to three built into the page. Those
// three are here (with facts brought up to date), along with new ones on the same themes.

export interface QuizQuestion {
  id: string
  question: string
  answer: boolean
  explanation: string
}

/** Questions per round. Every one must be right to plant a flag. */
export const QUIZ_LENGTH = 3

export const QUIZ_POOL: readonly QuizQuestion[] = [
  {
    id: 'arecibo',
    question: '인류가 외계 생명체를 향해 처음으로 전파 메시지(아레시보 메시지)를 보낸 해는 1972년이다?',
    answer: false,
    explanation: '1974년이야. 푸에르토리코의 아레시보 전파망원경에서 약 2만 5천 광년 떨어진 헤르쿨레스자리 구상성단 M13을 향해 보냈어.',
  },
  {
    id: 'most-common-element',
    question: '우주에 가장 많은 원소는 질소이다?',
    answer: false,
    explanation: '수소가 가장 많아. 질량으로는 약 4분의 3, 원자 수로는 열에 아홉이 수소야.',
  },
  {
    id: 'most-moons',
    question: '태양계에서 위성이 가장 많은 행성은 토성이다?',
    answer: true,
    explanation: '한때는 목성이 1위였지만, 새 위성이 계속 발견되면서 토성이 크게 앞질렀어. 지금까지 알려진 토성의 위성은 270개가 넘어.',
  },
  {
    id: 'escape-velocity',
    question: '지구의 중력을 벗어나려면 초속 약 11km의 속도가 필요하다?',
    answer: true,
    explanation: '지구 탈출 속도는 초속 약 11.2km야. 내가 사는 달은 중력이 약해서 초속 2.4km 정도면 충분해.',
  },
  {
    id: 'cosmic-latte',
    question: '우주 전체의 빛을 섞은 평균 색은 연한 베이지색이다?',
    answer: true,
    explanation: '2002년에 천문학자들이 은하 20만여 개의 빛을 평균 내 보니 우유를 탄 커피 같은 색이었대. 그래서 "코스믹 라테"라고 불러.',
  },
  {
    id: 'cmb-temperature',
    question: '우주 탄생의 흔적인 우주배경복사의 온도는 영하 270도쯤이다?',
    answer: true,
    explanation: '약 2.7K, 섭씨로는 영하 270.4도쯤이야. 우주가 팽창하면서 빛이 식은 거야.',
  },
  {
    id: 'moon-gravity',
    question: '달에서는 몸무게가 지구에서의 약 6분의 1이 된다?',
    answer: true,
    explanation: '달 표면의 중력은 지구의 약 17%야. 그래서 여기서는 이렇게 높이 뛸 수 있지!',
  },
  {
    id: 'moonlight',
    question: '달은 스스로 빛을 낸다?',
    answer: false,
    explanation: '달은 햇빛을 반사해서 빛나. 그래서 해와 지구, 달의 위치에 따라 모양이 달라 보이는 거야.',
  },
  {
    id: 'near-side',
    question: '지구에서는 달의 한쪽 면만 볼 수 있다?',
    answer: true,
    explanation: '달은 한 바퀴 자전하는 시간과 지구를 한 바퀴 도는 시간이 같아서, 늘 같은 면이 지구를 향해.',
  },
  {
    id: 'footprints',
    question: '달에 남긴 발자국은 며칠이면 바람에 지워진다?',
    answer: false,
    explanation: '달에는 공기가 없어서 바람도 비도 없어. 아폴로 우주비행사들의 발자국은 아주 오랫동안 그대로 남아 있을 거야.',
  },
  {
    id: 'receding',
    question: '달은 해마다 지구에 조금씩 가까워지고 있다?',
    answer: false,
    explanation: '반대야. 해마다 약 3.8cm씩 멀어지고 있어.',
  },
  {
    id: 'light-time',
    question: '달에서 출발한 빛이 지구에 닿기까지 약 8분이 걸린다?',
    answer: false,
    explanation: '약 1.3초면 도착해. 8분 남짓 걸리는 건 태양에서 지구까지야.',
  },
]

/** Picks `count` different questions in random order. */
export function drawQuiz(random: () => number = Math.random, count = QUIZ_LENGTH): QuizQuestion[] {
  const pool = [...QUIZ_POOL]
  const drawn: QuizQuestion[] = []
  while (drawn.length < count && pool.length > 0) {
    const [question] = pool.splice(Math.floor(random() * pool.length), 1)
    if (question) drawn.push(question)
  }
  return drawn
}
