import { defaults } from "./defaults.js";

export function resolveOptions(options) {
  return {
    ...defaults,
    ...options,
    colors: {
      ...defaults.colors,
      ...(options.colors || {}),
    },
  };
}
