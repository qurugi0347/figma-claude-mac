---
name: design-system
description: Figma 디자인 시스템 구조 설계 및 컴포넌트 관리 가이드
keywords: [디자인 시스템, design system, Figma, 컴포넌트, component, 변수, variables, 토큰, token]
estimated_tokens: ~500
---

# Design System Skill

## 핵심 개념

| 개념 | 설명 |
|------|------|
| Main Component | 마스터 컴포넌트. 변경 시 모든 인스턴스에 자동 반영 |
| Instance | Main Component를 사용하는 복사본. 페이지 작업에 항상 Instance 사용 |
| Variables | 색상·타이포·간격 등 디자인 토큰. `get_variable_defs`로 조회 |
| Auto Layout | CSS Flexbox와 유사한 Figma 레이아웃 시스템 |
| componentPropertyDefinitions | Main Component가 노출하는 속성 스키마. Instance는 이 범위 안에서만 override 가능 |

## 계층 구조

```
Primitive (Variables)
  └─ 색상, 타이포그래피, 간격, 모서리 등 디자인 토큰

Component (Main Components)
  └─ Button, Input, Card 등 기본 UI 블록
  └─ Primitive Variables 참조

Pattern / Compound
  └─ Component 조합으로 만든 복합 컴포넌트
  └─ 예: FormField = Label + Input + ErrorMessage

Page Layout
  └─ Pattern/Component의 Instance 배치
  └─ Main Component 직접 수정 금지
```

## 변경 전파 메커니즘 (핵심)

디자인 시스템은 **변경의 전파 범위**가 핵심입니다. 수정 전 반드시 영향 범위를 파악하세요.

### Variables 변경

```
Variable 값 수정
  → 해당 Variable을 바인딩한 모든 노드에 즉시 반영
  → 범위: 파일 전체 (Main Component + 모든 Instance + 독립 노드)
  → 영향 파악: get_variable_defs로 어떤 노드가 이 Variable을 사용하는지 확인
```

**주의**: Variable 하나를 바꾸면 파일 전체의 색상/간격/타이포가 한 번에 바뀔 수 있습니다.

### Main Component 변경

```
Main Component 속성/구조 수정
  → 모든 Instance에 자동 반영 (Instance에서 override하지 않은 속성만)
  → Instance에서 override한 속성은 유지됨
  → 범위: 파일 전체의 해당 Component Instance
```

**주의**: Instance가 수십~수백 개일 수 있습니다. 의도치 않은 변경이 없는지 확인하세요.

### Variable Mode 전환

```
Variable Mode 전환 (예: Light → Dark)
  → 같은 노드가 다른 시각적 표현으로 전환
  → Variables가 Mode별로 다른 값을 가짐
  → 범위: Mode가 적용된 모든 노드
```

## ComponentPropertyDefinitions 확인

MCP로 컴포넌트를 수정하기 전에 반드시 **어떤 속성을 override할 수 있는지** 확인하세요.

```
get_design_context(fileKey, nodeId)
  → 응답의 componentPropertyDefinitions 확인
  → 각 속성의 type, defaultValue, variantOptions 파악
```

| 속성 타입 | 설명 | 예시 |
|-----------|------|------|
| BOOLEAN | on/off 토글 | `hasIcon: true/false` |
| TEXT | 텍스트 내용 | `label: "Submit"` |
| INSTANCE_SWAP | 중첩 컴포넌트 교체 | `icon: ChevronIcon nodeId` |
| VARIANT | 미리 정의된 값 선택 | `size: "sm" | "md" | "lg"` |

Instance는 이 schema 밖의 속성은 override할 수 없습니다. 정의에 없는 속성을 변경하려면 Main Component를 수정해야 합니다.

## 변경 전 영향도 확인 절차

<instructions>

### 1. Main Component 수정 전

```
1. get_design_context로 componentPropertyDefinitions 확인
2. 변경하려는 속성이 어떤 Instance에서 override되어 있는지 파악
3. 전체 Instance 수 파악 (영향 범위 인지)
4. 수정 후 의도치 않게 변경된 Instance 없는지 확인
```

### 2. Variable 수정 전

```
1. get_variable_defs로 해당 Variable의 현재 값과 참조 현황 파악
2. 어떤 컴포넌트/노드가 이 Variable을 사용하는지 파악
3. 변경 범위가 예상보다 넓으면 → 새 Variable 추가를 고려
4. 수정 후 전체 변경 범위가 의도한 대로인지 확인
```

### 3. Variable Mode 추가/수정 전

```
1. 기존 Mode의 값 구조 파악 (get_variable_defs)
2. 새 Mode에서 모든 Variable에 값이 정의되어 있는지 확인
3. 미정의 Variable이 있으면 폴백 값 확인
```

</instructions>

## 작업 규칙

<rules>

| 규칙 | 올바른 예 | 잘못된 예 |
|------|----------|----------|
| 페이지 작업 | Instance를 배치하고 속성 재정의 | Main Component를 페이지에 직접 배치 |
| 스타일 변경 | Main Component 또는 Variables 수정 | Instance에서 직접 색상/폰트 하드코딩 |
| 새 컴포넌트 | 일관된 네이밍 규칙 적용 | 임의의 이름으로 프레임 생성 |
| 토큰 참조 | Variables에 정의된 값 사용 | 색상값 직접 입력 (#FFFFFF) |
| 속성 override | componentPropertyDefinitions 범위 내에서 | 정의에 없는 속성 직접 수정 |

</rules>

## 네이밍 규칙

```
컴포넌트: ComponentName/Variant/State
  예: Button/Primary/Default
      Button/Primary/Hover
      Input/Default/Error

Variables: category/name
  예: color/primary/500
      spacing/md
      typography/body/size
```

## MCP 작업 패턴

<instructions>

### 기존 컴포넌트 확인
```
get_file_components(fileKey)     → 전체 컴포넌트 목록
get_design_context(fileKey, id)  → 특정 컴포넌트 상세 구조 + componentPropertyDefinitions
```

### 디자인 토큰 확인
```
get_variable_defs(fileKey, nodeId)  → 변수 정의 및 현재 값 조회
```

### 컴포넌트 → 코드 연결 확인
```
get_code_connect_map(fileKey, nodeId)  → Figma ↔ 코드 컴포넌트 매핑
```

</instructions>

## 체크리스트

<checklist>
- [ ] MCP 작업 전 get_design_context로 componentPropertyDefinitions 확인
- [ ] Variable 수정 전 참조 컴포넌트/노드 범위 파악
- [ ] Main Component 수정 전 전체 Instance 영향 범위 파악
- [ ] 새 컴포넌트 추가 시 네이밍 규칙 준수 여부 확인
- [ ] 색상/간격은 Variables 참조, 하드코딩 지양
- [ ] 페이지 레이아웃 작업 시 Instance 사용 확인
- [ ] Auto Layout 적용으로 반응형 구조 유지
</checklist>

## 관련 문서

<reference>
- `.claude/skills/FigmaMCP/SKILL.md` - MCP 도구 호출 방법
</reference>
