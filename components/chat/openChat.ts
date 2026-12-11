/** Any part of the page can open the navbar's city chat drawer with this event. */
export const OPEN_CHAT_EVENT = "gitropolis:open-chat";

export function openCityChat() {
  window.dispatchEvent(new Event(OPEN_CHAT_EVENT));
}
