/** Any part of the page can open the navbar's city chat drawer with this event. */
export const OPEN_CHAT_EVENT = "gitropolis:open-chat";

/** Fired with `detail: boolean` whenever the chat panel opens or closes. */
export const CHAT_VISIBILITY_EVENT = "gitropolis:chat-visibility";

export function openCityChat() {
  window.dispatchEvent(new Event(OPEN_CHAT_EVENT));
}
