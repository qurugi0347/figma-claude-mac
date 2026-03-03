/**
 * Claude CLI에 전달하는 시스템 프롬프트 관리
 */

export function buildFigmaSystemPrompt(figmaFileKey: string): string {
  const figmaUrl = `https://www.figma.com/design/${figmaFileKey}`

  return [
    `This session is linked to a Figma file. File key: ${figmaFileKey}, URL: ${figmaUrl}.`,
    'When the user says "this Figma" or asks about the design, use this file key with Figma MCP tools.',
    'Available Figma MCP tools include both READ (get_design_context, get_metadata, get_screenshot, get_variable_defs) and WRITE (generate_figma_design, generate_diagram, add_code_connect_map) capabilities.',
    'Do NOT assume Figma MCP is read-only.',
    'Do NOT ask the user for the Figma file URL.',
  ].join(' ')
}
