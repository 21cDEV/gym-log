/**
 * v2(굵은 근육 13개) 시절의 기본 매핑 사본. v3 마이그레이션에서
 * "사용자가 편집하지 않은 기본값"인지 판별하는 용도로만 사용. 수정 금지.
 */
import type { BodyPart } from './types'

export const LEGACY_MUSCLES = [
  'chest', 'shoulders', 'biceps', 'triceps', 'forearms', 'abs',
  'lats', 'traps', 'lowerBack', 'glutes', 'quads', 'hamstrings', 'calves',
] as const
export type LegacyMuscle = (typeof LEGACY_MUSCLES)[number]
export interface LegacyMap {
  primary: LegacyMuscle[]
  secondary: LegacyMuscle[]
}
const M = (primary: LegacyMuscle[], secondary: LegacyMuscle[] = []): LegacyMap => ({ primary, secondary })

export const LEGACY_DEFAULTS: Record<string, LegacyMap> = {
  // 가슴
  벤치프레스: M(['chest'], ['triceps', 'shoulders']),
  '인클라인 벤치프레스': M(['chest'], ['shoulders', 'triceps']),
  '덤벨 벤치프레스': M(['chest'], ['triceps', 'shoulders']),
  '인클라인 덤벨 프레스': M(['chest'], ['shoulders', 'triceps']),
  '체스트 프레스 머신': M(['chest'], ['triceps', 'shoulders']),
  '덤벨 플라이': M(['chest'], ['shoulders']),
  '펙덱 플라이': M(['chest'], ['shoulders']),
  '케이블 크로스오버': M(['chest'], ['shoulders']),
  딥스: M(['chest', 'triceps'], ['shoulders']),
  푸시업: M(['chest'], ['triceps', 'shoulders', 'abs']),
  // 등
  데드리프트: M(['hamstrings', 'glutes', 'lowerBack'], ['quads', 'traps', 'lats', 'forearms']),
  풀업: M(['lats'], ['biceps', 'forearms', 'traps']),
  친업: M(['lats', 'biceps'], ['forearms']),
  랫풀다운: M(['lats'], ['biceps', 'forearms']),
  '바벨 로우': M(['lats', 'traps'], ['biceps', 'lowerBack', 'shoulders', 'forearms']),
  '덤벨 로우': M(['lats', 'traps'], ['biceps', 'shoulders']),
  '시티드 케이블 로우': M(['lats', 'traps'], ['biceps', 'shoulders']),
  'T바 로우': M(['lats', 'traps'], ['biceps', 'lowerBack', 'shoulders']),
  '원암 덤벨 로우': M(['lats'], ['traps', 'biceps', 'shoulders']),
  '스트레이트 암 풀다운': M(['lats'], ['triceps']),
  '루마니안 데드리프트': M(['hamstrings', 'glutes'], ['lowerBack', 'forearms']),
  // 어깨
  '오버헤드 프레스': M(['shoulders'], ['triceps', 'traps', 'abs']),
  '덤벨 숄더 프레스': M(['shoulders'], ['triceps']),
  '숄더 프레스 머신': M(['shoulders'], ['triceps']),
  '사이드 레터럴 레이즈': M(['shoulders'], ['traps']),
  '프론트 레이즈': M(['shoulders']),
  '리어 델트 플라이': M(['shoulders'], ['traps']),
  페이스풀: M(['shoulders', 'traps']),
  '업라이트 로우': M(['shoulders', 'traps'], ['biceps']),
  슈러그: M(['traps'], ['forearms']),
  // 하체
  스쿼트: M(['quads', 'glutes'], ['hamstrings', 'lowerBack', 'abs']),
  '프론트 스쿼트': M(['quads'], ['glutes', 'abs', 'lowerBack']),
  '레그 프레스': M(['quads', 'glutes'], ['hamstrings']),
  '핵 스쿼트': M(['quads'], ['glutes']),
  런지: M(['quads', 'glutes'], ['hamstrings']),
  '불가리안 스플릿 스쿼트': M(['quads', 'glutes'], ['hamstrings']),
  '레그 익스텐션': M(['quads']),
  '레그 컬': M(['hamstrings'], ['calves']),
  '힙 쓰러스트': M(['glutes'], ['hamstrings']),
  '카프 레이즈': M(['calves']),
  굿모닝: M(['hamstrings', 'lowerBack'], ['glutes']),
  // 팔
  '바벨 컬': M(['biceps'], ['forearms']),
  '덤벨 컬': M(['biceps'], ['forearms']),
  '해머 컬': M(['biceps', 'forearms']),
  '프리처 컬': M(['biceps']),
  '케이블 컬': M(['biceps'], ['forearms']),
  '트라이셉스 푸시다운': M(['triceps']),
  '라잉 트라이셉스 익스텐션': M(['triceps']),
  '오버헤드 트라이셉스 익스텐션': M(['triceps']),
  '클로즈그립 벤치프레스': M(['triceps'], ['chest', 'shoulders']),
  // 코어
  크런치: M(['abs']),
  '행잉 레그 레이즈': M(['abs'], ['forearms']),
  플랭크: M(['abs'], ['shoulders']),
  '케이블 크런치': M(['abs']),
  'AB 롤아웃': M(['abs'], ['lats', 'shoulders']),
  '러시안 트위스트': M(['abs']),
}

export const LEGACY_BODY_PART: Record<BodyPart, LegacyMuscle[]> = {
  가슴: ['chest'],
  등: ['lats'],
  어깨: ['shoulders'],
  하체: ['quads'],
  팔: ['biceps'],
  코어: ['abs'],
  기타: [],
}


/** v2 시절 기본 매핑 (v1→v2 업그레이드에서 사용) */
export function legacyDefaultFor(ex: { name: string; bodyPart: BodyPart }): LegacyMap {
  const d = LEGACY_DEFAULTS[ex.name]
  return d ? { primary: [...d.primary], secondary: [...d.secondary] } : { primary: [...LEGACY_BODY_PART[ex.bodyPart]], secondary: [] }
}
