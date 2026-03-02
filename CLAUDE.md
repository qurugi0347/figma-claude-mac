# Figma Claude Mac - Project Instructions

## 프로젝트 개요

Claude Code CLI를 감싸는 macOS Electron 채팅 앱.
Figma MCP 연동으로 채팅을 통해 Figma 디자인을 조작한다.

## 기술 스택

- **Runtime**: Electron (macOS)
- **Frontend**: React + TypeScript
- **AI**: Claude Code CLI (subprocess)
- **Design**: Figma MCP Server

## 아키텍처

```
┌─────────────────────────────────┐
│         Electron App            │
│  ┌───────────┐  ┌────────────┐  │
│  │  Main     │  │  Renderer  │  │
│  │  Process  │  │  (React)   │  │
│  │           │  │            │  │
│  │  - CLI    │  │  - Chat UI │  │
│  │  - MCP    │  │  - Markdown│  │
│  │  - IPC    │  │  - Code    │  │
│  └─────┬─────┘  └─────┬──────┘  │
│        │  IPC Bridge   │        │
│        └───────────────┘        │
└────────────┬────────────────────┘
             │
    ┌────────┴────────┐
    │                 │
┌───┴───┐      ┌─────┴─────┐
│Claude │      │  Figma    │
│Code   │      │  MCP      │
│CLI    │      │  Server   │
└───────┘      └───────────┘
```

## 디렉토리 구조

```
src/
├── main/           # Electron Main Process
│   ├── index.ts    # 앱 진입점
│   ├── claude/     # Claude Code CLI 연동
│   └── mcp/        # Figma MCP 클라이언트
├── renderer/       # Electron Renderer (React)
│   ├── components/ # UI 컴포넌트
│   ├── hooks/      # React Hooks
│   ├── pages/      # 페이지
│   └── types/      # TypeScript 타입
├── shared/         # Main-Renderer 공유 타입
└── preload/        # Preload 스크립트
```

## 코딩 규칙

### 일반
- TypeScript strict 모드 사용
- 함수형 컴포넌트 + Hooks 패턴
- Main/Renderer 간 통신은 IPC 사용 (contextBridge)

### 네이밍
- 컴포넌트: PascalCase (`ChatMessage.tsx`)
- 훅: camelCase with `use` prefix (`useClaude.ts`)
- 타입: PascalCase (`ChatMessage`, `ClaudeResponse`)
- 상수: UPPER_SNAKE_CASE

### 커밋 메시지
- `FEAT:` 새 기능
- `FIX:` 버그 수정
- `REFACTOR:` 리팩토링
- `DOCS:` 문서 변경
- `CHORE:` 빌드/설정 변경
