function assignPath(target: Record<string, unknown>, path: string, value: unknown) {
  const keys = path.replace(/\[([^\]]+)\]/g, '.$1').split('.').filter(Boolean);
  let node: Record<string, unknown> = target;
  keys.slice(0, -1).forEach((key, index) => {
    if (!node[key] || typeof node[key] !== 'object') node[key] = /^\d+$/.test(keys[index + 1]) ? [] : {};
    node = node[key] as Record<string, unknown>;
  });
  node[keys[keys.length - 1]] = value;
}

export function naiveFormDataToObject<T>(
  formData: FormData,
  modifier: (key: keyof T | string, value: unknown) => unknown,
) {
  const result: Record<string, unknown> = {};
  for (const key of new Set(formData.keys())) {
    const list = key.endsWith('[]');
    assignPath(result, list ? key.slice(0, -2) : key, modifier(key, list ? formData.getAll(key) : formData.get(key)));
  }
  return result as { [K in keyof T]: T[K] } & Record<string, string>;
}

export type Parsers<T> = { [K in keyof T]: (value: unknown) => T[K] };

export function collectData<T>(form: HTMLFormElement, parsers: Parsers<T>) {
  return naiveFormDataToObject<T>(new FormData(form), (key, value) => {
    const parser = parsers[key as keyof T];
    return parser ? parser(value) : value;
  });
}
