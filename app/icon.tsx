import { createMarkResponse } from "@/lib/brand/mark";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return createMarkResponse(32);
}
