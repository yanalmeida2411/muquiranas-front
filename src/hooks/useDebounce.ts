"use client";

import { useEffect, useState } from "react";

/** Segura o valor por `delay` ms — usado nas buscas para nao inundar a API. */
export function useDebounce<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
