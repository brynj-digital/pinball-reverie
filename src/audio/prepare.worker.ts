import { prepare, type Order, type Product } from "./prepare";

/** Runs `prepare` away from the game and posts each piece as it is done, then
 * null. Audio data changes hands without being copied. */
interface Post {
  onmessage: ((e: MessageEvent<Order>) => void) | null;
  postMessage(p: Product | null, hand?: Transferable[]): void;
}
const post = self as unknown as Post;

post.onmessage = ({ data }) => {
  for (const p of prepare(data)) {
    const audio = p.kind === "sample" ? p.sample.data : p.kind === "room" ? p.data : [];
    post.postMessage(p, audio.map((d) => d.buffer as ArrayBuffer));
  }
  post.postMessage(null);
};
