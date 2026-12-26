/** نمط "يحتوي" يعامل % و _ كنص حرفي. يُستخدم مع: LIKE ? ESCAPE '\\' */
export const containsPattern = (search: string): string =>
  `%${search.replace(/[\\%_]/g, "\\$&")}%`;
