import { useEffect, useState } from 'react';

/** Lo que se escribe y lo que se busca: espera a que se termine de escribir y pide dos letras o más. */
export function useSearch(initial = '') {
  const [text, setText] = useState(initial);
  const [term, setTerm] = useState(initial);
  useEffect(() => {
    const clean = text.trim();
    const timer = setTimeout(() => setTerm(clean.length >= 2 ? clean : ''), 300);
    return () => clearTimeout(timer);
  }, [text]);
  return { text, setText, term };
}

/** La página de una lista: vuelve a la primera cuando cambia `key` (lo que se lista). */
export function usePage(key: string): [number, (page: number) => void] {
  const [state, setState] = useState({ key, page: 0 });
  return [state.key === key ? state.page : 0, (page) => setState({ key, page })];
}
