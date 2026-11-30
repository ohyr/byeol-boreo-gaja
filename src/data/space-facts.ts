/**
 * One-line astronomy facts shown while the world loads. They come from the 2022 database
 * (the INFORMATION table); three were reworded where the original was out of date or imprecise.
 */
export const SPACE_FACTS: readonly string[] = [
  '우주의 나이는 약 138억 년입니다.',
  '화성의 1년은 지구 날짜로 약 687일입니다.',
  '화성에는 포보스와 데이모스, 두 개의 달이 있습니다.',
  '목성의 대적점은 지구가 통째로 들어갈 만큼 큰 폭풍입니다.',
  '태양계 행성 가운데 자기장이 가장 강한 곳은 목성입니다.',
  '금성은 자전(243일)이 공전(225일)보다 느립니다.',
  '토성의 위성 타이탄은 지구 말고 표면에 액체가 있는 유일한 천체입니다.',
  '수성에는 계절이 거의 없습니다.',
  'NASA의 보이저 2호는 천왕성에 닿는 데 약 8년 반이 걸렸습니다.',
  '천왕성은 그리스 신화에서 이름을 따온 유일한 행성입니다.',
  '최초의 우주 관광객은 2001년의 데니스 티토로, 약 2천만 달러를 냈습니다.',
]

/** Picked once per page load, so the line does not change while the bar fills. */
export const FACT_OF_THE_VISIT: string =
  SPACE_FACTS[Math.floor(Math.random() * SPACE_FACTS.length)] ?? SPACE_FACTS[0] ?? ''
