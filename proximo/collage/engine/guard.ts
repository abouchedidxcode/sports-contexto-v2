import { report } from "./report";

type Method = (...values: unknown[]) => unknown;

/**
 * Wraps a part so that none of its methods can take the stage down. When a method throws, the trouble is reported and the empty stand-in
 * answers instead, with a motion or beats that are already over, so whoever is waiting goes on.
 */
export function guard<T extends object>(part: T, spare: T, name: string): T {
  const wrapped = new Map<PropertyKey, Method>();
  return new Proxy(part, {
    get(target, key) {
      const value: unknown = Reflect.get(target, key, target);
      if (typeof value !== "function") return value;
      const known = wrapped.get(key);
      if (known) return known;
      const safe: Method = (...values) => {
        try {
          return (value as Method).apply(target, values);
        } catch (error) {
          report(error, `${name}.${String(key)}`);
          const other: unknown = Reflect.get(spare, key, spare);
          return typeof other === "function" ? (other as Method).apply(spare, values) : undefined;
        }
      };
      wrapped.set(key, safe);
      return safe;
    },
  });
}

/** Builds a part, or its empty stand-in when building throws. Either way what comes back is safe to call. */
export function build<T extends object>(make: () => T, spare: () => T, name: string): T {
  const empty = spare();
  try { return guard(make(), empty, name); } catch (error) { report(error, `building ${name}`); return empty; }
}
