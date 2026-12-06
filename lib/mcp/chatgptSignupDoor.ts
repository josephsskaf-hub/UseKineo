export function chatgptSignupDoorEnabled(channel: string | null | undefined): boolean {
  return channel === 'chatgpt_plugin' && process.env.KINEO_CHATGPT_HANDOFF_SIGNUP_ENABLED === 'true'
}
