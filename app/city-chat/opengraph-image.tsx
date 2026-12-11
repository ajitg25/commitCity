import {
  OG_IMAGE_CONTENT_TYPE,
  OG_IMAGE_SIZE,
  renderGitropolisOgCard,
} from "@/components/seo/OgCardTemplate";

export const alt = "Gitropolis City Chat & Tower Guestbooks — talk to developers inside a 3D city";
export const size = OG_IMAGE_SIZE;
export const contentType = OG_IMAGE_CONTENT_TYPE;

export default function CityChatOpenGraphImage() {
  return renderGitropolisOgCard({
    badge: "CITY CHAT & GUESTBOOKS",
    headlinePrimary: "Talk to Developers",
    headlineAccent: "Inside the City.",
    subtitle:
      "Live chat for every developer in Gitropolis, plus a guestbook on every tower. Sign in with GitHub and leave a note for your favourite developer.",
    accentColor: "#38bdf8",
  });
}
