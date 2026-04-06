# Crime Scene Editor

## 프로젝트 개요
추리 게임 시나리오 에디터. 제작자가 JSON 시나리오 파일을 만드는 React 앱.

## 기술 스택
- Vite + React + TypeScript
- Tailwind CSS v4 (@import "tailwindcss" 방식)
- react-hook-form
- @dnd-kit/core, @dnd-kit/sortable
- lucide-react

## 디자인 시스템
- 배경: #0f0f0f
- 카드: #1a1a1a
- 포인트: #dc2626 (빨간색)
- 텍스트: #f5f5f5
- 서브텍스트: #71717a

## 파일 구조
src/
  types/scenario.ts
  components/editor/
    ScenarioEditor.tsx
    sections/
  utils/exportScenario.ts

## 핵심 규칙
- truth 블록은 절대 클라이언트에 노출 금지
- detective 1명, culprit 1명 제약 항상 유지
- Tailwind는 v4이므로 tailwind.config.js 없음, @apply 대신 인라인 클래스 사용
