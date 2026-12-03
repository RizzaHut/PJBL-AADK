export type LoginDestination =
  | "/profil/jadi-teknisi"
  | "/profil/post/baru"
  | `/forum/${string}`;

const FORUM_POST_PATH =
  /^\/forum\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isLoginDestination(
  value: unknown,
): value is LoginDestination {
  return (
    value === "/profil/jadi-teknisi" ||
    value === "/profil/post/baru" ||
    (typeof value === "string" && FORUM_POST_PATH.test(value))
  );
}
